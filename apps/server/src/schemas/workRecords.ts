import { z } from "zod";

/** タイムゾーンの無い日時は日本時間として扱う */
const dateTime = (fieldName: string) =>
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

/** 重複を除いた配列にする。null は空配列として扱う */
export const labelIds = z
  .array(z.string({ error: "ラベル ID は文字列で指定してください" }), {
    error: "ラベル ID は配列で指定してください",
  })
  .nullable()
  .transform((value) => [...new Set(value ?? [])]);

const bodyError = (issue: { code: string }) =>
  issue.code === "unrecognized_keys"
    ? "この項目は指定できません"
    : "リクエストボディはオブジェクトで指定してください";

export const createWorkRecordSchema = z.strictObject(
  {
    title: title.optional().transform((value) => value ?? null),
    started_at: dateTime("開始日時"),
    ended_at: dateTime("終了日時"),
    label_ids: labelIds.optional().transform((value) => value ?? []),
  },
  { error: bodyError },
);

/** 省略した項目は変更しない。title は null・空文字、label_ids は null・[] で空にする */
export const updateWorkRecordSchema = z.strictObject(
  {
    title: title.optional(),
    started_at: dateTime("開始日時").optional(),
    ended_at: dateTime("終了日時").optional(),
    label_ids: labelIds.optional(),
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
