import dayjs from "dayjs";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { useWatch } from "react-hook-form";

import CommonSeparator from "@/commons/layout/components/CommonSeparator/CommonSeparator";
import type { Label } from "@/infra/client";
import { cn } from "@/libs/shadcn/utils";
import Pen from "@public/pen.svg";
import "@/libs/dayjs/config";

import DateTimePicker from "../DateTimePicker/DateTimePicker";
import LabelChips from "../LabelChips/LabelChips";

type Props = {
  labels: Label[];
};

type Field = "label" | "start" | "end";

const ModalContents = ({ labels }: Props) => {
  const [start, end, label] = useWatch({
    name: ["start", "end", "label"],
  });
  const [editing, setEditing] = useState<Field | null>(null);

  const contents: {
    field: Field;
    name: string;
    detail: string;
    editor: React.ReactNode;
  }[] = [
    {
      field: "label",
      name: "分類",
      detail: labels.find(({ id }) => id === label)?.name ?? "---",
      editor: <LabelChips labels={labels} />,
    },
    {
      field: "start",
      name: "開始時間",
      detail: dayjs(start).format("MM/DD HH:mm"),
      editor: <DateTimePicker name="start" />,
    },
    {
      field: "end",
      name: "終了時間",
      detail: dayjs(end).format("MM/DD HH:mm"),
      editor: <DateTimePicker name="end" />,
    },
  ];

  return (
    <dl className="flex flex-col gap-1">
      {contents.map((content) => {
        const isEditing = editing === content.field;
        return (
          /* dl の組の中には dt と dd しか置けない。編集欄は dd に入れ、dd を 2 行にまたがらせて、
             1 行目の右に値とボタン、2 行目の全幅に編集欄を置く */
          <div
            key={content.field}
            className={cn(
              "grid grid-cols-[1fr_auto]",
              isEditing && "rounded-[10px] bg-[#1C1C1E]",
            )}
          >
            <dt
              className={cn(
                "col-start-1 row-start-1 py-2.5 text-[14px] text-primary-foreground",
                isEditing && "pl-3",
              )}
            >
              {content.name}
            </dt>
            <dd className="col-span-full row-span-2 row-start-1 grid grid-cols-subgrid grid-rows-subgrid">
              <div
                className={cn(
                  "col-start-2 flex gap-2 py-2.5 text-[14px]",
                  isEditing && "pr-3",
                )}
              >
                <span className="text-foreground">{content.detail}</span>
                <button
                  type="button"
                  aria-label={`${content.name}を${isEditing ? "確定" : "編集"}`}
                  aria-expanded={isEditing}
                  className="cursor-pointer"
                  onClick={() => setEditing(isEditing ? null : content.field)}
                >
                  {isEditing ? (
                    <CheckIcon className="size-4 text-[#4A79F5]" />
                  ) : (
                    <Pen className="size-4 text-[#4A79F5]" aria-hidden />
                  )}
                </button>
              </div>
              {isEditing && (
                <div className="col-span-full">
                  <CommonSeparator />
                  {content.editor}
                </div>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
};

export default ModalContents;
