import type { Metadata, Route } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/content/page-header";
import { TestRunner } from "@/components/mock-test/test-runner";
import { getAnswerPaper, getMockTest, toTestPaper } from "@/lib/content/mock-tests";
import { requireUser } from "@/lib/dal/auth";
import { getOpenAttempt } from "@/lib/dal/mock-tests";
import { serverTime } from "@/lib/mock-tests/shared";

export const metadata: Metadata = { title: "Làm bài thi thử", robots: { index: false } };

async function Take({ params }: { params: PageProps<"/mock-test/[slug]/take">["params"] }) {
  const { slug } = await params;
  const user = await requireUser(`/mock-test/${slug}`);
  const test = await getMockTest(slug);
  if (!test) notFound();
  const attempt = await getOpenAttempt(user.id, test.id);
  if (!attempt) redirect(`/mock-test/${slug}` as Route);
  // Answers stay on the server: the browser only gets the questions.
  const paper = toTestPaper(await getAnswerPaper(test));
  const current =
    paper.sections.find((s) => s.key === attempt.current_section)?.key ?? paper.sections[0]?.key ?? "";

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">{test.title}</h1>
      <TestRunner
        attemptId={attempt.id}
        paper={paper}
        initialAnswers={attempt.answers}
        initialSection={current}
        initialTimes={attempt.section_times}
        serverNow={serverTime()}
        speechRate={user.profile.speech_rate}
      />
    </div>
  );
}

export default function TakeMockTestPage({ params }: PageProps<"/mock-test/[slug]/take">) {
  return (
    <Container className="max-w-3xl">
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-muted" />}>
        <Take params={params} />
      </Suspense>
    </Container>
  );
}
