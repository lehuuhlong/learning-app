import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LevelBadge } from "@/components/content/level-badge";
import { LevelTabs } from "@/components/content/level-tabs";
import { Container, PageHeader } from "@/components/content/page-header";
import { WordRuby } from "@/components/japanese/furigana";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { topicLabel } from "@/lib/content/labels";
import { listTopics, listWords, WORDS_PAGE_SIZE } from "@/lib/content/queries";
import { parseLevel, type JlptLevel } from "@/lib/levels";
import { firstParam, parsePositiveInt } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Từ vựng tiếng Nhật N5–N1",
  description:
    "Tra từ vựng tiếng Nhật theo cấp độ JLPT với nghĩa tiếng Việt, âm Hán Việt, phát âm và câu ví dụ.",
};

type Filters = { level?: JlptLevel; q?: string; topic?: string; page?: number };

function hrefWith(base: Filters, patch: Partial<Filters>): Route {
  const next = { ...base, ...patch };
  const sp = new URLSearchParams();
  if (next.level) sp.set("level", next.level);
  if (next.q) sp.set("q", next.q);
  if (next.topic) sp.set("topic", next.topic);
  if (next.page && next.page > 1) sp.set("page", String(next.page));
  const qs = sp.toString();
  return (qs ? `/vocab?${qs}` : "/vocab") as Route;
}

async function Results({ searchParams }: { searchParams: PageProps<"/vocab">["searchParams"] }) {
  const sp = await searchParams;
  const filters: Filters = {
    level: parseLevel(sp.level),
    q: firstParam(sp.q)?.slice(0, 50),
    topic: firstParam(sp.topic)?.slice(0, 30),
    page: parsePositiveInt(sp.page, 1),
  };
  const [{ items, total }, topics] = await Promise.all([listWords(filters), listTopics(filters.level)]);
  const pages = Math.max(1, Math.ceil(total / WORDS_PAGE_SIZE));

  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        <LevelTabs current={filters.level} includeAll hrefFor={(level) => hrefWith({ ...filters, page: 1, topic: undefined }, { level })} />
        <form action="/vocab" className="flex gap-2" role="search">
          {filters.level && <input type="hidden" name="level" value={filters.level} />}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              name="q"
              type="search"
              defaultValue={filters.q}
              placeholder="Tìm theo tiếng Nhật, romaji, nghĩa hoặc Hán Việt…"
              aria-label="Tìm từ vựng"
              className="pl-9"
            />
          </div>
          <Button type="submit" size="xl" variant="secondary">
            Tìm
          </Button>
        </form>
        {topics.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Chủ đề">
            {topics.map((t) => {
              const active = filters.topic === t;
              return (
                <Link
                  key={t}
                  href={hrefWith(filters, { topic: active ? undefined : t, page: 1 })}
                  aria-current={active ? "true" : undefined}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors hover:bg-accent ${active ? "border-shu bg-shu/10 text-shu" : "text-muted-foreground"}`}
                >
                  {topicLabel(t)}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total.toLocaleString("vi-VN")} từ
        {filters.q ? ` khớp với “${filters.q}”` : ""}
      </p>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Không tìm thấy từ nào. Thử từ khóa khác nhé.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((w) => (
            <li key={w.id}>
              <Link
                href={`/vocab/${w.slug}`}
                className="flex h-full items-start justify-between gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
              >
                <div className="grid min-w-0 gap-1">
                  <WordRuby headword={w.headword} reading={w.reading} className="text-xl font-medium" />
                  <p className="truncate text-sm">{w.meaning_vi}</p>
                  {w.han_viet && <p className="text-xs font-medium tracking-wide text-shu">{w.han_viet}</p>}
                </div>
                <LevelBadge level={w.jlpt_level} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-center gap-2">
          {(filters.page ?? 1) > 1 && (
            <Button asChild variant="outline" size="lg">
              <Link href={hrefWith(filters, { page: (filters.page ?? 1) - 1 })}>
                <ChevronLeft aria-hidden /> Trước
              </Link>
            </Button>
          )}
          <span className="px-2 text-sm text-muted-foreground">
            Trang {filters.page} / {pages}
          </span>
          {(filters.page ?? 1) < pages && (
            <Button asChild variant="outline" size="lg">
              <Link href={hrefWith(filters, { page: (filters.page ?? 1) + 1 })}>
                Sau <ChevronRight aria-hidden />
              </Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

export default function VocabPage({ searchParams }: PageProps<"/vocab">) {
  return (
    <Container className="grid gap-8">
      <PageHeader
        title="Từ vựng"
        description="Nghĩa tiếng Việt, âm Hán Việt, phát âm và câu ví dụ cho từng từ. Bấm vào một từ để xem chi tiết và thêm vào thẻ ôn tập."
        actions={
          <Button asChild size="xl">
            <Link href="/review?learn=words">Học từ mới</Link>
          </Button>
        }
      />
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
