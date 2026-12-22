import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { LEVELS, type JlptLevel } from "@/lib/levels";
import { likePattern, normalizeSearch } from "@/lib/search";
import type { Json } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

export const WORDS_PAGE_SIZE = 48;

export type Example = { ja: string; vi: string };

export type WordListItem = {
  id: number;
  slug: string;
  headword: string;
  reading: string;
  meaning_vi: string | null;
  han_viet: string | null;
  jlpt_level: JlptLevel | null;
};

export type WordDetail = WordListItem & {
  romaji: string | null;
  pos: string[];
  meaning_en: string | null;
  senses: { vi: string; note?: string }[];
  examples: Example[];
  topics: string[];
  kanji: KanjiListItem[];
};

export type KanjiListItem = {
  character: string;
  han_viet: string[];
  meaning_vi: string | null;
  jlpt_level: JlptLevel | null;
};

export type KanjiDetail = KanjiListItem & {
  onyomi: string[];
  kunyomi: string[];
  meaning_en: string[];
  mnemonic_vi: string | null;
  stroke_count: number | null;
  grade: number | null;
  strokes: string[];
  words: WordListItem[];
};

const WORD_LIST_COLUMNS = "id, slug, headword, reading, meaning_vi, han_viet, jlpt_level";
const KANJI_LIST_COLUMNS = "character, han_viet, meaning_vi, jlpt_level";

function asExamples(value: Json): Example[] {
  return Array.isArray(value) ? (value as Example[]).filter((e) => e && typeof e.ja === "string") : [];
}

type WordFilters = { level?: JlptLevel; q?: string; topic?: string; page?: number };
type WordPage = { items: WordListItem[]; total: number };

export async function listWords(params: WordFilters): Promise<WordPage> {
  const { level, topic, page = 1 } = params;
  const q = params.q ? normalizeSearch(params.q) : "";
  return q ? searchWords({ level, topic, page, q }) : browseWords({ level, topic, page });
}

async function browseWords(params: WordFilters): Promise<WordPage> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag("content", "words");
  return fetchWordPage(params);
}

/** Search terms are nearly all different, so they are not worth a place in the shared cache. */
async function searchWords(params: WordFilters): Promise<WordPage> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "words");
  return fetchWordPage(params);
}

async function fetchWordPage(params: WordFilters): Promise<WordPage> {
  const page = Math.max(1, params.page ?? 1);
  const from = (page - 1) * WORDS_PAGE_SIZE;
  let query = createPublicClient()
    .from("words")
    .select(WORD_LIST_COLUMNS, { count: "exact" })
    .eq("status", "published");
  if (params.level) query = query.eq("jlpt_level", params.level);
  if (params.topic) query = query.contains("topics", [params.topic]);
  if (params.q) query = query.ilike("search_text", likePattern(params.q));
  const { data, count, error } = await query
    // The enum runs N5 → N1, so ascending puts beginner words first under "Tất cả".
    .order("jlpt_level", { ascending: true })
    .order("position")
    .range(from, from + WORDS_PAGE_SIZE - 1);
  if (error) throw error;
  return { items: data ?? [], total: count ?? 0 };
}

export async function listTopics(level?: JlptLevel): Promise<string[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag("content", "words");
  const db = createPublicClient();
  const counts = new Map<string, number>();
  // The API returns at most 1,000 rows however many are asked for.
  for (let from = 0; ; from += 1000) {
    let query = db.from("words").select("topics").eq("status", "published").not("topics", "eq", "{}");
    if (level) query = query.eq("jlpt_level", level);
    const { data, error } = await query.order("id").range(from, from + 999);
    if (error) throw error;
    for (const row of data) for (const t of row.topics) counts.set(t, (counts.get(t) ?? 0) + 1);
    if (data.length < 1000) break;
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
}

export async function getWord(slug: string): Promise<WordDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "words", `word:${slug}`);

  const db = createPublicClient();
  const { data: w, error } = await db
    .from("words")
    .select(
      "id, slug, headword, reading, romaji, meaning_vi, meaning_en, han_viet, jlpt_level, pos, senses, examples, topics, word_kanji(kanji(character, han_viet, meaning_vi, jlpt_level, status))",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!w) return null;

  const order = [...w.headword];
  const kanji = (w.word_kanji ?? [])
    .map((l) => l.kanji)
    .filter((k): k is NonNullable<typeof k> => Boolean(k) && k?.status === "published")
    .sort((a, b) => order.indexOf(a.character) - order.indexOf(b.character))
    .map(({ character, han_viet, meaning_vi, jlpt_level }) => ({ character, han_viet, meaning_vi, jlpt_level }));

  return {
    id: w.id,
    slug: w.slug,
    headword: w.headword,
    reading: w.reading,
    romaji: w.romaji,
    meaning_vi: w.meaning_vi,
    meaning_en: w.meaning_en,
    han_viet: w.han_viet,
    jlpt_level: w.jlpt_level,
    pos: w.pos,
    senses: Array.isArray(w.senses) ? (w.senses as WordDetail["senses"]) : [],
    examples: asExamples(w.examples),
    topics: w.topics,
    kanji,
  };
}

