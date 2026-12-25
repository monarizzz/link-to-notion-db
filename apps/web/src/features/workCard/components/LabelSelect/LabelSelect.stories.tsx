import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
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

import LabelSelect from "./LabelSelect";

const meta: Meta<typeof LabelSelect> = {
  title: "features/modal/components/LabelSelect",
  component: LabelSelect,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    value: undefined,
    onChange: fn(),
    onLabelsChanged: fn(async () => undefined),
  },
  /* 選んだラベルを表示に反映するため、値を Story の中で持つ */
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <LabelSelect
        {...args}
        value={value}
        onChange={(id) => {
          setValue(id);
          args.onChange(id);
        }}
      />
    );
  },
};

export default meta;

type Story = StoryObj<typeof LabelSelect>;

export const Default: Story = {
  args: {
    labels: [
      {
        id: "1",
        name: "仕事",
        color: "#4A90D9",
      },
      {
        id: "2",
        name: "プライベート",
        color: "#E5A04B",
      },
      {
        id: "3",
        name: "勉強",
        color: "#5BB98C",
      },
      {
        id: "4",
        name: "健康",
        color: "#D9534F",
      },
    ],
    placeholder: "ラベルを選択",
    selectLabel: "ラベル",
  },
};

export const Empty: Story = {
  args: {
    labels: [],
    placeholder: "ラベルを選択",
    selectLabel: "ラベル",
  },
};

/** 追加に失敗したあと、同じ名前でやり直すと同じ id、違う名前なら別の id で送る */
export const RetryCreate: Story = {
  args: Default.args,
  beforeEach: () => {
    const originalFetch = window.fetch;
    spyOn(window, "fetch").mockImplementation(async (input, init) =>
      String(input).includes("/api/labels")
        ? new Response("Internal Server Error", { status: 500 })
        : originalFetch(input, init),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const getSentLabels = (): { id: string; name: string }[] =>
      mocked(window.fetch)
        .mock.calls.filter(([input]) => String(input).includes("/api/labels"))
        .map(([, init]) => JSON.parse(String(init?.body)));
    const create = async (name: string, sentCount: number) => {
      await userEvent.click(canvas.getByRole("combobox"));
      await userEvent.type(
        await screen.findByPlaceholderText("検索・追加"),
        name,
      );
      await userEvent.click(
        await screen.findByRole("option", { name: `「${name}」を追加` }),
      );
      await waitFor(() => expect(getSentLabels()).toHaveLength(sentCount));
      await canvas.findByText("ラベルを追加できませんでした");
    };

    await create("読書", 1);
    await create("読書", 2);
    await create("散歩", 3);

    const [first, retried, renamed] = getSentLabels();
    await expect(first.id).toBeTruthy();
    await expect(retried).toEqual(first);
    await expect(renamed.name).toBe("散歩");
    await expect(renamed.id).not.toBe(first.id);
  },
};
