import { describe, expect, it, vi } from "vitest";

import postFinishActiveWork from "@/infra/api/postFinishActiveWork";

import { saveMeasuredWorkRecord } from "./saveMeasuredWorkRecord";

vi.mock("@/infra/api/postFinishActiveWork", () => ({ default: vi.fn() }));

describe("saveMeasuredWorkRecord", () => {
  it("フォームの値を、計測を終える API の入力にして、計測中の記録の id とともに送る", async () => {
    vi.mocked(postFinishActiveWork).mockResolvedValue({ status: "notFound" });

    const result = await saveMeasuredWorkRecord("active-1", {
      start: "2026-12-13T10:00:00.000+09:00",
      end: "2026-12-13T11:00:00.000+09:00",
      label: "1",
      title: "設計",
    });

    expect(postFinishActiveWork).toHaveBeenCalledWith("active-1", {
      title: "設計",
      started_at: "2026-12-13T10:00:00.000+09:00",
      ended_at: "2026-12-13T11:00:00.000+09:00",
      label_id: "1",
    });
    expect(result).toEqual({ status: "notFound" });
  });

  it("ラベルが無ければ label_id を null にする", async () => {
    vi.mocked(postFinishActiveWork).mockResolvedValue({ status: "notFound" });

    await saveMeasuredWorkRecord("active-1", {
      start: "2026-12-13T10:00:00.000+09:00",
      end: "2026-12-13T11:00:00.000+09:00",
    });

    expect(postFinishActiveWork).toHaveBeenLastCalledWith(
      "active-1",
      expect.objectContaining({ label_id: null }),
    );
  });
});
