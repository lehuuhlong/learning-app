import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { t } from "@/i18n";

export const metadata: Metadata = { title: "Quên mật khẩu", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Quên mật khẩu"
      description="Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu."
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          {t.common.back} {t.common.signIn.toLowerCase()}
        </Link>
      }
    >
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthCard>
  );
}
