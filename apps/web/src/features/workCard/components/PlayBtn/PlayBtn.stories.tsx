import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import PlayBtn from "./PlayBtn";

const meta = {
  component: PlayBtn,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    onClick: fn(),
  },
} satisfies Meta<typeof PlayBtn>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
