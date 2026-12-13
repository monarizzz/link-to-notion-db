import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";

import { isAllLabelsFound } from "../db/labels";
import {
  prepareInsertWorkRecord,
  toWorkRecordResponse,
} from "../db/workRecords";
import {
  errorResponse,
  handleValidationResult,
  invalidTimeRange,
  labelNotFound,
} from "../errors";
import { startActiveWorkSchema } from "../schemas/activeWork";
import { createWorkRecordSchema } from "../schemas/workRecords";

/** 計測中の記録は 1 件だけなので、id は常にこの値 */
const ACTIVE_WORK_ID = 1;

export const activeWorkRouters = new Hono<{
  Bindings: CloudflareBindings;
}>()
  /* 計測中の記録の取得。計測中でなければ null を返す */
  .get("/", async (c) => {
    const row = await c.env.DB.prepare(
      "SELECT active_work.started_at, labels.id AS label_id, labels.name AS label_name, labels.color AS label_color FROM active_work LEFT JOIN labels ON labels.id = active_work.label_id WHERE active_work.id = ?",
    )
      .bind(ACTIVE_WORK_ID)
      .first<{
        started_at: number;
        label_id: string | null;
        label_name: string | null;
        label_color: string | null;
      }>();
    if (!row) {
      return c.json(null, 200);
    }

    return c.json(
      {
        started_at: new Date(row.started_at).toISOString(),
        label:
          row.label_id !== null
            ? {
                id: row.label_id,
                name: row.label_name!,
                color: row.label_color!,
              }
            : null,
      },
      200,
    );
  })

  /* 計測の開始。開始時刻はサーバーの時刻にする */
  .post(
    "/",
    /* ボディは任意なので、JSON 以外のボディを zValidator が空として扱うとラベル無しで開始してしまう。ボディがあるときは JSON に限る */
    async (c, next) => {
      const isJson = /^application\/([a-z-.]+\+)?json(\s*;.*)?$/i.test(
        c.req.header("Content-Type") ?? "",
      );
      if (!isJson && (await c.req.text()) !== "") {
        return errorResponse(
          c,
          400,
          "VALIDATION_ERROR",
          "リクエストボディは JSON で指定してください",
        );
      }
      await next();
    },
    zValidator("json", startActiveWorkSchema, handleValidationResult),
    async (c) => {
      const { label_id } = c.req.valid("json");

      if (label_id && !(await isAllLabelsFound(c.env.DB, [label_id]))) {
        return errorResponse(
          c,
          422,
          "LABEL_NOT_FOUND",
          "入力内容に誤りがあります",
          { label_id: ["存在しないラベルです"] },
        );
      }

      const now = Date.now();

      /* 計測中の記録があれば何もしない。確認と作成を 1 文にして、同時に開始されても 1 件だけ作る */
      const { meta } = await c.env.DB.prepare(
        "INSERT INTO active_work (id, label_id, started_at, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING",
      )
        .bind(ACTIVE_WORK_ID, label_id, now, now)
        .run();
      if (meta.changes === 0) {
        return errorResponse(
          c,
          409,
          "ACTIVE_WORK_CONFLICT",
          "すでに計測中の作業があります",
        );
      }

      const label = label_id
        ? await c.env.DB.prepare(
            "SELECT id, name, color FROM labels WHERE id = ?",
          )
            .bind(label_id)
            .first<{ id: string; name: string; color: string }>()
        : null;

      return c.json({ started_at: new Date(now).toISOString(), label }, 201);
    },
  )

  /* 計測中の記録の片付け。計測中でなくても片付いた状態なので 204 を返す */
  .delete("/", async (c) => {
    await c.env.DB.prepare("DELETE FROM active_work WHERE id = ?")
      .bind(ACTIVE_WORK_ID)
      .run();

    return c.body(null, 204);
  })

  /* 計測の終了。作業記録の作成と計測中の記録の片付けを 1 つのトランザクションで行う */
  .post(
    "/finish",
    zValidator("json", createWorkRecordSchema, handleValidationResult),
    async (c) => {
      const { title, started_at, ended_at, label_ids } = c.req.valid("json");

      if (started_at >= ended_at) {
        return invalidTimeRange(c);
      }

      if (!(await isAllLabelsFound(c.env.DB, label_ids))) {
        return labelNotFound(c);
      }

      const now = Date.now();
      const row = {
        id: crypto.randomUUID(),
        title,
        started_at,
        ended_at,
        created_at: now,
        updated_at: now,
      };

      /* 作成は計測中の記録があるときだけにし、同じ batch の最後で片付ける。計測中でなければ何も変わらない */
      const results = await c.env.DB.batch([
        ...prepareInsertWorkRecord(c.env.DB, row, label_ids, {
          isOnlyWhileActiveWork: true,
        }),
        c.env.DB.prepare("DELETE FROM active_work WHERE id = ?").bind(
          ACTIVE_WORK_ID,
        ),
      ]);
      if (results[results.length - 1].meta.changes === 0) {
        return errorResponse(
          c,
          404,
          "ACTIVE_WORK_NOT_FOUND",
          "計測中の作業がありません",
        );
      }

      return c.json(await toWorkRecordResponse(c.env.DB, row), 201);
    },
  );
