import { t } from "@/i18n";

/** Maps Supabase Auth error codes to Vietnamese messages without leaking internals. */
export function authErrorMessage(code: string | undefined, fallback: string = t.auth.errors.generic): string {
  switch (code) {
    case "invalid_credentials":
      return t.auth.errors.invalidCredentials;
    case "email_not_confirmed":
      return t.auth.errors.emailNotConfirmed;
    case "user_already_exists":
    case "email_exists":
      return t.auth.errors.userExists;
    case "weak_password":
      return t.auth.errors.weakPassword;
    case "email_address_invalid":
    case "validation_failed":
      return t.auth.errors.invalidEmail;
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return t.auth.errors.rateLimited;
    case "captcha_failed":
      return t.auth.errors.captchaFailed;
    case "otp_expired":
    case "flow_state_expired":
    case "bad_code_verifier":
      return t.auth.errors.linkExpired;
    default:
      return fallback;
  }
}
