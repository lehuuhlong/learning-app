/**
 * Builds the vocabulary of every JLPT level from open lists, plus the Vietnamese layer we write.
 *
 *   npm run content:lists -- worksheet --from <open-anki-jlpt-decks>/src
 *       Reads the JLPT vocabulary lists (Jonathan Waller's, as kept by open-anki-jlpt-decks),
 *       cleans them, looks every word up in JMdict for its part of speech and writes one
 *       worksheet per level to content/sources/vocab/N?.tsv, commonest word first.
 *   npm run content:lists -- build [--review]
 *       Joins each worksheet with its Vietnamese files content/sources/vocab/N?.vi*.txt and the
 *       Hán Việt of every kanji (content/kanji plus content/sources/kanji/extra.txt), and writes content/words/N?.json (N5: N5-02.json, after the
 *       hand-made N5-01.json). Words with no Vietnamese line yet are left out. --review lists
 *       words whose Hán Việt was guessed from a kanji with more than one reading.
 *   npm run content:lists -- kanji
 *       Turns content/sources/kanji/N?.txt into content/kanji/N?.json.
 *
 * Both build and kanji also merge what the AI pipeline wrote later for these items: example
 * sentences and topics (content/sources/vocab/N?.examples*.json) and kanji mnemonics
 * (content/sources/kanji/N?.mnemonics*.json). See scripts/content/lib/extras.ts.
 * Topics checked by hand (content/sources/vocab/N?.topics.txt) win over the pipeline's.
 *   npm run content:lists -- kanji-sheet --level N3
 *       Prints the kanji of a level that have no Vietnamese layer yet, with readings and English.
 *
 * Vietnamese lines: `headword[/reading] ;; nghĩa [;; HÁN VIỆT]`. Kanji lines:
 * `字 ;; ÂM1,ÂM2 ;; nghĩa [;; mẹo nhớ]`. Lines starting with # are comments.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { loadEntry } from "@johnmorrisdotca/jisho/entries";
import { loadWords, wordsOf, type Word } from "@johnmorrisdotca/jisho/words";
import { toHiragana } from "wanakana";

import { kanjiViSchema, wordSchema, type WordContent } from "../../src/lib/content/schema";
import { isKanjiChar } from "../../src/lib/japanese/chars";

import { readKanjiMnemonics, readWordExtras, readWordTopics, wordKey } from "./lib/extras";
import { loadOpenKanji, type Level } from "./lib/open-data";

const ROOT = process.cwd();
const VOCAB_DIR = path.join(ROOT, "content/sources/vocab");
const KANJI_SRC_DIR = path.join(ROOT, "content/sources/kanji");
const LEVELS: Level[] = ["N5", "N4", "N3", "N2", "N1"];
/** Hand-made word files that the generated lists must not repeat. */
const CURATED = ["content/words/N5-01.json"];

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    from: { type: "string" },
    level: { type: "string" },
    review: { type: "boolean", default: false },
  },
});

// ── Cleaning the open lists ─────────────────────────────────────────────────────────────────

type Raw = { expression: string; reading: string; meaning: string };
type Clean = { headword: string; reading: string; note: string; hints: Set<string> };

