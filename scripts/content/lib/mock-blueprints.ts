/**
 * The shape of a full mock test at each level: papers, minutes, scoring, and how many questions
 * each mondai has. The AI pipeline writes one request per mondai and assembles the answers into a
 * content/mock-tests file that follows this plan.
 *
 * Question counts follow the published JLPT format at each level. Two departures, both for the
 * site's per-paper timer and scoring:
 * - N3 to N1 score language knowledge and reading separately, so the shared grammar/reading paper
 *   is split into two timed parts with the same total minutes.
 * - N2 and N1 have no word-formation mondai here.
 */
import type { Level } from "./open-data";

export type MockSection = "vocabulary" | "grammar" | "reading" | "listening";
export type ReadingFormat = "text" | "short" | "medium" | "long" | "integrated" | "opinion" | "info";
export type ListeningFormat = "task" | "point" | "summary" | "integrated";

export type MondaiPlan = {
  /** The 問題 number as printed in the real paper. */
  mondai: number;
  name_vi: string;
  instructions_vi: string;
  section: MockSection;
  mondai_type: string;
  /** One entry per question group, giving its question count. Each passage is its own group. */
  groups: number[];
  passage?: { kind: "reading"; format: ReadingFormat } | { kind: "listening"; format: ListeningFormat };
};

export type PaperPlan = {
  key: string;
  title: string;
  minutes: number;
  scoring_section: string;
  mondai: MondaiPlan[];
};

export type Blueprint = {
  level: Level;
  scoring: {
    sections: Record<string, number>;
    pass_total: number;
    pass_section: number;
    pass_section_by?: Record<string, number>;
  };
  papers: PaperPlan[];
};

const times = (count: number, size = 1) => Array.from({ length: count }, () => size);

// ── Mondai, by type ─────────────────────────────────────────────────────────────────────────

const kanjiReading = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Cách đọc kanji",
  instructions_vi: "Chọn cách đọc đúng của từ được gạch chân.",
  section: "vocabulary",
  mondai_type: "kanji_reading",
  groups: [n],
});
const orthography = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Cách viết",
  instructions_vi: "Chọn cách viết đúng bằng kanji của từ được gạch chân.",
  section: "vocabulary",
  mondai_type: "orthography",
  groups: [n],
});
const context = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Chọn từ theo ngữ cảnh",
  instructions_vi: "Chọn từ thích hợp nhất để điền vào （　）.",
  section: "vocabulary",
  mondai_type: "context",
  groups: [n],
});
const paraphrase = (mondai: number, n: number, sentence: boolean): MondaiPlan => ({
  mondai,
  name_vi: sentence ? "Câu đồng nghĩa" : "Từ đồng nghĩa",
  instructions_vi: sentence
    ? "Chọn câu có nghĩa gần nhất với câu được gạch chân."
    : "Chọn từ hoặc cách nói có nghĩa gần nhất với phần được gạch chân.",
  section: "vocabulary",
  mondai_type: "paraphrase",
  groups: [n],
});
const usage = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Cách dùng từ",
  instructions_vi: "Chọn câu dùng từ đã cho đúng nhất.",
  section: "vocabulary",
  mondai_type: "usage",
  groups: [n],
});
const grammarForm = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Chọn ngữ pháp",
  instructions_vi: "Chọn từ thích hợp nhất để điền vào （　）.",
  section: "grammar",
  mondai_type: "grammar_form",
  groups: [n],
});
const sentenceOrder = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Sắp xếp câu",
  instructions_vi: "Sắp xếp các mảnh thành câu đúng và chọn mảnh nằm ở ô ★.",
  section: "grammar",
  mondai_type: "sentence_order",
  groups: [n],
});
/** Instructions get the blank numbers when the test is assembled. */
const textGrammar = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Ngữ pháp trong đoạn văn",
  instructions_vi: "Đọc đoạn văn và chọn từ thích hợp nhất cho mỗi chỗ {blanks}.",
  section: "grammar",
  mondai_type: "text_grammar",
  groups: [n],
  passage: { kind: "reading", format: "text" },
});

