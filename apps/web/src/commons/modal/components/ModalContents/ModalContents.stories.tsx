import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FormProvider, useForm } from "react-hook-form";
import { expect, within } from "storybook/test";

import ModalContents from "./ModalContents";

const meta = {
  component: ModalContents,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => {
      const methods = useForm({
        defaultValues: {
          start: "2026-03-24T09:00:00.000+0900",
          end: "2026-03-24T11:00:00.000+0900",
          label: "1",
        },
      });
      return (
        <FormProvider {...methods}>
          <Story />
        </FormProvider>
      );
    },
  ],
} satisfies Meta<typeof ModalContents>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    labels: [
      {
        id: "1",
        name: "開発",
        color: "#4A90D9",
      },
      {
        id: "2",
        name: "会議",
        color: "#E5A04B",
      },
      {
        id: "3",
        name: "レビュー",
        color: "#5BB98C",
      },
    ],
  },
  /** 項目名と値を、項目名（term）と値（definition）の組で書く */
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getAllByRole("term").map((term) => term.textContent),
    ).toEqual(["分類", "開始時間", "終了時間"]);
    await expect(canvas.getAllByRole("definition")[0]).toHaveTextContent(
      "開発",
    );
  },
};

export const NoLabel: Story = {
  args: Default.args,
  decorators: [
    (Story) => {
      const methods = useForm({
        defaultValues: {
          start: "2026-03-24T09:00:00.000+0900",
          end: "2026-03-24T11:00:00.000+0900",
          label: "",
        },
      });
      return (
        <FormProvider {...methods}>
          <Story />
        </FormProvider>
      );
    },
  ],
};
