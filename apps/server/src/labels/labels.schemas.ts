import { z } from "zod";

/** id はクライアントが作る。再送でも同じ id を送れば、1 回目と同じ結果になる */
export const createLabelSchema = z.strictObject(
  {
    id: z.uuid({
      error: (issue) =>
        issue.input === undefined
          ? "ID は必須です"
          : "ID は UUID で指定してください",
    }),
    name: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? "ラベル名は必須です"
            : "ラベル名は文字列で指定してください",
      })
      .trim()
      .min(1, { error: "ラベル名を入力してください" }),
    /** 省略したときは API が決める */
    color: z
      .string({ error: "色は文字列で指定してください" })
      .regex(/^#[0-9a-fA-F]{6}$/, {
        error: "色は #rrggbb 形式で指定してください",
      })
      .transform((value) => value.toLowerCase())
      .optional(),
  },
  {
    error: (issue) =>
      issue.code === "unrecognized_keys"
        ? "この項目は指定できません"
        : "リクエストボディはオブジェクトで指定してください",
  },
);

export type CreateLabelInput = z.infer<typeof createLabelSchema>;

export const labelIdParamSchema = z.object({
  id: z.uuid({ error: "ラベル ID の形式が正しくありません" }),
});

export const labelSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** #rrggbb 形式の小文字 */
  color: z.string(),
});

/** 計測・作業記録の作成・更新のレスポンスに付ける。label_id を指定したのに、そのラベルが無くて付けられなかったら true */
export const isLabelNotFoundSchema = z.boolean();

export const createdLabelSchema = labelSchema.extend({
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
});
