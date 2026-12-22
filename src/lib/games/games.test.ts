import { describe, expect, it } from "vitest";

import { TOPIC_LABELS } from "@/lib/content/labels";

import { GAMES, pickOfTheDay, starsByTheme, starsFor, THEMES } from "./catalog";
import { dailyQuests, playerLevel } from "./player";
import {
  ambiguous,
  bestCombo,
  distractors,
  kanaTiles,
  parseMemory,
  pickRound,
  playable,
  remember,
  shortMeaning,
  type GameWord,
} from "./round";

const word = (id: number, headword: string, reading: string, meaning: string, hanViet: string | null = null): GameWord => ({
  id,
  slug: `w${id}`,
  headword,
  reading,
  meaning,
  hanViet,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => word(i + 1, `語${i}`, `よみ${i}`, `nghĩa ${i}`));

/** Deterministic random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

describe("catalog", () => {
  it("has unique keys, and themes use known topics", () => {
    expect(new Set(GAMES.map((g) => g.key)).size).toBe(GAMES.length);
    expect(new Set(THEMES.map((t) => t.key)).size).toBe(THEMES.length);
    for (const topic of THEMES.flatMap((t) => t.topics ?? [])) expect(TOPIC_LABELS).toHaveProperty(topic);
  });

  it("gives stars at 60%, 80% and all correct", () => {
    expect([5, 6, 7, 8, 9, 10].map((n) => starsFor(n, 10))).toEqual([0, 1, 1, 2, 2, 3]);
    expect([3, 4, 5, 6].map((n) => starsFor(n, 6))).toEqual([0, 1, 2, 3]);
    expect(starsFor(0, 0)).toBe(0);
  });

  it("adds stars per theme", () => {
    const totals = starsByTheme([
      { game: "taiko", theme: "food", stars: 2 },
      { game: "cards", theme: "food", stars: 3 },
      { game: "cards", theme: "time", stars: 1 },
    ]);
    expect(Object.fromEntries(totals)).toEqual({ food: 5, time: 1 });
  });

  it("suggests an open theme, changing with the day", () => {
    const open = ["mix", "food", "time"] as const;
    const picks = ["2026-12-22", "2026-12-23"].map((d) => pickOfTheDay(d, open));
    for (const p of picks) expect(["food", "time"]).toContain(p.theme.key);
    expect(picks[0]!.game.key).not.toBe(picks[1]!.game.key);
    expect(pickOfTheDay("2026-12-22", []).theme.key).toBe("mix");
  });
});

describe("words for a round", () => {
  it("shortens meanings without emptying them", () => {
    expect(shortMeaning("kéo; tra (từ điển); bị (cảm)")).toBe("kéo");
    expect(shortMeaning("vé (tàu, xe)")).toBe("vé");
    expect(shortMeaning("(tiền tố lịch sự)")).toBe("(tiền tố lịch sự)");
  });

  it("treats shared glosses and homophones as the same answer", () => {
    expect(ambiguous(word(1, "着る", "きる", "mặc"), word(2, "切る", "きる", "cắt"))).toBe(true);
    expect(ambiguous(word(1, "嬉しい", "うれしい", "vui mừng, vui"), word(2, "楽しい", "たのしい", "vui; thú vị"))).toBe(true);
    expect(ambiguous(word(1, "犬", "いぬ", "con chó"), word(2, "猫", "ねこ", "con mèo"))).toBe(false);
  });

  it("never offers a wrong answer that is also right, or the same one twice", () => {
    const target = word(1, "美しい", "うつくしい", "đẹp");
    const pool = [target, word(2, "綺麗", "きれい", "đẹp, sạch"), word(3, "犬", "いぬ", "chó"), word(4, "狗", "いぬ2", "chó"), word(5, "猫", "ねこ", "mèo")];
    for (let seed = 1; seed < 30; seed++) {
      const meanings = distractors(target, pool, 3, seeded(seed)).map((w) => w.meaning);
      expect(meanings.sort()).toEqual(["chó", "mèo"]);
    }
  });

  it("knows which stall can ask about a word", () => {
    expect(playable("daruma", word(1, "学校", "がっこう", "trường", "HỌC HIỆU"))).toBe(true);
    expect(playable("daruma", word(1, "テレビ", "テレビ", "ti vi"))).toBe(false);
    expect(playable("fireworks", word(1, "テーブル", "テーブル", "cái bàn"))).toBe(true);
    expect(playable("fireworks", word(1, "目", "め", "mắt"))).toBe(false);
    expect(playable("goldfish", word(1, "〜時", "じ", "giờ"))).toBe(false);
  });

  it("brings missed words back, then the least played ones", () => {
    const words = many(30);
    const memory = Object.fromEntries(words.map((w) => [w.id, { seen: w.id <= 15 ? 3 : 0, missed: w.id <= 2 }]));
    const ids = pickRound(words, memory, 10, seeded(7)).map((w) => w.id);
    expect(new Set(ids).size).toBe(10);
    expect(ids).toEqual(expect.arrayContaining([1, 2]));
    expect(ids.filter((id) => id > 15)).toHaveLength(8);
  });

  it("leaves room for other words when many were missed", () => {
    const words = many(30);
    const memory = Object.fromEntries(words.slice(0, 20).map((w) => [w.id, { seen: 1, missed: true }]));
    const ids = pickRound(words, memory, 10, seeded(3)).map((w) => w.id);
    expect(ids.filter((id) => id <= 20)).toHaveLength(5);
  });

  it("remembers results and survives damaged storage", () => {
    const once = remember({}, [{ id: 1, ok: false }]);
    expect(once[1]).toEqual({ seen: 1, missed: true });
    expect(remember(once, [{ id: 1, ok: true }])[1]).toEqual({ seen: 2, missed: false });
    expect(parseMemory("not json")).toEqual({});
    expect(parseMemory('{"1":{"seen":1,"missed":true},"2":5}')).toEqual({ 1: { seen: 1, missed: true } });
  });

  it("makes tiles that can spell the reading, with decoys of the same script", () => {
    const tiles = kanaTiles("がっこう", 3, seeded(5));
    expect(tiles).toHaveLength(7);
    for (const k of "がっこう") expect(tiles).toContain(k);
    expect(kanaTiles("テレビ", 2, seeded(5)).every((k) => /[ァ-ヺー]/.test(k))).toBe(true);
  });

  it("finds the longest run", () => {
    expect(bestCombo([true, true, false, true].map((ok) => ({ ok })))).toBe(2);
    expect(bestCombo([])).toBe(0);
  });
});

describe("player", () => {
  it("levels up at 40, then 60 more, then 80 more", () => {
    expect(playerLevel(0)).toMatchObject({ level: 1, into: 0, needed: 40 });
    expect(playerLevel(39).level).toBe(1);
    expect(playerLevel(40)).toMatchObject({ level: 2, into: 0, needed: 60 });
    expect(playerLevel(100)).toMatchObject({ level: 3, into: 0, needed: 80 });
    expect(playerLevel(100_000).title).toBe("Trưởng hội lễ");
  });

  it("marks quests done and caps their progress", () => {
    const quests = dailyQuests({ reviews: 8, new_cards: 5, games: 1, lessons: 0, xp: 30 });
    expect(quests.map((q) => [q.key, q.value, q.done])).toEqual([
      ["cards", 10, true],
      ["games", 1, false],
      ["lesson", 0, false],
    ]);
  });
});
