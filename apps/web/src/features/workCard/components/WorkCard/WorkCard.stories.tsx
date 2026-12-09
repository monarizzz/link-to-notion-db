import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FormProvider, useForm } from "react-hook-form";
import { fn } from "storybook/test";

import WorkCard from "./WorkCard";

const withForm = (defaultValues: Record<string, unknown>) => {
  const FormDecorator = (Story: React.FC) => {
    const methods = useForm({ defaultValues });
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
