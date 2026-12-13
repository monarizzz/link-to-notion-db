import deleteActiveWork from "@/infra/api/deleteActiveWork";
import type { DataForm } from "@/libs/zod/workRecordSchema";

import { saveWorkRecord } from "./saveWorkRecord";

/**
 * 計測を終えた作業を作業記録として保存し、計測中の記録を片付ける。
 * カレンダーからの登録は計測を終える操作ではないので、saveWorkRecord を使う
 */
export const saveMeasuredWorkRecord = async (data: DataForm) => {
  const workRecord = await saveWorkRecord(data);

  /* 作業記録は保存できているので、片付けに失敗しても保存の失敗にはしない */
  await deleteActiveWork().catch((error: unknown) => console.error(error));

  return workRecord;
};
