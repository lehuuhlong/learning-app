import "server-only";

import { type Badge, BADGES, badgeStatsSchema, EMPTY_STATS, getBadge, qualifiedBadges } from "@/lib/badges";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Stores the badges a learner has just qualified for and returns them, to celebrate. Called
 * after an action that counts toward one; a failure here never fails that action.
 */
export async function awardBadges(userId: string): Promise<Badge[]> {
  try {
    const admin = createAdminClient();
    const [stats, owned] = await Promise.all([
      admin.rpc("badge_stats", { p_user_id: userId }),
      admin.from("user_badges").select("badge").eq("user_id", userId),
    ]);
    if (stats.error || owned.error) return [];
    const have = new Set(owned.data.map((r) => r.badge));
    const fresh = qualifiedBadges(badgeStatsSchema.parse(stats.data)).filter((b) => !have.has(b.key));
    if (fresh.length === 0) return [];
    const { data, error } = await admin
      .from("user_badges")
      .upsert(
        fresh.map((b) => ({ user_id: userId, badge: b.key })),
        { onConflict: "user_id,badge", ignoreDuplicates: true },
      )
      .select("badge");
    // Only those this call inserted: a parallel request may have stored some first.
    if (error) return [];
    return data.map((r) => getBadge(r.badge)).filter((b): b is Badge => b !== undefined);
  } catch {
    return [];
  }
}

export type BadgeView = Badge & { earned: boolean; earnedAt: string | null; value: number };

/** Every badge with the learner's progress, earned ones first in catalogue order. */
export async function getBadges(userId: string): Promise<BadgeView[]> {
  const supabase = await createClient();
  const [stats, owned] = await Promise.all([
    supabase.rpc("badge_stats", { p_user_id: userId }),
    supabase.from("user_badges").select("badge, earned_at").eq("user_id", userId),
  ]);
  if (stats.error) throw stats.error;
  if (owned.error) throw owned.error;
  const totals = badgeStatsSchema.safeParse(stats.data).data ?? EMPTY_STATS;
  const earnedAt = new Map(owned.data.map((r) => [r.badge, r.earned_at]));
  const views = BADGES.map((b) => ({
    ...b,
    // Qualified but not stored yet (the next counted action stores it): shown as earned, undated.
    earned: earnedAt.has(b.key) || totals[b.stat] >= b.goal,
    earnedAt: earnedAt.get(b.key) ?? null,
    value: Math.min(totals[b.stat], b.goal),
  }));
  return [...views.filter((b) => b.earned), ...views.filter((b) => !b.earned)];
}

/** Badges stored in a time window, e.g. the minute after a mock test was submitted. */
export async function getBadgesEarnedBetween(userId: string, from: string, to: string): Promise<Badge[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_badges")
    .select("badge")
    .eq("user_id", userId)
    .gte("earned_at", from)
    .lte("earned_at", to);
  if (error) return [];
  return data.map((r) => getBadge(r.badge)).filter((b): b is Badge => b !== undefined);
}
