"use client";

import { PartyPopper, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { celebrateBadges } from "@/components/badges/celebrate";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { ReviewCard } from "@/lib/dal/srs";
import { formatInterval } from "@/lib/dates";
import { submitReview } from "@/lib/srs/actions";
import { GRADES, previewIntervals, Rating, review, State, type Grade } from "@/lib/srs/fsrs";
import { cn } from "@/lib/utils";

import { CardBack, CardFront, promptFor } from "./review-card-face";

const GRADE_UI: Record<Grade, { label: string; key: string; className: string }> = {
  [Rating.Again]: { label: "Quên", key: "1", className: "bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive dark:hover:bg-destructive/20" },
  [Rating.Hard]: { label: "Khó", key: "2", className: "bg-warning/15 text-warning-ink hover:bg-warning/25 hover:text-warning-ink dark:hover:bg-warning/25" },
  [Rating.Good]: { label: "Nhớ", key: "3", className: "bg-success/15 text-success hover:bg-success/25 hover:text-success dark:hover:bg-success/25" },
  [Rating.Easy]: { label: "Dễ", key: "4", className: "bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary dark:hover:bg-primary/20" },
};

/** A card comes back in this session if it is due again within this window. */
const REQUEUE_WINDOW_MS = 20 * 60 * 1000;

export function ReviewSession({
  initialCards,
  speechRate = 1,
  learnMore,
}: {
  initialCards: ReviewCard[];
  speechRate?: number;
  /**
   * Replaces the "learn new words" link on the finished screen. The learn flow already sits on
   * /review?learn=…, where a link to that URL would leave this finished session on screen.
   */
  learnMore?: { label: string; onClick: () => void };
}) {
  const [queue, setQueue] = useState(initialCards);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [xp, setXp] = useState(0);
  const [, startTransition] = useTransition();
  // Set when each card is shown (see the effect below), used for the time-on-card stat.
  const shownAt = useRef(0);
  const uniqueTotal = useMemo(() => new Set(initialCards.map((c) => c.id)).size, [initialCards]);
  const [finishedIds, setFinishedIds] = useState<Set<number>>(new Set());

  const card = queue[0];
  const previews = useMemo(() => (card && flipped ? previewIntervals(card) : null), [card, flipped]);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [card?.id, queue.length]);

  const rate = useCallback(
    (grade: Grade) => {
      if (!card || !flipped) return;
      const durationMs = Math.min(Date.now() - shownAt.current, 600_000);
      const next = review(card, grade);
      const dueIn = new Date(next.card.due).getTime() - Date.now();

      setQueue((q) => {
        const rest = q.slice(1);
        return dueIn <= REQUEUE_WINDOW_MS ? [...rest, { ...card, ...next.card }] : rest;
      });
      if (dueIn > REQUEUE_WINDOW_MS) setFinishedIds((s) => new Set(s).add(card.id));
      setFlipped(false);
      setDone((d) => d + 1);
      if (grade >= Rating.Good) setCorrect((c) => c + 1);

      startTransition(async () => {
        const result = await submitReview({ cardId: card.id, rating: grade, durationMs });
        if (result.ok) {
          setXp((x) => x + result.xp);
          celebrateBadges(result.badges);
        } else toast.error(result.error);
      });
    },
    [card, flipped],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!flipped && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setFlipped(true);
        return;
      }
      if (flipped) {
        const grade = GRADES.find((g) => GRADE_UI[g].key === e.key);
        if (grade) {
          e.preventDefault();
          rate(grade);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, rate]);

  if (!card) {
    const accuracy = done ? Math.round((correct / done) * 100) : 0;
    return (
      <div className="grid justify-items-center gap-4 rounded-3xl border bg-card p-10 text-center" role="status">
        <PartyPopper className="size-12 text-shu" aria-hidden />
        <h2 className="text-2xl font-semibold">Hoàn thành phiên ôn tập!</h2>
        <p className="text-muted-foreground">
          {done} lượt ôn · nhớ {accuracy}% · <span className="font-semibold text-foreground">+{xp} XP</span>
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild size="xl">
            <Link href="/today">Về trang Hôm nay</Link>
          </Button>
          {learnMore ? (
            <Button size="xl" variant="outline" onClick={learnMore.onClick}>
              {learnMore.label}
            </Button>
          ) : (
            <Button asChild size="xl" variant="outline">
              <Link href="/review?learn=words">Học thêm từ mới</Link>
            </Button>
          )}
        </div>
      </div>
    );
  }

  const progress = uniqueTotal ? (finishedIds.size / uniqueTotal) * 100 : 0;
  const isNew = card.state === State.New;
  const isRelearning = card.state === State.Relearning || card.state === State.Learning;

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Progress value={progress} className="h-2 flex-1" aria-label="Tiến độ phiên ôn" />
        <span className="tabular-nums">
          {finishedIds.size}/{uniqueTotal}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-shu">
          <Sparkles className="size-4" aria-hidden />
          {xp} XP
        </span>
      </div>

      <section
        aria-live="polite"
        className="relative grid min-h-[22rem] place-items-center rounded-3xl border bg-card px-6 py-10 shadow-sm"
      >
        <span
          className={cn(
            "absolute top-4 left-4 rounded-full px-2 py-0.5 text-xs font-medium",
            isNew ? "bg-shu/10 text-shu" : isRelearning ? "bg-warning/15 text-warning-ink" : "bg-muted text-muted-foreground",
          )}
        >
          {isNew ? "Thẻ mới" : isRelearning ? "Đang học" : "Ôn tập"}
        </span>
        {flipped ? (
          <CardBack card={card} speechRate={speechRate} />
        ) : (
          <div className="grid justify-items-center gap-6 text-center">
            <CardFront card={card} />
            <p className="text-sm text-muted-foreground">{promptFor(card)}</p>
          </div>
        )}
      </section>

      {flipped ? (
        <div className="grid grid-cols-4 gap-2">
          {GRADES.map((g) => (
            <Button
              key={g}
              variant="ghost"
              onClick={() => rate(g)}
              className={cn("h-auto min-h-16 flex-col gap-0.5 rounded-xl py-3", GRADE_UI[g].className)}
            >
              <span className="text-base font-semibold">{GRADE_UI[g].label}</span>
              <span className="text-xs font-normal tabular-nums">{previews ? formatInterval(previews[g]) : ""}</span>
              <kbd className="mt-0.5 hidden rounded border border-current/25 px-1.5 font-sans text-xs leading-4 font-normal sm:block">
                {GRADE_UI[g].key}
              </kbd>
            </Button>
          ))}
        </div>
      ) : (
        <Button size="xl" className="w-full" onClick={() => setFlipped(true)}>
          <RotateCcw aria-hidden /> Lật thẻ <kbd className="ml-1 hidden text-xs opacity-70 sm:inline">Space</kbd>
        </Button>
      )}
    </div>
  );
}
