import { useId, useState } from "react";

import type { Label } from "@/infra/client";
import Pen from "@public/pen.svg";
import Play from "@public/play.svg";

import LabelSelect from "../LabelSelect/LabelSelect";

type Props = {
  labels: Label[];
  onLabelsChanged: () => Promise<unknown>;
  /** 選んだラベルの ID で計測を始める。選んでいなければ undefined */
  onStart: (label: string | undefined) => void;
  /** 開始の送信中は、二重に開始しないようボタンを押せなくする */
  isStarting?: boolean;
};

const InputContent = ({
  labels,
  onLabelsChanged,
  onStart,
  isStarting = false,
}: Props) => {
  /* 計測を始めるとこのコンポーネントは外れるので、次の計測では選び直しになる */
  const [label, setLabel] = useState<string>();
  const labelSelectId = useId();

  return (
    <>
      <div className="rounded-md bg-primary p-2.5">
        <Pen className="size-4 text-foreground" aria-hidden />
      </div>
      <div className="flex w-full flex-col gap-1.25">
        <label
          htmlFor={labelSelectId}
          className="text-[11px] text-primary-foreground"
        >
          何をしますか？
        </label>
        <LabelSelect
          id={labelSelectId}
          labels={labels}
          value={label}
          onChange={setLabel}
          placeholder="作業の種類"
          selectLabel="種類"
          onLabelsChanged={onLabelsChanged}
        />
      </div>
      <button
        type="button"
        className="rounded-3xl bg-accent-lime p-3 shadow-[0_0_12px_rgba(194,239,83,0.2)] disabled:cursor-not-allowed disabled:opacity-50"
        aria-label="計測を開始"
        onClick={() => onStart(label)}
        disabled={isStarting}
      >
        <Play className="h-4 w-4 text-[#3A3A3A]" aria-hidden />
      </button>
    </>
  );
};

export default InputContent;
