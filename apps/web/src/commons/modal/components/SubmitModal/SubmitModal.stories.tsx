import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useForm, useFormContext, FormProvider } from "react-hook-form";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import SubmitModal from "./SubmitModal";

const meta: Meta<typeof SubmitModal> = {
  component: SubmitModal,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => {
      const methods = useForm({
        defaultValues: {
          start: "2026-03-23T09:00:00.000+0900",
          end: "2026-03-24T11:00:00.000+0900",
          label: "1",
        },
      });
      return (
        <FormProvider {...methods}>
          <Story />
        </FormProvider>
      );
    },
  ],
};

export default meta;

type Story = StoryObj<typeof SubmitModal>;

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
    isOpenModal: true,
    onClose: () => {},
  },
  /** 問いかけが、作業内容の入力欄の名前になる */
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("textbox", { name: "何をしましたか？" }),
    ).toBeInTheDocument();
  },
};

/** 既存の記録を編集するときは削除ボタンを出す */
export const Editing: Story = {
  args: { ...Default.args, onDelete: fn() },
};

/** モーダルとして開き、削除ボタンではなく作業内容の入力欄にフォーカスを移す */
export const FocusTitleOnOpen: Story = {
  args: Editing.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("dialog", { name: "作業の記録" }).matches(":modal"),
    ).toBe(true);
    await waitFor(() =>
      expect(
        canvas.getByRole("textbox", { name: "何をしましたか？" }),
      ).toHaveFocus(),
    );
  },
};

/** Esc キーで閉じようとすると onClose を呼び、閉じるかどうかは isOpenModal に任せる */
export const CloseWithEscape: Story = {
  args: { ...Default.args, onClose: fn() },
  play: async ({ args, canvasElement }) => {
    const dialog = within(canvasElement).getByRole("dialog");

    /* userEvent で Esc キーを押しても、ブラウザは dialog に cancel を送らないため、直接送る */
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));

    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(dialog).toHaveAttribute("open");
  },
};

/** 送信が終わらないままにする */
const submitPending = fn(() => new Promise<void>(() => {}));

/** 送信中は「これでOK！」を押せず、連打しても 1 回だけ送る */
export const Submitting: Story = {
  args: Default.args,
  decorators: [
    (Story) => {
      const methods = useFormContext();
      return (
        <form onSubmit={methods.handleSubmit(submitPending)}>
          <Story />
        </form>
      );
    },
  ],
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", {
      name: "これでOK！",
    });

    await userEvent.dblClick(button);

    await waitFor(() => expect(button).toBeDisabled());
    await expect(submitPending).toHaveBeenCalledTimes(1);
  },
};

// useForm は errors の参照が変わるたびに formState を更新するため、描画ごとに作り直さない
const invalidTimeErrors = {
  end: {
    type: "custom",
    message: "開始時間は終了時間より前にしてください",
  },
};

export const InvalidTime: Story = {
  args: Default.args,
  decorators: [
    (Story) => {
      const methods = useForm({
        defaultValues: {
          start: "2026-03-24T11:00:00.000+0900",
          end: "2026-03-24T09:00:00.000+0900",
          label: "1",
        },
        errors: invalidTimeErrors,
      });
      return (
        <FormProvider {...methods}>
          <Story />
        </FormProvider>
      );
    },
  ],
};
