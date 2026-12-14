import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/content/page-header";
import { OnboardingForm } from "@/components/profile/onboarding-form";
import { requireUser } from "@/lib/dal/auth";

export const metadata: Metadata = { title: "Bắt đầu", robots: { index: false } };

async function Form() {
  const user = await requireUser("/onboarding");
  return (
    <OnboardingForm
      displayName={user.profile.display_name ?? user.email?.split("@")[0] ?? ""}
      level={user.profile.target_level ?? "N5"}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Container className="grid max-w-3xl gap-8">
      <div className="grid gap-2">
        <p lang="ja" className="jp text-sm text-shu">ようこそ</p>
        <h1 className="text-3xl font-bold tracking-tight">Chào mừng bạn đến với Longtime!</h1>
        <p className="text-muted-foreground">Cho chúng tôi biết mục tiêu của bạn để sắp xếp lộ trình phù hợp. Bạn có thể đổi lại bất cứ lúc nào trong Cài đặt.</p>
      </div>
      <div className="rounded-3xl border bg-card p-6 sm:p-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
          <Form />
        </Suspense>
      </div>
    </Container>
  );
}
