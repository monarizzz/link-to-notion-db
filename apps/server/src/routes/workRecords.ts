import { zValidator } from "@hono/zod-validator";
import { type Context, Hono } from "hono";

import { isLabelFound } from "../db/labels";
import {
  prepareInsertWorkRecord,
  toWorkRecordJson,
  toWorkRecordResponse,
  type WorkRecordRow,
} from "../db/workRecords";
import {
  errorResponse,
  handleValidationResult,
  invalidTimeRange,
  labelNotFound,
} from "../errors";
import {
  createWorkRecordSchema,
  updateWorkRecordSchema,
  workRecordsRangeQuerySchema,
} from "../schemas/workRecords";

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

      const { results } = await c.env.DB.prepare(
        "SELECT work_records.id, work_records.title, work_records.label_id, work_records.started_at, work_records.ended_at, work_records.created_at, work_records.updated_at, labels.name AS label_name, labels.color AS label_color FROM work_records LEFT JOIN labels ON labels.id = work_records.label_id WHERE work_records.started_at < ? AND work_records.ended_at > ? ORDER BY work_records.started_at DESC",
      )
        .bind(to, from)
        .all<
          WorkRecordRow & {
            label_name: string | null;
            label_color: string | null;
          }
        >();

      return c.json(
        results.map(({ label_name, label_color, ...row }) =>
          toWorkRecordJson(
            row,
            row.label_id !== null
              ? { id: row.label_id, name: label_name!, color: label_color! }
              : null,
          ),
        ),
        200,
      );
    },
  )

  /* 作業記録の追加 */
  .post(
    "/",
    zValidator("json", createWorkRecordSchema, handleValidationResult),
    async (c) => {
      const { title, started_at, ended_at, label_id } = c.req.valid("json");

      if (started_at >= ended_at) {
        return invalidTimeRange(c);
      }

      if (label_id && !(await isLabelFound(c.env.DB, label_id))) {
        return labelNotFound(c);
      }

      const id = crypto.randomUUID();
      const now = Date.now();

      const row = {
        id,
        title,
        label_id,
        started_at,
        ended_at,
        created_at: now,
        updated_at: now,
      };
      await prepareInsertWorkRecord(c.env.DB, row).run();

      return c.json(await toWorkRecordResponse(c.env.DB, row), 201);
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
        "SELECT id, title, label_id, started_at, ended_at, created_at, updated_at FROM work_records WHERE id = ?",
      )
        .bind(id)
        .first<WorkRecordRow>();
      if (!current) {
        return workRecordNotFound(c);
      }

      /* 開始日時 < 終了日時か */
      const startedAt = input.started_at ?? current.started_at;
      const endedAt = input.ended_at ?? current.ended_at;
      if (startedAt >= endedAt) {
        return invalidTimeRange(c);
      }

      /* ラベルは既存か */
      const { label_id } = input;
      if (label_id && !(await isLabelFound(c.env.DB, label_id))) {
        return labelNotFound(c);
      }

      /* 更新する項目のフィールドを格納 */
      const columns = (
        ["title", "label_id", "started_at", "ended_at"] as const
      ).filter((column) => input[column] !== undefined);

      const updated = await c.env.DB.prepare(
        `UPDATE work_records SET ${[...columns, "updated_at"].map((column) => `${column} = ?`).join(", ")} WHERE id = ? RETURNING id, title, label_id, started_at, ended_at, created_at, updated_at`,
      )
        .bind(...columns.map((column) => input[column]), Date.now(), id)
        .first<WorkRecordRow>();
      if (!updated) {
        return workRecordNotFound(c);
      }

      return c.json(await toWorkRecordResponse(c.env.DB, updated), 200);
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
      return workRecordNotFound(c);
    }

    return c.body(null, 204);
  });
