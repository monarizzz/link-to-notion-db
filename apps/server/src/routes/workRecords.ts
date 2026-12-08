import { zValidator } from "@hono/zod-validator";
import { type Context, Hono } from "hono";

import { errorResponse, handleValidationResult } from "../errors";
import {
  createWorkRecordSchema,
  updateWorkRecordSchema,
  workRecordsRangeQuerySchema,
} from "../schemas/workRecords";

type WorkRecordRow = {
  id: string;
  title: string | null;
  started_at: number;
  ended_at: number;
  created_at: number;
  updated_at: number;
};

type WorkRecordLabelRow = {
  work_record_id: string;
  id: string;
  name: string;
  color: string;
};

/* 指定したラベル ID がすべて存在するか */
const labelsExist = async (db: D1Database, labelIds: string[]) => {
  if (labelIds.length === 0) return true;
  const { results } = await db
    .prepare(
      `SELECT id FROM labels WHERE id IN (${labelIds.map(() => "?").join(", ")})`,
    )
    .bind(...labelIds)
    .all<{ id: string }>();
  return results.length === labelIds.length;
};

/* 作業記録の行に紐付いたラベルを付け、日時を ISO 8601 にして返す形にする */
const toResponse = async (db: D1Database, row: WorkRecordRow) => {
  const { results: labels } = await db
    .prepare(
      "SELECT labels.id, labels.name, labels.color FROM work_record_labels JOIN labels ON labels.id = work_record_labels.label_id WHERE work_record_labels.work_record_id = ? ORDER BY labels.created_at",
    )
    .bind(row.id)
    .all<{ id: string; name: string; color: string }>();

  return {
    ...row,
    started_at: new Date(row.started_at).toISOString(),
    ended_at: new Date(row.ended_at).toISOString(),
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
    labels,
  };
};

const invalidTimeRange = (c: Context) =>
  errorResponse(c, 422, "INVALID_TIME_RANGE", "入力内容に誤りがあります", {
    ended_at: ["終了日時は開始日時より後にしてください"],
  });

const workRecordNotFound = (c: Context) =>
  errorResponse(c, 404, "WORK_RECORD_NOT_FOUND", "作業記録が見つかりません");

