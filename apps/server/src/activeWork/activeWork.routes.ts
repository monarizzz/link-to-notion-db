import { createRoute } from "@hono/zod-openapi";
import { z } from "zod";

import { errorContent, unauthorizedResponses } from "../errors";
import { idParamSchema } from "../schemas";
import { activeWorkSchema, startActiveWorkSchema } from "./activeWork.schemas";
import {
  createWorkRecordSchema,
  workRecordSchema,
} from "../workRecords/workRecords.schemas";

export const listActiveWorksRoute = createRoute({
  method: "get",
  path: "/",
  summary: "計測中の記録を、開始が新しい順にすべて取得する",
  responses: {
    200: {
      description: "計測中の記録の一覧。無ければ空の配列",
      content: { "application/json": { schema: z.array(activeWorkSchema) } },
    },
    ...unauthorizedResponses,
  },
});

export const startActiveWorkRoute = createRoute({
  method: "post",
  path: "/",
  summary: "計測を開始する",
  description:
    "開始時刻はサーバーの時刻にする。ボディは省略できる。計測中の記録があっても、新しく作る。エラーは 400 → 422 の順に判定し、先に当たったものを返す",
  request: {
    body: {
      content: { "application/json": { schema: startActiveWorkSchema } },
    },
  },
  responses: {
    201: {
      description: "作った計測中の記録",
      content: { "application/json": { schema: activeWorkSchema } },
    },
    400: errorContent("型が違う・余分なキーがある", ["VALIDATION_ERROR"]),
    422: errorContent("`label_id` のラベルが無い", ["LABEL_NOT_FOUND"]),
    ...unauthorizedResponses,
  },
});

export const deleteActiveWorkRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "計測中の記録を破棄する",
  request: { params: idParamSchema },
  responses: {
    204: { description: "破棄した" },
    404: errorContent(
      "`id` の計測中の記録が無い（ほかの画面で記録・破棄済みも含む）",
      ["ACTIVE_WORK_NOT_FOUND"],
    ),
    ...unauthorizedResponses,
  },
});

export const finishActiveWorkRoute = createRoute({
  method: "post",
  path: "/{id}/finish",
  summary: "計測を終了し、計測中の記録の id で作業記録を作る",
  description:
    "作業記録の作成と計測中の記録の片付けは、1 つのトランザクションで行う。エラーは 400 → 422 → 404 の順に判定し、先に当たったものを返す",
  request: {
    params: idParamSchema,
    body: {
      content: { "application/json": { schema: createWorkRecordSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description:
        "`id` の計測中の記録が無く、同じ `id` の作業記録がある（再送やほかの画面で記録済み）。作らずにその作業記録",
      content: { "application/json": { schema: workRecordSchema } },
    },
    201: {
      description: "作った作業記録",
      content: { "application/json": { schema: workRecordSchema } },
    },
    400: errorContent("`POST /api/work-records` と同じ", ["VALIDATION_ERROR"]),
    422: errorContent(
      "`started_at` が `ended_at` 以降なら `INVALID_TIME_RANGE`、`label_id` のラベルが無ければ `LABEL_NOT_FOUND`。この順に判定する",
      ["INVALID_TIME_RANGE", "LABEL_NOT_FOUND"],
    ),
    404: errorContent("`id` の計測中の記録も、同じ `id` の作業記録も無い", [
      "ACTIVE_WORK_NOT_FOUND",
    ]),
    ...unauthorizedResponses,
  },
});
