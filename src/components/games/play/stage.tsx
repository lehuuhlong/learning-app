"use client";

import { Check, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { WordRuby } from "@/components/japanese/furigana";
import { SpeakButton } from "@/components/japanese/speak-button";
import { hasJapaneseVoices, speakJapanese } from "@/components/japanese/speech";
import type { GameWord } from "@/lib/games/round";
import { cn } from "@/lib/utils";

import { playEffect, type Effect } from "./sound";

export type StageProps = {
  /** Called once per word, in the order answered. */
  onAnswer: (word: GameWord, ok: boolean) => void;
  onFinish: () => void;
  sound: boolean;
  /** No time limit, and the fish keep still. */
  relaxed: boolean;
  speechRate: number;
};

export type Status = "asking" | "right" | "wrong";

const RIGHT_PAUSE = 1000;

/**
 * Walks through a round one question at a time. A right answer moves on by itself; after a wrong
 * one the player reads the answer and goes on when ready.
 */
export function useQuestions<Q extends { word: GameWord }>(
  questions: readonly Q[],
  { onAnswer, onFinish, sound, speechRate }: Pick<StageProps, "onAnswer" | "onFinish" | "sound" | "speechRate">,
  effect: Effect = "right",
) {
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<Status>("asking");
  const question = questions[index]!;

  function next() {
    if (index + 1 >= questions.length) {
      onFinish();
      return;
    }
    setIndex(index + 1);
    setStatus("asking");
  }

  function settle(ok: boolean) {
    if (status !== "asking") return;
    setStatus(ok ? "right" : "wrong");
    onAnswer(question.word, ok);
    if (sound) {
      playEffect(ok ? effect : "wrong");
      if (hasJapaneseVoices()) speakJapanese(question.word.reading, { rate: speechRate });
    }
  }

  const advance = useEffectEvent(next);
  useEffect(() => {
    if (status !== "right") return;
    const timer = setTimeout(() => advance(), RIGHT_PAUSE);
    return () => clearTimeout(timer);
  }, [status, index]);

  return { index, question, status, settle, next };
}

/** Runs a handler for single key presses, unless the player is typing or using a modifier. */
export function useKeys(handler: (key: string) => void) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [role=dialog]")) return;
    handler(e.key.toLowerCase());
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}

function subscribeVoices(onChange: () => void) {
  if (!("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", onChange);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", onChange);
}

/** Whether the browser can read Japanese aloud; updates once it has loaded its voices. */
export function useJapaneseVoice(): boolean {
  return useSyncExternalStore(subscribeVoices, hasJapaneseVoices, () => false);
}

/** The question, on a paper sign. Takes focus with each new question, so a screen reader reads it. */
export function Prompt({ index, label, children }: { index: number; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (index > 0) ref.current?.focus({ preventScroll: true });
  }, [index]);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-label={label}
      className="grid min-h-24 place-content-center justify-items-center gap-1 rounded-md border-4 border-wood bg-paper px-4 py-3 text-center text-ink outline-none"
    >
      {children}
    </div>
  );
}

/** What happened, and the full answer. Keeps its height so the board does not jump. */
export function Verdict({
  status,
  word,
  hint,
  onNext,
}: {
  status: Status;
  word: GameWord;
  hint: string;
  onNext: () => void;
}) {
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (status === "wrong") nextRef.current?.focus({ preventScroll: true });
  }, [status]);
  return (
    <div
      className={cn(
        "min-h-28 sm:min-h-20",
        // Stays above the tab bar on a phone, where the board can be taller than the screen.
        status !== "asking" && "sticky bottom-20 z-10 rounded-md bg-night-deep p-3 lg:bottom-4",
      )}
    >
      <div aria-live="polite">
        {status === "asking" ? (
          <p className="text-center text-sm text-paper/80">{hint}</p>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-paper">
            <p
              className={cn(
                "inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-sm font-semibold",
                status === "right" ? "bg-glow text-ink" : "bg-paper text-[#a3231a]",
              )}
            >
              {status === "right" ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
              {status === "right" ? "Đúng rồi" : "Chưa đúng"}
            </p>
            <p className="flex flex-wrap items-baseline justify-center gap-x-3">
              <WordRuby headword={word.headword} reading={word.reading} className="text-2xl font-medium [&_rt]:text-paper/80" />
              <span>{word.meaning}</span>
              {word.hanViet && <span className="text-sm text-glow">{word.hanViet}</span>}
            </p>
          </div>
        )}
      </div>
      {status === "wrong" && (
        <div className="mt-3 flex items-center justify-center gap-2">
          <SpeakButton text={word.reading} size="icon-lg" className="text-paper hover:bg-paper/15 hover:text-paper" />
          <button
            ref={nextRef}
            type="button"
            onClick={onNext}
            className="h-11 rounded-md bg-glow px-6 font-semibold text-ink outline-none hover:bg-[#ffd27a] focus-visible:ring-4 focus-visible:ring-paper"
          >
            Tiếp tục
          </button>
        </div>
      )}
    </div>
  );
}
