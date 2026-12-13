import dayjs from "dayjs";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import SubmitModal from "@/commons/modal/components/SubmitModal/SubmitModal";
import type { Label } from "@/infra/client";
import { DATETIME_FORMAT } from "@/libs/dayjs/config";

import DoingContent from "../DoingContent/DoingContent";
import InputContent from "../InputContent/InputContent";

type Props = {
  labels: Label[];
  onLabelsChanged: () => Promise<unknown>;
  /** 計測を始める。開始時刻はサーバーが決め、フォームの start に入れる */
  onStart: () => Promise<void>;
};

const WorkCard = ({ labels, onLabelsChanged, onStart }: Props) => {
  const {
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext();
  const [start, end] = useWatch({ name: ["start", "end"] });
  const [isStarting, setIsStarting] = useState(false);

  const stop = () =>
    setValue("end", dayjs().format(DATETIME_FORMAT), {
      shouldDirty: true,
      shouldValidate: true,
    });

  const handleStart = async () => {
    clearErrors("root.finish");
    setIsStarting(true);
    try {
      await onStart();
    } finally {
      setIsStarting(false);
    }
  };

  const errorMessage =
    errors.root?.start?.message ?? errors.root?.finish?.message;

  return (
    <>
      <div className="flex w-full max-w-90 flex-col gap-2">
        <div className="flex w-full items-center gap-3 rounded-3xl bg-[#3A3A3A] px-4 py-3.5">
          {start ? (
            <DoingContent labels={labels} onStop={stop} />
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
      <SubmitModal
        labels={labels}
        isOpenModal={Boolean(start && end)}
        onClose={() =>
          setValue("end", null, { shouldDirty: true, shouldValidate: true })
        }
      />
    </>
  );
};

export default WorkCard;
