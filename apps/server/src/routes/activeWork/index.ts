import { Hono } from "hono";

import {
  deleteActiveWork,
  finishActiveWork,
  listActiveWorks,
  startActiveWork,
} from "./handlers";
import type { AppEnv } from "../../factory";

export const activeWorkRouters = new Hono<AppEnv>()
  .get("/", listActiveWorks)
  .post("/", startActiveWork)
  .delete("/:id", deleteActiveWork)
  .post("/:id/finish", finishActiveWork);
