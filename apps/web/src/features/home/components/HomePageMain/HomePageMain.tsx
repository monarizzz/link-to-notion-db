"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import dayjs from "dayjs";
import { useId, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import CurrentDate from "@/commons/date/components/CurrentDate/CurrentDate";
import CurrentTime from "@/commons/date/components/CurrentTime/CurrentTime";
import SubmitModal from "@/commons/modal/components/SubmitModal/SubmitModal";
import SideBar from "@/commons/sideBar/components/SideBar";
import WorkCard from "@/features/workCard/components/WorkCard/WorkCard";
import deleteActiveWork from "@/infra/api/deleteActiveWork";
import type { ActiveWork, Label, WorkRecord } from "@/infra/client";
import { DATETIME_FORMAT } from "@/libs/dayjs/config";
import { DataForm, formSchema } from "@/libs/zod/workRecordSchema";

import { saveMeasuredWorkRecord } from "../../utils/saveMeasuredWorkRecord";
import { startActiveWork } from "../../utils/startActiveWork";
import CalendarSection from "../CalendarSection/CalendarSection";

type Props = {
  labels: Label[];
  /** 計測中の記録。開始が新しい順。最新の 1 件を計測カードに出し、ページを開いたときはその開始時刻からタイマーを続ける */
  activeWorks: ActiveWork[];
  today: WorkRecord[];
  todayRange: { from: number; to: number };
  /** 作業記録の作成・編集・削除時の再取得 */
  onWorkRecordsChanged: () => void;
  /** 計測を開始したときに、作った計測中の記録を加える */
  onActiveWorkStarted: (activeWork: ActiveWork) => void;
  /** 計測を記録・破棄したときに、その計測中の記録を外す */
  onActiveWorkFinished: (activeWorkId: string) => void;
  /** ラベルの作成・編集・削除時の再取得 */
  onLabelsChanged: () => Promise<unknown>;
};

const HomePageMain = ({
  labels,
  activeWorks,
  today,
  todayRange,
  onWorkRecordsChanged,
  onActiveWorkStarted,
  onActiveWorkFinished,
  onLabelsChanged,
}: Props) => {
  const activeWork = activeWorks[0] ?? null;
  const measureHeadingId = useId();
  const calendarHeadingId = useId();
  /* 計測を止めたあとに、記録モーダルで記録する内容 */
  const methods = useForm<DataForm>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
  });
  /** 止めた計測の id と止めた時刻。止めている間は記録モーダルを開く。記録するまでに計測中の記録が取り直されても、止めた計測を記録する */
  const [stopped, setStopped] = useState<{
    activeWorkId: string;
    endedAt: string;
  } | null>(null);
  /** カードの下に出す、開始の失敗や、ほかの画面での記録・破棄のお知らせ */
  const [cardErrorMessage, setCardErrorMessage] = useState<string>();

  const onStart = async (label: string | undefined) => {
    setCardErrorMessage(undefined);

    let started: ActiveWork;
    try {
      started = await startActiveWork(label);
    } catch (error) {
      console.error(error);
      setCardErrorMessage(
        "計測を開始できませんでした。もう一度お試しください。",
      );
      return;
    }

    onActiveWorkStarted(started);
  };

  const onStop = (stoppedWork: ActiveWork) => {
    const end = dayjs().format(DATETIME_FORMAT);
    methods.reset({
      start: dayjs(stoppedWork.started_at).format(DATETIME_FORMAT),
      end,
      label: stoppedWork.label?.id,
    });
    setStopped({ activeWorkId: stoppedWork.id, endedAt: end });
  };

  const onSubmit = async (data: DataForm) => {
    /* 記録モーダルは止めている間だけ開く */
    if (!stopped) return;

    let result: Awaited<ReturnType<typeof saveMeasuredWorkRecord>>;
    try {
      result = await saveMeasuredWorkRecord(stopped.activeWorkId, data);
    } catch (error) {
      console.error(error);
      methods.setError("root.save", {
        message: "作業記録を保存できませんでした。もう一度お試しください。",
      });
      return;
    }

    setStopped(null);
    onActiveWorkFinished(stopped.activeWorkId);
    /* ほかの画面で先に記録されていた。この計測は記録済みなので、計測していない状態に戻して伝える */
    if (result.status !== "created") {
      setCardErrorMessage("この計測は、ほかの画面ですでに記録されています。");
    }
    onWorkRecordsChanged();
  };

  const onDiscard = async () => {
    /* 記録モーダルは止めている間だけ開く */
    if (!stopped) return;

    let result: Awaited<ReturnType<typeof deleteActiveWork>>;
    try {
      result = await deleteActiveWork(stopped.activeWorkId);
    } catch (error) {
      console.error(error);
      methods.setError("root.delete", {
        message: "計測を削除できませんでした。もう一度お試しください。",
      });
      return;
    }

    setStopped(null);
    onActiveWorkFinished(stopped.activeWorkId);
    /* ほかの画面で先に記録・破棄されていた。記録されていればカレンダーに出すため、作業記録を取り直す */
    if (result.status === "notFound") {
      setCardErrorMessage(
        "この計測は、ほかの画面ですでに記録または削除されています。",
      );
      onWorkRecordsChanged();
    }
  };

  return (
    <>
      {/* 見出しはデザインに無いので、見た目を変えずに読み上げだけに出す */}
      <h1 className="sr-only">作業記録</h1>
      <section
        aria-labelledby={measureHeadingId}
        className="flex min-h-dvh flex-col items-center justify-center bg-background pb-[10dvh]"
      >
        <h2 id={measureHeadingId} className="sr-only">
          計測
        </h2>
        <CurrentTime start={activeWork?.started_at} end={stopped?.endedAt} />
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
      </section>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <SubmitModal
            labels={labels}
            isOpenModal={stopped !== null}
            onClose={() => setStopped(null)}
            onDelete={onDiscard}
          />
        </form>
      </FormProvider>

      <div className="flex flex-col gap-8 bg-[#1A1A1A] py-8 md:h-screen md:flex-row md:gap-0 md:py-0">
        <div className="mr-4 shrink-0 md:my-auto md:mr-0">
          <SideBar today={today} range={todayRange} />
        </div>
        <section
          aria-labelledby={calendarHeadingId}
          className="px-4 md:my-auto md:ml-14 md:max-h-full md:max-w-212.75 md:flex-1 md:overflow-y-auto md:px-0"
        >
          <h2 id={calendarHeadingId} className="sr-only">
            カレンダー
          </h2>
          <CalendarSection
            labels={labels}
            records={today}
            range={todayRange}
            onWorkRecordsChanged={onWorkRecordsChanged}
          />
        </section>
      </div>
    </>
  );
};

export default HomePageMain;
