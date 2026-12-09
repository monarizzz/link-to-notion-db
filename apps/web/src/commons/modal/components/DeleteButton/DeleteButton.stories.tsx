import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fireEvent, fn, within } from "storybook/test";

import DeleteButton from "./DeleteButton";

const meta = {
  component: DeleteButton,
  parameters: {
    layout: "fullscreen",
  },
  args: { onDelete: fn() },
} satisfies Meta<typeof DeleteButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 1 回目は確認に切り替わるだけで、2 回目で削除する */
export const Confirm: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await fireEvent.click(canvas.getByRole("button", { name: "削除" }));
    await expect(args.onDelete).not.toHaveBeenCalled();

    await fireEvent.click(
      canvas.getByRole("button", { name: "本当に削除する" }),
    );
    await expect(args.onDelete).toHaveBeenCalledTimes(1);
  },
};
