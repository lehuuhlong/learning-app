"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";

import { t } from "@/i18n";
import { readCaptcha } from "@/lib/auth/captcha";
import { authErrorMessage } from "@/lib/auth/errors";
import { publicEnv } from "@/lib/env";
import { safeNextPath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  success?: string;
  values?: { email?: string; displayName?: string };
};

const emailSchema = z.string().trim().toLowerCase().email(t.auth.errors.invalidEmail).max(254);
const passwordSchema = z.string().min(8, t.auth.errors.weakPassword).max(72);

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function callbackUrl(next: string): string {
  const url = new URL("/auth/callback", publicEnv.siteUrl);
  url.searchParams.set("next", next);
  return url.toString();
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1, t.auth.errors.invalidCredentials) })
    .safeParse({ email: field(formData, "email"), password: field(formData, "password") });
  const values = { email: field(formData, "email") };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };
  const captcha = readCaptcha(formData);
  if (!captcha.ok) return { error: t.auth.errors.captchaRequired, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    ...parsed.data,
    options: { captchaToken: captcha.token },
  });
  if (error) return { error: authErrorMessage(error.code), values };

  redirect(safeNextPath(field(formData, "next")));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: field(formData, "email"), displayName: field(formData, "displayName") };
  const parsed = z
    .object({
      email: emailSchema,
      password: passwordSchema,
      displayName: z.string().trim().max(40).optional(),
    })
    .safeParse({
      email: values.email,
      password: field(formData, "password"),
      displayName: values.displayName || undefined,
    });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };
  const captcha = readCaptcha(formData);
  if (!captcha.ok) return { error: t.auth.errors.captchaRequired, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      captchaToken: captcha.token,
      emailRedirectTo: callbackUrl("/onboarding"),
      data: parsed.data.displayName ? { full_name: parsed.data.displayName } : undefined,
    },
  });
  if (error) return { error: authErrorMessage(error.code), values };

  // With email confirmation on, Supabase returns no session (and, to avoid leaking which emails
  // exist, a fake user when the email is taken). Ask the user to check their inbox either way.
  if (!data.session) {
    return {
      // Showing the address lets people spot a typo that the domain hint cannot catch.
      success: `Đã gửi email xác nhận tới ${parsed.data.email}. Hãy mở hộp thư và bấm vào liên kết để kích hoạt tài khoản. Sai địa chỉ? Tải lại trang để đăng ký lại.`,
    };
  }
  redirect("/onboarding");
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeNextPath(field(formData, "next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(next) },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  // The provider's authorize URL (external), which typed routes cannot describe.
  redirect(data.url as Route);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const values = { email: field(formData, "email") };
  const parsed = emailSchema.safeParse(values.email);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };
  const captcha = readCaptcha(formData);
  if (!captcha.ok) return { error: t.auth.errors.captchaRequired, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    captchaToken: captcha.token,
    redirectTo: callbackUrl("/reset-password"),
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { error: t.auth.errors.rateLimited, values };
  }
  // A failed captcha says nothing about whether the account exists, so it can be reported.
  if (error?.code === "captcha_failed") return { error: t.auth.errors.captchaFailed, values };
  // Same answer whether or not the account exists.
  return {
    success: "Nếu email này đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu trong ít phút.",
  };
}

export async function updatePassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = passwordSchema.safeParse(field(formData, "password"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (field(formData, "confirm") !== parsed.data) {
    return { error: "Hai mật khẩu chưa khớp nhau." };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { error: t.auth.errors.linkExpired };

  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "Mật khẩu mới cần khác mật khẩu cũ."
          : authErrorMessage(error.code),
    };
  }
  redirect("/today");
}
