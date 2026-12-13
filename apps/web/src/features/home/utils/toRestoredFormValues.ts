import dayjs from "dayjs";

import type { ActiveWork } from "@/infra/client";
import { DATETIME_FORMAT } from "@/libs/dayjs/config";
import type { DataForm } from "@/libs/zod/workRecordSchema";

/** 計測中の記録を、記録フォームの初期値にする。計測中でなければ空にする */
export const toRestoredFormValues = (
  activeWork: ActiveWork | null,
): Partial<DataForm> =>
  activeWork
    ? {
        start: dayjs(activeWork.started_at).format(DATETIME_FORMAT),
        label: activeWork.label?.id,
      }
    : {};
