import { Hono } from "hono";

import { handleError } from "./errors";
import { accessJwt } from "./middleware/access";
import { activeWorkRouters } from "./routes/activeWork";
import { labelsRouters } from "./routes/labels";
import { workRecordsRouters } from "./routes/workRecords";

const app = new Hono<{ Bindings: CloudflareBindings }>()
  .basePath("/api")
  .use(accessJwt)
  .route("/work-records", workRecordsRouters)
  .route("/labels", labelsRouters)
  .route("/active-work", activeWorkRouters)
  .onError(handleError);

/** Hono RPC */
export type AppType = typeof app;

export default app;
