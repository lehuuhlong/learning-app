import { describe, expect, it } from "vitest";

import { asAnswers, asResult, formatClock, secondsLeft, sectionMinimum } from "./shared";

describe("secondsLeft", () => {
  const start = "2026-12-14T10:00:00.000Z";
  const at = (iso: string) => Date.parse(iso);

  it("counts down from the section length", () => {
    expect(secondsLeft(20, start, at("2026-12-14T10:00:00.000Z"))).toBe(1200);
    expect(secondsLeft(20, start, at("2026-12-14T10:05:30.000Z"))).toBe(870);
  });

  it("never goes below zero", () => {
    expect(secondsLeft(20, start, at("2026-12-14T11:00:00.000Z"))).toBe(0);
  });

  it("gives the full time to a section that has not started", () => {
    expect(secondsLeft(30, undefined, Date.now())).toBe(1800);
  });
});

describe("formatClock", () => {
  it("pads minutes and seconds", () => {
    expect(formatClock(1200)).toBe("20:00");
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(-3)).toBe("00:00");
  });
});

describe("sectionMinimum", () => {
  const scoring = { sections: { language_reading: 120, listening: 60 }, pass_total: 80, pass_section: 19, pass_section_by: { language_reading: 38 } };
  it("uses the per-section minimum when there is one", () => {
    expect(sectionMinimum(scoring, "language_reading")).toBe(38);
    expect(sectionMinimum(scoring, "listening")).toBe(19);
  });
});

describe("stored json", () => {
  it("keeps only numeric question ids with numeric choices", () => {
    expect(asAnswers({ "12": 1, abc: 2, "13": "x", "14": 0 })).toEqual({ "12": 1, "14": 0 });
    expect(asAnswers(null)).toEqual({});
    expect(asAnswers([1, 2])).toEqual({});
  });

  it("reads a result and rejects anything else", () => {
    const r = asResult({ total: 114, max: 180, pass_total: 80, passed: true, sections: { listening: { score: 30, max: 60, raw: 12, raw_max: 24 } } });
    expect(r?.passed).toBe(true);
    expect(r?.sections.listening?.score).toBe(30);
    expect(asResult(null)).toBeNull();
    expect(asResult({ total: "1" })).toBeNull();
  });
});
