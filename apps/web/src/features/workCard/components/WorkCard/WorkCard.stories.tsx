import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  expect,
  fireEvent,
  fn,
  screen,
  userEvent,
  waitFor,
  within,
} from "storybook/test";

import WorkCard from "./WorkCard";

const activeWork = {
  id: "active-1",
  started_at: "2026-03-24T10:00:00.000+09:00",
  label: { id: "1", name: "仕事", color: "#4A90D9" },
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
    activeWork: null,
    onLabelsChanged: fn(async () => undefined),
    onStart: fn(async () => undefined),
    onStop: fn(),
  },
} satisfies Meta<typeof WorkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Input: Story = {};

/** 選んだラベルで計測を始める */
export const StartWithLabel: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "勉強" }));
    await userEvent.click(canvas.getByRole("button", { name: "計測を開始" }));

    await expect(args.onStart).toHaveBeenCalledWith("3");
  },
};

/** 開始の送信中は、もう一度押しても開始しない */
export const Starting: Story = {
  args: {
    onStart: fn(() => new Promise<void>(() => {})),
  },
  play: async ({ args, canvasElement }) => {
    const button = within(canvasElement).getByRole("button", {
      name: "計測を開始",
    });

    await fireEvent.click(button);
    await waitFor(() => expect(button).toBeDisabled());
    await fireEvent.click(button);

    await expect(args.onStart).toHaveBeenCalledTimes(1);
  },
};

/** 開始に失敗したときは、計測を始めずにカードの下に伝える */
export const StartFailed: Story = {
  args: {
    errorMessage: "計測を開始できませんでした。もう一度お試しください。",
  },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("alert"),
    ).toHaveTextContent("計測を開始できませんでした。もう一度お試しください。");
  },
};

/** ほかの画面で先に記録されていたときは、計測していない状態でカードの下に伝える */
export const FinishedElsewhere: Story = {
  args: {
    errorMessage: "この計測は、ほかの画面ですでに記録されています。",
  },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("alert"),
    ).toHaveTextContent("この計測は、ほかの画面ですでに記録されています。");
  },
};

export const Doing: Story = {
  args: {
    activeWork,
  },
};

export const DoingNoLabel: Story = {
  args: {
    activeWork: { ...activeWork, label: null },
  },
};

/** 止めると、記録するために計測中の記録を渡す */
export const Stop: Story = {
  args: {
    activeWork,
  },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "計測を終了" }),
    );

    await expect(args.onStop).toHaveBeenCalledWith(activeWork);
  },
};
