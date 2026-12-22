import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { JlptLevel } from "@/lib/levels";
import type { Json } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

import { type PracticeQuestion, QUESTION_COLUMNS, type ScriptLine, toPracticeQuestion } from "./questions";

export type PassageKind = "reading" | "listening";

export type RubyPart = { t: string; r?: string };
/** One word of a reading passage: surface, ruby parts, dictionary form, linked word slug. */
export type PassageToken = { s: string; p?: RubyPart[]; b?: string; w?: string };
export type ReadingParagraph = { text: string; tokens: PassageToken[] };

export type GlossEntry = {
  slug: string;
  headword: string;
  reading: string;
  meaning_vi: string | null;
  han_viet: string | null;
  jlpt_level: JlptLevel | null;
};

export type PassageListItem = {
  id: number;
  slug: string;
  title: string;
  format: string;
  topic: string | null;
  estimated_minutes: number;
  position: number;
  questionCount: number;
};

type PassageBase = Omit<PassageListItem, "questionCount"> & {
  jlpt_level: JlptLevel;
  translation_vi: string;
  questions: PracticeQuestion[];
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
};
export type ReadingPassage = PassageBase & {
  kind: "reading";
  paragraphs: ReadingParagraph[];
  glossary: Record<string, GlossEntry>;
};
export type ListeningPassage = PassageBase & { kind: "listening"; lines: ScriptLine[] };

export const FORMAT_LABELS: Record<PassageKind, Record<string, string>> = {
  reading: {
    short: "Đoạn văn ngắn",
    medium: "Đoạn văn vừa",
    long: "Đoạn văn dài",
    integrated: "Đọc tổng hợp",
    opinion: "Đọc nghị luận",
    info: "Tìm thông tin",
  },
  listening: {
    task: "Nghe hiểu nhiệm vụ",
    point: "Nghe ý chính",
    summary: "Nghe khái quát",
    expression: "Diễn đạt bằng lời",
    response: "Trả lời nhanh",
    integrated: "Nghe tổng hợp",
  },
};

export function formatLabel(kind: PassageKind, format: string) {
  return FORMAT_LABELS[kind][format] ?? format;
}

/** Practice passages; mock-test passages ("mock" format) are only shown inside a test. */
export async function listPassages(kind: PassageKind, level: JlptLevel): Promise<PassageListItem[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag("content", "passages");
  const db = createPublicClient();
  const { data, error } = await db
    .from("passages")
    .select("id, slug, title, format, topic, estimated_minutes, position, questions(count)")
    .eq("status", "published")
    .eq("kind", kind)
    .eq("jlpt_level", level)
    .neq("format", "mock")
    .eq("questions.status", "published")
    .order("position");
  if (error) throw error;
  return data.map(({ questions, ...p }) => ({ ...p, questionCount: questions[0]?.count ?? 0 }));
}

export function asParagraphs(body: Json): ReadingParagraph[] {
  if (!Array.isArray(body)) return [];
  return body.flatMap((b) => {
    if (typeof b !== "object" || b === null || Array.isArray(b)) return [];
    const tokens = Array.isArray(b.tokens) ? (b.tokens as PassageToken[]) : [];
    return [{ text: typeof b.text === "string" ? b.text : "", tokens }];
  });
}

export function asLines(body: Json): ScriptLine[] {
  if (!Array.isArray(body)) return [];
  return body.filter(
    (l): l is ScriptLine =>
      typeof l === "object" && l !== null && !Array.isArray(l) && typeof l.text === "string" && typeof l.speaker === "string",
  );
}

export async function getPassage(kind: "reading", slug: string): Promise<ReadingPassage | null>;
export async function getPassage(kind: "listening", slug: string): Promise<ListeningPassage | null>;
export async function getPassage(kind: PassageKind, slug: string): Promise<ReadingPassage | ListeningPassage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "passages", `passage:${slug}`);
  const db = createPublicClient();
  const { data: p, error } = await db
    .from("passages")
    .select("id, slug, kind, title, format, topic, estimated_minutes, position, jlpt_level, body, translation_vi")
    .eq("slug", slug)
    .eq("kind", kind)
    .eq("status", "published")
    .neq("format", "mock")
    .maybeSingle();
  if (error) throw error;
  if (!p) return null;

  const sibling = (dir: "prev" | "next") =>
    db
      .from("passages")
      .select("slug, title")
      .eq("status", "published")
      .eq("kind", kind)
      .eq("jlpt_level", p.jlpt_level)
      .neq("format", "mock")
      [dir === "prev" ? "lt" : "gt"]("position", p.position)
      .order("position", { ascending: dir === "next" })
      .limit(1)
      .maybeSingle();

  const [questions, prev, next] = await Promise.all([
    db.from("questions").select(QUESTION_COLUMNS).eq("passage_id", p.id).eq("status", "published").order("position"),
    sibling("prev"),
    sibling("next"),
  ]);
  if (questions.error) throw questions.error;

  const base = {
    id: p.id,
    slug: p.slug,
    title: p.title,
    format: p.format,
    topic: p.topic,
    estimated_minutes: p.estimated_minutes,
    position: p.position,
    jlpt_level: p.jlpt_level,
    translation_vi: p.translation_vi,
    questions: questions.data.map(toPracticeQuestion),
    prev: prev.data ?? null,
    next: next.data ?? null,
  };

  if (kind === "listening") return { ...base, kind, lines: asLines(p.body) };

  const paragraphs = asParagraphs(p.body);
  const slugs = [...new Set(paragraphs.flatMap((para) => para.tokens.flatMap((t) => (t.w ? [t.w] : []))))];
  const glossary: Record<string, GlossEntry> = {};
  if (slugs.length > 0) {
    const { data: words, error: wErr } = await db
      .from("words")
      .select("slug, headword, reading, meaning_vi, han_viet, jlpt_level")
      .in("slug", slugs)
      .eq("status", "published");
    if (wErr) throw wErr;
    for (const w of words) glossary[w.slug] = w;
  }
  return { ...base, kind, paragraphs, glossary };
}
