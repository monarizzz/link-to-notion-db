import { beforeEach, describe, expect, it, vi } from "vitest";

import deleteActiveWork from "@/infra/api/deleteActiveWork";

import { saveMeasuredWorkRecord } from "./saveMeasuredWorkRecord";
import { saveWorkRecord } from "./saveWorkRecord";

vi.mock("./saveWorkRecord", () => ({ saveWorkRecord: vi.fn() }));
vi.mock("@/infra/api/deleteActiveWork", () => ({ default: vi.fn() }));

const data = {
  start: "2026-12-13T10:00:00.000+09:00",
  end: "2026-12-13T11:00:00.000+09:00",
  label: "1",
  title: "設計",
};

const workRecord = {
  id: "r1",
  title: "設計",
  started_at: "2026-12-13T01:00:00.000Z",
  ended_at: "2026-12-13T02:00:00.000Z",
  created_at: "2026-12-13T02:00:00.000Z",
  updated_at: "2026-12-13T02:00:00.000Z",
  labels: [],
};

describe("saveMeasuredWorkRecord", () => {
  beforeEach(() => {
    vi.mocked(saveWorkRecord).mockReset();
    vi.mocked(deleteActiveWork).mockReset();
  });

  it("作業記録を保存してから、計測中の記録を片付ける", async () => {
    vi.mocked(saveWorkRecord).mockResolvedValue(workRecord);
    vi.mocked(deleteActiveWork).mockResolvedValue();

    const result = await saveMeasuredWorkRecord(data);

    expect(saveWorkRecord).toHaveBeenCalledWith(data);
    expect(deleteActiveWork).toHaveBeenCalledTimes(1);
    expect(vi.mocked(saveWorkRecord).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(deleteActiveWork).mock.invocationCallOrder[0],
    );
    expect(result).toBe(workRecord);
  });

  it("作業記録の保存に失敗したら、計測中の記録を片付けない", async () => {
    vi.mocked(saveWorkRecord).mockRejectedValue(new Error("保存に失敗"));

    await expect(saveMeasuredWorkRecord(data)).rejects.toThrow("保存に失敗");
    expect(deleteActiveWork).not.toHaveBeenCalled();
  });

  it("片付けに失敗しても、保存は成功として返す", async () => {
    vi.mocked(saveWorkRecord).mockResolvedValue(workRecord);
    vi.mocked(deleteActiveWork).mockRejectedValue(new Error("片付けに失敗"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(saveMeasuredWorkRecord(data)).resolves.toBe(workRecord);
  });
});
