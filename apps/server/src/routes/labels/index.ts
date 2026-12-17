import { Hono } from "hono";

import { createLabel, deleteLabel, listLabels } from "./handlers";
import type { AppEnv } from "../../factory";

export const labelsRouters = new Hono<AppEnv>()
  .get("/", listLabels)
  .post("/", createLabel)
  .delete("/:id", deleteLabel);
