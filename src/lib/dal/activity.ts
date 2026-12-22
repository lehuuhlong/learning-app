import "server-only";

import { addDays, computeStreak, localDay } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type DayActivity = { day: string; xp: number; reviews: number; new_cards: number; lessons: number; games: number };

export async function getActivity(userId: string, timezone: string) {
  const supabase = await createClient();
  const today = localDay(timezone);
  const since = addDays(today, -400);
  const { data, error } = await supabase
    .from("daily_activity")
    .select("day, xp, reviews, new_cards, lessons, games")
    .eq("user_id", userId)
    .gte("day", since)
    .order("day");
  if (error) throw error;
  const rows = data ?? [];
  const active = rows.filter((r) => r.xp > 0).map((r) => r.day);
  const streak = computeStreak(active, today);
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const week: DayActivity[] = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    const r = byDay.get(day);
    return {
      day,
      xp: r?.xp ?? 0,
      reviews: r?.reviews ?? 0,
      new_cards: r?.new_cards ?? 0,
      lessons: r?.lessons ?? 0,
      games: r?.games ?? 0,
    };
  });
  const totalXp = rows.reduce((sum, r) => sum + r.xp, 0);
  return { today, streak, week, totalXp, activeDays: active.length, days: rows };
}

export async function getTotalXp(userId: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("daily_activity").select("xp").eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).reduce((sum, r) => sum + r.xp, 0);
}
