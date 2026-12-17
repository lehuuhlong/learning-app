/**
 * Furigana markup used across the content: `{漢字|かんじ}` puts かんじ above 漢字.
 * Text outside braces is plain. A literal brace can be written as `\{` or `\}`.
 */
export type RubySegment = { text: string; ruby?: string };

const PATTERN = /\\([{}|])|\{([^{}|]+)\|([^{}|]+)\}/g;

export function parseFurigana(markup: string): RubySegment[] {
  const segments: RubySegment[] = [];
  let last = 0;
  let plain = "";
  for (const match of markup.matchAll(PATTERN)) {
    const index = match.index ?? 0;
    plain += markup.slice(last, index);
    if (match[1]) {
      plain += match[1];
    } else {
      if (plain) segments.push({ text: plain });
      plain = "";
      segments.push({ text: match[2] ?? "", ruby: match[3] });
    }
    last = index + match[0].length;
  }
  plain += markup.slice(last);
  if (plain) segments.push({ text: plain });
  return segments;
}

/** Plain Japanese text without readings. */
export function stripFurigana(markup: string): string {
  return parseFurigana(markup)
    .map((s) => s.text)
    .join("");
}

/** The text as it is read: kana for annotated parts, the rest unchanged. */
export function readingOf(markup: string): string {
  return parseFurigana(markup)
    .map((s) => s.ruby ?? s.text)
    .join("");
}

const KANA_RUN = /[ぁ-ゖァ-ヺー]+/gu;

/** Katakana to hiragana by code point, leaving "ー" and everything else as is. */
function hiragana(text: string): string {
  return text.replace(/[ァ-ヶ]/gu, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Splits a headword and its whole reading so the reading sits over the kanji only:
 * 食べる/たべる → 食(た) + べる. Kana in the headword must appear in the reading at the same
 * places; when they do not line up, the whole headword carries the whole reading.
 */
export function alignReading(headword: string, reading: string): RubySegment[] {
  const runs: { text: string; kana: boolean }[] = [];
  let last = 0;
  for (const match of headword.matchAll(KANA_RUN)) {
    const index = match.index ?? 0;
    if (index > last) runs.push({ text: headword.slice(last, index), kana: false });
    runs.push({ text: match[0], kana: true });
    last = index + match[0].length;
  }
  if (last < headword.length) runs.push({ text: headword.slice(last), kana: false });

  if (runs.every((r) => r.kana)) return [{ text: headword }];
  if (runs.length === 1) return [{ text: headword, ruby: reading }];

  const pattern = runs.map((r) => (r.kana ? escapeRegExp(hiragana(r.text)) : "(.+?)")).join("");
  const match = new RegExp(`^${pattern}$`, "u").exec(hiragana(reading));
  if (!match) return [{ text: headword, ruby: reading }];

  let group = 1;
  return runs.map((r) => (r.kana ? { text: r.text } : { text: r.text, ruby: match[group++] }));
}

/** True if the markup is well formed (every brace belongs to a `{base|reading}` pair). */
export function isValidFurigana(markup: string): boolean {
  const withoutPairs = markup.replace(PATTERN, "");
  return !/[{}]/.test(withoutPairs);
}
