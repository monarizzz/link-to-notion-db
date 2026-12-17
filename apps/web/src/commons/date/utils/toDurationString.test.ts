import { describe, expect, it } from "vitest";

import { toDurationString } from "./toDurationString";

describe("toDurationString", () => {
  it("時・分・秒をそれぞれ書く", () => {
    expect(toDurationString((1 * 60 * 60 + 30 * 60 + 5) * 1000)).toBe(
      "PT1H30M5S",
    );
  });

  it("24 時間を超えても日にせず時で書く", () => {
    expect(toDurationString(25 * 60 * 60 * 1000)).toBe("PT25H0M0S");
  });

  it("1 秒未満は切り捨てる", () => {
    expect(toDurationString(1999)).toBe("PT0H0M1S");
  });

  it("負の値は 0 にする", () => {
    expect(toDurationString(-1000)).toBe("PT0H0M0S");
  });
});
