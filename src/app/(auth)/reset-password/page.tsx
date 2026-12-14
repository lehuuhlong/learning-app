import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { getSessionUser } from "@/lib/dal/auth";

export const metadata: Metadata = { title: "Đặt lại mật khẩu", robots: { index: false } };

async function Gate() {
  const user = await getSessionUser();
  if (!user) redirect("/forgot-password?error=link");
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Đặt mật khẩu mới" description="Chọn một mật khẩu mới cho tài khoản của bạn.">
      <Suspense fallback={<FormSkeleton />}>
        <Gate />
      </Suspense>
    </AuthCard>
  );
}
