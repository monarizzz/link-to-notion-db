import postFinishActiveWork from "@/infra/api/postFinishActiveWork";
import type { DataForm } from "@/libs/zod/workRecordSchema";

import { toWorkRecordInput } from "./saveWorkRecord";

/**
 * 計測を終えた作業を作業記録として保存し、その計測中の記録を片付ける。サーバーが 1 つのトランザクションで行う。
 * カレンダーからの登録は計測を終える操作ではないので、saveWorkRecord を使う
 */
export const saveMeasuredWorkRecord = (activeWorkId: string, data: DataForm) =>
  postFinishActiveWork(activeWorkId, toWorkRecordInput(data));
