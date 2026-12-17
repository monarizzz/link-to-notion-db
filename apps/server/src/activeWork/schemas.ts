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

/** id の形式は確かめない。形式の違う id も、存在しない id と同じく扱う */
export const activeWorkIdParamSchema = z.object({ id: z.string() });
