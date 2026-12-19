import app from "../src/index";

/** ルートの定義から OpenAPI を作り、標準出力に書き出す。`pnpm openapi` で docs/server/openapi.json に保存する */
const document = app.getOpenAPI31Document({
  openapi: "3.1.0",
  info: { title: "work.monelog.me API", version: "1.0.0" },
});

console.log(JSON.stringify(document, null, 2));
