import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  expect,
  fireEvent,
  fn,
  mocked,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test";

import CalendarSection from "./CalendarSection";

/** 2026-11-28 0:00 (JST) */
const from = Date.parse("2026-11-28T00:00:00+09:00");

const meta = {
  component: CalendarSection,
  parameters: {
    layout: "fullscreen",
  },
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
    ],
    records: [
      {
        id: "1",
        title: "朝会",
        started_at: "2026-11-28T09:00:00+09:00",
        ended_at: "2026-11-28T09:30:00+09:00",
        created_at: "2026-11-28T00:00:00.000Z",
        updated_at: "2026-11-28T00:00:00.000Z",
        label: { id: "2", name: "会議", color: "#E5A04B" },
      },
    ],
    range: { from, to: from + 24 * 60 * 60 * 1000 },
    onWorkRecordsChanged: fn(),
  },
} satisfies Meta<typeof CalendarSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** ドラッグ中は選んでいる時間帯を示し、離すとその時間帯を示したまま記録モーダルが開く */
export const CreateRecord: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const area = await waitFor(() => {
      const element =
        canvasElement.querySelector<HTMLElement>(".cursor-pointer");
      if (!element) throw new Error("選択できる範囲がありません");
      return element;
    });
    const { top, height } = area.getBoundingClientRect();
    /* 1 時間あたりの高さ（px）。画面の高さで変わる */
    const h = height / 24;
    const pointer = { button: 0, pointerId: 1, pointerType: "mouse" };

    /* 7:00 の枠から 9:30 の枠までドラッグすると 7:00 - 9:45 */
    await fireEvent.pointerDown(area, {
      ...pointer,
      clientY: top + 7 * h + 2,
    });
    await fireEvent.pointerMove(area, { ...pointer, clientY: top + 9.6 * h });
    /* 開始と終了の時刻は別の time タグに分かれるため、つながった文字で確かめる */
    await expect(canvasElement).toHaveTextContent("07:00 - 09:45");
    await expect(canvas.queryByText("2時間45分")).toBeNull();

    await fireEvent.pointerUp(area, { ...pointer, clientY: top + 9.6 * h });
    await fireEvent.pointerLeave(area, pointer);

    await expect(await canvas.findByText("2時間45分")).toBeInTheDocument();
    await expect(canvasElement).toHaveTextContent("07:00 - 09:45");
  },
};

/** 保存に失敗して押し直しても、同じ id で送る */
export const RetryCreateRecord: Story = {
  beforeEach: () => {
    const originalFetch = window.fetch;
    spyOn(window, "fetch").mockImplementation(async (input, init) =>
      String(input).includes("/api/work-records")
        ? new Response("Internal Server Error", { status: 500 })
        : originalFetch(input, init),
    );
  },
  play: async (context) => {
    await CreateRecord.play?.(context);
    const canvas = within(context.canvasElement);
    const getSentIds = () =>
      mocked(window.fetch)
        .mock.calls.filter(([input]) =>
          String(input).includes("/api/work-records"),
        )
        .map(([, init]) => JSON.parse(String(init?.body)).id);

    const button = canvas.getByRole("button", { name: "これでOK！" });
    await userEvent.click(button);
    await canvas.findByText("作業記録を保存できませんでした。");
    await userEvent.click(button);

    await waitFor(() => expect(getSentIds()).toHaveLength(2));
    const [firstId, secondId] = getSentIds();
    await expect(firstId).toBeTruthy();
    await expect(secondId).toBe(firstId);
  },
};

/** 作業記録をクリックすると、その記録の値を入れたモーダルが削除ボタンつきで開く */
export const EditRecord: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await fireEvent.click(await canvas.findByRole("button", { name: /朝会/ }));

    await expect(await canvas.findByDisplayValue("朝会")).toBeInTheDocument();
    await expect(canvas.getByText("0時間30分")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "削除" }),
    ).toBeInTheDocument();
  },
};
