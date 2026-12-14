import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Container, PageHeader } from "@/components/content/page-header";
import { LearnNew } from "@/components/review/learn-new";
import { ReviewSession } from "@/components/review/review-session";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/dal/auth";
import { getDueCards, getSrsSummary } from "@/lib/dal/srs";
import { parseLevel } from "@/lib/levels";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Ôn tập", robots: { index: false } };

async function Session({ searchParams }: { searchParams: PageProps<"/review">["searchParams"] }) {
  const sp = await searchParams;
  const learn = firstParam(sp.learn);
  const user = await requireUser(learn ? `/review?learn=${learn}` : "/review");
  const level = parseLevel(sp.level) ?? user.profile.target_level ?? "N5";
  const speechRate = user.profile.speech_rate;

  if (learn === "words" || learn === "kanji") {
    const summary = await getSrsSummary(user.id, user.profile.timezone, user.profile.daily_new_cards);
    return (
      <LearnNew
        type={learn === "words" ? "word" : "kanji"}
        initialLevel={level}
        remaining={Math.max(0, summary.newLimit - summary.newToday)}
        speechRate={speechRate}
      />
    );
  }

  const cards = await getDueCards(user.id, 100);
  if (cards.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 rounded-3xl border bg-card p-10 text-center">
        <p className="text-5xl" aria-hidden>
          🎉
        </p>
        <h2 className="text-xl font-semibold">Không còn thẻ nào cần ôn lúc này</h2>
        <p className="max-w-md text-muted-foreground">
          Bạn đã ôn hết các thẻ đến hạn. Học thêm từ mới hoặc kanji mới để tiếp tục tiến bộ nhé.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild size="xl">
            <Link href={`/review?learn=words&level=${level}`}>Học từ mới</Link>
          </Button>
          <Button asChild size="xl" variant="outline">
            <Link href={`/review?learn=kanji&level=${level}`}>Học kanji mới</Link>
          </Button>
        </div>
      </div>
    );
  }
  return <ReviewSession initialCards={cards} speechRate={speechRate} />;
}

export default function ReviewPage({ searchParams }: PageProps<"/review">) {
  return (
    <Container className="grid max-w-2xl gap-6">
      <PageHeader title="Ôn tập" description="Lật thẻ, tự nhớ lại rồi chấm mức độ nhớ. Phím tắt: Space để lật, 1–4 để chấm." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-muted" />}>
        <Session searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
