"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import dayjs from "dayjs";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import CurrentDate from "@/commons/date/components/CurrentDate/CurrentDate";
import CurrentTime from "@/commons/date/components/CurrentTime/CurrentTime";
import SubmitModal from "@/commons/modal/components/SubmitModal/SubmitModal";
import SideBar from "@/commons/sideBar/components/SideBar";
import WorkCard from "@/features/workCard/components/WorkCard/WorkCard";
import type { ActiveWork, Label, WorkRecord } from "@/infra/client";
import { DATETIME_FORMAT } from "@/libs/dayjs/config";
import { DataForm, formSchema } from "@/libs/zod/workRecordSchema";

import { saveMeasuredWorkRecord } from "../../utils/saveMeasuredWorkRecord";
import { startActiveWork } from "../../utils/startActiveWork";
import CalendarSection from "../CalendarSection/CalendarSection";

type Props = {
  labels: Label[];
  /** 計測中の記録。計測中でなければ null。ページを開いたときにあれば、その開始時刻からタイマーを続ける */
  activeWork: ActiveWork | null;
  today: WorkRecord[];
  todayRange: { from: number; to: number };
  /** 作業記録の作成・編集・削除時の再取得 */
  onWorkRecordsChanged: () => void;
  /** 計測の開始・記録で、計測中の記録を差し替える。計測していない状態にするときは null */
  onActiveWorkChanged: (activeWork: ActiveWork | null) => void;
  /** ラベルの作成・編集・削除時の再取得 */
  onLabelsChanged: () => Promise<unknown>;
};

const HomePageMain = ({
  labels,
  activeWork,
  today,
  todayRange,
  onWorkRecordsChanged,
  onActiveWorkChanged,
  onLabelsChanged,
}: Props) => {
  /* 計測を止めたあとに、記録モーダルで記録する内容 */
  const methods = useForm<DataForm>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
  });
  /** 計測を止めた時刻。止めている間は記録モーダルを開く */
  const [stoppedAt, setStoppedAt] = useState<string | null>(null);
  /** カードの下に出す、開始の失敗やほかの画面での記録のお知らせ */
  const [cardErrorMessage, setCardErrorMessage] = useState<string>();

  const onStart = async (label: string | undefined) => {
    setCardErrorMessage(undefined);

    let result: Awaited<ReturnType<typeof startActiveWork>>;
    try {
      result = await startActiveWork(label);
    } catch (error) {
      console.error(error);
      setCardErrorMessage(
        "計測を開始できませんでした。もう一度お試しください。",
      );
      return;
    }

    if (result.status === "conflict") {
      setCardErrorMessage("ほかの画面で計測中の作業があります。");
      return;
    }

    onActiveWorkChanged(result.activeWork);
  };

  const onStop = (stopped: ActiveWork) => {
    const end = dayjs().format(DATETIME_FORMAT);
    methods.reset({
      start: dayjs(stopped.started_at).format(DATETIME_FORMAT),
      end,
      label: stopped.label?.id,
    });
    setStoppedAt(end);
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

    setStoppedAt(null);
    onActiveWorkChanged(null);
    /* ほかの画面で先に記録されていた。この計測は記録済みなので、計測していない状態に戻して伝える */
    if (result.status === "notFound") {
      setCardErrorMessage("この計測は、ほかの画面ですでに記録されています。");
    }
    onWorkRecordsChanged();
  };

  return (
    <>
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background pb-[10dvh]">
        <CurrentTime
          start={activeWork?.started_at}
          end={stoppedAt ?? undefined}
        />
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
            activeWork={activeWork}
            onStart={onStart}
            onStop={onStop}
            errorMessage={cardErrorMessage}
          />
        </div>
      </div>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <SubmitModal
            labels={labels}
            isOpenModal={stoppedAt !== null}
            onClose={() => setStoppedAt(null)}
          />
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
