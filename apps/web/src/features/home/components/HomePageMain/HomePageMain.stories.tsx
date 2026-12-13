import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import HomePageMain from "./HomePageMain";

const meta = {
  component: HomePageMain,
  parameters: {
    layout: "fullscreen",
    nextjs: {
      appDirectory: true,
      navigation: {
        pathname: "/",
      },
    },
  },
  args: {
    activeWork: null,
    onActiveWorkChanged: fn(),
    onLabelsChanged: fn(async () => undefined),
  },
} satisfies Meta<typeof HomePageMain>;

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
    today: [
      {
        id: "1",
        title: "朝会",
        started_at: "2026-05-03T09:00:00",
        ended_at: "2026-05-03T09:30:00",
        created_at: "2026-05-01T00:00:00.000Z",
        updated_at: "2026-05-01T00:00:00.000Z",
        labels: [],
      },
    ],
    todayRange: {
      from: new Date("2026-05-03T00:00:00+09:00").getTime(),
      to: new Date("2026-05-04T00:00:00+09:00").getTime(),
    },
    onWorkRecordsChanged: () => {},
  },
};

/** ページを開いたときに計測中なら、その開始時刻とラベルで計測中の表示にする */
export const RestoredActiveWork: Story = {
  args: {
    ...Default.args,
    activeWork: {
      started_at: "2026-05-03T01:00:00.000Z",
      label: { id: "1", name: "開発", color: "#4A90D9" },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    /* 表示する時刻は実行環境のタイムゾーンで変わるので、形だけを確かめる */
    await expect(await canvas.findByText(/^\d{2}:\d{2}~$/)).toBeInTheDocument();
    await expect(canvas.queryByText("何をしますか？")).toBeNull();
  },
};

/** 計測を止めると、記録モーダルを開く */
export const Stop: Story = {
  args: RestoredActiveWork.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "計測を終了" }));

    await expect(
      await canvas.findByText("何をしましたか？"),
    ).toBeInTheDocument();
  },
};

/** 記録モーダルを閉じると、計測中の表示に戻る */
export const StopThenClose: Story = {
  args: RestoredActiveWork.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "計測を終了" }));
    await userEvent.click(
      await canvas.findByRole("button", { name: "閉じる" }),
    );

    await expect(canvas.queryByText("何をしましたか？")).toBeNull();
    await expect(canvas.getByText(/^\d{2}:\d{2}~$/)).toBeInTheDocument();
  },
};