/** Entries the general rules would get wrong, by the list's expression (or `expression|reading`). `null` drops one. */
const SPECIAL: Record<string, Omit<Clean, "hints">[] | null> = {
  "伯父; 叔父さん": [{ headword: "伯父さん", reading: "おじさん", note: "" }],
  "伯母さん; 叔母さん": [{ headword: "伯母さん", reading: "おばさん", note: "" }],
  "キロ; キログラム": [{ headword: "キログラム", reading: "キログラム", note: "" }],
  "キロ; キロメートル": [{ headword: "キロメートル", reading: "キロメートル", note: "" }],
  "～ころ; ～ごろ": [{ headword: "〜ごろ", reading: "ごろ", note: "" }],
  "じゃ; じゃあ": [{ headword: "じゃあ", reading: "じゃあ", note: "" }],
  "そうして; そして": [{ headword: "そして", reading: "そして", note: "" }],
  十: [{ headword: "十", reading: "とお", note: "" }],
  "何": [{ headword: "何", reading: "なに", note: "" }],
  毎月: [{ headword: "毎月", reading: "まいつき", note: "" }],
  毎年: [{ headword: "毎年", reading: "まいとし", note: "" }],
  いただく: [{ headword: "頂く", reading: "いただく", note: "" }],
  "堅; 硬; 固い": [{ headword: "固い", reading: "かたい", note: "" }],
  "回る、回す": [
    { headword: "回る", reading: "まわる", note: "" },
    { headword: "回す", reading: "まわす", note: "" },
  ],
  "こうよう もみじ": [
    { headword: "紅葉", reading: "こうよう", note: "" },
    { headword: "紅葉", reading: "もみじ", note: "" },
  ],
  "しかく しかくい": [
    { headword: "四角", reading: "しかく", note: "" },
    { headword: "四角い", reading: "しかくい", note: "" },
  ],
  "×": [{ headword: "ばつ", reading: "ばつ", note: "" }],
  蒸す: [{ headword: "蒸す", reading: "むす", note: "" }],
  お金持ち: [{ headword: "お金持ち", reading: "おかねもち", note: "" }],
  答: [{ headword: "答え", reading: "こたえ", note: "" }],
  "下る|さがる": [{ headword: "下がる", reading: "さがる", note: "" }],
  落る: [{ headword: "落ちる", reading: "おちる", note: "" }],
  落す: [{ headword: "落とす", reading: "おとす", note: "" }],
  ラジオカセ: [{ headword: "ラジカセ", reading: "ラジカセ", note: "" }],
  "〜 (まる) ごと": [{ headword: "丸ごと", reading: "まるごと", note: "" }],
  "〜(日本) 式": [{ headword: "〜式", reading: "しき", note: "" }],
  "～いち (にほんいち)": [{ headword: "〜一", reading: "いち", note: "日本一" }],
  "～ほう (ひかく)": [{ headword: "〜方", reading: "ほう", note: "so sánh" }],
  "～おしまい (おわり)": [{ headword: "おしまい", reading: "おしまい", note: "" }],
  "だいいち (とりわけ)": [{ headword: "第一", reading: "だいいち", note: "trước hết" }],
  "(花を〜) 生ける, 活ける": [{ headword: "生ける", reading: "いける", note: "花を〜" }],
  // Grammar, taught in the grammar lessons.
  "～(て) しまう": null,
  "～(に) よると": null,
  "～(に) ついて": null,
  "いくら～ても": null,
};

const HINTS: Record<string, string> = { かん: "interjection", する: "suru", な: "na" };

function firstOf(text: string): string {
  return text.split(/;\s*|、|,\s*/)[0]!.trim();
}

/** Splits off notes in brackets: `しわ (かおの～)` → `しわ` and `かおの～`. */
function stripNotes(text: string): { text: string; notes: string[] } {
  const notes: string[] = [];
  const out = text.replace(/\s*[(（]([^)）]*)[)）]\s*/g, (_, note: string) => {
    notes.push(note.trim());
    return "";
  });
  return { text: out.trim(), notes };
}

