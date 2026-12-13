import { describe, expect, it, vi } from "vitest";

import postActiveWork from "@/infra/api/postActiveWork";

import { startActiveWork } from "./startActiveWork";

vi.mock("@/infra/api/postActiveWork", () => ({ default: vi.fn() }));

describe("startActiveWork", () => {
  it("選んだラベルを label_id にして送り、結果をそのまま返す", async () => {
    vi.mocked(postActiveWork).mockResolvedValue({ status: "conflict" });

    const result = await startActiveWork("1");

    expect(postActiveWork).toHaveBeenCalledWith({ label_id: "1" });
    expect(result).toEqual({ status: "conflict" });
  });

  it.each([
    ["undefined", undefined],
    ["空文字", ""],
  ])("ラベルが %s なら label_id を null にする", async (_, label) => {
    vi.mocked(postActiveWork).mockResolvedValue({ status: "conflict" });

    await startActiveWork(label);

    expect(postActiveWork).toHaveBeenLastCalledWith({ label_id: null });
  });
});
