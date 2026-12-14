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

/** True if the markup is well formed (every brace belongs to a `{base|reading}` pair). */
export function isValidFurigana(markup: string): boolean {
  const withoutPairs = markup.replace(PATTERN, "");
  return !/[{}]/.test(withoutPairs);
}
