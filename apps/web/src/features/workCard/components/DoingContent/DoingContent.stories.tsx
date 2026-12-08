import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FormProvider, useForm } from "react-hook-form";
import { fn } from "storybook/test";

import DoingContent from "./DoingContent";

const meta = {
  component: DoingContent,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    onStop: fn(),
  },
  decorators: [
    (Story) => {
      const methods = useForm({
        defaultValues: {
          start: "2026-03-24T10:00:00.000+0900",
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
} satisfies Meta<typeof DoingContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    labels: [
      {
        id: "1",
        name: "デザインレビュー",
        color: "#4A90D9",
      },
      {
        id: "2",
        name: "開発",
        color: "#E5A04B",
      },
      {
        id: "3",
        name: "会議",
        color: "#5BB98C",
      },
    ],
  },
};

export const NoLabel: Story = {
  args: Default.args,
  decorators: [
    (Story) => {
      const methods = useForm({
        defaultValues: {
          start: "2026-03-24T10:00:00.000+0900",
          label: undefined,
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
