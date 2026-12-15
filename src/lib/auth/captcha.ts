/**
 * Cloudflare Turnstile on the auth forms. The widget posts its token in a hidden field; the server
 * actions pass it to Supabase Auth, which verifies it with the secret set in the Supabase dashboard.
 * Captcha is on only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set, so local development needs no keys.
 */
export const CAPTCHA_FIELD = "captchaToken";

export type CaptchaCheck = { ok: true; token?: string } | { ok: false };

export function captchaEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

/** The token sent with a form. Fails when captcha is on and the widget has not produced a token. */
export function readCaptcha(formData: FormData, enabled: boolean = captchaEnabled()): CaptchaCheck {
  const value = formData.get(CAPTCHA_FIELD);
  const token = typeof value === "string" ? value.trim() : "";
  if (!enabled) return { ok: true };
  return token ? { ok: true, token } : { ok: false };
}
