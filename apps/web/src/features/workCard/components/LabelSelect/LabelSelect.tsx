import { useRef, useState } from "react";

import type { Label } from "@/infra/client";

import { addLabel } from "../../utils/addLabel";
import LabelCombobox from "../LabelCombobox/LabelCombobox";

type Props = {
  /** ラベルを選ぶボタンの id。label タグの htmlFor でつなぐのに使う */
  id?: string;
  labels: Label[];
  /** 選んでいるラベルの ID */
  value: string | undefined;
  onChange: (id: string) => void;
  placeholder: string;
  selectLabel: string;
  /** ラベルを追加したあとに呼ぶ。一覧の再取得に使う */
  onLabelsChanged: () => Promise<unknown>;
};

const LabelSelect = ({
  id,
  labels,
  value,
  onChange,
  placeholder,
  selectLabel,
  onLabelsChanged,
}: Props) => {
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();
  /** 追加に失敗したラベル。同じ名前でやり直すときに、同じ id で送る */
  const failedLabelRef = useRef<{ id: string; name: string } | null>(null);

  return (
    <LabelCombobox
      id={id}
      labels={labels}
      value={value}
      placeholder={placeholder}
      selectLabel={selectLabel}
      onSelect={(id) => {
        setErrorMessage(undefined);
        onChange(id);
      }}
      onCreate={async (name) => {
        setIsCreating(true);
        setErrorMessage(undefined);
        const id =
          failedLabelRef.current?.name === name
            ? failedLabelRef.current.id
            : crypto.randomUUID();
        failedLabelRef.current = { id, name };
        try {
          const label = await addLabel(id, name, labels);
          failedLabelRef.current = null;
          await onLabelsChanged();
          onChange(label.id);
        } catch (error) {
          console.error(error);
          setErrorMessage("ラベルを追加できませんでした");
        } finally {
          setIsCreating(false);
        }
      }}
      isCreating={isCreating}
      errorMessage={errorMessage}
    />
  );
};

export default LabelSelect;
