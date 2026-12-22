import type { GameKey } from "./catalog";

export type GameWord = {
  id: number;
  slug: string;
  headword: string;
  reading: string;
  meaning: string;
  hanViet: string | null;
};

type Random = () => number;

const KANJI = /\p{Script=Han}/u;
const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;

export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** The meaning short enough for a fish or a card: the first sense, without notes in brackets. */
export function shortMeaning(meaning: string): string {
  const first = meaning.split(";")[0]!;
  const bare = first.replace(/\s*\([^)]*\)/g, "").trim();
  return bare || first.trim();
}

/** Every separate gloss, to tell when two words could both answer the same question. */
function glosses(meaning: string): string[] {
  return meaning
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .split(/[;,/]/)
    .map((g) => g.trim())
    .filter(Boolean);
}

export function ambiguous(a: GameWord, b: GameWord): boolean {
  if (a.id === b.id || a.headword === b.headword || a.reading === b.reading) return true;
  const mine = new Set(glosses(a.meaning));
  return glosses(b.meaning).some((g) => mine.has(g));
}

/** Whether a stall can ask about the word at all. */
export function playable(game: GameKey, word: GameWord): boolean {
  if (/[〜～]/.test(word.headword)) return false;
  if (game === "daruma") return Boolean(word.hanViet) && KANJI.test(word.headword);
  if (game === "fireworks") return KANA_ONLY.test(word.reading) && word.reading.length >= 2 && word.reading.length <= 8;
  return true;
}

/** Up to `count` wrong answers for a word, never one that would also be right. */
export function distractors(
  target: GameWord,
  pool: readonly GameWord[],
  count: number,
  random: Random = Math.random,
  same: (a: GameWord, b: GameWord) => boolean = () => false,
): GameWord[] {
  const out: GameWord[] = [];
  for (const w of shuffle(pool, random)) {
    if (out.length === count) break;
    if (ambiguous(target, w) || same(target, w)) continue;
    // Two identical wrong answers would look like a mistake in the question.
    if (out.some((o) => ambiguous(o, w) || same(o, w))) continue;
    out.push(w);
  }
  return out;
}

/** What this device remembers about a word in the games. */
export type WordMemory = Record<string, { seen: number; missed: boolean }>;

/**
 * Words for one round: up to half are ones missed last time, so a mistake comes back until it is
 * right; the rest are the least played. Words that could be mistaken for each other are kept apart.
 */
export function pickRound(
  words: readonly GameWord[],
  memory: WordMemory,
  size: number,
  random: Random = Math.random,
): GameWord[] {
  const mixed = shuffle(words, random);
  const missed = mixed.filter((w) => memory[w.id]?.missed);
  const rest = mixed
    .filter((w) => !memory[w.id]?.missed)
    .sort((a, b) => (memory[a.id]?.seen ?? 0) - (memory[b.id]?.seen ?? 0));
  const retry = missed.slice(0, Math.ceil(size / 2));
  const ordered = [...retry, ...rest, ...missed.slice(retry.length)];

  const round: GameWord[] = [];
  const clashing: GameWord[] = [];
  for (const w of ordered) {
    if (round.length === size) break;
    (round.some((r) => ambiguous(r, w)) ? clashing : round).push(w);
  }
  // A small set may need them after all; every question still has only one right answer.
  for (const w of clashing) if (round.length < size) round.push(w);
  return shuffle(round, random);
}

const MEMORY_LIMIT = 3000;

export function remember(memory: WordMemory, results: readonly { id: number; ok: boolean }[]): WordMemory {
  const next = { ...memory };
  for (const { id, ok } of results) next[id] = { seen: (next[id]?.seen ?? 0) + 1, missed: !ok };
  const ids = Object.keys(next);
  if (ids.length <= MEMORY_LIMIT) return next;
  // Forget words that are not missed first.
  for (const id of ids.filter((id) => !next[id]!.missed).slice(0, ids.length - MEMORY_LIMIT)) delete next[id];
  return next;
}

export function parseMemory(raw: string): WordMemory {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        ([, v]) => v && typeof v === "object" && typeof v.seen === "number" && typeof v.missed === "boolean",
      ),
    ) as WordMemory;
  } catch {
    return {};
  }
}

const HIRAGANA = [..."あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん"];
const KATAKANA = [..."アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワンー"];

/** The reading's kana plus a few that do not belong, shuffled. */
export function kanaTiles(reading: string, extra: number, random: Random = Math.random): string[] {
  const kana = [...reading];
  const alphabet = /[ァ-ヺー]/.test(reading) ? KATAKANA : HIRAGANA;
  const decoys = shuffle(
    alphabet.filter((k) => !kana.includes(k)),
    random,
  ).slice(0, extra);
  return shuffle([...kana, ...decoys], random);
}

/** Longest run of correct answers. */
export function bestCombo(results: readonly { ok: boolean }[]): number {
  let best = 0;
  let run = 0;
  for (const { ok } of results) {
    run = ok ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
