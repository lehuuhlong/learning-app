"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";

import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
  type AuthFormState,
} from "@/app/(auth)/actions";
import { Captcha } from "@/components/auth/captcha";
import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { t } from "@/i18n";
import { suggestEmailFix } from "@/lib/auth/email-typo";
import { safeNextPath } from "@/lib/routes";

const initial: AuthFormState = {};

// Email input that offers "gmail.com" when someone types "gmai.com", once they leave the field.
function EmailFieldWithTypoHint({ defaultValue }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [suggestion, setSuggestion] = useState<string | null>(null);

  return (
    <div className="grid gap-1.5">
      <Field
        id="email"
        name="email"
        type="email"
        label={t.auth.email}
        autoComplete="email"
        inputMode="email"
        required
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setSuggestion(null);
        }}
        onBlur={() => setSuggestion(suggestEmailFix(value))}
      />
      <p aria-live="polite" className="text-xs text-muted-foreground empty:hidden">
        {suggestion && (
          <>
            Có phải ý bạn là{" "}
            <button
              type="button"
              className="font-medium text-primary underline underline-offset-2"
              onClick={() => {
                setValue(suggestion);
                setSuggestion(null);
              }}
            >
              {suggestion}
            </button>
            ?
          </>
        )}
      </p>
    </div>
  );
}

function queryError(code: string | null): string | null {
  if (code === "oauth") return t.auth.errors.oauthFailed;
  if (code === "link") return t.auth.errors.linkExpired;
  return null;
}

export function LoginForm() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const [state, action] = useActionState(signIn, initial);

  return (
    <form action={action} className="grid gap-4" noValidate>
      <FormAlert error={state.error ?? queryError(params.get("error"))} />
      <input type="hidden" name="next" value={next} />
      <Field
        id="email"
        name="email"
        type="email"
        label={t.auth.email}
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
      />
      <Field
        id="password"
        name="password"
        type="password"
        label={t.auth.password}
        autoComplete="current-password"
        required
        aside={
          <Link href="/forgot-password" className="-my-1 inline-flex min-h-8 items-center text-sm font-medium text-primary hover:underline">
            {t.auth.forgotPassword}
          </Link>
        }
      />
      <Captcha resetKey={state} />
      <SubmitButton size="xl" className="w-full" pendingText="Đang đăng nhập…">
        {t.common.signIn}
      </SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(signUp, initial);

  if (state.success) return <FormAlert success={state.success} />;

  return (
    <form action={action} className="grid gap-4" noValidate>
      <FormAlert error={state.error} />
      <Field
        id="displayName"
        name="displayName"
        label={t.auth.displayName}
        autoComplete="nickname"
        maxLength={40}
        placeholder="Ví dụ: Minh Anh"
        defaultValue={state.values?.displayName}
      />
      <EmailFieldWithTypoHint defaultValue={state.values?.email} />
      <Field
        id="password"
        name="password"
        type="password"
        label={t.auth.password}
        autoComplete="new-password"
        minLength={8}
        required
        hint="Ít nhất 8 ký tự."
      />
      <Captcha resetKey={state} />
      <SubmitButton size="xl" className="w-full" pendingText="Đang tạo tài khoản…">
        {t.common.signUp}
      </SubmitButton>
      <p className="text-xs text-pretty text-muted-foreground">
        Khi đăng ký, bạn đồng ý với{" "}
        <Link href="/terms" className="underline">
          Điều khoản
        </Link>{" "}
        và{" "}
        <Link href="/privacy" className="underline">
          Chính sách quyền riêng tư
        </Link>
        .
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const params = useSearchParams();
  const [state, action] = useActionState(requestPasswordReset, initial);

  if (state.success) return <FormAlert success={state.success} />;

  return (
    <form action={action} className="grid gap-4" noValidate>
      <FormAlert error={state.error ?? queryError(params.get("error"))} />
      <Field
        id="email"
        name="email"
        type="email"
        label={t.auth.email}
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
      />
      <Captcha resetKey={state} />
      <SubmitButton size="xl" className="w-full" pendingText="Đang gửi…">
        Gửi liên kết đặt lại
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, initial);
  return (
    <form action={action} className="grid gap-4" noValidate>
      <FormAlert error={state.error} />
      <Field
        id="password"
        name="password"
        type="password"
        label={t.auth.newPassword}
        autoComplete="new-password"
        minLength={8}
        required
        hint="Ít nhất 8 ký tự."
      />
      <Field
        id="confirm"
        name="confirm"
        type="password"
        label="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        minLength={8}
        required
      />
      <SubmitButton size="xl" className="w-full" pendingText="Đang lưu…">
        Đặt mật khẩu mới
      </SubmitButton>
    </form>
  );
}
