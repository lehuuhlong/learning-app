import { isJapanese, isKana, toHiragana, toKatakana, toRomaji } from "wanakana";

export { isJapanese, isKana, toHiragana, toKatakana, toRomaji };

/** Romaji for display, e.g. "benkyou" → "benkyō" is not attempted; plain Hepburn as wanakana gives it. */
export function romajiOf(kana: string): string {
  return toRomaji(kana);
}

/**
 * Normalise what a learner typed as a reading so it can be compared with the answer:
 * romaji is converted to hiragana, katakana to hiragana, spaces dropped.
 */
export function normaliseReadingInput(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, "").toLowerCase();
  // Romaji → hiragana first, then through katakana so a long-vowel mark "ー" becomes its vowel
  // ("こーひー" and "こおひい" compare equal).
  return toHiragana(toKatakana(toHiragana(trimmed, { passRomaji: false })));
}

export function readingsMatch(input: string, answer: string): boolean {
  if (!input.trim()) return false;
  return normaliseReadingInput(input) === normaliseReadingInput(answer);
}
