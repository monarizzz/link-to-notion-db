import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import StopBtn from "./StopBtn";

const meta = {
  component: StopBtn,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    onClick: fn(),
  },
} satisfies Meta<typeof StopBtn>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