export function cleanEntry(raw: Raw): Clean[] {
  const special = SPECIAL[`${raw.expression}|${raw.reading}`] ?? SPECIAL[raw.expression];
  if (special === null) return [];
  if (special) return special.map((s) => ({ ...s, hints: new Set() }));

  const e = stripNotes(raw.expression);
  const r = stripNotes(raw.reading);
  const hints = new Set<string>();
  const notes: string[] = [];
  for (const n of [...e.notes, ...r.notes]) {
    if (HINTS[n]) hints.add(HINTS[n]);
    else if (n && !notes.includes(n) && !/^[ァ-ヿ]+$/.test(n)) notes.push(n);
  }
  let headword = firstOf(e.text).replace(/～/g, "〜");
  let reading = firstOf(r.text).replace(/[〜～\s]/g, "");
  // `挨拶 / あいさつする`: the list adds する to the reading of some verbal nouns
  // (but `刷る / する` is a verb whose whole reading is する).
  if (reading.endsWith("する") && !/[ぁ-ゖ]$/.test(headword)) {
    reading = reading.slice(0, -2);
    hints.add("suru");
  }
  // A note in brackets can be the reading of a word written in kana only (`さぞ (さぞや。さぞかし)`).
  if (!reading) reading = toHiragana(headword.replace(/〜/g, ""));
  headword = headword.replace(/\s+/g, "");
  return [{ headword, reading, note: notes.join("; "), hints }];
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows;
}

// ── JMdict ──────────────────────────────────────────────────────────────────────────────────

const POS_MAP: [RegExp, string][] = [
  [/^v5/, "verb-1"],
  [/^v1/, "verb-2"],
  [/^(vs-i|vs-s|vk|vz)$/, "verb-3"],
  [/^adj-(i|ix)$/, "i-adj"],
  [/^adj-na$/, "na-adj"],
  [/^adj-pn$/, "adnominal"],
  [/^(n|n-adv|n-t|n-pr|n-suf|n-pref|num|adj-no)$/, "noun"],
  [/^adj-f$/, "adnominal"],
  [/^pn$/, "pronoun"],
  [/^(adv|adv-to)$/, "adverb"],
  [/^prt$/, "particle"],
  [/^ctr$/, "counter"],
  [/^conj$/, "conjunction"],
  [/^int$/, "interjection"],
  [/^(exp|aux-v|aux-adj|cop)$/, "expression"],
  [/^suf$/, "suffix"],
  [/^pref$/, "prefix"],
];
const POS_ORDER = [
  "noun", "pronoun", "verb-1", "verb-2", "verb-3", "i-adj", "na-adj", "adnominal", "adverb", "conjunction",
  "particle", "counter", "suffix", "prefix", "interjection", "expression",
];

export function mapPos(tags: readonly string[], hints: Set<string> = new Set()): string[] {
  const out = new Set<string>();
  for (const tag of tags) {
    if (tag === "vs") out.add("verb-3");
    for (const [re, pos] of POS_MAP) if (re.test(tag)) out.add(pos);
  }
  if (hints.has("suru")) out.add("verb-3");
  if (hints.has("na")) out.add("na-adj");
  if (hints.has("interjection")) out.add("interjection");
  if (hints.has("adverb")) out.add("adverb");
  if (out.has("interjection") || out.has("expression")) {
    // Greetings are marked both; one label is enough.
    if (out.has("interjection")) out.delete("expression");
  }
  return POS_ORDER.filter((p) => out.has(p));
}

const STOP = new Set(["to", "the", "a", "an", "of", "be", "or", "and", "in", "on", "one's", "etc", "e.g", "something", "someone"]);
function terms(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z']+/)
      .filter((t) => t.length > 1 && !STOP.has(t)),
  );
}

function overlap(word: Word, meaning: string): number {
  const want = terms(meaning);
  let score = 0;
  for (const sense of word.senses) for (const g of sense.glosses) for (const t of terms(g)) if (want.has(t)) score++;
  return score;
}

function sameReading(a: string, b: string) {
  return toHiragana(a) === toHiragana(b);
}

