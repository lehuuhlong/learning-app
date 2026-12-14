import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AskAiSkeleton, AskAiSlot } from "@/components/ai/ask-ai-slot";
import { LevelBadge } from "@/components/content/level-badge";
import { Container } from "@/components/content/page-header";
import { ReportButton } from "@/components/content/report-button";
import { ReviewSlot } from "@/components/content/review-slot";
import { Furigana, WordRuby } from "@/components/japanese/furigana";
import { SpeakButton } from "@/components/japanese/speak-button";
import { posLabel, topicLabel } from "@/lib/content/labels";
import { getWord } from "@/lib/content/queries";
import { pageOpenGraph } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/vocab/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const word = await getWord(slug);
  if (!word) return { title: "Không tìm thấy từ" };
  const title = `${word.headword} (${word.reading}) nghĩa là gì?`;
  const description = `${word.headword} (${word.reading})${word.han_viet ? `, Hán Việt ${word.han_viet}` : ""}: ${word.meaning_vi}. Từ vựng JLPT ${word.jlpt_level ?? ""} kèm phát âm và câu ví dụ.`;
  return { title, description, alternates: { canonical: `/vocab/${word.slug}` }, openGraph: pageOpenGraph(title, description, `/vocab/${word.slug}`) };
}

async function WordView({ params }: { params: PageProps<"/vocab/[slug]">["params"] }) {
  const { slug } = await params;
  const word = await getWord(slug);
  if (!word) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: word.headword,
    alternateName: word.reading,
    description: word.meaning_vi,
    inDefinedTermSet: `${site.url}/vocab`,
  };

  return (
    <article className="grid gap-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="grid gap-4 rounded-3xl border bg-card p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <LevelBadge level={word.jlpt_level} />
            {word.pos.map((p) => (
              <span key={p} className="rounded-md bg-muted px-2 py-0.5 text-xs">
                {posLabel(p)}
              </span>
            ))}
          </div>
          <ReportButton itemType="word" itemKey={word.slug} label={word.headword} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <h1 className="text-5xl font-medium sm:text-6xl">
            <WordRuby headword={word.headword} reading={word.reading} />
          </h1>
          <SpeakButton text={word.headword} size="icon-lg" />
        </div>
        <p className="text-sm text-muted-foreground">
          <span lang="ja" className="jp">{word.reading}</span>
          {word.romaji && <span> · {word.romaji}</span>}
        </p>
        {word.han_viet && <p className="text-sm font-semibold tracking-wide text-shu">{word.han_viet}</p>}
        <p className="text-xl">{word.meaning_vi}</p>
        {word.senses.length > 1 && (
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            {word.senses.map((s, i) => (
              <li key={i}>
                {s.vi}
                {s.note && <span className="text-xs"> ({s.note})</span>}
              </li>
            ))}
          </ol>
        )}
        <div className="pt-2">
          <Suspense fallback={<div className="h-11 w-56 animate-pulse rounded-lg bg-muted" />}>
            <ReviewSlot item={{ type: "word", id: word.id }} next={`/vocab/${word.slug}`} />
          </Suspense>
        </div>
      </header>

      {word.examples.length > 0 && (
        <section aria-labelledby="examples" className="grid gap-3">
          <h2 id="examples" className="text-lg font-semibold">
            Ví dụ
          </h2>
          <ul className="grid gap-3">
            {word.examples.map((ex, i) => (
              <li key={i} className="flex items-start justify-between gap-3 rounded-2xl border bg-card p-4">
                <div className="grid gap-1">
                  <Furigana text={ex.ja} className="text-lg leading-loose" />
                  <p className="text-muted-foreground">{ex.vi}</p>
                </div>
                <SpeakButton text={ex.ja} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {word.kanji.length > 0 && (
        <section aria-labelledby="kanji" className="grid gap-3">
          <h2 id="kanji" className="text-lg font-semibold">
            Kanji trong từ này
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {word.kanji.map((k) => (
              <li key={k.character}>
                <Link
                  href={`/kanji/${encodeURIComponent(k.character)}`}
                  className="flex items-center gap-4 rounded-2xl border bg-card p-4 hover:border-primary/40"
                >
                  <span lang="ja" className="jp text-4xl">{k.character}</span>
                  <span className="grid">
                    <span className="text-sm font-semibold text-shu">{k.han_viet.join(", ")}</span>
                    <span className="text-sm text-muted-foreground">{k.meaning_vi}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {word.topics.length > 0 && (
        <p className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          Chủ đề:
          {word.topics.map((t) => (
            <Link key={t} href={`/vocab?topic=${t}`} className="underline-offset-4 hover:underline">
              {topicLabel(t)}
            </Link>
          ))}
        </p>
      )}
      <Suspense fallback={<AskAiSkeleton />}>
        <AskAiSlot context={{ type: "word", key: word.slug }} itemLabel={word.headword} next={`/vocab/${word.slug}`} />
      </Suspense>
      {word.meaning_en && (
        <p className="text-xs text-muted-foreground">
          Tiếng Anh (JMdict): {word.meaning_en}. Dữ liệu từ điển JMdict © EDRDG, giấy phép CC BY-SA 4.0.
        </p>
      )}
    </article>
  );
}

export default function WordPage({ params }: PageProps<"/vocab/[slug]">) {
  return (
    <Container className="grid max-w-3xl gap-6">
      <Link href="/vocab" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Từ vựng
      </Link>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-muted" />}>
        <WordView params={params} />
      </Suspense>
    </Container>
  );
}
