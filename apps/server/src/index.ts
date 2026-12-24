import { OpenAPIHono } from "@hono/zod-openapi";

import activeWork from "./activeWork/activeWork.index";
import { handleError } from "./errors";
import labels from "./labels/labels.index";
import { accessJwt } from "./middleware/access";
import { registerApiDoc } from "./openapi";
import workRecords from "./workRecords/workRecords.index";

/* use・onError は戻り値が Hono の型になり getOpenAPI31Document が消えるので、つなげずに呼ぶ */
const api = new OpenAPIHono<{ Bindings: CloudflareBindings }>().basePath(
  "/api",
);
api.use(accessJwt);
api.onError(handleError);
registerApiDoc(api);
/* Web 用のログインの入口。ログインは Access が行い、通過後に Web の画面へ戻す。画面の移動で開くため、Hono RPC の型に載せない */
api.get("/login", (c) => c.redirect("/"));

const app = api
  .route("/work-records", workRecords)
  .route("/labels", labels)
  .route("/active-work", activeWork);

/** Hono RPC */
export type AppType = typeof app;

export default app;
