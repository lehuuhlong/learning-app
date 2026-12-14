import { describe, expect, it } from "vitest";
import { addDays, computeStreak, formatInterval, localDay } from "./dates";

describe("localDay", () => {
  it("uses the user's time zone, not UTC", () => {
    // 2026-12-14 20:30 UTC is already the 15th in Vietnam (UTC+7).
    const date = new Date("2026-12-14T20:30:00Z");
    expect(localDay("Asia/Ho_Chi_Minh", date)).toBe("2026-12-15");
    expect(localDay("UTC", date)).toBe("2026-12-14");
  });
  it("falls back to Vietnam time for an unknown zone", () => {
    expect(localDay("Mars/Olympus", new Date("2026-12-14T20:30:00Z"))).toBe("2026-12-15");
  });
});

describe("computeStreak", () => {
  it("counts consecutive days ending today", () => {
    expect(computeStreak(["2026-12-12", "2026-12-13", "2026-12-14"], "2026-12-14").current).toBe(3);
  });
  it("keeps the streak alive until the end of today", () => {
    expect(computeStreak(["2026-12-12", "2026-12-13"], "2026-12-14").current).toBe(2);
  });
  it("breaks after a missed day", () => {
    expect(computeStreak(["2026-12-11", "2026-12-12"], "2026-12-14").current).toBe(0);
  });
  it("reports the longest run", () => {
    const days = ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-12-14"];
    expect(computeStreak(days, "2026-12-14")).toEqual({ current: 1, longest: 4 });
  });
  it("handles month boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(computeStreak(["2026-11-30", "2026-12-01"], "2026-12-01").current).toBe(2);
  });
});

describe("formatInterval", () => {
  it("formats minutes, days and months", () => {
    expect(formatInterval(10 * 60000)).toBe("10 phút");
    expect(formatInterval(3 * 86400000)).toBe("3 ngày");
    expect(formatInterval(65 * 86400000)).toBe("2 tháng");
  });
});
