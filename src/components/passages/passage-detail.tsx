import { ArrowLeft, ArrowRight, ChevronDown, Clock, Languages } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AskAiSkeleton, AskAiSlot } from "@/components/ai/ask-ai-slot";
import { LevelBadge } from "@/components/content/level-badge";
import { ReportButton } from "@/components/content/report-button";
import { RichText } from "@/components/content/rich-text";
import { Furigana } from "@/components/japanese/furigana";
import { FuriganaToggle } from "@/components/japanese/furigana-toggle";
import { ExerciseSet } from "@/components/practice/exercise-set";
import { formatLabel, type ListeningPassage, type ReadingPassage } from "@/lib/content/passages";
import { stripFurigana } from "@/lib/japanese/furigana";
import { site } from "@/lib/site";

import { ReadingText } from "./reading-text";
import { ScriptPlayer } from "./script-player";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** The body of a reading or listening lesson: text or player, questions, translation, AI. */
export function PassageDetail({ passage: p, speechRate }: { passage: ReadingPassage | ListeningPassage; speechRate: number }) {
  const path = `/${p.kind}/${p.slug}`;
  const title = stripFurigana(p.title);
  const bodyId = "passage-body";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: title,
    educationalLevel: `JLPT ${p.jlpt_level}`,
    inLanguage: ["vi", "ja"],
    learningResourceType: p.kind === "reading" ? "Reading exercise" : "Listening exercise",
    url: `${site.url}${path}`,
    isAccessibleForFree: true,
  };

  return (
    <article className="grid gap-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="grid gap-4 rounded-3xl border bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-sm text-muted-foreground">
            <LevelBadge level={p.jlpt_level} />
            <span>{formatLabel(p.kind, p.format)}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden /> {p.estimated_minutes} phút
            </span>
          </div>
          <ReportButton itemType="passage" itemKey={p.slug} label={title} />
        </div>
        <h1 className="text-2xl font-semibold sm:text-3xl">
          <Furigana text={p.title} />
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <FuriganaToggle targetId={bodyId} />
        </div>
      </header>

      <div id={bodyId} className="grid gap-10">
        <Section title={p.kind === "reading" ? "Bài đọc" : "Bài nghe"}>
          {p.kind === "reading" ? (
            <ReadingText paragraphs={p.paragraphs} glossary={p.glossary} speechRate={speechRate} />
          ) : (
            <ScriptPlayer lines={p.lines} initialRate={speechRate} />
          )}
        </Section>

        {p.questions.length > 0 && (
          <Section title="Câu hỏi">
            <ExerciseSet
              kind="passage"
              lessonId={p.id}
              questions={p.questions}
              loginHref={`/login?next=${encodeURIComponent(path)}` as Route}
              speechRate={speechRate}
            />
          </Section>
        )}
      </div>

      {p.translation_vi && (
        <details className="group rounded-2xl border bg-card">
          <summary className="grid cursor-pointer list-none grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-0.5 rounded-2xl p-5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <Languages className="size-5 text-primary" aria-hidden />
            Xem bản dịch tiếng Việt
            <ChevronDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            <span className="col-start-2 text-sm font-normal text-muted-foreground group-open:hidden">Nên làm bài trước rồi mới xem</span>
          </summary>
          <div className="border-t px-5 pt-4 pb-5">
            <RichText source={p.translation_vi} className="text-foreground/90" />
          </div>
        </details>
      )}

      <Suspense fallback={<AskAiSkeleton />}>
        <AskAiSlot context={{ type: "passage", key: p.slug }} itemLabel={title} next={path} />
      </Suspense>

      <nav aria-label="Bài trước và bài sau" className="grid gap-3 sm:grid-cols-2">
        {p.prev ? (
          <Link
            href={`/${p.kind}/${p.prev.slug}` as Route}
            className="grid gap-1 rounded-2xl border bg-card p-4 hover:border-primary/40"
          >
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <ArrowLeft className="size-3.5" aria-hidden /> Bài trước
            </span>
            <Furigana text={p.prev.title} />
          </Link>
        ) : (
          <span />
        )}
        {p.next && (
          <Link
            href={`/${p.kind}/${p.next.slug}` as Route}
            className="grid gap-1 rounded-2xl border bg-card p-4 text-right hover:border-primary/40"
          >
            <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
              Bài sau <ArrowRight className="size-3.5" aria-hidden />
            </span>
            <Furigana text={p.next.title} />
          </Link>
        )}
      </nav>
    </article>
  );
}