/** The JMdict word a list entry means: by written form and reading, else by meaning among homophones. */
function pick(pool: Map<string, Word[]>, headword: string, reading: string, meaning: string): Word | undefined {
  const bare = headword.replace(/〜/g, "");
  const kana = !bare.split("").some(isKanjiChar);
  if (!kana) {
    const exact = (pool.get(bare) ?? []).find(
      (w) => sameReading(w.reading, reading) && (w.written === bare || w.forms.includes(bare)),
    );
    if (exact) return exact;
  }
  // A word in kana, or an old spelling (浮ぶ for 浮かぶ): the homophone whose meaning fits,
  // preferring one usually written that way or sharing a kanji with it.
  let best: Word | undefined;
  let bestScore = kana ? -1 : 4;
  for (const w of pool.get(reading) ?? []) {
    if (!sameReading(w.reading, reading)) continue;
    const shared = [...bare].filter((ch) => isKanjiChar(ch) && [w.written, ...w.forms].some((f) => f.includes(ch))).length;
    const score = overlap(w, meaning) * 10 + (w.written === bare ? 5 : 0) + shared * 5 + (w.common ? 1 : 0);
    if (score > bestScore) [best, bestScore] = [w, score];
  }
  return best;
}

// ── Worksheet ───────────────────────────────────────────────────────────────────────────────

type Row = {
  headword: string;
  reading: string;
  pos: string[];
  note: string;
  en: string;
  jmdict: number | null;
  rank: number;
};

const TSV_HEAD = ["headword", "reading", "pos", "note", "en", "jmdict", "rank"];

function writeTsv(file: string, rows: Row[]) {
  const clean = (s: string) => s.replace(/[\t\n]+/g, " ").trim();
  const lines = rows.map((r) =>
    [r.headword, r.reading, r.pos.join(","), clean(r.note), clean(r.en), r.jmdict ?? "", r.rank].join("\t"),
  );
  writeFileSync(file, [TSV_HEAD.join("\t"), ...lines].join("\n") + "\n");
}

function readTsv(file: string): Row[] {
  const [head, ...lines] = readFileSync(file, "utf8").trimEnd().split("\n");
  if (head !== TSV_HEAD.join("\t")) throw new Error(`${file}: unexpected header`);
  return lines.map((line) => {
    const [headword, reading, pos, note, en, jmdict, rank] = line.split("\t");
    return {
      headword: headword!,
      reading: reading!,
      pos: pos ? pos.split(",") : [],
      note: note ?? "",
      en: en ?? "",
      jmdict: jmdict ? Number(jmdict) : null,
      rank: Number(rank),
    };
  });
}

const keyOf = (headword: string, reading: string) => `${headword}|${toHiragana(reading)}`;

