"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getMockTest, getMockTestById } from "@/lib/content/mock-tests";
import { getCurrentUser } from "@/lib/dal/auth";
import { awardBadges } from "@/lib/dal/badges";
import { type Attempt, getAttempt, getOpenAttempt } from "@/lib/dal/mock-tests";
import { localDay } from "@/lib/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

import type { SectionTimes } from "./shared";

const answersSchema = z
  .record(z.string().regex(/^\d{1,12}$/), z.number().int().min(0).max(3))
  .refine((a) => Object.keys(a).length <= 400, "Quá nhiều câu trả lời.");

const progressSchema = z.object({ attemptId: z.uuid(), answers: answersSchema });

export type ProgressResult = { ok: true } | { ok: false; error: string };
export type SectionResult =
  | { ok: true; currentSection: string; sectionTimes: SectionTimes }
  | { ok: false; error: string };

/** Starts a test (or resumes the one in progress) and opens it. */
export async function startMockTest(slug: string): Promise<void> {
  const take = `/mock-test/${slug}/take` as Route;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/mock-test/${slug}`)}` as Route);
  const test = await getMockTest(slug);
  if (!test || test.sections.length === 0) redirect("/mock-test");

  const open = await getOpenAttempt(user.id, test.id);
  if (!open) {
    const first = test.sections[0]!.key;
    const supabase = await createClient();
    const { error } = await supabase.from("mock_test_attempts").insert({
      user_id: user.id,
      mock_test_id: test.id,
      current_section: first,
      section_times: { [first]: { started_at: new Date().toISOString() } },
    });
    if (error) throw new Error("Chưa bắt đầu được bài thi. Vui lòng thử lại.");
  }
  redirect(take);
}

type Opened =
  | { ok: false; error: string }
  | { ok: true; user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>; attempt: Attempt };

async function openAttempt(attemptId: string): Promise<Opened> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Phiên đăng nhập đã hết. Hãy đăng nhập lại để lưu bài." };
  const attempt = await getAttempt(user.id, attemptId);
  if (!attempt) return { ok: false, error: "Không tìm thấy bài làm." };
  if (attempt.status !== "in_progress") return { ok: false, error: "Bài thi này đã nộp." };
  return { ok: true, user, attempt };
}

/** Section times as stored (a plain JSON object). */
const asJson = (times: SectionTimes) => times as unknown as { [key: string]: Json };

/** Autosave: the answers chosen so far. */
export async function saveMockProgress(input: z.input<typeof progressSchema>): Promise<ProgressResult> {
  const parsed = progressSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const found = await openAttempt(parsed.data.attemptId);
  if (!found.ok) return { ok: false, error: found.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("mock_test_attempts")
    .update({ answers: parsed.data.answers })
    .eq("id", found.attempt.id)
    .eq("status", "in_progress");
  return error ? { ok: false, error: "Chưa lưu được. Đang thử lại…" } : { ok: true };
}

/**
 * Closes the current section and opens the next one, like the real exam: a finished section
 * cannot be reopened. Sections only move forward, decided here from the stored state.
 */
export async function nextMockSection(input: z.input<typeof progressSchema>): Promise<SectionResult> {
  const parsed = progressSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const found = await openAttempt(parsed.data.attemptId);
  if (!found.ok) return { ok: false, error: found.error };
  const { attempt } = found;

  const test = await getMockTestById(attempt.mock_test_id);
  if (!test) return { ok: false, error: "Không tìm thấy đề thi." };
  const index = test.sections.findIndex((s) => s.key === attempt.current_section);
  const next = test.sections[index + 1];
  if (index < 0 || !next) return { ok: false, error: "Đây đã là phần cuối." };

  const now = new Date().toISOString();
  const current = test.sections[index]!.key;
  const sectionTimes: SectionTimes = {
    ...attempt.section_times,
    [current]: { ...attempt.section_times[current], finished_at: now },
    [next.key]: { started_at: now },
  };
  const supabase = await createClient();
  const { error } = await supabase
    .from("mock_test_attempts")
    .update({ answers: parsed.data.answers, current_section: next.key, section_times: asJson(sectionTimes) })
    .eq("id", attempt.id)
    .eq("status", "in_progress");
  if (error) return { ok: false, error: "Chưa chuyển phần được. Vui lòng thử lại." };
  return { ok: true, currentSection: next.key, sectionTimes };
}

/** Saves the last answers, scores the attempt on the server and opens the result. */
export async function submitMockTest(input: z.input<typeof progressSchema>): Promise<ProgressResult> {
  const parsed = progressSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };
  const found = await openAttempt(parsed.data.attemptId);
  if (!found.ok) return { ok: false, error: found.error };
  const { user, attempt } = found;

  const now = new Date().toISOString();
  const current = attempt.current_section;
  const sectionTimes = current
    ? { ...attempt.section_times, [current]: { ...attempt.section_times[current], finished_at: now } }
    : attempt.section_times;
  const supabase = await createClient();
  const { error } = await supabase
    .from("mock_test_attempts")
    .update({ answers: parsed.data.answers, section_times: asJson(sectionTimes) })
    .eq("id", attempt.id)
    .eq("status", "in_progress");
  if (error) return { ok: false, error: "Chưa lưu được bài làm. Vui lòng thử lại." };

  const { error: rpcError } = await createAdminClient().rpc("submit_mock_test", {
    p_user_id: user.id,
    p_attempt_id: attempt.id,
    p_day: localDay(user.profile.timezone),
  });
  if (rpcError) return { ok: false, error: "Chưa chấm được bài. Vui lòng thử lại." };
  // The result page shows badges stored within a minute of submitting.
  await awardBadges(user.id);
  redirect(`/mock-test/result/${attempt.id}` as Route);
}
