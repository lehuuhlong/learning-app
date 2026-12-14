/**
 * Automated quality checks for authored content. Errors keep an item from being published
 * (status "flagged"); warnings are reported but do not block.
 */
import { toHiragana as wkToHiragana } from "wanakana";

import { countKanji, isKanjiChar, KANA_ONLY_RE, HAS_KANA_RE } from "@/lib/japanese/chars";
import { isValidFurigana, parseFurigana, readingOf, stripFurigana } from "@/lib/japanese/furigana";

import { TOPIC_LABELS } from "./labels";
import { orderSlots } from "./questions";
import type {
  ChoiceQuestion,
  GrammarContent,
  KanjiMnemonic,
  KanjiVi,
  ListeningContent,
  MockPart,
  ReadingContent,
  WordContent,
  WordExtra,
} from "./schema";

export type QaReport = { errors: string[]; warnings: string[] };

const VI_DIACRITIC_RE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
/** Question types whose stem deliberately shows a word without furigana. */
const NO_FURIGANA_TYPES = new Set(["kanji_reading", "orthography"]);

function report(): QaReport {
  return { errors: [], warnings: [] };
}

/** Kanji that are not covered by a `{base|reading}` pair. Underlined targets `__x__` are skipped when allowed. */
export function unannotatedKanji(markup: string): string[] {
  const missing: string[] = [];
  for (const seg of parseFurigana(markup)) {
    if (seg.ruby) continue;
    for (const ch of seg.text) if (isKanjiChar(ch)) missing.push(ch);
  }
  return missing;
}

/** Checks one piece of Japanese markup. `label` names it in messages. */
export function checkJapanese(markup: string, label: string, r: QaReport, opts: { requireFurigana?: boolean } = {}) {
  if (!isValidFurigana(markup)) {
    r.errors.push(`${label}: furigana sai cú pháp`);
    return;
  }
  for (const seg of parseFurigana(markup)) {
    if (seg.ruby && !KANA_ONLY_RE.test(seg.ruby)) {
      r.errors.push(`${label}: furigana "${seg.ruby}" của "${seg.text}" không phải kana`);
    }
    if (seg.ruby && !seg.text.split("").some(isKanjiChar)) {
      r.warnings.push(`${label}: furigana đặt trên "${seg.text}" không có kanji`);
    }
  }
  if (opts.requireFurigana !== false) {
    const missing = unannotatedKanji(markup.replace(/__[^_]+__/g, ""));
    if (missing.length) r.errors.push(`${label}: thiếu furigana cho ${[...new Set(missing)].join("")}`);
  }
  // A lone Ａ/Ｂ line labels the texts of an integrated reading passage; it has no Japanese words.
  const labelOnly = /^[Ａ-Ｚ]$/.test(markup.trim());
  if (!labelOnly && !HAS_KANA_RE.test(stripFurigana(markup)) && countKanji(stripFurigana(markup)) === 0) {
    r.warnings.push(`${label}: không có chữ tiếng Nhật`);
  }
}

/** Checks Vietnamese prose: no stray kana in short glosses, and it should look Vietnamese. */
export function checkVietnamese(text: string, label: string, r: QaReport, opts: { gloss?: boolean } = {}) {
  const trimmed = text.trim();
  if (!trimmed) {
    r.errors.push(`${label}: trống`);
    return;
  }
  if (opts.gloss && (HAS_KANA_RE.test(trimmed) || countKanji(trimmed) > 0)) {
    r.errors.push(`${label}: nghĩa tiếng Việt lẫn chữ Nhật`);
  }
  if (trimmed.length > 12 && !VI_DIACRITIC_RE.test(trimmed)) {
    r.warnings.push(`${label}: không có dấu tiếng Việt, có thể còn tiếng Anh`);
  }
}

/** Katakana → hiragana, keeping "ー" (so ローマじ stays comparable with the ー in ローマ字). */
function toHiragana(text: string): string {
  return wkToHiragana(text, { convertLongVowelMark: false });
}

