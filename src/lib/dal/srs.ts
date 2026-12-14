import "server-only";

import { cache } from "react";

import { localDay } from "@/lib/dates";
import type { JlptLevel } from "@/lib/levels";
import type { CardState } from "@/lib/srs/fsrs";
import { createClient } from "@/lib/supabase/server";

export type ItemType = "word" | "kanji" | "grammar";
export type ItemRef = { type: "word"; id: number } | { type: "kanji"; id: string } | { type: "grammar"; id: number };

export type ReviewCard = CardState & {
  id: number;
  kind: "recognition" | "recall";
  item:
    | {
        type: "word";
        slug: string;
        headword: string;
        reading: string;
        meaning_vi: string | null;
        han_viet: string | null;
        jlpt_level: JlptLevel | null;
        example: { ja: string; vi: string } | null;
      }
    | {
        type: "kanji";
        character: string;
        han_viet: string[];
        meaning_vi: string | null;
        onyomi: string[];
        kunyomi: string[];
        mnemonic_vi: string | null;
        jlpt_level: JlptLevel | null;
      }
    | {
        type: "grammar";
        slug: string;
        pattern: string;
        meaning_vi: string;
        formation: string;
        jlpt_level: JlptLevel;
        example: { ja: string; vi: string } | null;
      };
};

const CARD_COLUMNS =
  "id, kind, due, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state, last_review";
const JOINS =
  "words(slug, headword, reading, meaning_vi, han_viet, jlpt_level, examples), kanji_row:kanji(character, han_viet, meaning_vi, onyomi, kunyomi, mnemonic_vi, jlpt_level), grammar_points(slug, pattern, meaning_vi, formation, jlpt_level, examples)";

type Row = Record<string, unknown> & CardState & { id: number; kind: "recognition" | "recall" };

function firstExample(value: unknown): { ja: string; vi: string } | null {
  if (!Array.isArray(value)) return null;
  const ex = value[0] as { ja?: unknown; vi?: unknown } | undefined;
  return ex && typeof ex.ja === "string" && typeof ex.vi === "string" ? { ja: ex.ja, vi: ex.vi } : null;
}

type WordJoin = { slug: string; headword: string; reading: string; meaning_vi: string | null; han_viet: string | null; jlpt_level: JlptLevel | null; examples: unknown };
type KanjiJoin = { character: string; han_viet: string[]; meaning_vi: string | null; onyomi: string[]; kunyomi: string[]; mnemonic_vi: string | null; jlpt_level: JlptLevel | null };
type GrammarJoin = { slug: string; pattern: string; meaning_vi: string; formation: string; jlpt_level: JlptLevel; examples: unknown };

function toReviewCard(row: Row): ReviewCard | null {
  const { words: w, kanji_row: k, grammar_points: g } = row as unknown as {
    words: WordJoin | null;
    kanji_row: KanjiJoin | null;
    grammar_points: GrammarJoin | null;
  };
  const base: CardState & { id: number; kind: ReviewCard["kind"] } = {
    id: row.id,
    kind: row.kind,
    due: row.due,
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    last_review: row.last_review,
  };
  if (w) {
    return { ...base, item: { type: "word", slug: w.slug, headword: w.headword, reading: w.reading, meaning_vi: w.meaning_vi, han_viet: w.han_viet, jlpt_level: w.jlpt_level, example: firstExample(w.examples) } };
  }
  if (k) {
    return { ...base, item: { type: "kanji", character: k.character, han_viet: k.han_viet, meaning_vi: k.meaning_vi, onyomi: k.onyomi, kunyomi: k.kunyomi, mnemonic_vi: k.mnemonic_vi, jlpt_level: k.jlpt_level } };
  }
  if (g) {
    return { ...base, item: { type: "grammar", slug: g.slug, pattern: g.pattern, meaning_vi: g.meaning_vi, formation: g.formation, jlpt_level: g.jlpt_level, example: firstExample(g.examples) } };
  }
  return null;
}

