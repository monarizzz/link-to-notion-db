import dayjs from "dayjs";

import postWorkRecord from "@/infra/api/postWorkRecord";
import type { WorkRecord } from "@/infra/client";
import type { DataForm } from "@/libs/zod/workRecordSchema";

import { updateWorkRecord } from "./updateWorkRecord";

/** 記録フォームの値を、作業記録を作る API の入力にする */
export const toWorkRecordInput = (data: DataForm) => ({
  title: data.title,
  started_at: data.start,
  ended_at: data.end,
  label_id: data.label || null,
});

/** 作業記録の内容が、記録フォームの値と同じか */
const isSameContent = (record: WorkRecord, data: DataForm) =>
  (record.title ?? "") === (data.title ?? "") &&
  (record.label?.id ?? "") === (data.label ?? "") &&
  dayjs(record.started_at).isSame(data.start) &&
  dayjs(record.ended_at).isSame(data.end);

/**
 * 記録フォームの値を作業記録として保存する。保存し直すときも同じ id を渡すと、作業記録は 1 件しかできない。
 * 前に送った内容で作られていたら、今の値で上書きする
 */
export const saveWorkRecord = async (id: string, data: DataForm) => {
  const { status, workRecord } = await postWorkRecord({
    id,
    ...toWorkRecordInput(data),
  });
  if (status === "alreadyCreated" && !isSameContent(workRecord, data)) {
    await updateWorkRecord(id, data);
  }
};
