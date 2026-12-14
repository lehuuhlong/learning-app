import { CheckCircle2, Clock } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { LevelTabs } from "@/components/content/level-tabs";
import { Furigana } from "@/components/japanese/furigana";
import { FORMAT_LABELS, listPassages, type PassageKind } from "@/lib/content/passages";
import { getSessionUser } from "@/lib/dal/auth";
import { getPassageProgress } from "@/lib/dal/lessons";
import type { JlptLevel } from "@/lib/levels";

const NOUN: Record<PassageKind, string> = { reading: "bài đọc", listening: "bài nghe" };

/** Passages of one kind and level, grouped by JLPT task type, with the learner's progress. */
export async function PassageList({ kind, level }: { kind: PassageKind; level: JlptLevel }) {
  const [items, session] = await Promise.all([listPassages(kind, level), getSessionUser()]);
  const progress = session ? await getPassageProgress(session.id) : new Map<number, { completed: boolean }>();
  const doneCount = items.filter((p) => progress.get(p.id)?.completed).length;
  const base = `/${kind}`;

  // Known formats first, in exam order; anything else after.
  const order = Object.keys(FORMAT_LABELS[kind]);
  const groups = [...new Set(items.map((p) => p.format))].sort(
    (a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99),
  );

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <LevelTabs current={level} hrefFor={(l) => (l ? `${base}?level=${l}` : base) as Route} />
        {session && items.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Đã làm {doneCount}/{items.length} {NOUN[kind]}
          </p>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Các {NOUN[kind]} {level} đang được biên soạn. Bạn quay lại sau nhé!
        </p>
      ) : (
        groups.map((format) => (
          <section key={format} className="grid gap-3" aria-labelledby={`group-${format}`}>
            <h2 id={`group-${format}`} className="text-lg font-semibold">
              {FORMAT_LABELS[kind][format] ?? format}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {items
                .filter((p) => p.format === format)
                .map((p) => {
                  const done = progress.get(p.id)?.completed;
                  return (
                    <li key={p.id}>
                      <Link
                        href={`${base}/${p.slug}` as Route}
                        className="flex h-full items-start gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
                      >
                        <span className="grid flex-1 gap-1">
                          <Furigana text={p.title} className="text-lg font-medium" />
                          <span className="flex items-center gap-3 text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3.5" aria-hidden /> {p.estimated_minutes} phút
                            </span>
                            <span>{p.questionCount} câu hỏi</span>
                          </span>
                        </span>
                        {done && <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Đã làm" />}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
