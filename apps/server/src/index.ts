import { OpenAPIHono } from "@hono/zod-openapi";

import activeWork from "./activeWork/activeWork.index";
import { handleError } from "./errors";
import labels from "./labels/labels.index";
import { accessJwt } from "./middleware/access";
import workRecords from "./workRecords/workRecords.index";

/* use・onError は戻り値が Hono の型になり getOpenAPI31Document が消えるので、つなげずに呼ぶ */
const app = new OpenAPIHono<{ Bindings: CloudflareBindings }>().basePath(
  "/api",
);
app.use(accessJwt);
app.onError(handleError);

const routes = app
  .route("/work-records", workRecords)
  .route("/labels", labels)
  .route("/active-work", activeWork);

/** Hono RPC */
export type AppType = typeof routes;

export default app;
