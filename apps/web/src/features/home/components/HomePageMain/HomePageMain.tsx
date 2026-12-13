"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import dayjs from "dayjs";
import { FormProvider, useForm } from "react-hook-form";

import CurrentDate from "@/commons/date/components/CurrentDate/CurrentDate";
import CurrentTime from "@/commons/date/components/CurrentTime/CurrentTime";
import SideBar from "@/commons/sideBar/components/SideBar";
import WorkCard from "@/features/workCard/components/WorkCard/WorkCard";
import type { ActiveWork, Label, WorkRecord } from "@/infra/client";
import { DATETIME_FORMAT } from "@/libs/dayjs/config";
import { DataForm, formSchema } from "@/libs/zod/workRecordSchema";

import { saveMeasuredWorkRecord } from "../../utils/saveMeasuredWorkRecord";
import { startActiveWork } from "../../utils/startActiveWork";
import { toRestoredFormValues } from "../../utils/toRestoredFormValues";
import CalendarSection from "../CalendarSection/CalendarSection";

type Props = {
  labels: Label[];
  /** ページを開いたときの計測中の記録。あればその開始時刻からタイマーを続ける */
  activeWork: ActiveWork | null;
  today: WorkRecord[];
  todayRange: { from: number; to: number };
  /** 作業記録の作成・編集・削除時の再取得 */
  onWorkRecordsChanged: () => void;
  /** ラベルの作成・編集・削除時の再取得 */
  onLabelsChanged: () => Promise<unknown>;
};

const HomePageMain = ({
  labels,
  activeWork,
  today,
  todayRange,
  onWorkRecordsChanged,
  onLabelsChanged,
}: Props) => {
  const methods = useForm<DataForm>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: toRestoredFormValues(activeWork),
  });

  const onStart = async () => {
    methods.clearErrors("root.start");

    let result: Awaited<ReturnType<typeof startActiveWork>>;
    try {
      result = await startActiveWork(methods.getValues("label"));
    } catch (error) {
      console.error(error);
      methods.setError("root.start", {
        message: "計測を開始できませんでした。もう一度お試しください。",
      });
      return;
    }

    if (result.status === "conflict") {
      methods.setError("root.start", {
        message: "ほかの画面で計測中の作業があります。",
      });
      return;
    }

    methods.setValue(
      "start",
      dayjs(result.activeWork.started_at).format(DATETIME_FORMAT),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const onSubmit = async (data: DataForm) => {
    let result: Awaited<ReturnType<typeof saveMeasuredWorkRecord>>;
    try {
      result = await saveMeasuredWorkRecord(data);
    } catch (error) {
      console.error(error);
      methods.setError("root.save", {
        message: "作業記録を保存できませんでした。もう一度お試しください。",
      });
      return;
    }

    /* 引数なしの reset() は初期値（復元した計測）に戻すので、項目ごとに空の値を渡す */
    methods.reset({
      start: undefined,
      end: undefined,
      label: undefined,
      title: undefined,
    });
    /* ほかの画面で先に記録されていた。この計測は記録済みなので、計測していない状態に戻して伝える */
    if (result.status === "notFound") {
      methods.setError("root.finish", {
        message: "この計測は、ほかの画面ですでに記録されています。",
      });
    }
    onWorkRecordsChanged();
  };

  return (
    <>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <div className="flex min-h-dvh flex-col items-center justify-center bg-background pb-[10dvh]">
            <CurrentTime />
            <CurrentDate
              color="var(--primary-foreground)"
              fontSizeProps={"14px"}
              letterSpacingProps={"2px"}
              format="YYYY.MM.DD"
            />
            <div className="flex w-full justify-center px-4 py-10 md:p-10">
              <WorkCard
                labels={labels}
                onLabelsChanged={onLabelsChanged}
                onStart={onStart}
              />
            </div>
          </div>
        </form>
      </FormProvider>
      <div className="flex flex-col gap-8 bg-[#1A1A1A] py-8 md:h-screen md:flex-row md:gap-0 md:py-0">
        <div className="mr-4 shrink-0 md:my-auto md:mr-0">
          <SideBar today={today} range={todayRange} />
        </div>
        <div className="px-4 md:my-auto md:ml-14 md:max-h-full md:max-w-212.75 md:flex-1 md:overflow-y-auto md:px-0">
          <CalendarSection
            labels={labels}
            records={today}
            range={todayRange}
            onWorkRecordsChanged={onWorkRecordsChanged}
          />
        </div>
      </div>
    </>
  );
};

export default HomePageMain;
