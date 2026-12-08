import dayjs from "dayjs";
import { useWatch } from "react-hook-form";

import type { Label } from "@/infra/client";
import Check from "@public/check.svg";
import Timer from "@public/timer.svg";
import "@/libs/dayjs/config";

type Props = {
  labels: Label[];
  onStop: () => void;
};

const DoingContent = ({ labels, onStop }: Props) => {
  const [start, label] = useWatch({ name: ["start", "label"] });
  const labelName = labels.find(({ id }) => id === label)?.name;

  return (
    <>
      <div className="rounded-[10px] bg-doing p-2.5">
        <Timer className="h-5 w-5 text-doing-foreground" alt="timer" />
      </div>
      <div className="flex w-full flex-col gap-0.5">
        {labelName !== undefined ? (
          <span className="text-[13px] text-foreground">{labelName}</span>
        ) : (
          <span className="mb-0.5 ml-0.5 text-[11px] text-foreground italic">
            未入力
          </span>
        )}
        <div className="flex gap-1.5">
          <div className="my-auto h-1.5 w-1.5 rounded-[50%] bg-doing" />
          <span className="text-[11px] text-primary-foreground">
            {dayjs(start).format("HH:mm")}~
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={onStop}
        className="rounded-3xl bg-doing p-[3.5px] shadow-[0_0_12px_rgba(53,127,246,0.2)]"
      >
        <Check className="size-8 text-[#0B0B0E]" alt="check" />
      </button>
    </>
  );
};

export default DoingContent;
