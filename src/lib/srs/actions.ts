"use server";

import { updateTag } from "next/cache";
import { z } from "zod";

import { type EarnedBadge, toEarned } from "@/lib/badges";
import { getCurrentUser } from "@/lib/dal/auth";
import { awardBadges } from "@/lib/dal/badges";
import { getCardsByIds, pickNewItems, type ItemRef, type ReviewCard } from "@/lib/dal/srs";
import { localDay } from "@/lib/dates";
import { isLevel } from "@/lib/levels";
import { isGrade, review, type CardState } from "@/lib/srs/fsrs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const itemSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("word"), id: z.number().int().positive() }),
  z.object({ type: z.literal("kanji"), id: z.string().length(1) }),
  z.object({ type: z.literal("grammar"), id: z.number().int().positive() }),
]);

function itemColumns(item: ItemRef) {
  return item.type === "word"
    ? { word_id: item.id }
    : item.type === "kanji"
      ? { kanji: item.id }
      : { grammar_id: item.id };
}

/** Adds one item to the user's review deck. Idempotent. */
export async function addToReview(input: ItemRef): Promise<Result> {
  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập để lưu thẻ ôn tập." };

  const supabase = await createClient();
  const { error } = await supabase.from("srs_cards").insert({ user_id: user.id, ...itemColumns(parsed.data) });
  if (error && error.code !== "23505") return { ok: false, error: "Không lưu được thẻ. Vui lòng thử lại." };
  updateTag(`srs:${user.id}`);
  return { ok: true };
}

export async function removeFromReview(input: ItemRef): Promise<Result> {
  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập." };

  const supabase = await createClient();
  const cols = itemColumns(parsed.data);
  const { error } = await supabase.from("srs_cards").delete().eq("user_id", user.id).match(cols);
  if (error) return { ok: false, error: "Không xoá được thẻ." };
  updateTag(`srs:${user.id}`);
  return { ok: true };
}

/**
 * Creates cards for the next new items of a level, within the user's daily new-card limit.
 * Returns the ids of the created cards so the session can show them.
 */
export async function startNewCards(type: "word" | "kanji", level: string, requested = 10): Promise<Result<{ cards: ReviewCard[] }>> {
  if (!isLevel(level) || (type !== "word" && type !== "kanji")) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập." };

  const supabase = await createClient();
  const today = localDay(user.profile.timezone);
  const { data: activity } = await supabase
    .from("daily_activity")
    .select("new_cards")
    .eq("user_id", user.id)
    .eq("day", today)
    .maybeSingle();
  const remaining = Math.max(0, user.profile.daily_new_cards - (activity?.new_cards ?? 0));
  const count = Math.min(Math.max(1, Math.floor(requested)), remaining, 50);
  if (count <= 0) return { ok: false, error: "Bạn đã học đủ số từ mới hôm nay. Hãy ôn lại các thẻ cũ nhé!" };

  const items = await pickNewItems(user.id, type, level, count);
  if (items.length === 0) return { ok: false, error: "Bạn đã bắt đầu học hết nội dung của cấp này." };
  const { data, error } = await supabase
    .from("srs_cards")
    .insert(items.map((item) => ({ user_id: user.id, ...itemColumns(item) })))
    .select("id");
  if (error) return { ok: false, error: "Không tạo được thẻ mới. Vui lòng thử lại." };
  updateTag(`srs:${user.id}`);
  return { ok: true, cards: await getCardsByIds(user.id, data.map((c) => c.id)) };
}

const reviewSchema = z.object({
  cardId: z.number().int().positive(),
  rating: z.number().int(),
  durationMs: z.number().int().min(0).max(3_600_000),
});

/**
 * Grades a card. The schedule is computed here from the stored card, never from client data,
 * and XP is granted by the service-role function `submit_review`.
 */
export async function submitReview(input: { cardId: number; rating: number; durationMs: number }): Promise<
  Result<{ xp: number; due: string; badges: EarnedBadge[] }>
> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success || !isGrade(parsed.data.rating)) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Phiên đăng nhập đã hết hạn." };

  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("srs_cards")
    .select("due, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state, last_review")
    .eq("id", parsed.data.cardId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !row) return { ok: false, error: "Không tìm thấy thẻ." };

  const { card, log } = review(row as CardState, parsed.data.rating);
  const { data: xp, error: rpcError } = await admin.rpc("submit_review", {
    p_user_id: user.id,
    p_card_id: parsed.data.cardId,
    p_rating: parsed.data.rating,
    p_card: card,
    p_log: log,
    p_day: localDay(user.profile.timezone),
    p_duration_ms: parsed.data.durationMs,
  });
  if (rpcError) return { ok: false, error: "Không lưu được kết quả. Vui lòng thử lại." };
  updateTag(`srs:${user.id}`);
  const badges = toEarned(await awardBadges(user.id));
  return { ok: true, xp: xp ?? 0, due: card.due, badges };
}
