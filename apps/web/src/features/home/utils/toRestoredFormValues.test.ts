import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { toRestoredFormValues } from "./toRestoredFormValues";

describe("toRestoredFormValues", () => {
  it("計測中の記録の開始時刻とラベルを、フォームの start と label にする", () => {
    const values = toRestoredFormValues({
      started_at: "2026-12-13T01:00:00.000Z",
      label: { id: "1", name: "開発", color: "#111111" },
    });

    expect(dayjs(values.start).toISOString()).toBe("2026-12-13T01:00:00.000Z");
    expect(values.label).toBe("1");
  });

  it("ラベルが無ければ label を空にする", () => {
    const values = toRestoredFormValues({
      started_at: "2026-12-13T01:00:00.000Z",
      label: null,
    });

    expect(values.label).toBeUndefined();
  });

  it("計測中でなければ空にする", () => {
    expect(toRestoredFormValues(null)).toEqual({});
  });
});
