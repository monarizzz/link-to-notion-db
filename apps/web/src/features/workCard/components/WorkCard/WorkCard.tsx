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
  const { setValue } = useFormContext();
  const [start, end] = useWatch({ name: ["start", "end"] });

  const setNow = (name: "start" | "end") =>
    setValue(name, dayjs().format(DATETIME_FORMAT), {
      shouldDirty: true,
      shouldValidate: true,
    });

  return (
    <>
      <div className="flex w-full max-w-90 items-center gap-3 rounded-3xl bg-[#3A3A3A] px-4 py-3.5">
        {start ? (
          <DoingContent labels={labels} onStop={() => setNow("end")} />
        ) : (
          <InputContent
            labels={labels}
            onLabelsChanged={onLabelsChanged}
            onStart={() => setNow("start")}
          />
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
