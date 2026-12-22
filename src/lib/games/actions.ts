"use server";

import { updateTag } from "next/cache";
import { z } from "zod";

import { type EarnedBadge, toEarned } from "@/lib/badges";
import { getCurrentUser } from "@/lib/dal/auth";
import { awardBadges } from "@/lib/dal/badges";
import { countMine } from "@/lib/dal/games";
import { localDay } from "@/lib/dates";
import { LEVELS } from "@/lib/levels";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

import { GAMES, getTheme, MIN_ROUND, THEMES, type GameKey, type ThemeKey } from "./catalog";
import { bestCombo } from "./round";

const finishSchema = z.object({
  game: z.enum(GAMES.map((g) => g.key) as [GameKey, ...GameKey[]]),
  theme: z.enum(THEMES.map((t) => t.key) as [ThemeKey, ...ThemeKey[]]),
  level: z.enum(LEVELS as [(typeof LEVELS)[number], ...(typeof LEVELS)[number][]]),
  /** In the order they were answered. */
  results: z
    .array(z.object({ id: z.number().int().positive(), ok: z.boolean() }))
    .min(MIN_ROUND)
    .max(12)
    .refine((r) => new Set(r.map((x) => x.id)).size === r.length),
  seconds: z.number().min(0).max(3600),
});

const recordSchema = z.object({ xp: z.number(), stars: z.number(), best_stars: z.number(), capped: z.boolean() });

export type FinishResult =
  | { ok: true; signedIn: false }
  | { ok: true; signedIn: true; xp: number; bestStars: number; capped: boolean; badges: EarnedBadge[] }
  | { ok: false; error: string };

/**
 * Saves a finished round. Games are graded in the browser, so this only trusts what cannot be
 * worth cheating for: words must belong to the theme, and record_game() caps XP per day.
 */
export async function finishGame(input: z.input<typeof finishSchema>): Promise<FinishResult> {
  const parsed = finishSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const { game, theme, level, results, seconds } = parsed.data;

  const user = await getCurrentUser();
  if (!user) return { ok: true, signedIn: false };

  const ids = results.map((r) => r.id);
  let query = createPublicClient()
    .from("words")
    .select("id", { count: "exact", head: true })
    .in("id", ids)
    .eq("jlpt_level", level)
    .eq("status", "published");
  const topics = getTheme(theme)?.topics;
  if (topics) query = query.overlaps("topics", [...topics]);
  const { count, error } = await query;
  if (error) return { ok: false, error: "Chưa lưu được kết quả. Vui lòng thử lại." };
  if (count !== ids.length || (theme === "mine" && (await countMine(user.id, ids)) < ids.length)) {
    return { ok: false, error: "Ván này không khớp với chủ đề đã chọn." };
  }

  const { data, error: rpcError } = await createAdminClient().rpc("record_game", {
    p_user_id: user.id,
    p_game: game,
    p_theme: theme,
    p_level: level,
    p_correct: results.filter((r) => r.ok).length,
    p_total: results.length,
    p_combo: bestCombo(results),
    p_seconds: Math.round(seconds),
    p_day: localDay(user.profile.timezone),
  });
  const record = recordSchema.safeParse(data);
  if (rpcError || !record.success) return { ok: false, error: "Chưa lưu được kết quả. Vui lòng thử lại." };

  const badges = toEarned(await awardBadges(user.id));
  // Drops prefetched pages, so the street and the Today page show the new stars.
  updateTag(`games:${user.id}`);
  return {
    ok: true,
    signedIn: true,
    xp: record.data.xp,
    bestStars: record.data.best_stars,
    capped: record.data.capped,
    badges,
  };
}

const idsSchema = z.array(z.number().int().positive()).min(1).max(12);

/** Puts the words missed in a round into the review deck; ones already there stay as they are. */
export async function reviewMissedWords(input: number[]): Promise<{ ok: true; added: number } | { ok: false; error: string }> {
  const parsed = idsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập để lưu thẻ ôn tập." };

  const supabase = await createClient();
  const ids = [...new Set(parsed.data)];
  // One word added by another tab in between fails the whole insert (23505), so look again and retry.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: owned, error } = await supabase.from("srs_cards").select("word_id").eq("user_id", user.id).in("word_id", ids);
    if (error) break;
    const have = new Set(owned.map((c) => c.word_id));
    const fresh = ids.filter((id) => !have.has(id));
    const { error: insertError } =
      fresh.length > 0
        ? await supabase.from("srs_cards").insert(fresh.map((id) => ({ user_id: user.id, word_id: id })))
        : { error: null };
    if (!insertError) {
      updateTag(`srs:${user.id}`);
      return { ok: true, added: fresh.length };
    }
    if (insertError.code !== "23505") break;
  }
  return { ok: false, error: "Không lưu được thẻ. Vui lòng thử lại." };
}
