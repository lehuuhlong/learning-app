import "server-only";

import { createClient } from "@/lib/supabase/server";

export type LessonScore = { bestScore: number; completed: boolean };

/** The user's results per grammar point (by id). */
export async function getGrammarProgress(userId: string): Promise<Map<number, LessonScore>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lesson_progress")
    .select("grammar_id, best_score, completed_at")
    .eq("user_id", userId)
    .not("grammar_id", "is", null);
  if (error) throw error;
  return new Map(
    data.map((r) => [r.grammar_id as number, { bestScore: r.best_score ?? 0, completed: Boolean(r.completed_at) }]),
  );
}

/** The user's results per passage (by id). */
export async function getPassageProgress(userId: string): Promise<Map<number, LessonScore>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lesson_progress")
    .select("passage_id, best_score, completed_at")
    .eq("user_id", userId)
    .not("passage_id", "is", null);
  if (error) throw error;
  return new Map(
    data.map((r) => [r.passage_id as number, { bestScore: r.best_score ?? 0, completed: Boolean(r.completed_at) }]),
  );
}
