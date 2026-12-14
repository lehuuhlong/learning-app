"use client";

import { ArrowRight, X } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Fragment, useEffect, useId, useState } from "react";

import { WordRuby } from "@/components/japanese/furigana";
import { SpeakButton } from "@/components/japanese/speak-button";
import { Button } from "@/components/ui/button";
import type { GlossEntry, PassageToken, ReadingParagraph } from "@/lib/content/passages";
import { cn } from "@/lib/utils";

function TokenText({ token }: { token: PassageToken }) {
  if (!token.p || token.p.length === 0) return <>{token.s}</>;
  return (
    <>
      {token.p.map((part, i) =>
        part.r ? (
          <ruby key={i}>
            {part.t}
            <rt>{part.r}</rt>
          </ruby>
        ) : (
          <Fragment key={i}>{part.t}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * A reading passage with furigana. Words found in the dictionary are underlined; tapping one
 * opens a small card with its reading, meaning and Hán Việt, without leaving the text.
 */
export function ReadingText({
  id,
  paragraphs,
  glossary,
  speechRate = 1,
}: {
  id?: string;
  paragraphs: ReadingParagraph[];
  glossary: Record<string, GlossEntry>;
  speechRate?: number;
}) {
  const [selected, setSelected] = useState<{ key: string; entry: GlossEntry } | null>(null);
  const cardId = useId();

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const hasGloss = Object.keys(glossary).length > 0;

  return (
    <div className="grid gap-3">
      {hasGloss && <p className="text-sm text-muted-foreground">Chạm vào từ có gạch chân chấm để xem nghĩa.</p>}
      <div id={id} lang="ja" className="jp grid gap-4 rounded-2xl border bg-card p-5 text-lg leading-[2.4] sm:p-6">
        {paragraphs.map((para, pi) => (
          <p key={pi} className="indent-[1em]">
            {para.tokens.length === 0
              ? para.text
              : para.tokens.map((token, ti) => {
                  const entry = token.w ? glossary[token.w] : undefined;
                  if (!entry) return <TokenText key={ti} token={token} />;
                  const key = `${pi}-${ti}`;
                  const active = selected?.key === key;
                  return (
                    <button
                      key={ti}
                      type="button"
                      onClick={() => setSelected(active ? null : { key, entry })}
                      aria-expanded={active}
                      aria-controls={cardId}
                      className={cn(
                        "rounded-sm indent-0 underline decoration-muted-foreground/50 decoration-dotted decoration-1 underline-offset-[6px]",
                        "hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring",
                        active && "bg-primary/15 decoration-primary",
                      )}
                    >
                      <TokenText token={token} />
                    </button>
                  );
                })}
          </p>
        ))}
      </div>

      {hasGloss && (
      <div
        id={cardId}
        aria-live="polite"
        className="fixed inset-x-3 bottom-20 z-40 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-96"
      >
        {selected && (
          <div className="grid gap-2 rounded-2xl border bg-popover p-4 text-popover-foreground shadow-lg">
            <div className="flex items-start gap-2">
              <WordRuby headword={selected.entry.headword} reading={selected.entry.reading} className="text-2xl" />
              <SpeakButton text={selected.entry.reading} rate={speechRate} size="icon-sm" className="mt-1" />
              <Button
                variant="ghost"
                size="icon-sm"
                className="ml-auto"
                onClick={() => setSelected(null)}
                aria-label="Đóng"
              >
                <X aria-hidden />
              </Button>
            </div>
            {selected.entry.han_viet && (
              <p className="text-xs tracking-wide text-muted-foreground uppercase">{selected.entry.han_viet}</p>
            )}
            <p>{selected.entry.meaning_vi ?? "Chưa có nghĩa tiếng Việt."}</p>
            <Link
              href={`/vocab/${selected.entry.slug}` as Route}
              className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
            >
              Xem chi tiết từ <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
