import { z } from "zod";

export const startActiveWorkSchema = z.strictObject(
  {
    label_id: z
      .string({ error: "ラベル ID は文字列で指定してください" })
      .nullable()
      .optional()
      .transform((value) => value || null),
  },
  {
    error: (issue) =>
      issue.code === "unrecognized_keys"
        ? "この項目は指定できません"
        : "リクエストボディはオブジェクトで指定してください",
  },
);

export type StartActiveWorkInput = z.infer<typeof startActiveWorkSchema>;
