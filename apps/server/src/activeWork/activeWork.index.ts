import { Hono } from "hono";

import {
  deleteActiveWork,
  finishActiveWork,
  listActiveWorks,
  startActiveWork,
} from "./activeWork.handlers";
import type { AppEnv } from "../factory";

const app = new Hono<AppEnv>()
  .get("/", listActiveWorks)
  .post("/", startActiveWork)
  .delete("/:id", deleteActiveWork)
  .post("/:id/finish", finishActiveWork);

export default app;
