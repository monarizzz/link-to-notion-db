import { beforeEach, describe, expect, it, vi } from "vitest";

import getLabels from "@/infra/api/getLabels";
import postLabel from "@/infra/api/postLabel";

import { addLabel } from "./addLabel";

vi.mock("@/infra/api/getLabels", () => ({ default: vi.fn() }));
vi.mock("@/infra/api/postLabel", () => ({ default: vi.fn() }));

const id = "0b0e4a52-8f0c-4a57-9d0e-3f1f5a0c7d11";

const labels = [
  { id: "1", name: "開発", color: "#d4a853" },
  { id: "2", name: "就活", color: "#7a9e7e" },
];

describe("addLabel", () => {
  beforeEach(() => {
    vi.mocked(getLabels).mockReset();
    vi.mocked(postLabel).mockReset();
  });

  it("同名のラベルがあれば作らずにそれを返す", async () => {
    const result = await addLabel(id, " 開発 ", labels);

    expect(result).toBe(labels[0]);
    expect(postLabel).not.toHaveBeenCalled();
  });

  it("無ければ前後の空白を除いた名前と渡した id で、色を指定せずに作る", async () => {
    const created = { id, name: "読書", color: "#8e8e93" };
    vi.mocked(postLabel).mockResolvedValue({
      status: "created",
      label: created,
    });

    const result = await addLabel(id, " 読書 ", labels);

    expect(postLabel).toHaveBeenCalledWith({ id, name: "読書" });
    expect(result).toBe(created);
  });

  it("作成が 409 なら、取り直した一覧から同名のラベルを返す", async () => {
    const latest = { id: "9", name: "読書", color: "#8e8e93" };
    vi.mocked(postLabel).mockResolvedValue({ status: "conflict" });
    vi.mocked(getLabels).mockResolvedValue([...labels, latest]);

    const result = await addLabel(id, "読書", labels);

    expect(result).toEqual(latest);
  });

  it("409 なのに取り直した一覧に無ければ例外にする", async () => {
    vi.mocked(postLabel).mockResolvedValue({ status: "conflict" });
    vi.mocked(getLabels).mockResolvedValue(labels);

    await expect(addLabel(id, "読書", labels)).rejects.toThrow();
  });
});
