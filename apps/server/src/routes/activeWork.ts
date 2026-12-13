import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";

import { isAllLabelsFound } from "../db/labels";
import { errorResponse, handleValidationResult } from "../errors";
import { startActiveWorkSchema } from "../schemas/activeWork";

/** 計測中の記録は 1 件だけなので、id は常にこの値 */
const ACTIVE_WORK_ID = 1;

export const activeWorkRouters = new Hono<{
  Bindings: CloudflareBindings;
}>()
  /* 計測の開始。開始時刻はサーバーの時刻にする */
  .post(
    "/",
    zValidator("json", startActiveWorkSchema, handleValidationResult),
    async (c) => {
      const { label_ids } = c.req.valid("json");

      const current = await c.env.DB.prepare(
        "SELECT id FROM active_work WHERE id = ?",
      )
        .bind(ACTIVE_WORK_ID)
        .first();
      if (current) {
        return errorResponse(
          c,
          409,
          "ACTIVE_WORK_CONFLICT",
          "すでに計測中の作業があります",
        );
      }

      if (!(await isAllLabelsFound(c.env.DB, label_ids))) {
        return errorResponse(
          c,
          422,
          "LABEL_NOT_FOUND",
          "入力内容に誤りがあります",
          { label_ids: ["存在しないラベルが含まれています"] },
        );
      }

      const now = Date.now();

      /* batch は 1 つのトランザクションなので、同時に開始されて INSERT が主キーで失敗したら、ラベルの紐付けも残らない */
      const results = await c.env.DB.batch([
        c.env.DB.prepare(
          "INSERT INTO active_work (id, started_at, created_at) VALUES (?, ?, ?)",
        ).bind(ACTIVE_WORK_ID, now, now),
        ...(label_ids.length > 0
          ? [
              c.env.DB.prepare(
                `UPDATE labels SET active_work_id = ? WHERE id IN (${label_ids.map(() => "?").join(", ")}) RETURNING id, name, color, created_at`,
              ).bind(ACTIVE_WORK_ID, ...label_ids),
            ]
          : []),
      ]);
      const labels = (
        (results[1]?.results ?? []) as {
          id: string;
          name: string;
          color: string;
          created_at: number;
        }[]
      )
        .sort((a, b) => a.created_at - b.created_at)
        .map(({ id, name, color }) => ({ id, name, color }));

      return c.json({ started_at: new Date(now).toISOString(), labels }, 201);
    },
  );
