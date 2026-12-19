import app from "../src/index";
import { openAPIObjectConfig } from "../src/openapi";

/** ルートの定義から OpenAPI を作り、標準出力に書き出す。`pnpm openapi` で docs/server/openapi.json に保存する */
const document = app.getOpenAPI31Document(openAPIObjectConfig);

console.log(JSON.stringify(document, null, 2));
