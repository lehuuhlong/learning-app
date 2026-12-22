"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { ReviewCard } from "@/lib/dal/srs";
import { LEVELS, type JlptLevel } from "@/lib/levels";
import { startNewCards } from "@/lib/srs/actions";
import { cn } from "@/lib/utils";

import { ReviewSession } from "./review-session";

/**
 * Cards a session will really contain: the server caps the request at what is left of today's
 * new-card limit, so the button must not promise more.
 */

const pill =
  "inline-flex h-10 items-center rounded-full border bg-card px-4 text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50";

export function sessionSize(chosen: number, remaining: number): number {
  return Math.max(0, Math.min(chosen, remaining));
}

export function LearnNew({
  type,
  initialLevel,
  remaining,
  speechRate,
}: {
  type: "word" | "kanji";
  initialLevel: JlptLevel;
  remaining: number;
  speechRate: number;
}) {
  const [level, setLevel] = useState<JlptLevel>(initialLevel);
  const [count, setCount] = useState(Math.min(10, Math.max(remaining, 1)));
  const [cards, setCards] = useState<ReviewCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const noun = type === "word" ? "từ" : "chữ kanji";
  // `count` is chosen once, but `remaining` drops after each session (router.refresh above).
  const size = sessionSize(count, remaining);

  if (cards) {
    return (
      <ReviewSession
        initialCards={cards}
        speechRate={speechRate}
        learnMore={{
          label: `Học thêm ${noun} mới`,
          onClick: () => {
            setCards(null);
            // `remaining` comes from the server and has just gone down by this session's cards.
            router.refresh();
          },
        }}
      />
    );
  }

  return (
    <div className="grid gap-6 rounded-3xl border bg-card p-6 sm:p-8">
      <div className="grid gap-2">
        <h2 className="text-xl font-semibold">Học {noun} mới</h2>
        <p className="text-sm text-muted-foreground">
          Hôm nay bạn còn có thể học <strong className="text-foreground">{remaining}</strong> {noun} mới (giới hạn
          chỉnh trong Cài đặt). Thẻ mới sẽ được nhắc lại theo lịch ôn tập.
        </p>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Cấp độ</legend>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              className={cn(
                pill,
                level === l && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Số lượng</legend>
        <div className="flex flex-wrap gap-2">
          {[5, 10, 15, 20].map((n) => (
            <button
              key={n}
              type="button"
              disabled={n > remaining && n !== 5}
              onClick={() => setCount(n)}
              aria-pressed={count === n}
              className={cn(
                pill,
                "min-w-12 justify-center disabled:pointer-events-none disabled:opacity-40",
                count === n && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        size="xl"
        disabled={pending || size <= 0}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await startNewCards(type, level, size);
            if (result.ok) setCards(result.cards);
            else setError(result.error);
          })
        }
      >
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {size > 0 ? `Bắt đầu học ${size} ${noun}` : `Hôm nay bạn đã học đủ ${noun} mới`}
      </Button>
    </div>
  );
}
