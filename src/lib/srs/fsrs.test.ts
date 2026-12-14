import { describe, expect, it } from "vitest";

import { newCardState, previewIntervals, Rating, review, State } from "./fsrs";

describe("fsrs", () => {
  const now = new Date("2026-12-14T00:00:00Z");

  it("orders intervals Again < Hard < Good < Easy for a new card", () => {
    const p = previewIntervals(newCardState(now), now);
    expect(p[Rating.Again]).toBeLessThan(p[Rating.Hard]);
    expect(p[Rating.Hard]).toBeLessThan(p[Rating.Good]);
    expect(p[Rating.Good]).toBeLessThan(p[Rating.Easy]);
  });

  it("moves a new card out of the New state and logs the previous state", () => {
    const { card, log } = review(newCardState(now), Rating.Good, now);
    expect(card.state).not.toBe(State.New);
    expect(card.reps).toBe(1);
    expect(log.state).toBe(State.New);
    expect(new Date(card.due).getTime()).toBeGreaterThan(now.getTime());
  });

  it("matches preview and actual review", () => {
    const state = newCardState(now);
    const p = previewIntervals(state, now);
    const { card } = review(state, Rating.Easy, now);
    expect(new Date(card.due).getTime() - now.getTime()).toBe(p[Rating.Easy]);
  });

  it("grows the interval after successive Good reviews", () => {
    let state = newCardState(now);
    let t = now;
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      const { card } = review(state, Rating.Good, t);
      intervals.push(new Date(card.due).getTime() - t.getTime());
      t = new Date(card.due);
      state = card;
    }
    expect(intervals[3]).toBeGreaterThan(intervals[1] ?? 0);
  });
});
