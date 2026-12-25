import { createRoute } from "@hono/zod-openapi";
import { z } from "zod";

import { errorContent, unauthorizedResponses } from "../errors";
import { idParamSchema } from "../schemas";
import {
  activeWorkSchema,
  startActiveWorkSchema,
  startedActiveWorkSchema,
} from "./activeWork.schemas";
import {
  savedWorkRecordSchema,
  workRecordContentSchema,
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
    "`started_at` は開始を押した時刻。`id` の違う計測中の記録があっても、新しく作る。`label_id` のラベルが無ければラベルなしで作り、`is_label_not_found` を `true` にする。エラーは 400 → 409 の順に判定し、先に当たったものを返す",
  request: {
    body: {
      content: { "application/json": { schema: startActiveWorkSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description:
        "同じ `id` の計測中の記録がすでにある（再送）。作りも上書きもせずにその記録",
      content: { "application/json": { schema: startedActiveWorkSchema } },
    },
    201: {
      description: "作った計測中の記録",
      content: { "application/json": { schema: startedActiveWorkSchema } },
    },
    400: errorContent(
      "`id`・`started_at` が無い・`id` が UUID の形式でない・日時の形式が不正・型が違う・余分なキーがある",
      ["VALIDATION_ERROR"],
    ),
    409: errorContent("同じ `id` の作業記録がある（その計測は終了している）", [
      "ACTIVE_WORK_ALREADY_FINISHED",
    ]),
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
    "作業記録の作成と計測中の記録の片付けは、1 つのトランザクションで行う。`label_id` のラベルが無ければラベルなしで作り、`is_label_not_found` を `true` にする。エラーは 400 → 422 → 404 の順に判定し、先に当たったものを返す",
  request: {
    params: idParamSchema,
    body: {
      content: { "application/json": { schema: workRecordContentSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description:
        "`id` の計測中の記録が無く、同じ `id` の作業記録がある（再送やほかの画面で記録済み）。作らずにその作業記録",
      content: { "application/json": { schema: savedWorkRecordSchema } },
    },
    201: {
      description: "作った作業記録",
      content: { "application/json": { schema: savedWorkRecordSchema } },
    },
    400: errorContent(
      "`started_at`・`ended_at` が無い・日時の形式が不正・型が違う・余分なキーがある",
      ["VALIDATION_ERROR"],
    ),
    422: errorContent("`started_at` が `ended_at` 以降", [
      "INVALID_TIME_RANGE",
    ]),
    404: errorContent("`id` の計測中の記録も、同じ `id` の作業記録も無い", [
      "ACTIVE_WORK_NOT_FOUND",
    ]),
    ...unauthorizedResponses,
  },
});
