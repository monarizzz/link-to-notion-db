import { Hono } from "hono";

import { createLabel, deleteLabel, listLabels } from "./labels.handlers";
import type { AppEnv } from "../factory";

const app = new Hono<AppEnv>()
  .get("/", listLabels)
  .post("/", createLabel)
  .delete("/:id", deleteLabel);

export default app;
