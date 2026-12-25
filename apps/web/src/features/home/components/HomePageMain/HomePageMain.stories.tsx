import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import dayjs from "dayjs";
import {
  expect,
  fn,
  mocked,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test";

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
    activeWorks: [],
    onActiveWorkStarted: fn(),
    onActiveWorkFinished: fn(),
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
        label: null,
      },
    ],
    todayRange: {
      from: new Date("2026-05-03T00:00:00+09:00").getTime(),
      to: new Date("2026-05-04T00:00:00+09:00").getTime(),
    },
    onWorkRecordsChanged: () => {},
  },
};

/** 開始に失敗したあと、同じラベルで押し直すと同じ id、ラベルを変えると別の id で送る */
export const RetryStart: Story = {
  args: Default.args,
  beforeEach: () => {
    const originalFetch = window.fetch;
    spyOn(window, "fetch").mockImplementation(async (input, init) =>
      String(input).includes("/api/active-work")
        ? new Response("Internal Server Error", { status: 500 })
        : originalFetch(input, init),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const getSentStarts = (): { id: string; label_id: string | null }[] =>
      mocked(window.fetch)
        .mock.calls.filter(([input]) =>
          String(input).includes("/api/active-work"),
        )
        .map(([, init]) => JSON.parse(String(init?.body)));
    const start = async (sentCount: number) => {
      await userEvent.click(canvas.getByRole("button", { name: "計測を開始" }));
      await waitFor(() => expect(getSentStarts()).toHaveLength(sentCount));
      await canvas.findByText(
        "計測を開始できませんでした。もう一度お試しください。",
      );
      /* 送信中は押せないので、終わるのを待つ */
      await waitFor(() =>
        expect(
          canvas.getByRole("button", { name: "計測を開始" }),
        ).toBeEnabled(),
      );
    };

    await start(1);
    await start(2);
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "会議" }));
    await start(3);

    const [first, retried, relabeled] = getSentStarts();
    await expect(first.id).toBeTruthy();
    await expect(retried.id).toBe(first.id);
    await expect(relabeled.label_id).toBe("2");
    await expect(relabeled.id).not.toBe(first.id);
  },
};

/** すでに終了した計測なら別の id で始め直し、それに失敗して押し直しても、始め直した id で送る */
export const RetryRestart: Story = {
  args: Default.args,
  beforeEach: () => {
    const originalFetch = window.fetch;
    let sentCount = 0;
    spyOn(window, "fetch").mockImplementation(async (input, init) => {
      if (!String(input).includes("/api/active-work")) {
        return originalFetch(input, init);
      }
      sentCount += 1;
      return new Response(null, { status: sentCount === 1 ? 409 : 500 });
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "計測を開始" });
    const getSentIds = () =>
      mocked(window.fetch)
        .mock.calls.filter(([input]) =>
          String(input).includes("/api/active-work"),
        )
        .map(([, init]) => JSON.parse(String(init?.body)).id);

    /* 1 回目の開始が 409 になり、続けて始め直す */
    await userEvent.click(button);
    await waitFor(() => expect(getSentIds()).toHaveLength(2));
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);
    await waitFor(() => expect(getSentIds()).toHaveLength(3));

    const [finishedId, restartedId, retriedId] = getSentIds();
    await expect(restartedId).not.toBe(finishedId);
    await expect(retriedId).toBe(restartedId);
  },
};

/** ページを開いたときに計測中なら、その開始時刻とラベルで計測中の表示にする */
export const RestoredActiveWork: Story = {
  args: {
    ...Default.args,
    activeWorks: [
      {
        id: "active-1",
        started_at: "2026-05-03T01:00:00.000Z",
        label: { id: "1", name: "開発", color: "#4A90D9" },
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    /* 表示する時刻は実行環境のタイムゾーンで変わるので、形だけを確かめる */
    await expect(await canvas.findByText(/^\d{2}:\d{2}~$/)).toBeInTheDocument();
    await expect(canvas.queryByText("何をしますか？")).toBeNull();
  },
};

/** ページの見出しと、計測・今日の集計・カレンダーのまとまりを、名前の付いたタグで書く */
export const Landmarks: Story = {
  args: Default.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { level: 1, name: "作業記録" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("region", { name: "計測" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("complementary", { name: "TODAY" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("region", { name: "カレンダー" }),
    ).toBeInTheDocument();
  },
};

/** 計測中の記録が複数あれば、開始が最も新しいものを出す */
export const LatestActiveWork: Story = {
  args: {
    ...Default.args,
    activeWorks: [
      {
        id: "active-2",
        started_at: "2026-05-03T03:00:00.000Z",
        label: { id: "2", name: "会議", color: "#E5A04B" },
      },
      {
        id: "active-1",
        started_at: "2026-05-03T01:00:00.000Z",
        label: { id: "1", name: "開発", color: "#4A90D9" },
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* 表示する時刻は実行環境のタイムゾーンで変わるので、同じタイムゾーンで期待する文言を作る */
    const startText = (startedAt: string) =>
      `${dayjs(startedAt).format("HH:mm")}~`;

    await expect(
      await canvas.findByText(startText("2026-05-03T03:00:00.000Z")),
    ).toBeInTheDocument();
    await expect(
      canvas.queryByText(startText("2026-05-03T01:00:00.000Z")),
    ).toBeNull();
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
