import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/auth-forms";
import { GoogleButton } from "@/components/auth/google-button";
import { t } from "@/i18n";

export const metadata: Metadata = {
  title: t.common.signUp,
  description: "Tạo tài khoản Longtime miễn phí để lưu tiến độ học tiếng Nhật.",
};

export default function RegisterPage() {
  return (
    <AuthCard
      title="Tạo tài khoản miễn phí"
      description="Lưu tiến độ, ôn tập đúng lúc và theo dõi chuỗi ngày học."
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            {t.common.signIn}
          </Link>
        </>
      }
    >
      <GoogleButton next="/onboarding" />
      <RegisterForm />
    </AuthCard>
  );
}
