/** Character classes used by content QA and rendering. */
export const KANJI_RE = /[㐀-䶿一-鿿豈-﫿々〆ヶ]/u;
export const KANJI_RE_G = /[㐀-䶿一-鿿豈-﫿々〆ヶ]/gu;
export const KANA_ONLY_RE = /^[ぁ-ゟ゠-ヿー・]+$/u;
export const HAS_KANA_RE = /[ぁ-ゖァ-ヺ]/u;

export function isKanjiChar(ch: string): boolean {
  return KANJI_RE.test(ch);
}

export function kanjiIn(text: string): string[] {
  return [...new Set(text.match(KANJI_RE_G) ?? [])];
}

export function countKanji(text: string): number {
  return (text.match(KANJI_RE_G) ?? []).length;
}
