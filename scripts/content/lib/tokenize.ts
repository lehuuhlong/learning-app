/**
 * Splits a reading passage into word tokens with kuromoji, keeping the furigana authored in the
 * markup. Each token: { s: surface, p?: ruby parts, b?: dictionary form, w?: word slug }.
 */
import path from "node:path";

import kuromoji from "kuromoji";
import { toHiragana } from "wanakana";

import { parseFurigana } from "../../../src/lib/japanese/furigana";

export type RubyPart = { t: string; r?: string };
export type PassageToken = { s: string; p?: RubyPart[]; b?: string; w?: string };

type Tokenizer = kuromoji.Tokenizer<kuromoji.IpadicFeatures>;

let tokenizerPromise: Promise<Tokenizer> | null = null;

export function getTokenizer(): Promise<Tokenizer> {
  tokenizerPromise ??= new Promise((resolve, reject) => {
    kuromoji
      .builder({ dicPath: path.join(process.cwd(), "node_modules/kuromoji/dict") })
      .build((err, tokenizer) => (err ? reject(err) : resolve(tokenizer)));
  });
  return tokenizerPromise;
}

const SKIP_POS = new Set(["助詞", "記号", "助動詞"]);

export function tokenizeMarkup(
  tokenizer: Tokenizer,
  markup: string,
  lookup: (base: string, reading: string) => string | undefined,
): PassageToken[] {
  const segments = parseFurigana(markup);
  let plain = "";
  const spans: { start: number; end: number; ruby: string }[] = [];
  for (const seg of segments) {
    if (seg.ruby) spans.push({ start: plain.length, end: plain.length + seg.text.length, ruby: seg.ruby });
    plain += seg.text;
  }

  const raw = tokenizer.tokenize(plain);
  type Group = { start: number; end: number; toks: kuromoji.IpadicFeatures[] };
  const groups: Group[] = [];
  let offset = 0;
  for (const tok of raw) {
    const start = offset;
    const end = offset + tok.surface_form.length;
    offset = end;
    const last = groups.at(-1);
    // Merge with the previous group when a ruby span crosses the boundary between them.
    const crosses = last && spans.some((s) => s.start < start && s.end > start);
    if (last && crosses) {
      last.end = end;
      last.toks.push(tok);
    } else {
      groups.push({ start, end, toks: [tok] });
    }
  }

  return groups.map((g) => {
    const s = plain.slice(g.start, g.end);
    const parts: RubyPart[] = [];
    let i = g.start;
    while (i < g.end) {
      const span = spans.find((sp) => sp.start === i && sp.end <= g.end);
      if (span) {
        parts.push({ t: plain.slice(span.start, span.end), r: span.ruby });
        i = span.end;
      } else {
        const ch = plain[i] ?? "";
        const prev = parts.at(-1);
        if (prev && !prev.r) prev.t += ch;
        else parts.push({ t: ch });
        i += 1;
      }
    }
    const token: PassageToken = { s };
    if (parts.some((p) => p.r)) token.p = parts;

    const first = g.toks[0];
    if (first && !SKIP_POS.has(first.pos)) {
      const base = g.toks.length === 1 && first.basic_form !== "*" ? first.basic_form : s;
      const reading = toHiragana(g.toks.length === 1 ? (first.reading ?? "") : "");
      token.b = base;
      const slug = lookup(base, reading);
      if (slug) token.w = slug;
    }
    return token;
  });
}
