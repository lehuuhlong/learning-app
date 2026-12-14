import { describe, expect, it } from "vitest";

import { pairTurns } from "./protocol";

describe("pairTurns", () => {
  it("pairs questions with the answer that follows", () => {
    const turns = pairTurns([
      { id: 1, role: "user", content: "q1" },
      { id: 2, role: "assistant", content: "a1" },
      { id: 3, role: "user", content: "q2" },
      { id: 4, role: "assistant", content: "a2" },
    ]);
    expect(turns).toEqual([
      { id: 1, question: "q1", answer: "a1" },
      { id: 3, question: "q2", answer: "a2" },
    ]);
  });

  it("skips a leading answer cut off by the row limit", () => {
    expect(
      pairTurns([
        { id: 2, role: "assistant", content: "a1" },
        { id: 3, role: "user", content: "q2" },
        { id: 4, role: "assistant", content: "a2" },
      ]),
    ).toEqual([{ id: 3, question: "q2", answer: "a2" }]);
  });
});
