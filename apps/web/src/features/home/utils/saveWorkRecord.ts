import postWorkRecord from "@/infra/api/postWorkRecord";
import type { DataForm } from "@/libs/zod/workRecordSchema";

/** 記録フォームの値を、作業記録を作る API の入力にする */
export const toWorkRecordInput = (data: DataForm) => ({
  title: data.title,
  started_at: data.start,
  ended_at: data.end,
  label_ids: data.label ? [data.label] : [],
});

/** 記録フォームの値を作業記録として保存する */
export const saveWorkRecord = (data: DataForm) =>
  postWorkRecord(toWorkRecordInput(data));
