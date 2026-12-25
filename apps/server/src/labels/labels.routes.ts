import { createRoute } from "@hono/zod-openapi";
import { z } from "zod";

import { errorContent, unauthorizedResponses } from "../errors";
import {
  createLabelSchema,
  createdLabelSchema,
  labelIdParamSchema,
  labelSchema,
} from "./labels.schemas";

export const listLabelsRoute = createRoute({
  method: "get",
  path: "/",
  summary: "ラベルを作成順にすべて取得する",
  responses: {
    200: {
      description: "ラベルの一覧",
      content: { "application/json": { schema: z.array(labelSchema) } },
    },
    ...unauthorizedResponses,
  },
});

export const createLabelRoute = createRoute({
  method: "post",
  path: "/",
  summary: "ラベルを追加する",
  description:
    "同じ `id` かを先に見て、次に `name` の重複を見る。エラーは 400 → 409 の順に判定し、先に当たったものを返す",
  request: {
    body: {
      content: { "application/json": { schema: createLabelSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description:
        "同じ `id` のラベルがすでにある（再送）。追加も上書きもせずにそのラベル",
      content: { "application/json": { schema: createdLabelSchema } },
    },
    201: {
      description: "追加したラベル",
      content: { "application/json": { schema: createdLabelSchema } },
    },
    400: errorContent(
      "`id`・`name` が無い・`id` が UUID の形式でない・`name` が空白だけ・`color` が `#rrggbb` 形式でない・型が違う・余分なキーがある",
      ["VALIDATION_ERROR"],
    ),
    409: errorContent("`id` は違うが、同じ `name` のラベルがすでにある", [
      "LABEL_NAME_CONFLICT",
    ]),
    ...unauthorizedResponses,
  },
});

export const deleteLabelRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "ラベルを削除する",
  description:
    "付いていた作業記録と計測中の記録からは外れる。エラーは 400 → 404 の順に判定し、先に当たったものを返す",
  request: { params: labelIdParamSchema },
  responses: {
    204: { description: "削除した" },
    400: errorContent("`id` が UUID の形式でない", ["VALIDATION_ERROR"]),
    404: errorContent("`id` のラベルが無い", ["LABEL_NOT_FOUND"]),
    ...unauthorizedResponses,
  },
});
