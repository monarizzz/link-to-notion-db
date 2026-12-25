import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import postActiveWork from "@/infra/api/postActiveWork";

import { startActiveWork } from "./startActiveWork";

vi.mock("@/infra/api/postActiveWork", () => ({ default: vi.fn() }));

const id = "0b0e4a52-8f0c-4a57-9d0e-3f1f5a0c7d11";
const now = "2026-12-13T01:00:00.000Z";

const activeWork = {
  id,
  started_at: now,
  label: { id: "1", name: "開発", color: "#4A90D9" },
  is_label_not_found: false,
};

describe("startActiveWork", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(now) });
    vi.mocked(postActiveWork).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("渡した id・今の時刻・選んだラベルを送り、API の結果を返す", async () => {
    vi.mocked(postActiveWork).mockResolvedValue({
      status: "started",
      activeWork,
    });

    const result = await startActiveWork(id, "1");

    expect(postActiveWork).toHaveBeenCalledExactlyOnceWith({
      id,
      started_at: now,
      label_id: "1",
    });
    expect(result).toEqual({ status: "started", activeWork });
  });

  it.each([
    ["undefined", undefined],
    ["空文字", ""],
  ])("ラベルが %s なら label_id を null にする", async (_, label) => {
    vi.mocked(postActiveWork).mockResolvedValue({
      status: "started",
      activeWork: { ...activeWork, label: null },
    });

    await startActiveWork(id, label);

    expect(postActiveWork).toHaveBeenLastCalledWith({
      id,
      started_at: now,
      label_id: null,
    });
  });
});
