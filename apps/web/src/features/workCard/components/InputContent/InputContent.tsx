import type { Label } from "@/infra/client";
import Pen from "@public/pen.svg";

import LabelSelect from "../LabelSelect/LabelSelect";
import PlayBtn from "../PlayBtn/PlayBtn";

type Props = {
  labels: Label[];
  onLabelCreated: () => Promise<unknown>;
};

const InputContent = ({ labels, onLabelCreated }: Props) => {
  return (
    <>
      <div className="rounded-md bg-primary p-2.5">
        <Pen className="size-4 text-foreground" alt="pen" />
      </div>
      <div className="flex w-full flex-col gap-1.25">
        <span className="text-[11px] text-primary-foreground">
          何をしますか？
        </span>
        <div>
          <LabelSelect
            labels={labels}
            placeholder="作業の種類"
            selectLabel="種類"
            onLabelCreated={onLabelCreated}
          />
        </div>
      </div>
      <PlayBtn />
    </>
  );
};

export default InputContent;
