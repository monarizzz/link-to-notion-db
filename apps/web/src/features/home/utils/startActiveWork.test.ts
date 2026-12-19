import { describe, expect, it, vi } from "vitest";

import postActiveWork from "@/infra/api/postActiveWork";

import { startActiveWork } from "./startActiveWork";

vi.mock("@/infra/api/postActiveWork", () => ({ default: vi.fn() }));

const activeWork = {
  id: "active-1",
  started_at: "2026-12-13T01:00:00.000Z",
  label: { id: "1", name: "開発", color: "#4A90D9" },
  is_label_not_found: false,
};

describe("startActiveWork", () => {
  it("選んだラベルを label_id にして送り、作った計測中の記録を返す", async () => {
    vi.mocked(postActiveWork).mockResolvedValue(activeWork);

    const result = await startActiveWork("1");

    expect(postActiveWork).toHaveBeenCalledWith({ label_id: "1" });
    expect(result).toEqual(activeWork);
  });

  it.each([
    ["undefined", undefined],
    ["空文字", ""],
  ])("ラベルが %s なら label_id を null にする", async (_, label) => {
    vi.mocked(postActiveWork).mockResolvedValue({ ...activeWork, label: null });

    await startActiveWork(label);

    expect(postActiveWork).toHaveBeenLastCalledWith({ label_id: null });
  });
});
