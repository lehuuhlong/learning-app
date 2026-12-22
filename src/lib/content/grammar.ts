import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { JlptLevel } from "@/lib/levels";
import { createPublicClient } from "@/lib/supabase/public";

import { type Example } from "./queries";
import { type PracticeQuestion, QUESTION_COLUMNS, toPracticeQuestion } from "./questions";

export type GrammarListItem = {
  id: number;
  slug: string;
  pattern: string;
  meaning_vi: string;
  jlpt_level: JlptLevel;
  position: number;
};

export type Confusable = { slug: string; pattern: string; note_vi: string };

export type GrammarDetail = GrammarListItem & {
  reading: string | null;
  formation: string;
  explanation_md: string;
  nuance_md: string;
  examples: Example[];
  confusables: Confusable[];
  exercises: PracticeQuestion[];
  prev: Pick<GrammarListItem, "slug" | "pattern"> | null;
  next: Pick<GrammarListItem, "slug" | "pattern"> | null;
};

const LIST_COLUMNS = "id, slug, pattern, meaning_vi, jlpt_level, position";

export async function listGrammar(level: JlptLevel): Promise<GrammarListItem[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag("content", "grammar");
  const db = createPublicClient();
  const { data, error } = await db
    .from("grammar_points")
    .select(LIST_COLUMNS)
    .eq("status", "published")
    .eq("jlpt_level", level)
    .order("position");
  if (error) throw error;
  return data;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export async function getGrammar(slug: string): Promise<GrammarDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "grammar", `grammar:${slug}`);
  const db = createPublicClient();
  const { data: g, error } = await db
    .from("grammar_points")
    .select(`${LIST_COLUMNS}, reading, formation, explanation_md, nuance_md, examples, confusables`)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!g) return null;

  const [questions, prev, next] = await Promise.all([
    db.from("questions").select(QUESTION_COLUMNS).eq("grammar_id", g.id).eq("status", "published").order("position"),
    db
      .from("grammar_points")
      .select("slug, pattern")
      .eq("status", "published")
      .eq("jlpt_level", g.jlpt_level)
      .lt("position", g.position)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from("grammar_points")
      .select("slug, pattern")
      .eq("status", "published")
      .eq("jlpt_level", g.jlpt_level)
      .gt("position", g.position)
      .order("position")
      .limit(1)
      .maybeSingle(),
  ]);
  if (questions.error) throw questions.error;

  return {
    ...g,
    examples: asArray<Example>(g.examples),
    confusables: asArray<Confusable>(g.confusables),
    exercises: questions.data.map(toPracticeQuestion),
    prev: prev.data ?? null,
    next: next.data ?? null,
  };
}
