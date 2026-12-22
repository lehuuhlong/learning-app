import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AskAiSkeleton, AskAiSlot } from "@/components/ai/ask-ai-slot";
import { LevelBadge } from "@/components/content/level-badge";
import { Container } from "@/components/content/page-header";
import { ReportButton } from "@/components/content/report-button";
import { ReviewSlot } from "@/components/content/review-slot";
import { WordRuby } from "@/components/japanese/furigana";
import { SpeakButton } from "@/components/japanese/speak-button";
import { StrokeOrder } from "@/components/japanese/stroke-order";
import { getKanji } from "@/lib/content/queries";
import { pageOpenGraph } from "@/lib/seo";

function decode(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({ params }: PageProps<"/kanji/[character]">): Promise<Metadata> {
  const character = decode((await params).character);
  const k = await getKanji(character);
  if (!k) return { title: "Không tìm thấy kanji" };
  const title = `Kanji ${k.character} (${k.han_viet.join(", ")}): ${k.meaning_vi}`;
  const description = `Chữ ${k.character} âm Hán Việt ${k.han_viet.join(", ")}, nghĩa ${k.meaning_vi}. Âm On: ${k.onyomi.join("、")}. Âm Kun: ${k.kunyomi.join("、")}. Thứ tự nét và từ vựng liên quan.`;
  const path = `/kanji/${encodeURIComponent(k.character)}`;
  return { title, description, alternates: { canonical: path }, openGraph: pageOpenGraph(title, description, path) };
}

function Readings({ label, values }: { label: ReactNode; values: string[] }) {
  if (values.length === 0) return null;
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd lang="ja" className="jp flex flex-wrap content-start items-start gap-2 text-lg">
        {values.map((v) => (
          <span key={v} className="rounded-md bg-muted px-2 py-0.5">
            {v}
          </span>
        ))}
      </dd>
    </div>
  );
}

async function KanjiView({ params }: { params: PageProps<"/kanji/[character]">["params"] }) {
  const character = decode((await params).character);
  if ([...character].length !== 1) notFound();
  const k = await getKanji(character);
  if (!k) notFound();

  return (
    <article className="grid gap-8">
      <header className="grid gap-6 rounded-3xl border bg-card p-6 sm:grid-cols-[auto_1fr] sm:p-8">
        <StrokeOrder strokes={k.strokes} character={k.character} />
        <div className="grid content-start gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <LevelBadge level={k.jlpt_level} />
              {k.grade && <span>{k.grade <= 6 ? `Lớp ${k.grade}` : "Trung học"}</span>}
              {k.stroke_count && <span>· {k.stroke_count} nét</span>}
            </div>
            <ReportButton itemType="kanji" itemKey={k.character} label={k.character} />
          </div>
          <div className="flex items-end gap-3">
            <h1 lang="ja" className="jp text-7xl leading-none">
              {k.character}
            </h1>
            <SpeakButton text={k.kunyomi[0]?.replace(/[.-]/g, "") || k.onyomi[0] || k.character} size="icon-lg" />
          </div>
          <p className="text-lg font-semibold tracking-wide text-shu">{k.han_viet.join(" · ")}</p>
          <p className="text-xl">{k.meaning_vi}</p>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Readings label={<>Âm On (<span lang="ja">音読み</span>)</>} values={k.onyomi} />
            <Readings label={<>Âm Kun (<span lang="ja">訓読み</span>)</>} values={k.kunyomi} />
          </dl>
          {k.mnemonic_vi && (
            <p className="rounded-xl border border-shu/30 bg-shu/5 p-3 text-sm">
              <span className="font-semibold">Mẹo nhớ: </span>
              {k.mnemonic_vi}
            </p>
          )}
          <Suspense fallback={<div className="h-11 w-56 animate-pulse rounded-lg bg-muted" />}>
            <ReviewSlot item={{ type: "kanji", id: k.character }} next={`/kanji/${encodeURIComponent(k.character)}`} />
          </Suspense>
        </div>
      </header>

      {k.words.length > 0 && (
        <section aria-labelledby="words" className="grid gap-3">
          <h2 id="words" className="text-lg font-semibold">
            Từ vựng có chữ {k.character}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {k.words.map((w) => (
              <li key={w.id}>
                <Link href={`/vocab/${w.slug}`} className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 hover:border-primary/40">
                  <span className="grid">
                    <WordRuby headword={w.headword} reading={w.reading} className="text-xl" />
                    <span className="text-sm text-muted-foreground">{w.meaning_vi}</span>
                  </span>
                  <LevelBadge level={w.jlpt_level} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Suspense fallback={<AskAiSkeleton />}>
        <AskAiSlot
          context={{ type: "kanji", key: k.character }}
          itemLabel={k.character}
          next={`/kanji/${encodeURIComponent(k.character)}`}
        />
      </Suspense>
      <p className="text-xs text-muted-foreground">
        Tiếng Anh (KANJIDIC2): {k.meaning_en.join(", ")}. Nét viết từ KanjiVG © Ulrich Apel, CC BY-SA 3.0.
      </p>
    </article>
  );
}

export default function KanjiDetailPage({ params }: PageProps<"/kanji/[character]">) {
  return (
    <Container className="grid max-w-4xl gap-6">
      <Link href="/kanji" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Kanji
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-muted" />}>
        <KanjiView params={params} />
      </Suspense>
    </Container>
  );
}
