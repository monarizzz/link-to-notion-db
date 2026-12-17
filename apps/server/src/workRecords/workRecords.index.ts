import { Hono } from "hono";

import {
  createWorkRecord,
  deleteWorkRecord,
  listWorkRecords,
  updateWorkRecord,
} from "./workRecords.handlers";
import type { AppEnv } from "../factory";

const app = new Hono<AppEnv>()
  .get("/", listWorkRecords)
  .post("/", createWorkRecord)
  .patch("/:id", updateWorkRecord)
  .delete("/:id", deleteWorkRecord);

export default app;
