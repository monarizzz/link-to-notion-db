import dayjs from "dayjs";
import { useFormContext, useWatch } from "react-hook-form";

import SubmitModal from "@/commons/modal/components/SubmitModal/SubmitModal";
import type { Label } from "@/infra/client";
import { DATETIME_FORMAT } from "@/libs/dayjs/config";

import DoingContent from "../DoingContent/DoingContent";
import InputContent from "../InputContent/InputContent";

type Props = {
  labels: Label[];
  onLabelsChanged: () => Promise<unknown>;
};

const WorkCard = ({ labels, onLabelsChanged }: Props) => {
  const {
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext();
  const [start, end] = useWatch({ name: ["start", "end"] });

  const setNow = (name: "start" | "end") =>
    setValue(name, dayjs().format(DATETIME_FORMAT), {
      shouldDirty: true,
      shouldValidate: true,
    });

  return (
    <>
      <div className="flex w-full max-w-90 flex-col gap-2">
        <div className="flex w-full items-center gap-3 rounded-3xl bg-[#3A3A3A] px-4 py-3.5">
          {start ? (
            <DoingContent labels={labels} onStop={() => setNow("end")} />
          ) : (
            <InputContent
              labels={labels}
              onLabelsChanged={onLabelsChanged}
              onStart={() => {
                clearErrors("root.finish");
                setNow("start");
              }}
            />
          )}
        </div>
        {errors.root?.finish?.message && (
          <p role="alert" className="px-4 text-[11px] text-destructive">
            {errors.root.finish.message}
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
