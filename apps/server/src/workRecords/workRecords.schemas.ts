import { z } from "zod";

import { isLabelNotFoundSchema, labelSchema } from "../labels/labels.schemas";

/** タイムゾーンの無い日時は日本時間として扱う */
export const dateTime = (fieldName: string) =>
  z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? `${fieldName}は必須です`
          : `${fieldName}は文字列で指定してください`,
    })
    .pipe(
      z.iso.datetime({
        offset: true,
        local: true,
        error: `${fieldName}は ISO 8601 形式の日時で指定してください`,
      }),
    )
    .transform((value) =>
      new Date(
        /(Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}+09:00`,
      ).getTime(),
    );

const title = z
  .string({ error: "タイトルは文字列で指定してください" })
  .nullable()
  .transform((value) => value || null);

const labelId = z
  .string({ error: "ラベル ID は文字列で指定してください" })
  .nullable()
  .transform((value) => value || null);

const bodyError = (issue: { code: string }) =>
  issue.code === "unrecognized_keys"
    ? "この項目は指定できません"
    : "リクエストボディはオブジェクトで指定してください";

/** 作業記録の中身。計測の終了では、id を計測中の記録から取るのでこれだけを受け取る */
export const workRecordContentSchema = z.strictObject(
  {
    title: title.optional().transform((value) => value ?? null),
    started_at: dateTime("開始日時"),
    ended_at: dateTime("終了日時"),
    label_id: labelId.optional().transform((value) => value ?? null),
  },
  { error: bodyError },
);

/** id はクライアントが作る。再送でも同じ id を送れば、作業記録は 1 件しかできない */
export const createWorkRecordSchema = workRecordContentSchema.extend({
  id: z.uuid({
    error: (issue) =>
      issue.input === undefined
        ? "ID は必須です"
        : "ID は UUID で指定してください",
  }),
});

/** 省略した項目は変更しない。title と label_id は null・空文字で空にする */
export const updateWorkRecordSchema = z.strictObject(
  {
    title: title.optional(),
    started_at: dateTime("開始日時").optional(),
    ended_at: dateTime("終了日時").optional(),
    label_id: labelId.optional(),
  },
  { error: bodyError },
);

/** 範囲の端（エポックミリ秒）を数値にする */
const epochMillis = (fieldName: string) =>
  z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? `${fieldName}は必須です`
          : `${fieldName}は1つだけ指定してください`,
    })
    .regex(/^\d+$/, {
      error: `${fieldName}は 0 以上の整数（エポックミリ秒）で指定してください`,
    })
    .transform((value) => Number(value))
    .refine((value) => Number.isSafeInteger(value), {
      error: `${fieldName}が大きすぎます`,
    });

export const workRecordsRangeQuerySchema = z.object({
  from: epochMillis("範囲の始まり"),
  to: epochMillis("範囲の終わり"),
});

export type CreateWorkRecordInput = z.infer<typeof createWorkRecordSchema>;
export type UpdateWorkRecordInput = z.infer<typeof updateWorkRecordSchema>;

export const workRecordSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  started_at: z.iso.datetime(),
  ended_at: z.iso.datetime(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
  label: labelSchema.nullable(),
});

/** 作成・更新・計測の終了のレスポンス */
export const savedWorkRecordSchema = workRecordSchema.extend({
  is_label_not_found: isLabelNotFoundSchema,
});
