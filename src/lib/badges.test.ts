import { describe, expect, it } from "vitest";

import { BADGES, badgeProgress, EMPTY_STATS, getBadge, qualifiedBadges } from "./badges";

describe("badges", () => {
  it("has unique keys and positive goals", () => {
    expect(new Set(BADGES.map((b) => b.key)).size).toBe(BADGES.length);
    for (const b of BADGES) expect(b.goal).toBeGreaterThan(0);
  });

  it("awards nothing to a new learner", () => {
    expect(qualifiedBadges(EMPTY_STATS)).toEqual([]);
  });

  it("awards every tier reached, not only the highest", () => {
    const keys = qualifiedBadges({ ...EMPTY_STATS, reviews: 1200, longest_streak: 7 }).map((b) => b.key);
    expect(keys).toEqual(["first-step", "streak-3", "streak-7", "reviews-100", "reviews-1000"]);
  });

  it("caps progress at the goal", () => {
    const badge = getBadge("words-100")!;
    expect(badgeProgress(badge, { ...EMPTY_STATS, words: 42 })).toEqual({ value: 42, goal: 100 });
    expect(badgeProgress(badge, { ...EMPTY_STATS, words: 420 })).toEqual({ value: 100, goal: 100 });
  });
});
