"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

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
import { safeNextPath } from "@/lib/routes";

const initial: AuthFormState = {};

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
          <Link href="/forgot-password" className="text-xs text-primary hover:underline">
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
        autoComplete="new-password"
        minLength={8}
        required
        hint="Ít nhất 8 ký tự."
      />
      <Captcha resetKey={state} />
      <SubmitButton size="xl" className="w-full" pendingText="Đang tạo tài khoản…">
        {t.common.signUp}
      </SubmitButton>
      <p className="text-center text-xs text-muted-foreground">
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
