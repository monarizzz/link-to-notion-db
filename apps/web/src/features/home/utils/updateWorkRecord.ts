import patchWorkRecord from "@/infra/api/patchWorkRecord";
import type { DataForm } from "@/libs/zod/workRecordSchema";

/** 記録フォームの値で、既存の作業記録を上書きする */
export const updateWorkRecord = (id: string, data: DataForm) =>
  patchWorkRecord(id, {
    title: data.title ?? null,
    started_at: data.start,
    ended_at: data.end,
    label_ids: data.label ? [data.label] : [],
  });
