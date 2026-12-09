import type { Label } from "@/infra/client";
import Pen from "@public/pen.svg";
import Play from "@public/play.svg";

import LabelSelect from "../LabelSelect/LabelSelect";

type Props = {
  labels: Label[];
  onLabelsChanged: () => Promise<unknown>;
  onStart: () => void;
};

const InputContent = ({ labels, onLabelsChanged, onStart }: Props) => {
  return (
    <>
      <div className="rounded-md bg-primary p-2.5">
        <Pen className="size-4 text-foreground" alt="pen" />
      </div>
      <div className="flex w-full flex-col gap-1.25">
        <span className="text-[11px] text-primary-foreground">
          何をしますか？
        </span>
        <LabelSelect
          labels={labels}
          placeholder="作業の種類"
          selectLabel="種類"
          onLabelsChanged={onLabelsChanged}
        />
      </div>
      <button
        type="button"
        className="rounded-3xl bg-accent-lime p-3 shadow-[0_0_12px_rgba(194,239,83,0.2)]"
        onClick={onStart}
      >
        <Play className="h-4 w-4 text-[#3A3A3A]" alt="play" />
      </button>
    </>
  );
};

export default InputContent;
