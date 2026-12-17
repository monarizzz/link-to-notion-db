import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, within } from "storybook/test";

import InputContent from "./InputContent";

const meta = {
  component: InputContent,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    onLabelsChanged: fn(async () => undefined),
    onStart: fn(),
  },
} satisfies Meta<typeof InputContent>;

export default meta;
type Story = StoryObj<typeof meta>;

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
  },
  /** 問いかけが、ラベルを選ぶボタンの名前になる */
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("combobox", { name: "何をしますか？" }),
    ).toBeInTheDocument();
  },
};
