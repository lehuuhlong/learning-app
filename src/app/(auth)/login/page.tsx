import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/auth-forms";
import { GoogleButton } from "@/components/auth/google-button";
import { t } from "@/i18n";
import { safeNextPath } from "@/lib/routes";

export const metadata: Metadata = { title: t.common.signIn, robots: { index: false } };

async function GoogleWithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : undefined);
  return <GoogleButton next={next} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title="Chào mừng trở lại"
      description="Đăng nhập để tiếp tục lộ trình học của bạn."
      footer={
        <>
          {t.auth.noAccount}{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            {t.common.signUp}
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <GoogleWithNext searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
