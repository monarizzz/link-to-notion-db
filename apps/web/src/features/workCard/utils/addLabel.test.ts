import { beforeEach, describe, expect, it, vi } from "vitest";

import getLabels from "@/infra/api/getLabels";
import postLabel from "@/infra/api/postLabel";
import { LABEL_COLORS } from "@/libs/labels/constants/labelColors";

import { addLabel } from "./addLabel";

vi.mock("@/infra/api/getLabels", () => ({ default: vi.fn() }));
vi.mock("@/infra/api/postLabel", () => ({ default: vi.fn() }));

const labels = [
  { id: "1", name: "開発", color: LABEL_COLORS[0] },
  { id: "2", name: "就活", color: LABEL_COLORS[1] },
];

describe("addLabel", () => {
  beforeEach(() => {
    vi.mocked(getLabels).mockReset();
    vi.mocked(postLabel).mockReset();
  });

  it("同名のラベルがあれば作らずにそれを返す", async () => {
    const result = await addLabel(" 開発 ", labels);

    expect(result).toBe(labels[0]);
    expect(postLabel).not.toHaveBeenCalled();
  });

  it("無ければ前後の空白を除いた名前と、ラベル数に応じた色で作る", async () => {
    const created = { id: "3", name: "読書", color: LABEL_COLORS[2] };
    vi.mocked(postLabel).mockResolvedValue({
      status: "created",
      label: created,
    });

    const result = await addLabel(" 読書 ", labels);

    expect(postLabel).toHaveBeenCalledWith({
      name: "読書",
      color: LABEL_COLORS[2],
    });
    expect(result).toBe(created);
  });

  it("色は候補を使い切ると先頭に戻る", async () => {
    const many = LABEL_COLORS.map((color, i) => ({
      id: String(i),
      name: `ラベル${i}`,
      color,
    }));
    vi.mocked(postLabel).mockResolvedValue({
      status: "created",
      label: { id: "x", name: "読書", color: LABEL_COLORS[0] },
    });

    await addLabel("読書", many);

    expect(postLabel).toHaveBeenCalledWith({
      name: "読書",
      color: LABEL_COLORS[0],
    });
  });

  it("作成が 409 なら、取り直した一覧から同名のラベルを返す", async () => {
    const latest = { id: "9", name: "読書", color: LABEL_COLORS[3] };
    vi.mocked(postLabel).mockResolvedValue({ status: "conflict" });
    vi.mocked(getLabels).mockResolvedValue([...labels, latest]);

    const result = await addLabel("読書", labels);

    expect(result).toEqual(latest);
  });

  it("409 なのに取り直した一覧に無ければ例外にする", async () => {
    vi.mocked(postLabel).mockResolvedValue({ status: "conflict" });
    vi.mocked(getLabels).mockResolvedValue(labels);

    await expect(addLabel("読書", labels)).rejects.toThrow();
  });
});
