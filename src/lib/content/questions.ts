import type { Json } from "@/lib/supabase/database.types";

export type ScriptLine = { speaker: string; voice: "male" | "female" | "narrator"; text: string };

/** A multiple-choice question as shown to the learner, without the answer. */
export type QuestionView = {
  id: number;
  mondai_type: string;
  stem: string;
  options: string[];
  audio_script: ScriptLine[] | null;
};

/** A practice question: the answer and explanation travel with it. */
export type PracticeQuestion = QuestionView & {
  answer: number;
  explanation_vi: string;
  /** For sentence_order: option indices in the correct order. */
  order: number[] | null;
};

export type QuestionRow = {
  id: number;
  mondai_type: string;
  stem: string;
  options: Json;
  answer: number;
  explanation_vi: string;
  audio_script: Json | null;
  meta: Json;
};

export const QUESTION_COLUMNS = "id, mondai_type, stem, options, answer, explanation_vi, audio_script, meta";

function asStrings(value: Json): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function asScript(value: Json | null): ScriptLine[] | null {
  if (!Array.isArray(value)) return null;
  return value.filter(
    (l): l is ScriptLine =>
      typeof l === "object" && l !== null && !Array.isArray(l) && typeof l.text === "string" && typeof l.speaker === "string",
  );
}

function asOrder(meta: Json): number[] | null {
  if (typeof meta !== "object" || meta === null || Array.isArray(meta)) return null;
  const order = meta.order;
  return Array.isArray(order) && order.every((n) => typeof n === "number") ? (order as number[]) : null;
}

export function toPracticeQuestion(row: QuestionRow): PracticeQuestion {
  return {
    id: row.id,
    mondai_type: row.mondai_type,
    stem: row.stem,
    options: asStrings(row.options),
    audio_script: asScript(row.audio_script),
    answer: row.answer,
    explanation_vi: row.explanation_vi,
    order: asOrder(row.meta),
  };
}

/** Strips everything that would reveal the answer (for timed tests). */
export function toQuestionView(q: PracticeQuestion): QuestionView {
  return { id: q.id, mondai_type: q.mondai_type, stem: q.stem, options: q.options, audio_script: q.audio_script };
}

/** Slots of a sentence-order stem in order: "＿＿＿" is a plain slot, "★" the asked one. */
export function orderSlots(stem: string): ("blank" | "star")[] {
  return [...stem.matchAll(/＿＿＿|★/g)].map((m) => (m[0] === "★" ? "star" : "blank"));
}

export const MONDAI_LABELS: Record<string, string> = {
  kanji_reading: "Cách đọc kanji",
  orthography: "Cách viết",
  context: "Chọn từ theo ngữ cảnh",
  paraphrase: "Câu đồng nghĩa",
  usage: "Cách dùng từ",
  grammar_form: "Chọn ngữ pháp",
  sentence_order: "Sắp xếp câu",
  text_grammar: "Ngữ pháp trong đoạn văn",
  comprehension: "Đọc hiểu",
  info_retrieval: "Tìm thông tin",
  listening_task: "Nghe hiểu nhiệm vụ",
  listening_point: "Nghe ý chính",
  listening_summary: "Nghe khái quát",
  listening_expression: "Diễn đạt bằng lời",
  listening_response: "Trả lời nhanh",
  listening_integrated: "Nghe tổng hợp",
};
