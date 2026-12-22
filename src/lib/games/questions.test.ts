import { describe, expect, it } from "vitest";

import { choiceQuestions, deal, hanVietQuestions, spellQuestions, taikoQuestions } from "./questions";
import type { GameWord } from "./round";

const words: GameWord[] = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  slug: `w${i}`,
  headword: `語${i}`,
  reading: `よみ${"あいうえおかきくけこさしすせそたちつてとなにぬね"[i]}`,
  meaning: `nghĩa ${i}`,
  hanViet: i % 2 ? `ÂM${i} ĐÔI` : `ÂM${i}`,
}));
const round = words.slice(0, 10);

describe("questions", () => {
  it("always offers the right answer among distinct options", () => {
    for (const q of [...choiceQuestions(round, words, 5), ...hanVietQuestions(round, words, 5)]) {
      expect(q.options).toHaveLength(5);
      expect(q.options).toContain(q.word);
      expect(new Set(q.options.map((o) => o.meaning)).size).toBe(5);
    }
  });

  it("offers Hán Việt readings of the same length, and falls back when there are too few", () => {
    for (const q of hanVietQuestions(round, words, 4)) {
      expect(new Set(q.options.map((o) => o.hanViet!.split(" ").length)).size).toBe(1);
    }
    const few = [words[0]!, words[1]!, words[3]!, words[5]!];
    expect(hanVietQuestions([words[0]!], few, 4)[0]!.options).toHaveLength(4);
  });

  it("makes half of the drum beats true, and says so correctly", () => {
    const beats = taikoQuestions(round, words);
    expect(beats.filter((b) => b.truth)).toHaveLength(5);
    for (const b of beats) expect(b.truth).toBe(b.shown === b.word);
  });

  it("deals two cards per word and tiles that spell the reading", () => {
    expect(deal(words.slice(0, 6))).toHaveLength(12);
    for (const q of spellQuestions(round)) for (const k of q.word.reading) expect(q.tiles).toContain(k);
  });
});