async function worksheet() {
  const from = args.from;
  if (!from || !existsSync(from)) throw new Error("--from must point at open-anki-jlpt-decks/src");

  const lists = LEVELS.map((level) => {
    const [, ...rows] = parseCsv(readFileSync(path.join(from, `${level.toLowerCase()}.csv`), "utf8"));
    const entries: (Clean & { meaning: string })[] = [];
    for (const [expression = "", reading = "", meaning = ""] of rows) {
      for (const c of cleanEntry({ expression, reading, meaning })) entries.push({ ...c, meaning });
    }
    return { level, entries };
  });

  // Every text we need from JMdict, fetched at once.
  const texts = new Set<string>();
  const curated: WordContent[] = CURATED.flatMap((f) =>
    (JSON.parse(readFileSync(path.join(ROOT, f), "utf8")) as unknown[]).map((w) => wordSchema.parse(w)),
  );
  for (const w of curated) texts.add(w.headword.replace(/〜/g, "")).add(w.reading);
  for (const { entries } of lists) {
    for (const e of entries) {
      texts.add(e.headword.replace(/〜/g, "")).add(e.reading);
      const ending = /(する|な|と|に)$/.exec(e.headword)?.[1];
      if (ending) texts.add(e.headword.slice(0, -ending.length)).add(e.reading.slice(0, -ending.length));
    }
  }
  console.log(`Tra ${texts.size} mục trong JMdict…`);
  const loaded = await loadWords([...texts]);
  const pool = new Map<string, Word[]>();
  for (const t of texts) pool.set(t, wordsOf(loaded, t));

  // Words we already have, by written form and by JMdict entry and reading.
  const taken = new Set<string>();
  for (const w of curated) {
    taken.add(keyOf(w.headword, w.reading));
    const jw = pick(pool, w.headword, w.reading, "");
    if (jw?.id) taken.add(`${jw.id}|${toHiragana(w.reading)}`);
  }

  mkdirSync(VOCAB_DIR, { recursive: true });
  let unmatched = 0;
  for (const { level, entries } of lists) {
    const rows: Row[] = [];
    let skipped = 0;
    for (const e of entries) {
      let w = pick(pool, e.headword, e.reading, e.meaning);
      // `けがする`, `惨めな`, `一段と`: try the word without its ending.
      const ending = /(する|な|と|に)$/.exec(e.headword)?.[1];
      if (!w && ending && e.headword.length > ending.length + 1) {
        const stem = e.headword.slice(0, -ending.length);
        const stemReading = e.reading.slice(0, -ending.length);
        w = pick(pool, stem, stemReading, e.meaning);
        if (w && (ending === "する" || ending === "な")) {
          e.headword = stem;
          e.reading = stemReading;
          e.hints.add(ending === "する" ? "suru" : "na");
        } else if (!w || ending === "と" || ending === "に") {
          e.hints.add("adverb");
          w = undefined;
        }
      }
      let headword = e.headword;
      // An old or unusual spelling becomes the one JMdict uses today.
      if (w && !headword.includes("〜") && headword.split("").some(isKanjiChar) && w.written !== headword && !w.forms.includes(headword)) {
        headword = w.written;
      }
      // A word in kana that another entry already uses for another meaning gets its kanji form.
      if (taken.has(keyOf(headword, e.reading)) && w && w.written !== headword && !taken.has(`${w.id}|${toHiragana(e.reading)}`)) {
        headword = w.written;
      }
      const idKey = w?.id ? `${w.id}|${toHiragana(e.reading)}` : null;
      if (taken.has(keyOf(headword, e.reading)) || (idKey && taken.has(idKey))) {
        skipped++;
        continue;
      }
      taken.add(keyOf(headword, e.reading));
      if (idKey) taken.add(idKey);

      let tags: readonly string[] = [];
      if (w) {
        const entry = await loadEntry(w);
        tags = entry?.senses[0]?.pos ?? [];
      } else unmatched++;
      let pos = mapPos(tags, e.hints);
      if (headword.startsWith("〜") && !pos.includes("counter") && !pos.includes("suffix")) pos = ["suffix", ...pos];
      if (headword.endsWith("〜") && !pos.includes("prefix")) pos = ["prefix", ...pos];
      rows.push({
        headword,
        reading: e.reading,
        pos,
        note: e.note,
        en: e.meaning.replace(/\s+/g, " ").slice(0, 120),
        jmdict: w?.id ?? null,
        rank: w?.rank ?? 100000,
      });
    }
    rows.sort((a, b) => a.rank - b.rank || a.reading.localeCompare(b.reading, "ja"));
    writeTsv(path.join(VOCAB_DIR, `${level}.tsv`), rows);
    console.log(`${level}: ${rows.length} từ (bỏ ${skipped} từ đã có ở cấp thấp hơn)`);
  }
  console.log(`${unmatched} từ không tìm thấy trong JMdict (giữ nguyên, không có từ loại)`);
}

// ── Building word files ─────────────────────────────────────────────────────────────────────

type ViLine = { headword: string; reading?: string; meaning: string; hanViet?: string; line: number };

function readLines(file: string): { text: string; line: number }[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((text, i) => ({ text: text.trim(), line: i + 1 }))
    .filter((l) => l.text && !l.text.startsWith("#"));
}

