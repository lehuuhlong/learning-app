import { distractors, kanaTiles, shortMeaning, shuffle, type GameWord } from "./round";

/** Everything random about a round is drawn when it starts, so a stage only has to show it. */

export type ChoiceQuestion = { word: GameWord; options: GameWord[] };
export type TaikoQuestion = { word: GameWord; shown: GameWord; truth: boolean };
export type SpellQuestion = { word: GameWord; tiles: string[] };
export type Card = { key: string; word: GameWord; side: "ja" | "vi" };

type Random = () => number;

export function choiceQuestions(
  words: readonly GameWord[],
  pool: readonly GameWord[],
  options: number,
  random: Random = Math.random,
): ChoiceQuestion[] {
  return words.map((word) => ({
    word,
    options: shuffle([word, ...distractors(word, pool, options - 1, random)], random),
  }));
}

const syllables = (w: GameWord) => (w.hanViet ?? "").split(/\s+/).length;
const sameHanViet = (a: GameWord, b: GameWord) => a.hanViet?.toUpperCase() === b.hanViet?.toUpperCase();

/** Readings as long as the right one come first: a shorter or longer one gives itself away. */
export function hanVietQuestions(
  words: readonly GameWord[],
  pool: readonly GameWord[],
  options: number,
  random: Random = Math.random,
): ChoiceQuestion[] {
  const usable = pool.filter((w) => w.hanViet);
  return words.map((word) => {
    const alike = usable.filter((w) => syllables(w) === syllables(word));
    const wrong = distractors(word, alike, options - 1, random, sameHanViet);
    if (wrong.length < options - 1) {
      const more = usable.filter((w) => !alike.includes(w));
      wrong.push(...distractors(word, more, options - 1 - wrong.length, random, sameHanViet));
    }
    return { word, options: shuffle([word, ...wrong], random) };
  });
}

/** Half the beats are true, in random order, so neither drum side is the safer guess. */
export function taikoQuestions(
  words: readonly GameWord[],
  pool: readonly GameWord[],
  random: Random = Math.random,
): TaikoQuestion[] {
  const truths = shuffle(
    words.map((_, i) => i % 2 === 0),
    random,
  );
  return words.map((word, i) => {
    const other = truths[i] ? undefined : distractors(word, pool, 1, random)[0];
    return { word, shown: other ?? word, truth: !other };
  });
}

export function spellQuestions(words: readonly GameWord[], random: Random = Math.random): SpellQuestion[] {
  return words.map((word) => ({ word, tiles: kanaTiles(word.reading, word.reading.length > 5 ? 2 : 3, random) }));
}

export function deal(words: readonly GameWord[], random: Random = Math.random): Card[] {
  return shuffle(
    words.flatMap((word) => [
      { key: `${word.id}-ja`, word, side: "ja" as const },
      { key: `${word.id}-vi`, word, side: "vi" as const },
    ]),
    random,
  );
}

/** A word card and a meaning card that fit. Two words may read the same in Vietnamese: either card is right. */
export function isPair(a: Card, b: Card): boolean {
  return a.side !== b.side && shortMeaning(a.word.meaning) === shortMeaning(b.word.meaning);
}
