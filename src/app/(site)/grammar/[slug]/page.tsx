import { ArrowLeft, ArrowRight, Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LevelBadge } from "@/components/content/level-badge";
import { Container } from "@/components/content/page-header";
import { ReportButton } from "@/components/content/report-button";
import { ReviewSlot } from "@/components/content/review-slot";
import { RichText } from "@/components/content/rich-text";
import { Furigana } from "@/components/japanese/furigana";
import { SpeakButton } from "@/components/japanese/speak-button";
import { AskAiSkeleton, AskAiSlot } from "@/components/ai/ask-ai-slot";
import { ExerciseSet } from "@/components/practice/exercise-set";
import { getGrammar } from "@/lib/content/grammar";
import { stripFurigana } from "@/lib/japanese/furigana";
import { pageOpenGraph } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/grammar/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGrammar(slug);
  if (!g) return { title: "Không tìm thấy mẫu ngữ pháp" };
  const pattern = stripFurigana(g.pattern);
  const title = `Ngữ pháp ${pattern}: ${g.meaning_vi}`;
  const description = `Mẫu ngữ pháp JLPT ${g.jlpt_level} ${pattern} (${g.meaning_vi}): cách dùng, ví dụ có furigana, lưu ý và bài tập.`;
  return { title, description, alternates: { canonical: `/grammar/${g.slug}` }, openGraph: pageOpenGraph(title, description, `/grammar/${g.slug}`) };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

async function GrammarView({ params }: { params: PageProps<"/grammar/[slug]">["params"] }) {
  const { slug } = await params;
  const g = await getGrammar(slug);
  if (!g) notFound();
  const path = `/grammar/${g.slug}` as const;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: `${stripFurigana(g.pattern)}: ${g.meaning_vi}`,
    educationalLevel: `JLPT ${g.jlpt_level}`,
    inLanguage: ["vi", "ja"],
    learningResourceType: "Grammar lesson",
    url: `${site.url}${path}`,
    isAccessibleForFree: true,
  };

  return (
    <article className="grid gap-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="grid gap-4 rounded-3xl border bg-card p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <LevelBadge level={g.jlpt_level} />
          <ReportButton itemType="grammar" itemKey={g.slug} label={stripFurigana(g.pattern)} />
        </div>
        <h1 className="text-3xl font-semibold sm:text-4xl">
          <Furigana text={g.pattern} />
        </h1>
        <p className="text-xl">{g.meaning_vi}</p>
        {g.formation && (
          <p className="rounded-xl bg-muted px-4 py-3 text-sm">
            <span className="font-semibold">Cách dùng: </span>
            <Furigana text={g.formation} className="font-sans" />
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Suspense fallback={<div className="h-11 w-56 animate-pulse rounded-md bg-muted" />}>
            <ReviewSlot item={{ type: "grammar", id: g.id }} next={path} />
          </Suspense>
        </div>
      </header>

      <Section title="Giải thích">
        <RichText source={g.explanation_md} className="text-foreground/90" />
      </Section>

      <Section title="Ví dụ">
        <ul className="grid gap-3">
          {g.examples.map((ex, i) => (
            <li key={i} className="flex items-start gap-3 rounded-2xl border bg-card p-4">
              <div className="grid flex-1 gap-1">
                <Furigana text={ex.ja} className="text-lg leading-loose" />
                <p className="text-muted-foreground">{ex.vi}</p>
              </div>
              <SpeakButton text={ex.ja} />
            </li>
          ))}
        </ul>
      </Section>

      {g.nuance_md && (
        <aside className="grid gap-2 rounded-2xl border border-warning/40 bg-warning/10 p-5">
          <p className="flex items-center gap-2 font-semibold">
            <Lightbulb className="size-5 text-warning" aria-hidden /> Lưu ý
          </p>
          <RichText source={g.nuance_md} className="text-sm" />
        </aside>
      )}

      {g.confusables.length > 0 && (
        <Section title="Dễ nhầm với">
          <ul className="grid gap-2">
            {g.confusables.map((c) => (
              <li key={c.slug}>
                <Link href={`/grammar/${c.slug}`} className="grid gap-1 rounded-2xl border bg-card p-4 hover:border-primary/40">
                  <Furigana text={c.pattern} className="font-medium" />
                  {/* Notes quote Japanese with furigana markup, like the explanations. */}
                  <RichText source={c.note_vi} className="text-sm text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {g.exercises.length > 0 && (
        <Section title="Luyện tập">
          <ExerciseSet kind="grammar" lessonId={g.id} questions={g.exercises} loginHref={`/login?next=${encodeURIComponent(path)}`} />
        </Section>
      )}

      <Suspense fallback={<AskAiSkeleton />}>
        <AskAiSlot context={{ type: "grammar", key: g.slug }} itemLabel={stripFurigana(g.pattern)} next={path} />
      </Suspense>

      <nav aria-label="Bài trước và bài sau" className="grid gap-3 sm:grid-cols-2">
        {g.prev ? (
          <Link href={`/grammar/${g.prev.slug}`} className="grid gap-1 rounded-2xl border bg-card p-4 hover:border-primary/40">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <ArrowLeft className="size-3.5" aria-hidden /> Bài trước
            </span>
            <Furigana text={g.prev.pattern} />
          </Link>
        ) : (
          <span />
        )}
        {g.next && (
          <Link href={`/grammar/${g.next.slug}`} className="grid gap-1 rounded-2xl border bg-card p-4 text-right hover:border-primary/40">
            <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
              Bài sau <ArrowRight className="size-3.5" aria-hidden />
            </span>
            <Furigana text={g.next.pattern} />
          </Link>
        )}
      </nav>
    </article>
  );
}

export default function GrammarDetailPage({ params }: PageProps<"/grammar/[slug]">) {
  return (
    <Container className="grid max-w-3xl gap-6">
      <Link href="/grammar" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Ngữ pháp
      </Link>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-muted" />}>
        <GrammarView params={params} />
      </Suspense>
    </Container>
  );
}
