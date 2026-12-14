"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { t } from "@/i18n";
import { authErrorMessage } from "@/lib/auth/errors";
import { requireUser } from "@/lib/dal/auth";
import { isValidTimeZone } from "@/lib/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { DELETE_CONFIRMATION } from "./constants";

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
  // The header shows the display name: re-render the current route with the new profile.
  refresh();
  return { success: "Đã lưu cài đặt." };
}

const passwordSchema = z.string().min(8, t.auth.errors.weakPassword).max(72);

export async function changePassword(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  await requireUser("/settings");
  const password = formData.get("password");
  const parsed = passwordSchema.safeParse(typeof password === "string" ? password : "");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (formData.get("confirm") !== parsed.data) return { error: "Hai mật khẩu chưa khớp nhau." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) {
    return {
      error: error.code === "same_password" ? "Mật khẩu mới cần khác mật khẩu cũ." : authErrorMessage(error.code),
    };
  }
  return { success: "Đã đổi mật khẩu." };
}

/**
 * Deletes the account and, through `on delete cascade`, every row that belongs to it (profile,
 * cards, review history, activity, AI history). Content reports are kept without the user id.
 */
export async function deleteAccount(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/settings");
  const typed = String(formData.get("confirm") ?? "").trim().toUpperCase();
  if (typed !== DELETE_CONFIRMATION) return { error: `Hãy gõ đúng "${DELETE_CONFIRMATION}" để xác nhận.` };

  const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
  if (error) return { error: "Chưa xóa được tài khoản. Vui lòng thử lại sau." };

  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/?account=deleted");
}