function readVi(level: Level): ViLine[] {
  const files = readdirSync(VOCAB_DIR)
    .filter((f) => f.startsWith(`${level}.vi`) && f.endsWith(".txt"))
    .sort();
  return files.flatMap((f) =>
    readLines(path.join(VOCAB_DIR, f)).map(({ text, line }) => {
      const [word = "", meaning = "", hanViet] = text.split(";;").map((p) => p.trim());
      const [headword = "", reading] = word.split("/");
      if (!meaning) throw new Error(`${f}:${line}: thiếu nghĩa`);
      return { headword, reading, meaning, hanViet: hanViet || undefined, line };
    }),
  );
}

/** Hán Việt of every kanji we have a layer for, plus kanji outside the JLPT lists. */
function hanVietMap(): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const f of readdirSync(path.join(ROOT, "content/kanji")).filter((f) => f.endsWith(".json"))) {
    const items = JSON.parse(readFileSync(path.join(ROOT, "content/kanji", f), "utf8")) as unknown[];
    for (const item of items) {
      const k = kanjiViSchema.parse(item);
      map.set(k.character, k.han_viet);
    }
  }
  for (const { text } of readLines(path.join(KANJI_SRC_DIR, "extra.txt"))) {
    const [ch = "", hv = ""] = text.split(";;").map((p) => p.trim());
    map.set(ch, hv.split(",").map((s) => s.trim()));
  }
  map.set("ヶ", ["CÁ"]);
  return map;
}

export function guessHanViet(headword: string, map: Map<string, string[]>): { hv: string; missing: string[]; ambiguous: string[] } {
  const out: string[] = [];
  const missing: string[] = [];
  const ambiguous: string[] = [];
  for (const ch of headword) {
    if (!isKanjiChar(ch)) continue;
    if (ch === "々") {
      out.push(out.at(-1) ?? "");
      continue;
    }
    const hv = map.get(ch);
    if (!hv?.length) missing.push(ch);
    else {
      if (hv.length > 1) ambiguous.push(ch);
      out.push(hv[0]!);
    }
  }
  return { hv: missing.length ? "" : out.join(" "), missing, ambiguous };
}

function build() {
  const hvMap = hanVietMap();
  const missingKanji = new Map<string, string[]>();
  for (const level of LEVELS) {
    const tsv = path.join(VOCAB_DIR, `${level}.tsv`);
    if (!existsSync(tsv)) continue;
    const rows = readTsv(tsv);
    const byHeadword = new Map<string, Row[]>();
    for (const r of rows) byHeadword.set(r.headword, [...(byHeadword.get(r.headword) ?? []), r]);

    const vi = new Map<Row, ViLine>();
    const errors: string[] = [];
    for (const l of readVi(level)) {
      const candidates = (byHeadword.get(l.headword) ?? []).filter((r) => !l.reading || sameReading(r.reading, l.reading));
      if (candidates.length !== 1) {
        errors.push(`${level}.vi:${l.line} ${l.headword}${l.reading ? "/" + l.reading : ""}: ${candidates.length ? "nhiều cách đọc, ghi rõ /cách đọc" : "không có trong danh sách"}`);
        continue;
      }
      if (vi.has(candidates[0]!)) errors.push(`${level}.vi:${l.line} ${l.headword}: trùng`);
      vi.set(candidates[0]!, l);
    }
    if (errors.length) throw new Error(errors.join("\n"));

    const words: WordContent[] = [];
    const review: string[] = [];
    const extras = readWordExtras(level);
    const topics = readWordTopics(level);
    const dropped: string[] = [];
    for (const r of rows) {
      const l = vi.get(r);
      if (!l) continue;
      const guess = guessHanViet(r.headword, hvMap);
      for (const ch of guess.missing) missingKanji.set(ch, [...(missingKanji.get(ch) ?? []), r.headword]);
      if (!l.hanViet && guess.ambiguous.length) review.push(`${r.headword}/${r.reading} → ${guess.hv} (${guess.ambiguous.join("")})`);
      const extra = extras.get(wordKey(r));
      if (extra?.dropped.length) dropped.push(...extra.dropped);
      words.push(
        wordSchema.parse({
          headword: r.headword,
          reading: r.reading,
          pos: r.pos,
          meaning_vi: l.meaning,
          han_viet: l.hanViet ?? guess.hv,
          examples: extra?.examples ?? [],
          topics: topics.get(wordKey(r)) ?? extra?.topics ?? [],
        }),
      );
    }
    const out = path.join(ROOT, "content/words", level === "N5" ? "N5-02.json" : `${level}.json`);
    writeFileSync(out, "[\n" + words.map((w) => JSON.stringify(w)).join(",\n") + "\n]\n");
    const withExamples = words.filter((w) => w.examples.length).length;
    console.log(
      `${level}: ${words.length}/${rows.length} từ có nghĩa tiếng Việt, ${withExamples} từ có câu ví dụ → ${path.relative(ROOT, out)}`,
    );
    if (dropped.length) console.log(`  Bỏ ${dropped.length} câu ví dụ không qua QA:\n` + dropped.map((d) => "    " + d).join("\n"));
    if (args.review && review.length) console.log(review.map((s) => "  ? " + s).join("\n"));
  }
  if (missingKanji.size) {
    console.log(`Kanji chưa có âm Hán Việt (${missingKanji.size}):`);
    for (const [ch, words] of missingKanji) console.log(`  ${ch}  ${words.slice(0, 4).join(" ")}`);
  }
}