export const workRecordsRouters = new Hono<{
  Bindings: CloudflareBindings;
}>()
  /* 範囲と重なる作業記録の取得 */
  .get(
    "/",
    zValidator("query", workRecordsRangeQuerySchema, handleValidationResult),
    async (c) => {
      const { from, to } = c.req.valid("query");

      if (from >= to) {
        return errorResponse(
          c,
          422,
          "INVALID_TIME_RANGE",
          "入力内容に誤りがあります",
          { to: ["範囲の終わりは範囲の始まりより後にしてください"] },
        );
      }

      const [records, recordLabels] = await c.env.DB.batch([
        c.env.DB.prepare(
          "SELECT id, title, started_at, ended_at, created_at, updated_at FROM work_records WHERE started_at < ? AND ended_at > ? ORDER BY started_at DESC",
        ).bind(to, from),
        c.env.DB.prepare(
          "SELECT work_record_labels.work_record_id, labels.id, labels.name, labels.color FROM work_record_labels JOIN labels ON labels.id = work_record_labels.label_id JOIN work_records ON work_records.id = work_record_labels.work_record_id WHERE work_records.started_at < ? AND work_records.ended_at > ? ORDER BY labels.created_at",
        ).bind(to, from),
      ]);
      const workRecords = (records.results as WorkRecordRow[]).map((row) => ({
        ...row,
        started_at: new Date(row.started_at).toISOString(),
        ended_at: new Date(row.ended_at).toISOString(),
        created_at: new Date(row.created_at).toISOString(),
        updated_at: new Date(row.updated_at).toISOString(),
        labels: (recordLabels.results as WorkRecordLabelRow[])
          .filter((label) => label.work_record_id === row.id)
          .map(({ id, name, color }) => ({ id, name, color })),
      }));
      return c.json(workRecords, 200);
    },
  )

  /* 作業記録の追加 */
  .post(
    "/",
    zValidator("json", createWorkRecordSchema, handleValidationResult),
    async (c) => {
      const { title, started_at, ended_at, label_ids } = c.req.valid("json");

      if (started_at >= ended_at) {
        return errorResponse(
          c,
          422,
          "INVALID_TIME_RANGE",
          "入力内容に誤りがあります",
          { ended_at: ["終了日時は開始日時より後にしてください"] },
        );
      }

      if (!(await labelsExist(c.env.DB, label_ids))) {
        return errorResponse(
          c,
          422,
          "LABEL_NOT_FOUND",
          "入力内容に誤りがあります",
          { label_ids: ["存在しないラベルが含まれています"] },
        );
      }

      const id = crypto.randomUUID();
      const now = Date.now();

      await c.env.DB.batch([
        c.env.DB.prepare(
          "INSERT INTO work_records (id, title, started_at, ended_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        ).bind(id, title, started_at, ended_at, now, now),
        ...label_ids.map((labelId) =>
          c.env.DB.prepare(
            "INSERT INTO work_record_labels (work_record_id, label_id) VALUES (?, ?)",
          ).bind(id, labelId),
        ),
      ]);

      return c.json(
        await toResponse(c.env.DB, {
          id,
          title,
          started_at,
          ended_at,
          created_at: now,
          updated_at: now,
        }),
        201,
      );
    },
  )

  /* 作業記録の更新。省略した項目は変更しない */
  .patch(
    "/:id",
    zValidator("json", updateWorkRecordSchema, handleValidationResult),
    async (c) => {
      const id = c.req.param("id");
      const input = c.req.valid("json");

      const current = await c.env.DB.prepare(
        "SELECT id, title, started_at, ended_at, created_at, updated_at FROM work_records WHERE id = ?",
      )
        .bind(id)
        .first<WorkRecordRow>();
      if (!current) {
        return workRecordNotFound(c);
      }

      /* 片方だけ送られても、保存済みの値と合わせて前後を確かめる */
      const startedAt = input.started_at ?? current.started_at;
      const endedAt = input.ended_at ?? current.ended_at;
      if (startedAt >= endedAt) {
        return invalidTimeRange(c);
      }

      const { label_ids } = input;
      if (label_ids && !(await labelsExist(c.env.DB, label_ids))) {
        return errorResponse(
          c,
          422,
          "LABEL_NOT_FOUND",
          "入力内容に誤りがあります",
          { label_ids: ["存在しないラベルが含まれています"] },
        );
      }

      /*
       * 同時に来た別の PATCH の変更を消さないよう、送られた列だけを書き込む。
       * 前後の確認も、書き込む時点の値で WHERE の中でもう一度行う
       */
      const columns = (["title", "started_at", "ended_at"] as const).filter(
        (column) => input[column] !== undefined,
      );
      /*
       * 本体とラベルを 1 つのトランザクションで書き、途中で失敗したら全体を戻す。
       * どの文も同じ前後の確認を条件にし、確認に通らなければ本体もラベルも変えない。
       * ラベルの文は work_records を変えないため、本体の UPDATE を最後に置けば全文で結果が揃う
       */
      const validRange =
        "EXISTS (SELECT 1 FROM work_records WHERE id = ? AND COALESCE(?, started_at) < COALESCE(?, ended_at))";
      const rangeParams = [
        id,
        input.started_at ?? null,
        input.ended_at ?? null,
      ];
      const results = await c.env.DB.batch([
        ...(label_ids
          ? [
              c.env.DB.prepare(
                `DELETE FROM work_record_labels WHERE work_record_id = ? AND ${validRange}`,
              ).bind(id, ...rangeParams),
              ...label_ids.map((labelId) =>
                c.env.DB.prepare(
                  `INSERT INTO work_record_labels (work_record_id, label_id) SELECT ?, ? WHERE ${validRange}`,
                ).bind(id, labelId, ...rangeParams),
              ),
            ]
          : []),
        c.env.DB.prepare(
          `UPDATE work_records SET ${[...columns, "updated_at"].map((column) => `${column} = ?`).join(", ")} WHERE id = ? AND COALESCE(?, started_at) < COALESCE(?, ended_at)`,
        ).bind(
          ...columns.map((column) => input[column]),
          Date.now(),
          ...rangeParams,
        ),
      ]);
      const updateResult = results[results.length - 1];

      if (updateResult.meta.changes === 0) {
        const exists = await c.env.DB.prepare(
          "SELECT 1 FROM work_records WHERE id = ?",
        )
          .bind(id)
          .first();
        return exists ? invalidTimeRange(c) : workRecordNotFound(c);
      }

      const updated = await c.env.DB.prepare(
        "SELECT id, title, started_at, ended_at, created_at, updated_at FROM work_records WHERE id = ?",
      )
        .bind(id)
        .first<WorkRecordRow>();
      if (!updated) {
        return workRecordNotFound(c);
      }

      return c.json(await toResponse(c.env.DB, updated), 200);
    },
  )

  /* 作業記録の削除 */
  .delete("/:id", async (c) => {
    const id = c.req.param("id");

    const { meta } = await c.env.DB.prepare(
      "DELETE FROM work_records WHERE id = ?",
    )
      .bind(id)
      .run();

    if (meta.changes === 0) {
      return errorResponse(
        c,
        404,
        "WORK_RECORD_NOT_FOUND",
        "作業記録が見つかりません",
      );
    }

    return c.body(null, 204);
  });
