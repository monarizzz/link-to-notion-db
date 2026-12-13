import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import WorkCard from "./WorkCard";

const withForm = (
  defaultValues: Record<string, unknown>,
  finishErrorMessage?: string,
) => {
  const FormDecorator = (Story: React.FC) => {
    const methods = useForm({ defaultValues });
    useEffect(() => {
      if (finishErrorMessage) {
        methods.setError("root.finish", { message: finishErrorMessage });
      }
    }, [methods]);
    return (
      <FormProvider {...methods}>
        <Story />
      </FormProvider>
    );
  };
  return FormDecorator;
};

const meta = {
  component: WorkCard,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    labels: [
      { id: "1", name: "仕事", color: "#4A90D9" },
      { id: "2", name: "プライベート", color: "#E5A04B" },
      { id: "3", name: "勉強", color: "#5BB98C" },
      { id: "4", name: "健康", color: "#D9534F" },
    ],
    onLabelsChanged: fn(async () => undefined),
  },
  decorators: [withForm({ start: null, end: null })],
} satisfies Meta<typeof WorkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Input: Story = {};

/** ほかの画面で先に記録されていたときは、計測していない状態でカードの下に伝える */
export const FinishedElsewhere: Story = {
  decorators: [
    withForm(
      { start: null, end: null },
      "この計測は、ほかの画面ですでに記録されています。",
    ),
  ],
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("alert"),
    ).toHaveTextContent("この計測は、ほかの画面ですでに記録されています。");
  },
};

/** 次の計測を開始したら、記録済みのお知らせを消す */
export const FinishedElsewhereThenStart: Story = {
  decorators: [
    withForm(
      { start: null, end: null },
      "この計測は、ほかの画面ですでに記録されています。",
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("alert");

    const startButton = canvasElement
      .querySelector('svg[alt="play"]')
      ?.closest("button");
    if (!startButton) throw new Error("開始ボタンがありません");
    await fireEvent.click(startButton);

    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull());
  },
};

export const Doing: Story = {
  decorators: [
    withForm({ start: "2026-03-24T10:00:00.000+09:00", end: null, label: "1" }),
  ],
};

export const DoingNoLabel: Story = {
  decorators: [withForm({ start: "2026-03-24T10:00:00.000+09:00", end: null })],
};

export const Submitting: Story = {
  decorators: [
    withForm({
      start: "2026-03-24T10:00:00.000+09:00",
      end: "2026-03-24T11:30:00.000+09:00",
      label: "1",
    }),
  ],
};
