import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import CurrentTime from "./CurrentTime";

const meta = {
  component: CurrentTime,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof CurrentTime>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 計測を止めたら、開始から止めた時刻までの経過時間で止める */
export const Stopped: Story = {
  args: {
    start: "2026-03-24T10:00:00.000+09:00",
    end: "2026-03-24T11:30:00.000+09:00",
  },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText("01:30:00"),
    ).toBeInTheDocument();
  },
};
