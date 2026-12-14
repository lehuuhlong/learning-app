"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/dal/auth";
import { isValidTimeZone } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type ProfileFormState = { error?: string; success?: string };

const levelEnum = z.enum(["N5", "N4", "N3", "N2", "N1"]);

const onboardingSchema = z.object({
  displayName: z.string().trim().min(1, "Hãy nhập tên hiển thị.").max(40),
  targetLevel: levelEnum,
  dailyNewCards: z.coerce.number().int().min(0).max(100),
  timezone: z.string().refine(isValidTimeZone).catch("Asia/Ho_Chi_Minh"),
});

export async function completeOnboarding(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/onboarding");
  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      target_level: parsed.data.targetLevel,
      daily_new_cards: parsed.data.dailyNewCards,
      timezone: parsed.data.timezone,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) return { error: "Không lưu được. Vui lòng thử lại." };
  redirect("/today");
}

const settingsSchema = z.object({
  displayName: z.string().trim().min(1, "Hãy nhập tên hiển thị.").max(40),
  targetLevel: levelEnum,
  dailyNewCards: z.coerce.number().int().min(0, "Số thẻ mới từ 0 đến 100.").max(100, "Số thẻ mới từ 0 đến 100."),
  dailyGoalMinutes: z.coerce.number().int().min(5).max(240),
  speechRate: z.coerce.number().min(0.5).max(1.5),
  timezone: z.string().refine(isValidTimeZone, "Múi giờ không hợp lệ."),
  showFurigana: z.preprocess((v) => v === "on", z.boolean()),
});

export async function updateSettings(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/settings");
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: d.displayName,
      target_level: d.targetLevel,
      daily_new_cards: d.dailyNewCards,
      daily_goal_minutes: d.dailyGoalMinutes,
      speech_rate: d.speechRate,
      timezone: d.timezone,
      show_furigana: d.showFurigana,
      onboarded_at: user.profile.onboarded_at ?? new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) return { error: "Không lưu được cài đặt. Vui lòng thử lại." };
  return { success: "Đã lưu cài đặt." };
}
