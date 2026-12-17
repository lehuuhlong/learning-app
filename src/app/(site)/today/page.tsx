import { ArrowRight, BookOpen, CircleCheck, Flame, Headphones, Languages, Layers, PenLine, Repeat, Sparkles } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { getLevelCounts } from "@/lib/content/queries";
import { getActivity } from "@/lib/dal/activity";
import { requireUser } from "@/lib/dal/auth";
import { getSrsSummary } from "@/lib/dal/srs";
import { LEVEL_INFO } from "@/lib/levels";

export const metadata: Metadata = { title: "Hôm nay", robots: { index: false } };

const WEEKDAY = new Intl.DateTimeFormat("vi-VN", { weekday: "short", timeZone: "UTC" });

function greeting(hour: number) {
  if (hour < 11) return "Chào buổi sáng";
  if (hour < 14) return "Chào buổi trưa";
  if (hour < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

async function Dashboard() {
  const user = await requireUser("/today");
  if (!user.profile.onboarded_at) redirect("/onboarding");

  const tz = user.profile.timezone;
  const level = user.profile.target_level ?? "N5";
  const [summary, activity, counts] = await Promise.all([
    getSrsSummary(user.id, tz, user.profile.daily_new_cards),
    getActivity(user.id, tz),
    getLevelCounts(),
  ]);
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date()));
  const newLeft = Math.max(0, summary.newLimit - summary.newToday);
  const maxXp = Math.max(30, ...activity.week.map((d) => d.xp));
  const name = user.profile.display_name ?? "bạn";

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{greeting(hour)},</p>
          <h1 className="text-3xl font-bold tracking-tight">{name}</h1>
        </div>
        <div className="flex gap-3">
          <div className="flex items-center gap-2 rounded-2xl border bg-card px-4 py-2">
            <Flame className="size-5 text-shu" aria-hidden />
            <div className="grid leading-tight">
              <span className="text-lg font-bold tabular-nums">{activity.streak.current}</span>
              <span className="text-xs text-muted-foreground">ngày liên tiếp</span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border bg-card px-4 py-2">
            <Sparkles className="size-5 text-primary" aria-hidden />
            <div className="grid leading-tight">
              <span className="text-lg font-bold tabular-nums">{summary.xpToday}</span>
              <span className="text-xs text-muted-foreground">XP hôm nay</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="grid gap-4 rounded-3xl border bg-card p-6">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Repeat className="size-4" aria-hidden /> Ôn tập
          </div>
          <p>
            <span className="text-4xl font-bold tabular-nums">{summary.dueNow}</span>{" "}
            <span className="text-muted-foreground">thẻ cần ôn ngay</span>
          </p>
          <p className="text-sm text-muted-foreground">
            {summary.dueToday - summary.dueNow > 0
              ? `Thêm ${summary.dueToday - summary.dueNow} thẻ sẽ đến hạn trong 24 giờ tới.`
              : "Ôn đều mỗi ngày để không bị dồn thẻ."}
          </p>
          {summary.dueNow > 0 ? (
            <Button asChild size="xl">
              <Link href="/review">
                Ôn tập ngay <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : (
            <p className="flex min-h-11 items-center gap-2 rounded-lg bg-success/10 px-4 text-sm font-medium text-success">
              <CircleCheck className="size-5 shrink-0" aria-hidden /> Đã ôn hết thẻ đến hạn
            </p>
          )}
        </section>

        <section className="grid gap-4 rounded-3xl border bg-card p-6">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <BookOpen className="size-4" aria-hidden /> Học mới · mục tiêu {level}
          </div>
          <p>
            <span className="text-4xl font-bold tabular-nums">{newLeft}</span>{" "}
            <span className="text-muted-foreground">thẻ mới còn lại hôm nay</span>
          </p>
          {newLeft > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {/* Reviews come first; once they are done, learning new cards becomes the main action. */}
              <Button asChild size="xl" variant={summary.dueNow > 0 ? "secondary" : "default"}>
                <Link href={`/review?learn=words&level=${level}`}>
                  <Languages aria-hidden /> Từ vựng
                </Link>
              </Button>
              <Button asChild size="xl" variant="secondary">
                <Link href={`/review?learn=kanji&level=${level}`}>
                  <PenLine aria-hidden /> Kanji
                </Link>
              </Button>
            </div>
          ) : (
            <p className="flex min-h-11 items-center gap-2 rounded-lg bg-success/10 px-4 text-sm font-medium text-success">
              <CircleCheck className="size-5 shrink-0" aria-hidden /> Đủ thẻ mới cho hôm nay
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="more" className="grid gap-3">
        <h2 id="more" className="font-semibold">Học thêm một chút</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {[
            { href: `/grammar?level=${level}`, icon: Layers, title: "Một mẫu ngữ pháp", body: `Ngữ pháp ${level} kèm bài tập` },
            { href: `/reading?level=${level}`, icon: BookOpen, title: "Một bài đọc ngắn", body: "Chạm vào từ để tra nghĩa" },
            { href: `/listening?level=${level}`, icon: Headphones, title: "Một bài nghe", body: "Nghe, trả lời rồi xem lời thoại" },
          ].map(({ href, icon: Icon, title, body }) => (
            <li key={href}>
              <Link
                href={href as Route}
                className="group flex h-full items-center gap-3 rounded-2xl border bg-card p-4 outline-none transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="grid min-w-0 flex-1">
                  <span className="font-medium">{title}</span>
                  <span className="text-sm text-muted-foreground">{body}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:text-primary motion-safe:group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="week" className="grid gap-4 rounded-3xl border bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 id="week" className="font-semibold">7 ngày qua</h2>
          <p className="text-sm text-muted-foreground">Chuỗi dài nhất: {activity.streak.longest} ngày</p>
        </div>
        <ol className="grid grid-cols-7 items-end gap-2" aria-label="XP mỗi ngày">
          {activity.week.map((d) => (
            <li key={d.day} className="grid justify-items-center gap-1">
              <span className="text-xs tabular-nums text-muted-foreground">{d.xp || ""}</span>
              <span
                className={`w-full rounded-md ${d.xp ? "bg-primary" : "bg-muted"}`}
                style={{ height: `${Math.max(6, (d.xp / maxXp) * 96)}px` }}
                role="img"
                aria-label={`${d.day}: ${d.xp} XP`}
              />
              <span className={`text-xs ${d.day === activity.today ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                {WEEKDAY.format(new Date(`${d.day}T00:00:00Z`))}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="progress" className="grid gap-4 rounded-3xl border bg-card p-6">
        <h2 id="progress" className="font-semibold">Thẻ của bạn</h2>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold tabular-nums">{summary.total}</p>
            <p className="text-xs text-muted-foreground">tổng số thẻ</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums">{summary.learned}</p>
            <p className="text-xs text-muted-foreground">đã thuộc</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums">{activity.totalXp}</p>
            <p className="text-xs text-muted-foreground">tổng XP</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Cấp {level}: {counts[level].words} từ vựng, {counts[level].kanji} kanji, {counts[level].grammar} mẫu ngữ pháp. {LEVEL_INFO[level].summary}.
        </p>
      </section>
    </div>
  );
}

export default function TodayPage() {
  return (
    <Container className="max-w-4xl">
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-3xl bg-muted" />}>
        <Dashboard />
      </Suspense>
    </Container>
  );
}
