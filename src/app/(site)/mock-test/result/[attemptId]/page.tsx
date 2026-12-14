import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { BadgeIcon } from "@/components/badges/badge-icon";
import { Container } from "@/components/content/page-header";
import { ResultReview, ScrollToTop } from "@/components/mock-test/result-review";
import { Button } from "@/components/ui/button";
import { getAnswerPaper, getMockTestById } from "@/lib/content/mock-tests";
import { requireUser } from "@/lib/dal/auth";
import { getBadgesEarnedBetween } from "@/lib/dal/badges";
import { getAttempt } from "@/lib/dal/mock-tests";
import { startMockTest } from "@/lib/mock-tests/actions";
import { SCORING_LABELS, sectionMinimum } from "@/lib/mock-tests/shared";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Kết quả thi thử", robots: { index: false } };

/** A score against its maximum, with the minimum marked on the track. */
function ScoreBar({ label, score, max, min }: { label: string; score: number; max: number; min: number }) {
  const below = score < min;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">
          <span className="text-xl font-semibold">{score}</span>
          <span className="text-muted-foreground">/{max}</span>
        </span>
      </div>
      <div
        role="img"
        aria-label={`${label}: ${score} trên ${max} điểm, điểm liệt ${min}`}
        className="relative h-3 rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (score / max) * 100)}%` }} />
        <div className="absolute -top-1 -bottom-1 w-0.5 rounded bg-foreground" style={{ left: `${(min / max) * 100}%` }} />
      </div>
      <span className={cn("text-xs", below ? "font-medium text-destructive" : "text-muted-foreground")}>
        {below ? `Dưới điểm liệt (${min})` : `Điểm liệt: ${min}`}
      </span>
    </div>
  );
}

async function Result({ params }: { params: PageProps<"/mock-test/result/[attemptId]">["params"] }) {
  const { attemptId } = await params;
  const user = await requireUser(`/mock-test/result/${attemptId}`);
  const attempt = await getAttempt(user.id, attemptId);
  if (!attempt) notFound();
  const test = await getMockTestById(attempt.mock_test_id);
  if (!test) notFound();
  if (attempt.status !== "submitted" || !attempt.result) redirect(`/mock-test/${test.slug}/take` as Route);
  const result = attempt.result;
  const submitted = new Date(attempt.submitted_at ?? 0).getTime();
  const [paper, badges] = await Promise.all([
    getAnswerPaper(test),
    // Awarded right after scoring, so stored within moments of submitted_at.
    getBadgesEarnedBetween(user.id, new Date(submitted).toISOString(), new Date(submitted + 60_000).toISOString()),
  ]);
  // Scoring sections in exam order (stored json sorts its keys).
  const keys = [...new Set(test.sections.map((s) => s.scoring_section))];
  const order = keys.flatMap((k) => (result.sections[k] ? [[k, result.sections[k]] as const] : []));

  return (
    <article className="grid gap-8">
      <ScrollToTop />
      <header
        className={cn(
          "grid gap-4 rounded-3xl border p-6 sm:p-8",
          result.passed ? "border-success/40 bg-success/5" : "border-destructive/30 bg-destructive/5",
        )}
      >
        <p className="text-sm text-muted-foreground">{test.title}</p>
        <div className="flex flex-wrap items-center gap-4">
          {result.passed ? (
            <CheckCircle2 className="size-12 text-success" aria-hidden />
          ) : (
            <XCircle className="size-12 text-destructive" aria-hidden />
          )}
          <div className="grid">
            <h1 className="text-3xl font-semibold">{result.passed ? "Đỗ" : "Chưa đỗ"}</h1>
            <p className="text-muted-foreground">
              Tổng điểm{" "}
              <span className="text-2xl font-semibold text-foreground tabular-nums">{result.total}</span>/{result.max} · cần{" "}
              {result.pass_total} để đỗ
            </p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {order.map(([key, s]) => (
            <ScoreBar
              key={key}
              label={SCORING_LABELS[key] ?? key}
              score={s.score}
              max={s.max}
              min={sectionMinimum(test.scoring, key)}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Điểm quy đổi theo tỉ lệ câu đúng ({order.map(([, s]) => `${s.raw}/${s.raw_max}`).join(" và ")} câu), chỉ để tham khảo.
        </p>
        {badges.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Huy hiệu mới">
            {badges.map((b) => (
              <li key={b.key} className="flex items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 text-sm">
                <span className="grid size-7 place-items-center rounded-full bg-shu text-on-fill">
                  <BadgeIcon icon={b.icon} className="size-4 text-sm" />
                </span>
                Huy hiệu mới: <span className="font-semibold">{b.name}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <form action={startMockTest.bind(null, test.slug)}>
            <Button type="submit" variant="outline">
              <RotateCcw aria-hidden /> Làm lại đề này
            </Button>
          </form>
          <Button asChild variant="ghost">
            <Link href={`/mock-test?level=${test.jlpt_level}` as Route}>Đề khác</Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-4">
        <h2 className="text-xl font-semibold">Xem lại bài làm</h2>
        <ResultReview paper={paper} answers={attempt.answers} speechRate={user.profile.speech_rate} />
      </section>
    </article>
  );
}

export default function MockResultPage({ params }: PageProps<"/mock-test/result/[attemptId]">) {
  return (
    <Container className="grid max-w-3xl gap-6">
      <Link href="/mock-test" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Thi thử
      </Link>
      <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-3xl bg-muted" />}>
        <Result params={params} />
      </Suspense>
    </Container>
  );
}
