import { Hono } from "hono";

import {
  createWorkRecord,
  deleteWorkRecord,
  listWorkRecords,
  updateWorkRecord,
} from "./handlers";
import type { AppEnv } from "../../factory";

export const workRecordsRouters = new Hono<AppEnv>()
  .get("/", listWorkRecords)
  .post("/", createWorkRecord)
  .patch("/:id", updateWorkRecord)
  .delete("/:id", deleteWorkRecord);
