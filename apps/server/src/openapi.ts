import type { OpenAPIHono } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { createMiddleware } from "hono/factory";

import type { AppEnv } from "./factory";

/** OpenAPI の document の情報。/api/openapi.json と scripts/openapi.ts（docs/server/openapi.json）で同じものを使う */
export const openAPIObjectConfig = {
  openapi: "3.1.0",
  info: { title: "work.monelog.me API", version: "1.0.0" },
};

/** 画面の JS を読み込む CDN。読み込むものが勝手に変わらないよう、バージョンを固定する */
const SCALAR_CDN = "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.88.2";

/** IS_API_DOC_ENABLED が無い環境（本番）では、ドキュメントを出さず 404 を返す */
const requireApiDocEnabled = createMiddleware<AppEnv>(async (c, next) => {
  if (c.env.IS_API_DOC_ENABLED !== "true") return c.notFound();
  await next();
});

/**
 * /api/openapi.json に OpenAPI を、/api/doc にその画面を出す。
 * Hono RPC の型に載せないよう、ルートの定義とはつなげずに登録する
 */
export const registerApiDoc = (api: OpenAPIHono<AppEnv>) => {
  api.use("/openapi.json", requireApiDocEnabled);
  api.use("/doc", requireApiDocEnabled);
  api.doc31("/openapi.json", openAPIObjectConfig);
  api.get("/doc", Scalar({ url: "/api/openapi.json", cdn: SCALAR_CDN }));
};
