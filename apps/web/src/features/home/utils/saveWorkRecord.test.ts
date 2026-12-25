import { beforeEach, describe, expect, it, vi } from "vitest";

import patchWorkRecord from "@/infra/api/patchWorkRecord";
import postWorkRecord from "@/infra/api/postWorkRecord";

import { saveWorkRecord } from "./saveWorkRecord";

vi.mock("@/infra/api/postWorkRecord", () => ({ default: vi.fn() }));
vi.mock("@/infra/api/patchWorkRecord", () => ({ default: vi.fn() }));

const id = "0b0e4a52-8f0c-4a57-9d0e-3f1f5a0c7d11";

const data = {
  start: "2026-10-26T10:00:00+09:00",
  end: "2026-10-26T11:00:00+09:00",
  title: "実装",
  label: "1",
};

const workRecord = {
  id,
  title: "実装",
  started_at: "2026-10-26T01:00:00.000Z",
  ended_at: "2026-10-26T02:00:00.000Z",
  created_at: "2026-10-26T02:00:00.000Z",
  updated_at: "2026-10-26T02:00:00.000Z",
  label: { id: "1", name: "開発", color: "#4A90D9" },
  is_label_not_found: false,
};

const input = {
  title: "実装",
  started_at: data.start,
  ended_at: data.end,
  label_id: "1",
};

describe("saveWorkRecord", () => {
  beforeEach(() => {
    vi.mocked(postWorkRecord).mockReset();
    vi.mocked(patchWorkRecord).mockReset();
  });

  it("渡した id で作り、上書きはしない", async () => {
    vi.mocked(postWorkRecord).mockResolvedValue({
      status: "created",
      workRecord,
    });

    await saveWorkRecord(id, data);

    expect(postWorkRecord).toHaveBeenCalledWith({ id, ...input });
    expect(patchWorkRecord).not.toHaveBeenCalled();
  });

  it("すでに同じ内容で作られていれば、上書きしない", async () => {
    vi.mocked(postWorkRecord).mockResolvedValue({
      status: "alreadyCreated",
      workRecord,
    });

    await saveWorkRecord(id, data);

    expect(patchWorkRecord).not.toHaveBeenCalled();
  });

  it.each([
    ["タイトル", { title: "レビュー" }],
    ["ラベル", { label: "2" }],
    ["開始日時", { start: "2026-10-26T09:00:00+09:00" }],
    ["終了日時", { end: "2026-10-26T12:00:00+09:00" }],
  ])("すでに作られていて%sが違えば、今の値で上書きする", async (_, changed) => {
    vi.mocked(postWorkRecord).mockResolvedValue({
      status: "alreadyCreated",
      workRecord,
    });
    const changedData = { ...data, ...changed };

    await saveWorkRecord(id, changedData);

    expect(patchWorkRecord).toHaveBeenCalledWith(id, {
      title: changedData.title,
      started_at: changedData.start,
      ended_at: changedData.end,
      label_id: changedData.label,
    });
  });
});
