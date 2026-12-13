import { z } from "zod";

import { labelIds } from "./workRecords";

export const startActiveWorkSchema = z.strictObject(
  { label_ids: labelIds.optional().transform((value) => value ?? []) },
  {
    error: (issue) =>
      issue.code === "unrecognized_keys"
        ? "この項目は指定できません"
        : "リクエストボディはオブジェクトで指定してください",
  },
);

export type StartActiveWorkInput = z.infer<typeof startActiveWorkSchema>;
