import "server-only";

import { LEVELS, type JlptLevel } from "@/lib/levels";
import { createClient } from "@/lib/supabase/server";

export type ItemType = "word" | "kanji" | "grammar";
export type Bucket = "new" | "learning" | "young" | "mature";
export type BucketCounts = Record<Bucket, number> & { total: number };

export type Progress = {
  byType: Record<ItemType, BucketCounts>;
  byLevel: Record<JlptLevel, Record<ItemType, BucketCounts>>;
};

const ITEM_TYPES: ItemType[] = ["word", "kanji", "grammar"];
const BUCKETS: Bucket[] = ["new", "learning", "young", "mature"];

const empty = (): BucketCounts => ({ new: 0, learning: 0, young: 0, mature: 0, total: 0 });

function isItemType(value: string): value is ItemType {
  return (ITEM_TYPES as string[]).includes(value);
}

function isBucket(value: string): value is Bucket {
  return (BUCKETS as string[]).includes(value);
}

/** Card counts per item type and JLPT level, for the signed-in user (RLS scopes the rows). */
export async function getProgress(): Promise<Progress> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("srs_progress");
  if (error) throw error;

  const byType = { word: empty(), kanji: empty(), grammar: empty() };
  const byLevel = Object.fromEntries(
    LEVELS.map((level) => [level, { word: empty(), kanji: empty(), grammar: empty() }]),
  ) as Progress["byLevel"];

  for (const row of data ?? []) {
    if (!isItemType(row.item_type) || !isBucket(row.bucket)) continue;
    const cards = Number(row.cards);
    byType[row.item_type][row.bucket] += cards;
    byType[row.item_type].total += cards;
    if (row.jlpt_level) {
      byLevel[row.jlpt_level][row.item_type][row.bucket] += cards;
      byLevel[row.jlpt_level][row.item_type].total += cards;
    }
  }
  return { byType, byLevel };
}