const READING_NAMES: Record<Exclude<ReadingFormat, "text">, string> = {
  short: "Đọc hiểu đoạn ngắn",
  medium: "Đọc hiểu đoạn vừa",
  long: "Đọc hiểu đoạn dài",
  integrated: "Đọc hiểu tổng hợp",
  opinion: "Đọc hiểu quan điểm",
  info: "Tìm thông tin",
};
const reading = (mondai: number, format: Exclude<ReadingFormat, "text">, groups: number[]): MondaiPlan => ({
  mondai,
  name_vi: READING_NAMES[format],
  instructions_vi:
    format === "info"
      ? "Đọc thông tin rồi trả lời câu hỏi."
      : format === "integrated"
        ? "Đọc hai bài Ａ và Ｂ rồi trả lời câu hỏi."
        : "Đọc đoạn văn rồi trả lời câu hỏi.",
  section: "reading",
  mondai_type: format === "info" ? "info_retrieval" : "comprehension",
  groups,
  passage: { kind: "reading", format },
});

const LISTENING: Record<ListeningFormat, { name: string; instructions: string; type: string }> = {
  task: {
    name: "Nghe hiểu nhiệm vụ",
    instructions: "Nghe câu hỏi rồi nghe hội thoại. Chọn đáp án đúng nhất.",
    type: "listening_task",
  },
  point: {
    name: "Nghe ý chính",
    instructions: "Nghe câu hỏi trước, rồi nghe hội thoại và chọn đáp án đúng nhất.",
    type: "listening_point",
  },
  summary: {
    name: "Nghe khái quát",
    instructions: "Câu hỏi chỉ được đọc ở cuối. Nghe toàn bài rồi chọn đáp án đúng nhất.",
    type: "listening_summary",
  },
  integrated: {
    name: "Nghe tổng hợp",
    instructions: "Nghe bài dài rồi trả lời câu hỏi. Có thể ghi chú trong khi nghe.",
    type: "listening_integrated",
  },
};
const listening = (mondai: number, format: ListeningFormat, groups: number[]): MondaiPlan => ({
  mondai,
  name_vi: LISTENING[format].name,
  instructions_vi: LISTENING[format].instructions,
  section: "listening",
  mondai_type: LISTENING[format].type,
  groups,
  passage: { kind: "listening", format },
});
const expression = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Diễn đạt bằng lời",
  instructions_vi: "Nghe tình huống rồi nghe ba câu nói. Chọn câu nói phù hợp nhất. Các lựa chọn chỉ được đọc, không in ra.",
  section: "listening",
  mondai_type: "listening_expression",
  groups: [n],
});
const response = (mondai: number, n: number): MondaiPlan => ({
  mondai,
  name_vi: "Trả lời nhanh",
  instructions_vi: "Nghe một câu nói rồi nghe ba câu đáp. Chọn câu đáp phù hợp nhất. Các lựa chọn chỉ được đọc, không in ra.",
  section: "listening",
  mondai_type: "listening_response",
  groups: [n],
});

// ── Levels ──────────────────────────────────────────────────────────────────────────────────

const SPLIT_SCORING = (passTotal: number) => ({
  sections: { language: 60, reading: 60, listening: 60 },
  pass_total: passTotal,
  pass_section: 19,
});

