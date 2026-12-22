import { Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BadgeGrid } from "@/components/badges/badge-grid";
import { Container } from "@/components/content/page-header";
import { LevelBadge } from "@/components/content/level-badge";
import { Lantern } from "@/components/games/lantern";
import { ActivityHeatmap } from "@/components/profile/activity-heatmap";
import { CardStates } from "@/components/profile/card-states";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getLevelCounts } from "@/lib/content/queries";
import { getActivity, getTotalXp } from "@/lib/dal/activity";
import { requireUser } from "@/lib/dal/auth";
import { getBadges } from "@/lib/dal/badges";
import { getGameRecords } from "@/lib/dal/games";
import { getProgress } from "@/lib/dal/progress";
import { starsByTheme, THEMES } from "@/lib/games/catalog";
import { playerLevel } from "@/lib/games/player";
import { LEVELS } from "@/lib/levels";

export const metadata: Metadata = { title: "Hồ sơ", robots: { index: false } };

const joined = new Intl.DateTimeFormat("vi-VN", { month: "numeric", year: "numeric" });

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="grid gap-1 rounded-2xl border bg-card p-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-bold">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`grid content-start gap-4 rounded-3xl border bg-card p-6 ${className ?? ""}`}>
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Meter({ label, done, total }: { label: string; done: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <div className="grid gap-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          {done.toLocaleString("vi-VN")}/{total.toLocaleString("vi-VN")}
        </span>
      </div>
      <Progress value={pct} aria-label={`${label}: đã học ${done} trên ${total}`} className="bg-seq-1/30" />
    </div>
  );
}

async function ProfileContent() {
  const user = await requireUser("/profile");
  const tz = user.profile.timezone;
  const [activity, progress, counts, badges, totalXp, records] = await Promise.all([
    getActivity(user.id, tz),
    getProgress(),
    getLevelCounts(),
    getBadges(user.id),
    getTotalXp(user.id),
    getGameRecords(user.id),
  ]);
  const player = playerLevel(totalXp);
  const stars = records.reduce((sum, r) => sum + r.stars, 0);
  const lanterns = starsByTheme(records);
  const earned = badges.filter((b) => b.earned).length;
  const name = user.profile.display_name ?? user.email?.split("@")[0] ?? "Bạn";
  const mature = progress.byType.word.mature + progress.byType.kanji.mature + progress.byType.grammar.mature;
  const levels = LEVELS.filter((l) => counts[l].words + counts[l].kanji + counts[l].grammar > 0);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            aria-hidden
            className="jp grid size-16 place-items-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground"
          >
            {name.trim().charAt(0).toUpperCase()}
          </div>
          <div className="grid gap-1">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{name}</h1>
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {user.profile.target_level && (
                <>
                  <span>Mục tiêu</span>
                  <LevelBadge level={user.profile.target_level} />
                  <span aria-hidden>·</span>
                </>
              )}
              <span>Tham gia tháng {joined.format(new Date(user.profile.created_at))}</span>
            </p>
            <p className="text-sm font-medium text-shu">
              Cấp {player.level}, {player.title.toLowerCase()}
            </p>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link href="/settings">
            <Settings aria-hidden /> Cài đặt
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Tổng XP" value={totalXp.toLocaleString("vi-VN")} hint={`Còn ${player.needed - player.into} XP nữa lên cấp ${player.level + 1}`} />
        <Stat label="Chuỗi hiện tại" value={`${activity.streak.current} ngày`} hint={`Dài nhất: ${activity.streak.longest} ngày`} />
        <Stat label="Số ngày đã học" value={activity.activeDays.toLocaleString("vi-VN")} />
        <Stat label="Thẻ thuộc lâu" value={mature.toLocaleString("vi-VN")} hint="nhớ ổn định từ 3 tuần" />
      </div>

      <Panel title="Hoạt động">
        <ActivityHeatmap days={activity.days} today={activity.today} weeks={26} />
      </Panel>

      <section aria-labelledby="street" className="dark festival-sky grid gap-5 rounded-3xl p-6 text-paper">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="street" className="text-xl" style={{ fontFamily: "var(--font-festival)" }}>
            Phố trò chơi
          </h2>
          <p className="text-sm">
            <span className="font-semibold text-glow">{stars} sao</span> ở mọi cấp độ
          </p>
        </div>
        <ul className="grid grid-cols-5 gap-y-4 sm:grid-cols-8 lg:flex lg:justify-between">
          {THEMES.map((theme) => (
            <li key={theme.key} className="grid content-start justify-items-center gap-1 border-t-2 border-paper/40 text-center lg:flex-1">
              <Lantern theme={theme} stars={lanterns.get(theme.key) ?? 0} />
              <span className="text-xs leading-tight">
                {theme.name}
                <span className="sr-only">: {lanterns.get(theme.key) ?? 0} sao</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-paper/90">
          {stars === 0 ? "Chưa có đèn nào sáng. " : "Đèn càng nhiều sao càng sáng. "}
          <Link href="/games" className="font-semibold text-glow underline underline-offset-4">
            Vào phố trò chơi
          </Link>
        </p>
      </section>

      <Panel title={`Huy hiệu · ${earned}/${badges.length}`}>
        <BadgeGrid badges={badges} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Thẻ ôn tập">
          <CardStates byType={progress.byType} />
        </Panel>
        <Panel title="Tiến độ theo cấp độ">
          <div className="grid gap-5">
            {levels.map((level) => (
              <div key={level} className="grid gap-2">
                <LevelBadge level={level} className="justify-self-start" />
                {counts[level].words > 0 && (
                  <Meter label="Từ vựng" done={progress.byLevel[level].word.total} total={counts[level].words} />
                )}
                {counts[level].kanji > 0 && (
                  <Meter label="Kanji" done={progress.byLevel[level].kanji.total} total={counts[level].kanji} />
                )}
                {counts[level].grammar > 0 && (
                  <Meter label="Ngữ pháp" done={progress.byLevel[level].grammar.total} total={counts[level].grammar} />
                )}
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Container className="max-w-5xl">
      <Suspense fallback={<div className="h-[48rem] animate-pulse rounded-3xl bg-muted" />}>
        <ProfileContent />
      </Suspense>
    </Container>
  );
}
