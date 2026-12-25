import type { Context } from "hono";

import {
  prepareInsertWorkRecord,
  toWorkRecordJson,
  toWorkRecordResponse,
  type WorkRecordRow,
} from "./workRecords.db";
import type {
  createWorkRecordRoute,
  deleteWorkRecordRoute,
  listWorkRecordsRoute,
  updateWorkRecordRoute,
} from "./workRecords.routes";
import { errorResponse, invalidTimeRange } from "../errors";
import type { AppRouteHandler } from "../factory";
import { EXISTING_LABEL_ID_SQL, isLabelNotFound } from "../labels/labels.db";

const workRecordNotFound = (c: Context) =>
  errorResponse(c, 404, "WORK_RECORD_NOT_FOUND", "作業記録が見つかりません");

/* 範囲と重なる作業記録の取得 */
export const listWorkRecords: AppRouteHandler<
  typeof listWorkRecordsRoute
> = async (c) => {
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
};

/* 作業記録の追加。同じ id の作業記録があれば再送なので、作らずにその記録を返す。label_id のラベルが無ければラベルなしで作り、is_label_not_found で知らせる */
export const createWorkRecord: AppRouteHandler<
  typeof createWorkRecordRoute
> = async (c) => {
  const { id, title, started_at, ended_at, label_id } = c.req.valid("json");

  if (started_at >= ended_at) {
    return invalidTimeRange(c);
  }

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
  /* 間に削除されても必ず読めるよう、作成と取得を 1 つのトランザクションで行う */
  const [inserted, selected] = await c.env.DB.batch<WorkRecordRow>([
    prepareInsertWorkRecord(c.env.DB, row, { isExistingKept: true }),
    c.env.DB.prepare(
      "SELECT id, title, label_id, started_at, ended_at, created_at, updated_at FROM work_records WHERE id = ?",
    ).bind(id),
  ]);

  const record = await toWorkRecordResponse(c.env.DB, selected.results[0]);
  return c.json(
    { ...record, is_label_not_found: isLabelNotFound(label_id, record.label) },
    inserted.meta.changes === 0 ? 200 : 201,
  );
};

/* 作業記録の更新。省略した項目は変更しない。label_id のラベルが無ければラベルだけ今のまま残し、is_label_not_found で知らせる */
export const updateWorkRecord: AppRouteHandler<
  typeof updateWorkRecordRoute
> = async (c) => {
  const { id } = c.req.valid("param");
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

  /* 更新する項目のフィールドを格納 */
  const columns = (
    ["title", "label_id", "started_at", "ended_at"] as const
  ).filter((column) => input[column] !== undefined);
  const assignments = columns.map((column) =>
    /* ラベルを外す（null）ときは引かずにそのまま入れる */
    column === "label_id" && input.label_id !== null
      ? `label_id = COALESCE(${EXISTING_LABEL_ID_SQL}, label_id)`
      : `${column} = ?`,
  );

  const updated = await c.env.DB.prepare(
    `UPDATE work_records SET ${[...assignments, "updated_at = ?"].join(", ")} WHERE id = ? RETURNING id, title, label_id, started_at, ended_at, created_at, updated_at`,
  )
    .bind(...columns.map((column) => input[column]), Date.now(), id)
    .first<WorkRecordRow>();
  if (!updated) {
    return workRecordNotFound(c);
  }

  const record = await toWorkRecordResponse(c.env.DB, updated);
  return c.json(
    {
      ...record,
      is_label_not_found: isLabelNotFound(input.label_id, record.label),
    },
    200,
  );
};

/* 作業記録の削除 */
export const deleteWorkRecord: AppRouteHandler<
  typeof deleteWorkRecordRoute
> = async (c) => {
  const { meta } = await c.env.DB.prepare(
    "DELETE FROM work_records WHERE id = ?",
  )
    .bind(c.req.valid("param").id)
    .run();

  if (meta.changes === 0) {
    return workRecordNotFound(c);
  }

  return c.body(null, 204);
};