const BLUEPRINTS: Partial<Record<Level, Blueprint>> = {
  N4: {
    level: "N4",
    scoring: {
      sections: { language_reading: 120, listening: 60 },
      pass_total: 90,
      pass_section: 19,
      pass_section_by: { language_reading: 38, listening: 19 },
    },
    papers: [
      {
        key: "vocabulary",
        title: "言語知識（文字・語彙）",
        minutes: 25,
        scoring_section: "language_reading",
        mondai: [kanjiReading(1, 7), orthography(2, 5), context(3, 8), paraphrase(4, 4, true), usage(5, 4)],
      },
      {
        key: "grammar_reading",
        title: "言語知識（文法）・読解",
        minutes: 55,
        scoring_section: "language_reading",
        mondai: [
          grammarForm(1, 13),
          sentenceOrder(2, 4),
          textGrammar(3, 4),
          reading(4, "short", times(3)),
          reading(5, "medium", [3]),
          reading(6, "info", [2]),
        ],
      },
      {
        key: "listening",
        title: "聴解",
        minutes: 35,
        scoring_section: "listening",
        mondai: [listening(1, "task", times(8)), listening(2, "point", times(7)), expression(3, 5), response(4, 8)],
      },
    ],
  },
  N3: {
    level: "N3",
    scoring: SPLIT_SCORING(95),
    papers: [
      {
        key: "vocabulary",
        title: "言語知識（文字・語彙）",
        minutes: 30,
        scoring_section: "language",
        mondai: [kanjiReading(1, 8), orthography(2, 6), context(3, 11), paraphrase(4, 5, false), usage(5, 5)],
      },
      {
        key: "grammar",
        title: "言語知識（文法）",
        minutes: 20,
        scoring_section: "language",
        mondai: [grammarForm(1, 13), sentenceOrder(2, 5), textGrammar(3, 5)],
      },
      {
        key: "reading",
        title: "読解",
        minutes: 50,
        scoring_section: "reading",
        mondai: [
          reading(4, "short", times(4)),
          reading(5, "medium", times(2, 3)),
          reading(6, "long", [4]),
          reading(7, "info", [2]),
        ],
      },
      {
        key: "listening",
        title: "聴解",
        minutes: 40,
        scoring_section: "listening",
        mondai: [
          listening(1, "task", times(6)),
          listening(2, "point", times(6)),
          listening(3, "summary", times(3)),
          expression(4, 4),
          response(5, 9),
        ],
      },
    ],
  },
  N2: {
    level: "N2",
    scoring: SPLIT_SCORING(90),
    papers: [
      {
        key: "language",
        title: "言語知識（文字・語彙・文法）",
        minutes: 40,
        scoring_section: "language",
        mondai: [
          kanjiReading(1, 5),
          orthography(2, 5),
          context(3, 7),
          paraphrase(4, 5, false),
          usage(5, 5),
          grammarForm(6, 12),
          sentenceOrder(7, 5),
          textGrammar(8, 4),
        ],
      },
      {
        key: "reading",
        title: "読解",
        minutes: 65,
        scoring_section: "reading",
        mondai: [
          reading(9, "short", times(5)),
          reading(10, "medium", times(3, 3)),
          reading(11, "integrated", [2]),
          reading(12, "opinion", [3]),
          reading(13, "info", [2]),
        ],
      },
      {
        key: "listening",
        title: "聴解",
        minutes: 50,
        scoring_section: "listening",
        mondai: [
          listening(1, "task", times(5)),
          listening(2, "point", times(6)),
          listening(3, "summary", times(5)),
          response(4, 11),
          listening(5, "integrated", [1, 2]),
        ],
      },
    ],
  },
  N1: {
    level: "N1",
    scoring: SPLIT_SCORING(100),
    papers: [
      {
        key: "language",
        title: "言語知識（文字・語彙・文法）",
        minutes: 45,
        scoring_section: "language",
        mondai: [
          kanjiReading(1, 6),
          context(2, 7),
          paraphrase(3, 6, false),
          usage(4, 6),
          grammarForm(5, 10),
          sentenceOrder(6, 5),
          textGrammar(7, 4),
        ],
      },
      {
        key: "reading",
        title: "読解",
        minutes: 65,
        scoring_section: "reading",
        mondai: [
          reading(8, "short", times(4)),
          reading(9, "medium", times(3, 3)),
          reading(10, "long", [4]),
          reading(11, "integrated", [2]),
          reading(12, "opinion", [3]),
          reading(13, "info", [2]),
        ],
      },
      {
        key: "listening",
        title: "聴解",
        minutes: 55,
        scoring_section: "listening",
        mondai: [
          listening(1, "task", times(5)),
          listening(2, "point", times(6)),
          listening(3, "summary", times(5)),
          response(4, 11),
          listening(5, "integrated", [1, 2]),
        ],
      },
    ],
  },
};

export function blueprintFor(level: Level): Blueprint | null {
  return BLUEPRINTS[level] ?? null;
}

export const MOCK_LEVELS = Object.keys(BLUEPRINTS) as Level[];

/** A stable key for one mondai of a paper, e.g. "reading-5". */
export function mondaiKey(paper: PaperPlan, m: MondaiPlan): string {
  return `${paper.key}-${m.mondai}`;
}

/** Number of the first question of each mondai within its paper, as the test runner counts them. */
export function firstNumbers(paper: PaperPlan): number[] {
  const out: number[] = [];
  let n = 1;
  for (const m of paper.mondai) {
    out.push(n);
    n += m.groups.reduce((a, b) => a + b, 0);
  }
  return out;
}

export function questionCount(bp: Blueprint): number {
  return bp.papers.reduce((sum, p) => sum + p.mondai.reduce((s, m) => s + m.groups.reduce((a, b) => a + b, 0), 0), 0);
}

export function totalMinutes(bp: Blueprint): number {
  return bp.papers.reduce((sum, p) => sum + p.minutes, 0);
}
