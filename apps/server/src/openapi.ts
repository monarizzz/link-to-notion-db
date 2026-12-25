import type { OpenAPIHono } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { createMiddleware } from "hono/factory";

import type { AppEnv } from "./factory";

/** OpenAPI の document の情報。/api/openapi.json と scripts/openapi.ts（docs/server/openapi.json）で同じものを使う */
export const openAPIObjectConfig = {
  openapi: "3.1.0",
  info: {
    title: "work.monelog.me API",
    version: "1.0.0",
    description: `## 日時

- リクエストの日時は ISO 8601 形式で指定する
- タイムゾーンが無い日時（例: \`2026-10-26T10:00:00\`）は日本時間（\`+09:00\`）として扱う
- レスポンスの日時は UTC の ISO 8601 形式（例: \`2026-10-26T01:00:00.000Z\`）で返す

## 再送

ボディで \`id\` を受け取る作成系 API は、同じリクエストが 2 回届いても 1 件しか作らない。

- \`id\`（UUID）はクライアントが作り、再送でも同じ \`id\` を送る
- 同じ \`id\` がすでにあれば、作らずにその記録を 200 で返す。内容が違っていても上書きしない
- 記録を削除したあとに再送が届くと、作り直す

## JSON で返らないエラー

次の 2 つは Hono（\`@hono/zod-openapi\`・\`zValidator\`）の標準の挙動に任せていて、\`error\` の形ではなくテキストで返す。

- ボディがあり、\`Content-Type\` が JSON でない・無い: \`Unsupported Media Type\` を 415 で返す
- JSON として読めない: \`Malformed JSON in request body\` を 400 で返す`,
  },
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
