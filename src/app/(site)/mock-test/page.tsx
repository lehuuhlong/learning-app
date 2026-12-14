import { CheckCircle2, Clock, FileQuestion, PlayCircle, XCircle } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LevelTabs } from "@/components/content/level-tabs";
import { Container, PageHeader } from "@/components/content/page-header";
import { listMockTests } from "@/lib/content/mock-tests";
import { getSessionUser } from "@/lib/dal/auth";
import { type Attempt, getAttempts } from "@/lib/dal/mock-tests";
import { parseLevel } from "@/lib/levels";

export const metadata: Metadata = {
  title: "Thi thử JLPT miễn phí, chấm điểm như đề thật",
  description:
    "Đề thi thử JLPT N5 đến N1 theo đúng cấu trúc đề thi hiện hành: bấm giờ từng phần, chấm điểm theo thang 180, có giải thích tiếng Việt cho từng câu.",
};

function LastAttempt({ attempts }: { attempts: Attempt[] }) {
  const open = attempts.find((a) => a.status === "in_progress");
  if (open) {
    return (
      <span className="inline-flex items-center gap-1 text-sm text-primary">
        <PlayCircle className="size-4" aria-hidden /> Đang làm dở
      </span>
    );
  }
  const best = attempts
    .filter((a) => a.result)
    .sort((a, b) => (b.result?.total ?? 0) - (a.result?.total ?? 0))[0];
  if (!best?.result) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-sm ${best.result.passed ? "text-success" : "text-muted-foreground"}`}>
      {best.result.passed ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden />}
      Cao nhất {best.result.total}/{best.result.max}
    </span>
  );
}

async function TestList({ searchParams }: { searchParams: PageProps<"/mock-test">["searchParams"] }) {
  const sp = await searchParams;
  const level = parseLevel(sp.level) ?? "N5";
  const [tests, session] = await Promise.all([listMockTests(level), getSessionUser()]);
  const attempts = session ? await getAttempts(session.id) : [];

  return (
    <div className="grid gap-6">
      <LevelTabs current={level} hrefFor={(l) => (l ? `/mock-test?level=${l}` : "/mock-test") as Route} />
      {tests.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Đề thi thử {level} đang được biên soạn. Bạn quay lại sau nhé!
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {tests.map((t) => (
            <li key={t.id}>
              <Link
                href={`/mock-test/${t.slug}` as Route}
                className="grid h-full gap-3 rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent/40"
              >
                <span className="text-lg font-semibold">{t.title}</span>
                <span className="text-sm text-muted-foreground">{t.description}</span>
                <span className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <FileQuestion className="size-4" aria-hidden /> {t.questionCount} câu
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-4" aria-hidden /> {t.minutes} phút
                  </span>
                  <LastAttempt attempts={attempts.filter((a) => a.mock_test_id === t.id)} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MockTestPage({ searchParams }: PageProps<"/mock-test">) {
  return (
    <Container className="grid gap-8">
      <PageHeader
        title="Thi thử JLPT"
        description="Đề đầy đủ theo cấu trúc thi thật, bấm giờ từng phần và chấm điểm theo thang 180. Làm xong, bạn xem lại từng câu kèm giải thích tiếng Việt."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
        <TestList searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
