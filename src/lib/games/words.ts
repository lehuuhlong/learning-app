import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { JlptLevel } from "@/lib/levels";
import { createPublicClient } from "@/lib/supabase/public";

import { GAMES, getTheme, THEMES, type GameKey, type ThemeKey } from "./catalog";
import { playable, type GameWord } from "./round";

const PAGE = 1000;
/** Words sent to the browser for one theme; a bigger theme is dealt out in slices this size. */
const SLICE = 120;

type Row = {
  id: number;
  slug: string;
  headword: string;
  reading: string;
  meaning_vi: string | null;
  han_viet: string | null;
};

export const GAME_WORD_COLUMNS = "id, slug, headword, reading, meaning_vi, han_viet";

export function toGameWord(row: Row): GameWord | null {
  if (!row.meaning_vi) return null;
  return {
    id: row.id,
    slug: row.slug,
    headword: row.headword,
    reading: row.reading,
    meaning: row.meaning_vi,
    hanViet: row.han_viet || null,
  };
}

async function fetchWords(level: JlptLevel, theme: ThemeKey): Promise<GameWord[]> {
  const topics = getTheme(theme)?.topics;
  const db = createPublicClient();
  const out: GameWord[] = [];
  for (let from = 0; ; from += PAGE) {
    let query = db.from("words").select(GAME_WORD_COLUMNS).eq("status", "published").eq("jlpt_level", level);
    if (topics) query = query.overlaps("topics", [...topics]);
    const { data, error } = await query.order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...data.map(toGameWord).filter((w): w is GameWord => w !== null && !/[〜～]/.test(w.headword)));
    if (data.length < PAGE) return out;
  }
}

export type ThemeCounts = Partial<Record<ThemeKey, Record<GameKey, number>>>;

/** How many words of each theme every stall can use at a level. */
export async function getThemeCounts(level: JlptLevel): Promise<ThemeCounts> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "words");

  const entries = await Promise.all(
    THEMES.filter((t) => t.key !== "mine").map(async (t) => {
      const words = await fetchWords(level, t.key);
      const counts = Object.fromEntries(GAMES.map((g) => [g.key, words.filter((w) => playable(g.key, w)).length]));
      return [t.key, counts as Record<GameKey, number>] as const;
    }),
  );
  return Object.fromEntries(entries);
}

async function getSlice(level: JlptLevel, theme: ThemeKey, game: GameKey, slice: number, of: number): Promise<GameWord[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "words");

  const words = (await fetchWords(level, theme)).filter((w) => playable(game, w));
  return words.filter((_, i) => i % of === slice);
}

/**
 * Words for a stall on a theme. All of them when they fit in one slice; otherwise a random slice,
 * spread evenly over the level. Call it only while rendering a request.
 */
export async function getThemeWords(level: JlptLevel, theme: ThemeKey, game: GameKey): Promise<GameWord[]> {
  const total = (await getThemeCounts(level))[theme]?.[game] ?? 0;
  const slices = Math.max(1, Math.round(total / SLICE));
  return getSlice(level, theme, game, Math.floor(Math.random() * slices), slices);
}