// ── Kanji ───────────────────────────────────────────────────────────────────────────────────

function kanji() {
  for (const level of LEVELS) {
    const files = existsSync(KANJI_SRC_DIR)
      ? readdirSync(KANJI_SRC_DIR).filter((f) => new RegExp(`^${level}(-\\d+)?\\.txt$`).test(f)).sort()
      : [];
    const lines = files.flatMap((f) => readLines(path.join(KANJI_SRC_DIR, f)));
    if (!lines.length) continue;
    const mnemonics = readKanjiMnemonics(level);
    const items = lines.map(({ text, line }) => {
      const [character = "", hv = "", meaning = "", mnemonic = ""] = text.split(";;").map((p) => p.trim());
      const parsed = kanjiViSchema.safeParse({
        character,
        han_viet: hv.split(",").map((s) => s.trim()).filter(Boolean),
        meaning_vi: meaning,
        // A mnemonic written on the line wins over one written later by the pipeline.
        mnemonic_vi: mnemonic || mnemonics.get(character) || "",
      });
      if (!parsed.success) throw new Error(`kanji/${level}.txt:${line}: ${parsed.error.message}`);
      return parsed.data;
    });
    const out = path.join(ROOT, "content/kanji", `${level}.json`);
    writeFileSync(out, "[\n" + items.map((k) => JSON.stringify(k)).join(",\n") + "\n]\n");
    console.log(`${level}: ${items.length} kanji, ${items.filter((k) => k.mnemonic_vi).length} có mẹo nhớ → ${path.relative(ROOT, out)}`);
  }
}

async function kanjiSheet() {
  const level = args.level as Level;
  const open = await loadOpenKanji();
  const have = hanVietMap();
  for (const k of [...open.values()].filter((k) => k.level === level && !have.has(k.character)).sort((a, b) => a.position - b.position)) {
    console.log(`${k.character} ${k.onyomi.join("・")} | ${k.kunyomi.slice(0, 3).join("・")} | ${k.meaningsEn.slice(0, 4).join(", ")}`);
  }
}

const command = positionals[0];
if (command === "worksheet") await worksheet();
else if (command === "build") build();
else if (command === "kanji") kanji();
else if (command === "kanji-sheet") await kanjiSheet();
else {
  console.error("Lệnh: worksheet --from <dir> | build [--review] | kanji | kanji-sheet --level N3");
  process.exit(1);
}