/** A regex that a word's reading must match, built from the kana in its written form (okurigana). */
export function readingPattern(word: string): RegExp | null {
  // "〜" marks a counter or suffix and is not read.
  const headword = word.replace(/[〜～]/g, "");
  if (!headword.split("").some(isKanjiChar)) return null;
  let source = "";
  let inKanji = false;
  for (const ch of headword) {
    if (isKanjiChar(ch)) {
      if (!inKanji) source += "(.+)";
      inKanji = true;
    } else {
      inKanji = false;
      source += toHiragana(ch).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${source}$`);
}

export function checkKanjiVi(item: KanjiVi): QaReport {
  const r = report();
  const label = `kanji ${item.character}`;
  if (!isKanjiChar(item.character)) r.errors.push(`${label}: không phải kanji`);
  for (const hv of item.han_viet) {
    if (hv !== hv.toLocaleUpperCase("vi")) r.errors.push(`${label}: âm Hán Việt "${hv}" phải viết hoa`);
    if (/\s/.test(hv.trim())) r.errors.push(`${label}: âm Hán Việt "${hv}" phải là một âm tiết`);
  }
  checkVietnamese(item.meaning_vi, `${label} nghĩa`, r, { gloss: true });
  if (!item.mnemonic_vi) r.warnings.push(`${label}: chưa có mẹo nhớ`);
  return r;
}

export function checkWord(item: WordContent): QaReport {
  const r = report();
  const label = `từ ${item.headword}`;
  if (!KANA_ONLY_RE.test(item.reading)) r.errors.push(`${label}: cách đọc "${item.reading}" không phải kana`);

  const pattern = readingPattern(item.headword);
  if (pattern && !pattern.test(toHiragana(item.reading))) {
    r.errors.push(`${label}: cách đọc "${item.reading}" không khớp phần kana của "${item.headword}"`);
  }
  if (!pattern && toHiragana(item.headword.replace(/[〜～]/g, "")) !== toHiragana(item.reading)) {
    r.errors.push(`${label}: từ không có kanji nhưng cách đọc khác cách viết`);
  }

  const kanjiCount = countKanji(item.headword);
  if (kanjiCount > 0) {
    const syllables = item.han_viet.trim() ? item.han_viet.trim().split(/\s+/) : [];
    if (syllables.length === 0) r.warnings.push(`${label}: chưa có âm Hán Việt`);
    else if (syllables.length !== kanjiCount) {
      r.errors.push(`${label}: Hán Việt "${item.han_viet}" có ${syllables.length} âm nhưng từ có ${kanjiCount} kanji`);
    }
    if (item.han_viet !== item.han_viet.toLocaleUpperCase("vi")) r.errors.push(`${label}: Hán Việt phải viết hoa`);
  } else if (item.han_viet.trim()) {
    r.errors.push(`${label}: từ không có kanji nhưng có Hán Việt`);
  }

  checkVietnamese(item.meaning_vi, `${label} nghĩa`, r, { gloss: true });
  item.senses.forEach((s, i) => checkVietnamese(s.vi, `${label} nghĩa ${i + 1}`, r, { gloss: true }));
  if (item.examples.length === 0) r.warnings.push(`${label}: chưa có câu ví dụ`);
  item.examples.forEach((ex, i) => {
    checkJapanese(ex.ja, `${label} ví dụ ${i + 1}`, r);
    checkVietnamese(ex.vi, `${label} ví dụ ${i + 1} (dịch)`, r);
  });
  return r;
}

/** Endings after which a word conjugates, so only the part before them is looked for in kana. */
const CONJUGATING_END = /[うくぐすつぬぶむるい]$/u;

/**
 * Whether an example sentence uses the word: its written form up to the last kanji, or its
 * reading (without a final conjugating kana) somewhere in what the sentence reads as.
 */
export function exampleUsesWord(word: { headword: string; reading: string }, markup: string): boolean {
  const head = word.headword.replace(/[〜～]/g, "");
  const chars = [...head];
  const lastKanji = chars.findLastIndex((ch) => isKanjiChar(ch));
  if (lastKanji >= 0 && stripFurigana(markup).includes(chars.slice(0, lastKanji + 1).join(""))) return true;
  let stem = toHiragana(word.reading.replace(/[〜～]/g, ""));
  if (CONJUGATING_END.test(head) && stem.length > 2) stem = stem.slice(0, -1);
  return toHiragana(readingOf(markup)).includes(stem);
}

/** Example sentences and topics written for a word that is already published. */
export function checkWordExtra(item: WordExtra): QaReport {
  const r = report();
  const label = `từ ${item.headword}`;
  item.examples.forEach((ex, i) => {
    checkJapanese(ex.ja, `${label} ví dụ ${i + 1}`, r);
    checkVietnamese(ex.vi, `${label} ví dụ ${i + 1} (dịch)`, r);
    if (!exampleUsesWord(item, ex.ja)) r.errors.push(`${label} ví dụ ${i + 1}: câu không chứa từ này`);
  });
  for (const t of item.topics) if (!(t in TOPIC_LABELS)) r.warnings.push(`${label}: chủ đề lạ "${t}"`);
  return r;
}

export function checkKanjiMnemonic(item: KanjiMnemonic): QaReport {
  const r = report();
  const label = `kanji ${item.character} mẹo nhớ`;
  if (!isKanjiChar(item.character)) r.errors.push(`${label}: không phải kanji`);
  checkVietnamese(item.mnemonic_vi, label, r);
  if (HAS_KANA_RE.test(item.mnemonic_vi)) r.errors.push(`${label}: lẫn chữ kana`);
  if (item.mnemonic_vi.length > 220) r.warnings.push(`${label}: dài quá (${item.mnemonic_vi.length} ký tự)`);
  return r;
}

export function checkQuestion(q: ChoiceQuestion, label: string, r: QaReport = report()): QaReport {
  checkJapanese(q.stem, `${label} đề`, r, { requireFurigana: !NO_FURIGANA_TYPES.has(q.mondai_type) });
  if (q.answer >= q.options.length) r.errors.push(`${label}: đáp án ${q.answer} vượt số lựa chọn`);
  const plainOptions = q.options.map((o) => stripFurigana(o).trim());
  if (new Set(plainOptions).size !== plainOptions.length) r.errors.push(`${label}: có lựa chọn trùng nhau`);
  q.options.forEach((o, i) => {
    if (!isValidFurigana(o)) r.errors.push(`${label}: lựa chọn ${i + 1} sai cú pháp furigana`);
  });
  checkVietnamese(q.explanation_vi, `${label} giải thích`, r);
  if (q.mondai_type === "sentence_order") checkSentenceOrder(q, label, r);
  q.audio_script?.forEach((line, i) => checkJapanese(line.text, `${label} lời thoại ${i + 1}`, r));
  return r;
}

function checkSentenceOrder(q: ChoiceQuestion, label: string, r: QaReport) {
  const slots = orderSlots(q.stem);
  const star = slots.indexOf("star");
  if (star < 0 || slots.filter((s) => s === "star").length !== 1) {
    r.errors.push(`${label}: câu sắp xếp phải có đúng một ô ★`);
    return;
  }
  if (slots.length !== q.options.length) {
    r.errors.push(`${label}: số ô trống (${slots.length}) khác số mảnh (${q.options.length})`);
    return;
  }
  const order = q.meta?.order;
  const isPermutation =
    Array.isArray(order) &&
    order.length === q.options.length &&
    [...order].sort().every((v, i) => v === i);
  if (!isPermutation) {
    r.errors.push(`${label}: meta.order phải là thứ tự đúng của các mảnh (hoán vị 0…${q.options.length - 1})`);
    return;
  }
  if (order[star] !== q.answer) r.errors.push(`${label}: đáp án phải là mảnh nằm ở ô ★ (${String(order[star])})`);
}

export function checkGrammar(item: GrammarContent): QaReport {
  const r = report();
  const label = `ngữ pháp ${item.pattern}`;
  checkVietnamese(item.meaning_vi, `${label} nghĩa`, r);
  checkVietnamese(item.explanation_md, `${label} giải thích`, r);
  item.examples.forEach((ex, i) => {
    checkJapanese(ex.ja, `${label} ví dụ ${i + 1}`, r);
    checkVietnamese(ex.vi, `${label} ví dụ ${i + 1} (dịch)`, r);
  });
  if (item.exercises.length < 2) r.warnings.push(`${label}: nên có ít nhất 2 bài tập`);
  item.exercises.forEach((q, i) => checkQuestion(q, `${label} bài tập ${i + 1}`, r));
  return r;
}

export function checkReading(item: ReadingContent): QaReport {
  const r = report();
  const label = `bài đọc ${item.slug}`;
  item.paragraphs.forEach((p, i) => checkJapanese(p, `${label} đoạn ${i + 1}`, r));
  checkVietnamese(item.translation_vi, `${label} bản dịch`, r);
  item.questions.forEach((q, i) => checkQuestion(q, `${label} câu ${i + 1}`, r));
  return r;
}

export function checkListening(item: ListeningContent): QaReport {
  const r = report();
  const label = `bài nghe ${item.slug}`;
  item.lines.forEach((l, i) => checkJapanese(l.text, `${label} lời ${i + 1}`, r));
  checkVietnamese(item.translation_vi, `${label} bản dịch`, r);
  item.questions.forEach((q, i) => checkQuestion(q, `${label} câu ${i + 1}`, r));
  return r;
}

// ── Mock tests ──────────────────────────────────────────────────────────────────────────────

const UNDERLINED_RE = /__([^_]+)__/g;
const BLANK_RE = /（[\s　]*）/;
const THREE_OPTION_TYPES = new Set(["listening_expression", "listening_response"]);

/** The layout a JLPT question type needs: underlined target, blank, option count, audio. */
export function checkMockQuestionShape(q: ChoiceQuestion, label: string, r: QaReport = report()): QaReport {
  const want = THREE_OPTION_TYPES.has(q.mondai_type) ? 3 : 4;
  if (q.options.length !== want) r.errors.push(`${label}: cần ${want} lựa chọn, có ${q.options.length}`);
  const underlined = [...q.stem.matchAll(UNDERLINED_RE)].map((m) => m[1] ?? "");
  switch (q.mondai_type) {
    case "kanji_reading": {
      const target = underlined[0] ?? "";
      if (underlined.length !== 1 || countKanji(target) === 0) {
        r.errors.push(`${label}: cần đúng một từ có kanji được gạch chân __…__`);
      } else if (target.includes("{")) {
        r.errors.push(`${label}: từ gạch chân không được có furigana`);
      }
      if (q.options.some((o) => countKanji(stripFurigana(o)) > 0)) r.errors.push(`${label}: lựa chọn phải là cách đọc bằng kana`);
      break;
    }
    case "orthography":
      if (underlined.length !== 1 || !KANA_ONLY_RE.test(underlined[0] ?? "")) {
        r.errors.push(`${label}: cần đúng một từ viết bằng kana được gạch chân __…__`);
      }
      break;
    case "paraphrase":
      if (underlined.length !== 1) r.errors.push(`${label}: cần đúng một phần được gạch chân __…__`);
      break;
    case "context":
    case "grammar_form":
      if (!BLANK_RE.test(q.stem)) r.errors.push(`${label}: đề thiếu chỗ trống （　）`);
      break;
    case "usage": {
      const bare = (t: string) => t.replace(/[「」『』\s　]/g, "");
      const word = { headword: bare(stripFurigana(q.stem)), reading: bare(readingOf(q.stem)) };
      if (word.headword.length > 12) r.errors.push(`${label}: đề chỉ gồm từ được hỏi`);
      else if (!q.options.every((o) => exampleUsesWord(word, o))) r.warnings.push(`${label}: có câu lựa chọn không chứa từ được hỏi`);
      break;
    }
    case "listening_expression":
    case "listening_response":
      if (!q.audio_script?.length) r.errors.push(`${label}: thiếu lời đọc (audio_script)`);
      break;
  }
  return r;
}

/** What one mondai must contain, from the level's blueprint. */
export type MockPartPlan = {
  mondai_type: string;
  /** Question count of each group. */
  groups: number[];
  passage?: { kind: "reading" | "listening"; format?: string } | null;
  /** text_grammar: the blank numbers ［n］ in order. */
  blanks?: number[];
};

export function checkMockPart(part: MockPart, plan: MockPartPlan): QaReport {
  const r = report();
  if (part.groups.length !== plan.groups.length) {
    r.errors.push(`cần ${plan.groups.length} nhóm câu, có ${part.groups.length}`);
    return r;
  }
  const answers: number[] = [];
  part.groups.forEach((g, gi) => {
    const label = `nhóm ${gi + 1}`;
    if (g.questions.length !== plan.groups[gi]) r.errors.push(`${label}: cần ${plan.groups[gi]} câu, có ${g.questions.length}`);
    const p = g.passage;
    if (plan.passage && !p) r.errors.push(`${label}: thiếu bài ${plan.passage.kind === "reading" ? "đọc" : "nghe"}`);
    if (!plan.passage && p) r.warnings.push(`${label}: có bài đọc hoặc bài nghe không cần thiết (sẽ bị bỏ)`);
    if (p && plan.passage) {
      if (plan.passage.kind === "reading") {
        if (!p.paragraphs?.length) r.errors.push(`${label}: bài đọc thiếu đoạn văn`);
        p.paragraphs?.forEach((text, i) => checkJapanese(text, `${label} đoạn ${i + 1}`, r));
        if (plan.passage.format === "integrated" && !["Ａ", "Ｂ"].every((m) => p.paragraphs?.some((t) => t.trim().startsWith(m)))) {
          r.warnings.push(`${label}: bài tổng hợp nên có hai bài Ａ và Ｂ`);
        }
      } else {
        if (!p.lines?.length) r.errors.push(`${label}: bài nghe thiếu lời thoại`);
        p.lines?.forEach((l, i) => checkJapanese(l.text, `${label} lời ${i + 1}`, r));
      }
      checkJapanese(p.title, `${label} tiêu đề`, r);
      checkVietnamese(p.translation_vi, `${label} bản dịch`, r);
    }
    g.questions.forEach((q, qi) => {
      const ql = `${label} câu ${qi + 1}`;
      if (q.mondai_type !== plan.mondai_type) r.errors.push(`${ql}: dạng câu phải là ${plan.mondai_type}, không phải ${q.mondai_type}`);
      checkQuestion(q, ql, r);
      checkMockQuestionShape(q, ql, r);
      answers.push(q.answer);
    });
  });
  if (plan.blanks?.length) {
    const text = part.groups.flatMap((g) => g.passage?.paragraphs ?? []).join("\n");
    const stems = part.groups.flatMap((g) => g.questions.map((q) => q.stem));
    let from = 0;
    plan.blanks.forEach((n, i) => {
      const mark = `［${n}］`;
      const at = text.indexOf(mark, from);
      if (at < 0) r.errors.push(`bài văn thiếu chỗ trống ${mark} (hoặc sai thứ tự)`);
      else from = at + mark.length;
      if (stems[i] !== undefined && !stems[i].includes(mark)) r.errors.push(`câu ${i + 1}: đề phải nhắc đến ${mark}`);
    });
  }
  if (answers.length >= 4) {
    const most = Math.max(...[0, 1, 2, 3].map((a) => answers.filter((x) => x === a).length));
    if (most / answers.length > 0.6) r.warnings.push(`đáp án đúng dồn vào một vị trí (${most}/${answers.length} câu)`);
  }
  return r;
}
