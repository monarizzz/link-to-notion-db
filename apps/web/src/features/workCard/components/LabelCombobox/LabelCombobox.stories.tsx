import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent, within } from "storybook/test";

import LabelCombobox from "./LabelCombobox";

const meta = {
  component: LabelCombobox,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    labels: [
      { id: "1", name: "開発", color: "#d4a853" },
      { id: "2", name: "就活", color: "#7a9e7e" },
      { id: "3", name: "大学", color: "#6b8fbf" },
    ],
    value: undefined,
    placeholder: "作業の種類",
    selectLabel: "種類",
    onSelect: fn(),
    onCreate: fn(),
  },
} satisfies Meta<typeof LabelCombobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = {
  args: { value: "2" },
};

export const Empty: Story = {
  args: { labels: [] },
};

export const Creating: Story = {
  args: { isCreating: true },
};

export const CreateFailed: Story = {
  args: { errorMessage: "ラベルを追加できませんでした" },
};

export const SelectExisting: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "就活" }));

    await expect(args.onSelect).toHaveBeenCalledWith("2");
    await expect(args.onCreate).not.toHaveBeenCalled();
  },
};

export const CreateNew: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("combobox"));
    await userEvent.type(
      await screen.findByPlaceholderText("検索・追加"),
      " 読書 ",
    );
    await userEvent.click(
      await screen.findByRole("option", { name: /「読書」を追加/ }),
    );

    await expect(args.onCreate).toHaveBeenCalledWith("読書");
  },
};

export const NoCreateForExistingName: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("combobox"));
    await userEvent.type(
      await screen.findByPlaceholderText("検索・追加"),
      "開発",
    );

    await expect(
      await screen.findByRole("option", { name: "開発" }),
    ).toBeInTheDocument();
    await expect(
      screen.queryByRole("option", { name: /を追加/ }),
    ).not.toBeInTheDocument();
  },
};
