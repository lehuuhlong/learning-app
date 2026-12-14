/**
 * Mock test shapes and helpers shared by the server pages and the client test runner.
 * Nothing here carries answers: the paper sent to the browser is a `TestPaper`.
 */
import type { ReadingParagraph } from "@/lib/content/passages";
import type { PracticeQuestion, QuestionView, ScriptLine } from "@/lib/content/questions";

export type MockGroupMeta = { title: string; instructions_vi: string; count: number };
export type MockSectionMeta = {
  key: string;
  title: string;
  minutes: number;
  scoring_section: string;
  groups: MockGroupMeta[];
};
export type MockScoring = {
  sections: Record<string, number>;
  pass_total: number;
  pass_section: number;
  pass_section_by?: Record<string, number>;
};

export type MockPassage = {
  id: number;
  kind: "reading" | "listening";
  title: string;
  paragraphs: ReadingParagraph[];
  lines: ScriptLine[];
};

type Group<Q> = { title: string; instructions_vi: string; passage: MockPassage | null; questions: Q[] };
type Section<Q> = Omit<MockSectionMeta, "groups"> & { groups: Group<Q>[] };

/** The full paper with answers and translations: server only, and the result page. */
export type AnswerPaper = {
  sections: Section<PracticeQuestion>[];
  translations: Record<number, string>;
};
/** What the browser gets while the test is running. */
export type TestPaper = { sections: Section<QuestionView>[] };
export type TestSection = Section<QuestionView>;

export type SectionTimes = Record<string, { started_at?: string; finished_at?: string }>;
export type MockAnswers = Record<string, number>;

export type MockResult = {
  sections: Record<string, { score: number; max: number; raw: number; raw_max: number }>;
  total: number;
  max: number;
  pass_total: number;
  passed: boolean;
};

/** Names of the JLPT scoring sections. N1–N3 score language and reading apart; N4–N5 together. */
export const SCORING_LABELS: Record<string, string> = {
  language_reading: "Kiến thức ngôn ngữ · Đọc hiểu",
  language: "Kiến thức ngôn ngữ",
  reading: "Đọc hiểu",
  listening: "Nghe hiểu",
};

/** Listening types whose options are only heard in the real exam. */
export const SPOKEN_OPTION_TYPES = new Set(["listening_expression", "listening_response"]);

export function sectionMinimum(scoring: MockScoring, key: string): number {
  return scoring.pass_section_by?.[key] ?? scoring.pass_section;
}

/** Seconds left in a section, given when it started. Never negative. */
export function secondsLeft(minutes: number, startedAt: string | undefined, now: number): number {
  if (!startedAt) return minutes * 60;
  const elapsed = Math.floor((now - Date.parse(startedAt)) / 1000);
  return Math.max(0, minutes * 60 - elapsed);
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Parses the stored `result` json of a submitted attempt. */
export function asResult(value: unknown): MockResult | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Partial<MockResult>;
  if (typeof v.total !== "number" || typeof v.max !== "number" || typeof v.sections !== "object") return null;
  return {
    sections: v.sections ?? {},
    total: v.total,
    max: v.max,
    pass_total: typeof v.pass_total === "number" ? v.pass_total : v.max / 2,
    passed: Boolean(v.passed),
  };
}

export function asAnswers(value: unknown): MockAnswers {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const out: MockAnswers = {};
  for (const [k, v] of Object.entries(value)) if (/^\d+$/.test(k) && typeof v === "number") out[k] = v;
  return out;
}

export function asSectionTimes(value: unknown): SectionTimes {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value as SectionTimes;
}

/** The server's clock for the countdown (kept out of components so render stays pure). */
export function serverTime(): number {
  return Date.now();
}