/** Exact lookup used by tap-to-translate in reading passages. */
export async function lookupWord(text: string): Promise<WordListItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "words");
  const db = createPublicClient();
  const { data, error } = await db
    .from("words")
    .select(WORD_LIST_COLUMNS)
    .eq("status", "published")
    .or(`headword.eq.${JSON.stringify(text)},reading.eq.${JSON.stringify(text)}`)
    .limit(5);
  if (error) throw error;
  return data ?? [];
}

export async function listKanji(level: JlptLevel): Promise<KanjiListItem[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag("content", "kanji");
  const { data, error } = await createPublicClient()
    .from("kanji")
    .select(KANJI_LIST_COLUMNS)
    .eq("status", "published")
    .eq("jlpt_level", level)
    .order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getKanji(character: string): Promise<KanjiDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "kanji", `kanji:${character}`);
  const db = createPublicClient();
  const { data: k, error } = await db
    .from("kanji")
    .select(
      "character, han_viet, meaning_vi, jlpt_level, onyomi, kunyomi, meaning_en, mnemonic_vi, stroke_count, grade, strokes",
    )
    .eq("character", character)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!k) return null;

  const { data: links, error: lErr } = await db
    .from("word_kanji")
    .select(`words!inner(${WORD_LIST_COLUMNS}, position, status)`)
    .eq("character", character)
    .eq("words.status", "published")
    .limit(40);
  if (lErr) throw lErr;
  const words = (links ?? [])
    .map((l) => l.words)
    .filter((w): w is NonNullable<typeof w> => Boolean(w))
    .sort((a, b) => (a.jlpt_level ?? "").localeCompare(b.jlpt_level ?? "") * -1 || a.position - b.position)
    .map(({ id, slug, headword, reading, meaning_vi, han_viet, jlpt_level }) => ({
      id, slug, headword, reading, meaning_vi, han_viet, jlpt_level,
    }));
  return { ...k, words };
}

export type LevelCount = { words: number; kanji: number; grammar: number };
export type LevelCounts = Record<JlptLevel, LevelCount>;

export async function getLevelCount(level: JlptLevel): Promise<LevelCount> {
  "use cache: remote";
  cacheTag("content");
  const db = createPublicClient();
  const [w, k, g] = await Promise.all([
    db.from("words").select("id", { count: "exact", head: true }).eq("status", "published").eq("jlpt_level", level),
    db.from("kanji").select("character", { count: "exact", head: true }).eq("status", "published").eq("jlpt_level", level),
    db.from("grammar_points").select("id", { count: "exact", head: true }).eq("status", "published").eq("jlpt_level", level),
  ]);
  // Pages hide a zero count, so a failure (or a build with no database) must not break them: try again soon.
  if (w.error || k.error || g.error) cacheLife("minutes");
  else cacheLife("hours");
  return { words: w.count ?? 0, kanji: k.count ?? 0, grammar: g.count ?? 0 };
}

export async function getLevelCounts(): Promise<LevelCounts> {
  const entries = await Promise.all(LEVELS.map(async (level) => [level, await getLevelCount(level)] as const));
  return Object.fromEntries(entries) as LevelCounts;
}
