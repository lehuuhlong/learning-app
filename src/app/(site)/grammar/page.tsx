import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LevelTabs } from "@/components/content/level-tabs";
import { Container, PageHeader } from "@/components/content/page-header";
import { Furigana } from "@/components/japanese/furigana";
import { listGrammar } from "@/lib/content/grammar";
import { getSessionUser } from "@/lib/dal/auth";
import { getGrammarProgress } from "@/lib/dal/lessons";
import { parseLevel } from "@/lib/levels";

export const metadata: Metadata = {
  title: "Ngữ pháp JLPT giải thích bằng tiếng Việt",
  description: "Các mẫu ngữ pháp JLPT N5 đến N1 giải thích dễ hiểu bằng tiếng Việt, kèm ví dụ có furigana và bài tập theo dạng đề thi.",
};

async function GrammarList({ searchParams }: { searchParams: PageProps<"/grammar">["searchParams"] }) {
  const sp = await searchParams;
  const level = parseLevel(sp.level) ?? "N5";
  const [items, session] = await Promise.all([listGrammar(level), getSessionUser()]);
  const progress = session ? await getGrammarProgress(session.id) : new Map();
  const doneCount = items.filter((g) => progress.get(g.id)?.completed).length;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <LevelTabs current={level} hrefFor={(l) => (l ? `/grammar?level=${l}` : "/grammar")} />
        {session && items.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Đã học {doneCount}/{items.length} mẫu
          </p>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Ngữ pháp {level} đang được biên soạn. Bạn quay lại sau nhé!
        </p>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2">
          {items.map((g, i) => {
            const done = progress.get(g.id)?.completed;
            return (
              <li key={g.id}>
                <Link
                  href={`/grammar/${g.slug}`}
                  className="flex h-full items-start gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  <span className="grid flex-1 gap-1">
                    <Furigana text={g.pattern} className="text-lg font-medium" />
                    <span className="text-sm text-muted-foreground">{g.meaning_vi}</span>
                  </span>
                  {done && <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Đã học" />}
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default function GrammarPage({ searchParams }: PageProps<"/grammar">) {
  return (
    <Container className="grid gap-8">
      <PageHeader
        title="Ngữ pháp"
        description="Mỗi mẫu có cách chia, giải thích bằng tiếng Việt, lưu ý dễ nhầm và bài tập theo dạng đề JLPT."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <GrammarList searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
