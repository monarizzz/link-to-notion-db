import deleteActiveWork from "@/infra/api/deleteActiveWork";
import postWorkRecord from "@/infra/api/postWorkRecord";
import type { DataForm } from "@/libs/zod/workRecordSchema";

/** 記録フォームの値を作業記録として保存し、計測中の記録を片付ける */
export const saveWorkRecord = async (data: DataForm) => {
  const workRecord = await postWorkRecord({
    title: data.title,
    started_at: data.start,
    ended_at: data.end,
    label_ids: data.label ? [data.label] : [],
  });

  /* 作業記録は保存できているので、片付けに失敗しても保存の失敗にはしない */
  await deleteActiveWork().catch((error: unknown) => console.error(error));

  return workRecord;
};
