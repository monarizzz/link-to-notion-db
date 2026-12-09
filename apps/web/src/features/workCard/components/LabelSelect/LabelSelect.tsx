import { useState } from "react";
import { Controller, useFormContext } from "react-hook-form";

import type { Label } from "@/infra/client";

import { addLabel } from "../../utils/addLabel";
import LabelCombobox from "../LabelCombobox/LabelCombobox";

type Props = {
  labels: Label[];
  placeholder: string;
  selectLabel: string;
  /** ラベルを追加したあとに呼ぶ。一覧の再取得に使う */
  onLabelsChanged: () => Promise<unknown>;
};

const LabelSelect = ({
  labels,
  placeholder,
  selectLabel,
  onLabelsChanged,
}: Props) => {
  const { control } = useFormContext();
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();

  return (
    <Controller
      control={control}
      name="label"
      render={({ field: { value, onChange } }) => (
        <LabelCombobox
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
            try {
              const label = await addLabel(name, labels);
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
      )}
    />
  );
};

export default LabelSelect;
