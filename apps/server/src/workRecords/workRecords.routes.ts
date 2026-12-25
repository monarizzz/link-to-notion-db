import { createRoute } from "@hono/zod-openapi";
import { z } from "zod";

import { errorContent, unauthorizedResponses } from "../errors";
import { idParamSchema } from "../schemas";
import {
  createWorkRecordSchema,
  savedWorkRecordSchema,
  updateWorkRecordSchema,
  workRecordSchema,
  workRecordsRangeQuerySchema,
} from "./workRecords.schemas";

export const listWorkRecordsRoute = createRoute({
  method: "get",
  path: "/",
  summary: "範囲と重なる作業記録を、開始日時の新しい順に取得する",
  description:
    "`from`・`to` はエポックミリ秒。`started_at` が `to` より前で、`ended_at` が `from` より後の作業記録を返す。エラーは 400 → 422 の順に判定し、先に当たったものを返す",
  request: { query: workRecordsRangeQuerySchema },
  responses: {
    200: {
      description: "範囲と重なる作業記録",
      content: { "application/json": { schema: z.array(workRecordSchema) } },
    },
    400: errorContent(
      "`from`・`to` が無い・2 回以上指定した・0 以上の整数でない・大きすぎる",
      ["VALIDATION_ERROR"],
    ),
    422: errorContent("`from` が `to` 以降", ["INVALID_TIME_RANGE"]),
    ...unauthorizedResponses,
  },
});

export const createWorkRecordRoute = createRoute({
  method: "post",
  path: "/",
  summary: "作業記録を追加する",
  description:
    "200 で返った作業記録が送った内容と違えば、`PATCH /api/work-records/{id}` で直す。`label_id` のラベルが無ければラベルなしで追加し、`is_label_not_found` を `true` にする。エラーは 400 → 422 の順に判定し、先に当たったものを返す",
  request: {
    body: {
      content: { "application/json": { schema: createWorkRecordSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description:
        "同じ `id` の作業記録がすでにある（再送）。追加も上書きもせずにその作業記録",
      content: { "application/json": { schema: savedWorkRecordSchema } },
    },
    201: {
      description: "追加した作業記録",
      content: { "application/json": { schema: savedWorkRecordSchema } },
    },
    400: errorContent(
      "`id`・`started_at`・`ended_at` が無い・`id` が UUID の形式でない・日時の形式が不正・型が違う・余分なキーがある",
      ["VALIDATION_ERROR"],
    ),
    422: errorContent("`started_at` が `ended_at` 以降", [
      "INVALID_TIME_RANGE",
    ]),
    ...unauthorizedResponses,
  },
});

export const updateWorkRecordRoute = createRoute({
  method: "patch",
  path: "/{id}",
  summary: "作業記録を更新する。省略した項目は変更しない",
  description:
    "`label_id` のラベルが無ければラベルだけ今のまま残してほかの項目を更新し、`is_label_not_found` を `true` にする。エラーは 400 → 404 → 422 の順に判定し、先に当たったものを返す",
  request: {
    params: idParamSchema,
    body: {
      content: { "application/json": { schema: updateWorkRecordSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description: "更新した作業記録",
      content: { "application/json": { schema: savedWorkRecordSchema } },
    },
    400: errorContent("日時の形式が不正・型が違う・余分なキーがある", [
      "VALIDATION_ERROR",
    ]),
    404: errorContent("`id` の作業記録が無い", ["WORK_RECORD_NOT_FOUND"]),
    422: errorContent(
      "省略した項目を今の値で補ったとき、`started_at` が `ended_at` 以降",
      ["INVALID_TIME_RANGE"],
    ),
    ...unauthorizedResponses,
  },
});

export const deleteWorkRecordRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "作業記録を削除する",
  request: { params: idParamSchema },
  responses: {
    204: { description: "削除した" },
    404: errorContent("`id` の作業記録が無い", ["WORK_RECORD_NOT_FOUND"]),
    ...unauthorizedResponses,
  },
});
