import "server-only";

import type { GameKey } from "@/lib/games/catalog";
import { playable, type GameWord } from "@/lib/games/round";
import { GAME_WORD_COLUMNS, toGameWord } from "@/lib/games/words";
import type { JlptLevel } from "@/lib/levels";
import { createClient } from "@/lib/supabase/server";

export type StoredRecord = {
  game: string;
  theme: string;
  jlpt_level: JlptLevel;
  stars: number;
  best_correct: number;
  best_combo: number;
  plays: number;
};

/** The learner's best result at every stall, for every theme and level played. */
export async function getGameRecords(userId: string): Promise<StoredRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("game_records")
    .select("game, theme, jlpt_level, stars, best_correct, best_combo, plays")
    .eq("user_id", userId);
  if (error) throw error;
  return data;
}

/** Words of one level in the learner's own deck, the ones closest to being forgotten first. */
export async function getMyGameWords(userId: string, level: JlptLevel, game?: GameKey): Promise<GameWord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("srs_cards")
    .select(`stability, words!inner(${GAME_WORD_COLUMNS})`)
    .eq("user_id", userId)
    .eq("words.jlpt_level", level)
    .order("stability")
    .limit(120);
  if (error) throw error;
  return data
    .map((row) => toGameWord(row.words))
    .filter((w): w is GameWord => w !== null && (game ? playable(game, w) : true));
}

/** Of these word ids, how many are in the learner's deck. */
export async function countMine(userId: string, ids: number[]): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("srs_cards")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .in("word_id", ids);
  if (error) throw error;
  return count ?? 0;
}
