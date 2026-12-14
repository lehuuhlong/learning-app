import type { Metadata } from "next";
import { Suspense } from "react";

import { Container, PageHeader } from "@/components/content/page-header";
import { ChangePasswordForm, DeleteAccountDialog, SettingsForm } from "@/components/profile/settings-forms";
import { requireUser } from "@/lib/dal/auth";
import { SPEECH_RATES } from "@/lib/profile/constants";

export const metadata: Metadata = { title: "Cài đặt", robots: { index: false } };

function nearestRate(rate: number): number {
  return SPEECH_RATES.reduce<number>(
    (best, r) => (Math.abs(r.value - rate) < Math.abs(best - rate) ? r.value : best),
    1,
  );
}

function Card({ title, description, children }: { title?: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 rounded-3xl border bg-card p-6 sm:p-8">
      {title && (
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

async function Settings() {
  const user = await requireUser("/settings");
  const p = user.profile;
  return (
    <div className="grid gap-6">
      <Card>
        <SettingsForm
          values={{
            displayName: p.display_name ?? user.email?.split("@")[0] ?? "",
            targetLevel: p.target_level ?? "N5",
            dailyNewCards: p.daily_new_cards,
            dailyGoalMinutes: p.daily_goal_minutes,
            speechRate: nearestRate(p.speech_rate),
            timezone: p.timezone,
            showFurigana: p.show_furigana,
          }}
        />
      </Card>
      <Card title="Tài khoản" description={user.email ? `Đăng nhập bằng ${user.email}` : undefined}>
        <ChangePasswordForm />
      </Card>
      <Card
        title="Xóa tài khoản"
        description="Xóa tài khoản và toàn bộ dữ liệu học tập của bạn khỏi Longtime. Thao tác này không thể hoàn tác."
      >
        <DeleteAccountDialog />
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Container className="grid max-w-3xl gap-8">
      <PageHeader title="Cài đặt" description="Điều chỉnh nhịp học, cách hiển thị và tài khoản." />
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-muted" />}>
        <Settings />
      </Suspense>
    </Container>
  );
}
