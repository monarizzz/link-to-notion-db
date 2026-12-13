import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { fn } from "storybook/test";

import LabelSelect from "./LabelSelect";

const meta: Meta<typeof LabelSelect> = {
  title: "features/modal/components/LabelSelect",
  component: LabelSelect,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    value: undefined,
    onChange: fn(),
    onLabelsChanged: fn(async () => undefined),
  },
  /* 選んだラベルを表示に反映するため、値を Story の中で持つ */
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <LabelSelect
        {...args}
        value={value}
        onChange={(id) => {
          setValue(id);
          args.onChange(id);
        }}
      />
    );
  },
};

export default meta;

type Story = StoryObj<typeof LabelSelect>;

export const Default: Story = {
  args: {
    labels: [
      {
        id: "1",
        name: "仕事",
        color: "#4A90D9",
      },
      {
        id: "2",
        name: "プライベート",
        color: "#E5A04B",
      },
      {
        id: "3",
        name: "勉強",
        color: "#5BB98C",
      },
      {
        id: "4",
        name: "健康",
        color: "#D9534F",
      },
    ],
    placeholder: "ラベルを選択",
    selectLabel: "ラベル",
  },
};

export const Empty: Story = {
  args: {
    labels: [],
    placeholder: "ラベルを選択",
    selectLabel: "ラベル",
  },
};
