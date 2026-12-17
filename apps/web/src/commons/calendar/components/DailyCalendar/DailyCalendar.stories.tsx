import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import DailyCalendar from "./DailyCalendar";

/** 2026-11-28 0:00 (JST) */
const from = Date.parse("2026-11-28T00:00:00+09:00");
const DAY_MS = 24 * 60 * 60 * 1000;
const range = { from, to: from + DAY_MS };

const record = (
  id: string,
  title: string | null,
  start: string,
  end: string,
  color?: string,
) => ({
  id,
  title,
  started_at: `2026-11-28T${start}:00+09:00`,
  ended_at: `2026-11-28T${end}:00+09:00`,
  created_at: "2026-11-28T00:00:00.000Z",
  updated_at: "2026-11-28T00:00:00.000Z",
  label: color ? { id: `label-${id}`, name: "ラベル", color } : null,
});

const meta = {
  component: DailyCalendar,
  parameters: {
    layout: "fullscreen",
  },
  beforeEach: () => {
    /* spyOn(Date, "now") だとテストが終わらなくなるため、直接差し替えて後で戻す */
    const realNow = Date.now;
    Date.now = () => Date.parse("2026-11-28T19:48:00+09:00");
    return () => {
      Date.now = realNow;
    };
  },
  args: {
    range,
    records: [
      record("1", "履修登録", "09:00", "10:00", "#5A9EEF"),
      record("2", "UIデザインの修正", "10:30", "11:30"),
      record("3", "コードレビュー", "13:00", "14:00", "#FFB547"),
      record("4", "面接準備", "16:00", "16:05", "#32D583"),
    ],
  },
} satisfies Meta<typeof DailyCalendar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 今日の記録を一覧（ol）の項目として書く */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const list = await within(canvasElement).findByRole("list");
    await expect(within(list).getAllByRole("listitem")).toHaveLength(4);
  },
};

export const Empty: Story = {
  args: { records: [] },
};

/** 前日から続く記録は 0:00 から、翌日へ続く記録は 24:00 までを表示する */
export const AcrossMidnight: Story = {
  args: {
    records: [
      {
        ...record("5", "夜更かしの作業", "00:00", "01:30", "#B07AA8"),
        started_at: "2026-11-27T23:00:00+09:00",
      },
      {
        ...record("6", "深夜作業", "23:00", "23:59", "#C2714F"),
        ended_at: "2026-11-29T01:00:00+09:00",
      },
    ],
  },
};

/** ドラッグ（タッチはタップ）で時間帯を選べる */
export const Selectable: Story = {
  args: { onSelectChange: fn(), onSelectEnd: fn() },
  play: async ({ args, canvasElement }) => {
    const area = await waitFor(() => {
      const element =
        canvasElement.querySelector<HTMLElement>(".cursor-pointer");
      if (!element) throw new Error("選択できる範囲がありません");
      return element;
    });
    const { top, height } = area.getBoundingClientRect();
    /* 1 時間あたりの高さ（px）。画面の高さで変わる */
    const h = height / 24;

    /* 記録の上でも、選択できる範囲に操作が届く */
    const recordRect = within(canvasElement)
      .getByText("履修登録")
      .getBoundingClientRect();
    await expect(
      document.elementFromPoint(
        recordRect.left + recordRect.width / 2,
        recordRect.top + recordRect.height / 2,
      ),
    ).toBe(area);
    const pointer = { button: 0, pointerId: 1, pointerType: "mouse" };
    const hour = (h: number) => from + h * 60 * 60 * 1000;

    /* 7:00 の枠から 9:30 の枠までドラッグすると 7:00 - 9:45 */
    await fireEvent.pointerDown(area, {
      ...pointer,
      clientY: top + 7 * h + 2,
    });
    await fireEvent.pointerMove(area, { ...pointer, clientY: top + 9.6 * h });
    /* ドラッグ中も選んでいる時間帯を受け取れる */
    await expect(args.onSelectChange).toHaveBeenLastCalledWith({
      start: hour(7),
      end: hour(9.75),
    });
    await fireEvent.pointerUp(area, { ...pointer, clientY: top + 9.6 * h });
    await expect(args.onSelectEnd).toHaveBeenLastCalledWith({
      start: hour(7),
      end: hour(9.75),
    });

    /* 上へドラッグしても開始と終了が入れ替わる */
    await fireEvent.pointerDown(area, {
      ...pointer,
      clientY: top + 3 * h + 2,
    });
    await fireEvent.pointerUp(area, { ...pointer, clientY: top + 2 * h + 2 });
    await expect(args.onSelectEnd).toHaveBeenLastCalledWith({
      start: hour(2),
      end: hour(3.25),
    });

    /* タップは指を離した位置の 1 枠 */
    const touch = { ...pointer, pointerId: 2, pointerType: "touch" };
    await fireEvent.pointerDown(area, { ...touch, clientY: top + 12 * h + 2 });
    await fireEvent.pointerUp(area, { ...touch, clientY: top + 12 * h + 4 });
    await expect(args.onSelectEnd).toHaveBeenLastCalledWith({
      start: hour(12),
      end: hour(12.25),
    });

    /* 指が動いたらスクロールとみなして選ばない */
    await fireEvent.pointerDown(area, { ...touch, clientY: top + 14 * h });
    await fireEvent.pointerUp(area, { ...touch, clientY: top + 15 * h });
    await expect(args.onSelectEnd).toHaveBeenCalledTimes(3);
  },
};

/** 作業記録をクリックすると、その記録を受け取れる。記録の上では時間帯の選択は始まらない */
export const RecordClickable: Story = {
  args: { onSelectEnd: fn(), onRecordClick: fn() },
  play: async ({ args, canvasElement }) => {
    const block = await within(canvasElement).findByRole("button", {
      name: /履修登録/,
    });

    await fireEvent.click(block);

    await expect(args.onRecordClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: "1" }),
    );
    await expect(args.onSelectEnd).not.toHaveBeenCalled();
  },
};

/** 渡した時間帯を示す */
export const Highlight: Story = {
  args: {
    highlight: {
      start: Date.parse("2026-11-28T11:00:00+09:00"),
      end: Date.parse("2026-11-28T12:45:00+09:00"),
    },
  },
};

/** 選んだ時間帯が表示する日と重ならなければ示さない */
export const HighlightOutOfRange: Story = {
  args: {
    highlight: {
      start: Date.parse("2026-11-27T11:00:00+09:00"),
      end: Date.parse("2026-11-27T12:45:00+09:00"),
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText(/12:45/)).toBeNull();
  },
};
