import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LevelTabs } from "@/components/content/level-tabs";
import { Container, PageHeader } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { listKanji } from "@/lib/content/queries";
import { parseLevel } from "@/lib/levels";

export const metadata: Metadata = {
  title: "Kanji JLPT có âm Hán Việt",
  description: "Danh sách kanji theo cấp độ JLPT với âm Hán Việt, nghĩa tiếng Việt, cách đọc On/Kun và thứ tự nét viết.",
};

async function KanjiGrid({ searchParams }: { searchParams: PageProps<"/kanji">["searchParams"] }) {
  const sp = await searchParams;
  const level = parseLevel(sp.level) ?? "N5";
  const items = await listKanji(level);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <LevelTabs current={level} hrefFor={(l) => (l ? `/kanji?level=${l}` : "/kanji")} />
        <Button asChild size="xl">
          <Link href={`/review?learn=kanji&level=${level}`}>Học kanji {level}</Link>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{items.length} chữ</p>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Kanji cấp {level} đang được biên soạn. Bạn quay lại sau nhé!
        </p>
      ) : (
        <ul className="grid grid-cols-4 gap-2 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
          {items.map((k) => (
            <li key={k.character}>
              <Link
                href={`/kanji/${encodeURIComponent(k.character)}`}
                className="grid aspect-square place-items-center content-center gap-1 rounded-xl border bg-card p-1.5 text-center outline-none transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-2"
              >
                <span lang="ja" className="jp text-3xl sm:text-4xl">{k.character}</span>
                <span className="line-clamp-1 text-xs font-semibold tracking-wide text-shu">{k.han_viet[0]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function KanjiPage({ searchParams }: PageProps<"/kanji">) {
  return (
    <Container className="grid gap-8">
      <PageHeader
        title="Kanji"
        description="Mỗi chữ có âm Hán Việt giúp người Việt đoán nghĩa nhanh, kèm mẹo nhớ và hoạt ảnh thứ tự nét."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <KanjiGrid searchParams={searchParams} />
      </Suspense>
      <p className="text-xs text-muted-foreground">
        Dữ liệu kanji từ KANJIDIC2 (EDRDG, CC BY-SA 4.0), phân cấp JLPT theo danh sách của Jonathan Waller (CC BY).
      </p>
    </Container>
  );
}
