import { useState } from "react";

import type { ActiveWork, Label } from "@/infra/client";

import DoingContent from "../DoingContent/DoingContent";
import InputContent from "../InputContent/InputContent";

type Props = {
  labels: Label[];
  onLabelsChanged: () => Promise<unknown>;
  /** 計測中の記録。計測中でなければ null */
  activeWork: ActiveWork | null;
  /** 選んだラベルで計測を始める。開始時刻は押した時刻にする */
  onStart: (label: string | undefined) => Promise<void>;
  /** 計測を止める。記録するために、止めた計測中の記録を渡す */
  onStop: (activeWork: ActiveWork) => void;
  /** 開始の失敗や、ほかの画面での記録をカードの下に出す */
  errorMessage?: string;
};

const WorkCard = ({
  labels,
  onLabelsChanged,
  activeWork,
  onStart,
  onStop,
  errorMessage,
}: Props) => {
  const [isStarting, setIsStarting] = useState(false);

  const handleStart = async (label: string | undefined) => {
    setIsStarting(true);
    try {
      await onStart(label);
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="flex w-full max-w-90 flex-col gap-2">
      <div className="flex w-full items-center gap-3 rounded-3xl bg-[#3A3A3A] px-4 py-3.5">
        {activeWork ? (
          <DoingContent
            labels={labels}
            start={activeWork.started_at}
            label={activeWork.label?.id}
            onStop={() => onStop(activeWork)}
          />
        ) : (
          <InputContent
            labels={labels}
            onLabelsChanged={onLabelsChanged}
            onStart={handleStart}
            isStarting={isStarting}
          />
        )}
      </div>
      {errorMessage && (
        <p role="alert" className="px-4 text-[11px] text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
};

export default WorkCard;