/** Cards due now (oldest first), capped. */
export async function getDueCards(userId: string, limit = 100): Promise<ReviewCard[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("srs_cards")
    .select(`${CARD_COLUMNS}, ${JOINS}`)
    .eq("user_id", userId)
    .eq("suspended", false)
    .lte("due", new Date().toISOString())
    .order("due")
    .limit(limit);
  if (error) throw error;
  return (data as unknown as Row[]).map(toReviewCard).filter((c): c is ReviewCard => c !== null);
}

export async function getCardsByIds(userId: string, ids: number[]): Promise<ReviewCard[]> {
  if (ids.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("srs_cards")
    .select(`${CARD_COLUMNS}, ${JOINS}`)
    .eq("user_id", userId)
    .in("id", ids);
  if (error) throw error;
  const cards = (data as unknown as Row[]).map(toReviewCard).filter((c): c is ReviewCard => c !== null);
  return ids.map((id) => cards.find((c) => c.id === id)).filter((c): c is ReviewCard => Boolean(c));
}

export type SrsSummary = {
  dueNow: number;
  dueToday: number;
  total: number;
  learned: number;
  newToday: number;
  newLimit: number;
  reviewsToday: number;
  xpToday: number;
};

export const getSrsSummary = cache(async (userId: string, timezone: string, newLimit: number): Promise<SrsSummary> => {
  const supabase = await createClient();
  const now = new Date();
  const endOfDay = new Date(now.getTime() + 24 * 3600 * 1000);
  const today = localDay(timezone, now);
  const [due, dueToday, total, learned, activity] = await Promise.all([
    supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("suspended", false).lte("due", now.toISOString()),
    supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("suspended", false).lte("due", endOfDay.toISOString()),
    supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("state", 2),
    supabase.from("daily_activity").select("new_cards, reviews, xp").eq("user_id", userId).eq("day", today).maybeSingle(),
  ]);
  return {
    dueNow: due.count ?? 0,
    dueToday: dueToday.count ?? 0,
    total: total.count ?? 0,
    learned: learned.count ?? 0,
    newToday: activity.data?.new_cards ?? 0,
    newLimit,
    reviewsToday: activity.data?.reviews ?? 0,
    xpToday: activity.data?.xp ?? 0,
  };
});

/** Whether the user already has a card for this item. */
export async function hasCard(userId: string, item: ItemRef): Promise<boolean> {
  const supabase = await createClient();
  let query = supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", userId);
  query =
    item.type === "word"
      ? query.eq("word_id", item.id)
      : item.type === "kanji"
        ? query.eq("kanji", item.id)
        : query.eq("grammar_id", item.id);
  const { count } = await query;
  return (count ?? 0) > 0;
}

/** Next items of a level the user has not started, in curriculum order. */
export async function pickNewItems(
  userId: string,
  type: "word" | "kanji",
  level: JlptLevel,
  limit: number,
): Promise<ItemRef[]> {
  if (limit <= 0) return [];
  const supabase = await createClient();
  const column = type === "word" ? "word_id" : "kanji";
  const { data: existing, error } = await supabase
    .from("srs_cards")
    .select(column)
    .eq("user_id", userId)
    .not(column, "is", null)
    .limit(20000);
  if (error) throw error;
  const taken = new Set((existing as Record<string, unknown>[]).map((r) => r[column]));

  if (type === "word") {
    const { data, error: wErr } = await supabase
      .from("words")
      .select("id")
      .eq("status", "published")
      .eq("jlpt_level", level)
      .order("position")
      .limit(taken.size + limit + 50);
    if (wErr) throw wErr;
    return data.filter((w) => !taken.has(w.id)).slice(0, limit).map((w) => ({ type: "word", id: w.id }));
  }
  const { data, error: kErr } = await supabase
    .from("kanji")
    .select("character")
    .eq("status", "published")
    .eq("jlpt_level", level)
    .order("position")
    .limit(taken.size + limit + 50);
  if (kErr) throw kErr;
  return data
    .filter((k) => !taken.has(k.character))
    .slice(0, limit)
    .map((k) => ({ type: "kanji", id: k.character }));
}
