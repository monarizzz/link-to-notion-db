import type { Context } from "hono";

import type {
  deleteActiveWorkRoute,
  finishActiveWorkRoute,
  listActiveWorksRoute,
  startActiveWorkRoute,
} from "./activeWork.routes";
import { errorResponse, invalidTimeRange } from "../errors";
import type { AppRouteHandler } from "../factory";
import { EXISTING_LABEL_ID_SQL, isLabelNotFound } from "../labels/labels.db";
import {
  prepareInsertWorkRecord,
  toWorkRecordResponse,
  type WorkRecordRow,
} from "../workRecords/workRecords.db";

const activeWorkNotFound = (c: Context) =>
  errorResponse(c, 404, "ACTIVE_WORK_NOT_FOUND", "計測中の作業がありません");

type ActiveWorkRow = {
  id: string;
  started_at: number;
  label_id: string | null;
  label_name: string | null;
  label_color: string | null;
};

const SELECT_ACTIVE_WORK_SQL =
  "SELECT active_work.id, active_work.started_at, labels.id AS label_id, labels.name AS label_name, labels.color AS label_color FROM active_work LEFT JOIN labels ON labels.id = active_work.label_id";

const toActiveWorkJson = (row: ActiveWorkRow) => ({
  id: row.id,
  started_at: new Date(row.started_at).toISOString(),
  label:
    row.label_id !== null
      ? { id: row.label_id, name: row.label_name!, color: row.label_color! }
      : null,
});

/* 計測中の記録の一覧。開始が新しい順に返す */
export const listActiveWorks: AppRouteHandler<
  typeof listActiveWorksRoute
> = async (c) => {
  const { results } = await c.env.DB.prepare(
    `${SELECT_ACTIVE_WORK_SQL} ORDER BY active_work.started_at DESC`,
  ).all<ActiveWorkRow>();

  return c.json(results.map(toActiveWorkJson), 200);
};

/* 計測の開始。同じ id の計測中の記録があれば再送なので、作らずにその記録を返す。
   終了し忘れた計測が残っていても始められるよう、id の違う計測中の記録があっても新しく作る。
   label_id のラベルが無ければラベルなしで始め、is_label_not_found で知らせる */
export const startActiveWork: AppRouteHandler<
  typeof startActiveWorkRoute
> = async (c) => {
  const { id, started_at, label_id } = c.req.valid("json");

  /* 終了すると同じ id の作業記録ができる。遅れて届いた再送で終了した計測が戻らないよう、作業記録があれば作らない。
     間に終了・破棄されても結果がずれないよう、作成と取得を 1 つのトランザクションで行う */
  const [inserted, selected] = await c.env.DB.batch<ActiveWorkRow>([
    c.env.DB.prepare(
      `INSERT INTO active_work (id, label_id, started_at, created_at) SELECT ?, ${EXISTING_LABEL_ID_SQL}, ?, ? WHERE NOT EXISTS (SELECT 1 FROM work_records WHERE id = ?) ON CONFLICT (id) DO NOTHING`,
    ).bind(id, label_id, started_at, Date.now(), id),
    c.env.DB.prepare(`${SELECT_ACTIVE_WORK_SQL} WHERE active_work.id = ?`).bind(
      id,
    ),
  ]);

  const row = selected.results.at(0);
  if (!row) {
    return errorResponse(
      c,
      409,
      "ACTIVE_WORK_ALREADY_FINISHED",
      "この計測はすでに終了しています",
    );
  }

  const activeWork = toActiveWorkJson(row);
  return c.json(
    {
      ...activeWork,
      is_label_not_found: isLabelNotFound(label_id, activeWork.label),
    },
    inserted.meta.changes === 0 ? 200 : 201,
  );
};

/* 計測中の記録の破棄。無ければ 404 を返し、ほかの画面で先に記録・破棄されていたことを呼び出し側で伝えられるようにする */
export const deleteActiveWork: AppRouteHandler<
  typeof deleteActiveWorkRoute
> = async (c) => {
  const { meta } = await c.env.DB.prepare(
    "DELETE FROM active_work WHERE id = ?",
  )
    .bind(c.req.valid("param").id)
    .run();

  if (meta.changes === 0) {
    return activeWorkNotFound(c);
  }

  return c.body(null, 204);
};

/* 計測の終了。計測中の記録の id で作業記録を作り、計測中の記録の片付けと 1 つのトランザクションで行う。
   label_id のラベルが無ければラベルなしで作り、is_label_not_found で知らせる */
export const finishActiveWork: AppRouteHandler<
  typeof finishActiveWorkRoute
> = async (c) => {
  const { id } = c.req.valid("param");
  const { title, started_at, ended_at, label_id } = c.req.valid("json");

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

  /* 作成は計測中の記録があるときだけにし、同じ batch の最後で片付ける。計測中でなければ何も変わらない */
  const results = await c.env.DB.batch([
    prepareInsertWorkRecord(c.env.DB, row, { activeWorkId: id }),
    c.env.DB.prepare("DELETE FROM active_work WHERE id = ?").bind(id),
  ]);
  if (results[results.length - 1].meta.changes === 0) {
    /* 再送やほかの画面で、この計測をすでに記録していれば、作らずにその記録を返す */
    const recorded = await c.env.DB.prepare(
      "SELECT id, title, label_id, started_at, ended_at, created_at, updated_at FROM work_records WHERE id = ?",
    )
      .bind(id)
      .first<WorkRecordRow>();
    if (recorded) {
      const record = await toWorkRecordResponse(c.env.DB, recorded);
      return c.json(
        {
          ...record,
          is_label_not_found: isLabelNotFound(label_id, record.label),
        },
        200,
      );
    }

    return activeWorkNotFound(c);
  }

  const record = await toWorkRecordResponse(c.env.DB, row);
  return c.json(
    { ...record, is_label_not_found: isLabelNotFound(label_id, record.label) },
    201,
  );
};
