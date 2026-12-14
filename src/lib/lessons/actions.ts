"use server";

import { z } from "zod";

import { type EarnedBadge, toEarned } from "@/lib/badges";
import { getCurrentUser } from "@/lib/dal/auth";
import { awardBadges } from "@/lib/dal/badges";
import { localDay } from "@/lib/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";

const inputSchema = z.object({
  kind: z.enum(["grammar", "passage"]),
  id: z.number().int().positive(),
  /** question id → chosen option index */
  answers: z.record(z.string().regex(/^\d+$/), z.number().int().min(0).max(3)),
});

export type LessonResult =
  | { ok: true; correct: number; total: number; xp: number; signedIn: boolean; badges: EarnedBadge[] }
  | { ok: false; error: string };

/**
 * Grades a finished grammar or reading/listening exercise on the server (answers are looked up
 * here, so the client cannot claim a score) and records progress and XP the first time.
 */
export async function completeLesson(input: z.input<typeof inputSchema>): Promise<LessonResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const { kind, id, answers } = parsed.data;

  const db = createPublicClient();
  const column = kind === "grammar" ? "grammar_id" : "passage_id";
  const { data: questions, error } = await db
    .from("questions")
    .select("id, answer")
    .eq(column, id)
    .eq("status", "published");
  if (error || !questions?.length) return { ok: false, error: "Không tìm thấy bài tập." };

  const correct = questions.filter((q) => answers[String(q.id)] === q.answer).length;
  const total = questions.length;

  const user = await getCurrentUser();
  if (!user) return { ok: true, correct, total, xp: 0, signedIn: false, badges: [] };

  // Exactly one of the two ids is set; the generated types cannot express the SQL null.
  const none = null as unknown as number;
  const { data: xp, error: rpcError } = await createAdminClient().rpc("complete_lesson", {
    p_user_id: user.id,
    p_grammar_id: kind === "grammar" ? id : none,
    p_passage_id: kind === "passage" ? id : none,
    p_score: correct / total,
    p_correct: correct,
    p_day: localDay(user.profile.timezone),
  });
  if (rpcError) return { ok: false, error: "Chưa lưu được kết quả. Vui lòng thử lại." };
  // Only a first completion counts toward a badge.
  const badges = xp ? toEarned(await awardBadges(user.id)) : [];
  return { ok: true, correct, total, xp: xp ?? 0, signedIn: true, badges };
}
