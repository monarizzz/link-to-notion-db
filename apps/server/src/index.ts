import { Hono } from "hono";

import activeWork from "./activeWork";
import { handleError } from "./errors";
import labels from "./labels";
import { accessJwt } from "./middleware/access";
import workRecords from "./workRecords";

const app = new Hono<{ Bindings: CloudflareBindings }>()
  .basePath("/api")
  .use(accessJwt)
  .route("/work-records", workRecords)
  .route("/labels", labels)
  .route("/active-work", activeWork)
  .onError(handleError);

/** Hono RPC */
export type AppType = typeof app;

export default app;
