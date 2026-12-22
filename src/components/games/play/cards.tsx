"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { WordRuby } from "@/components/japanese/furigana";
import { hasJapaneseVoices, speakJapanese } from "@/components/japanese/speech";
import { isPair, type Card } from "@/lib/games/questions";
import { shortMeaning } from "@/lib/games/round";
import { cn } from "@/lib/utils";

import { playEffect } from "./sound";
import type { StageProps } from "./stage";

const text = (c: Card) => (c.side === "ja" ? `${c.word.headword}, đọc là ${c.word.reading}` : shortMeaning(c.word.meaning));

export function Cards({ deck, onAnswer, onFinish, sound, speechRate }: StageProps & { deck: Card[] }) {
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  const [missed, setMissed] = useState<number[]>([]);
  const [turns, setTurns] = useState(0);
  const [said, setSaid] = useState("");
  const pairs = deck.length / 2;

  function flip(card: Card) {
    if (open.includes(card.key) || matched.includes(card.key)) return;
    if (sound) playEffect("tap");
    if (card.side === "ja" && sound && hasJapaneseVoices()) speakJapanese(card.word.reading, { rate: speechRate });
    setSeen([...seen, card.key]);
    // With a mismatched pair still showing, the next card closes it: no need to wait.
    if (open.length !== 1) {
      setOpen([card.key]);
      setSaid(text(card));
      return;
    }
    const first = deck.find((c) => c.key === open[0])!;
    setTurns(turns + 1);
    const pair = isPair(first, card);
    setSaid(`${text(card)}. ${pair ? "Khớp cặp." : "Không khớp."}`);
    setOpen(pair ? [] : [first.key, card.key]);
    if (pair) {
      const { word } = first.side === "ja" ? first : card;
      setMatched([...matched, first.key, card.key]);
      onAnswer(word, !missed.includes(word.id));
      if (sound) playEffect("right");
    } else if (deck.some((c) => isPair(first, c) && seen.includes(c.key) && !matched.includes(c.key))) {
      // The other half had been turned over before: this one was forgotten, not unlucky.
      if (!missed.includes(first.word.id)) setMissed([...missed, first.word.id]);
    }
  }

  const finish = useEffectEvent(onFinish);
  useEffect(() => {
    if (open.length < 2) return;
    const timer = setTimeout(() => setOpen([]), 1400);
    return () => clearTimeout(timer);
  }, [open]);
  const done = matched.length === deck.length;
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => finish(), 1100);
    return () => clearTimeout(timer);
  }, [done]);

  return (
    <div className="grid gap-4">
      <p className="text-center text-sm text-paper/90">
        Đã ghép {matched.length / 2}/{pairs} cặp trong {turns} lượt lật.
      </p>
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {deck.map((card, i) => {
          const isMatched = matched.includes(card.key);
          const up = isMatched || open.includes(card.key);
          return (
            <li key={card.key} className="perspective-midrange">
              <button
                type="button"
                onClick={() => flip(card)}
                aria-disabled={up}
                className="relative block h-28 w-full rounded-md outline-none focus-visible:ring-4 focus-visible:ring-glow sm:h-32"
              >
                <span className="sr-only">{up ? `Lá ${i + 1}: ` : `Lá ${i + 1}, đang úp`}</span>
                <span
                  className={cn(
                    "absolute inset-0 transition-transform duration-300 transform-3d motion-reduce:transition-none",
                    up && "rotate-y-180",
                  )}
                >
                  <span className="absolute inset-0 grid place-items-center rounded-md border-4 border-paper bg-[#5b3a94] text-3xl text-[#d9c6f5] backface-hidden">
                    <span lang="ja" className="jp font-bold before:content-['祭']" />
                  </span>
                  <span
                    className={cn(
                      "absolute inset-0 grid rotate-y-180 place-items-center rounded-md border-4 bg-paper p-1.5 text-center text-ink backface-hidden",
                      isMatched ? "border-glow" : "border-wood",
                    )}
                  >
                    {/* Face-down cards stay blank, for a screen reader and for a peek at the page source. */}
                    {!up ? null : card.side === "ja" ? (
                      <WordRuby
                        headword={card.word.headword}
                        reading={card.word.reading}
                        className={cn("font-semibold [&_rt]:text-ink", card.word.headword.length > 4 ? "text-base sm:text-lg" : "text-2xl")}
                      />
                    ) : (
                      <span className="text-sm leading-snug font-semibold text-balance sm:text-base">{shortMeaning(card.word.meaning)}</span>
                    )}
                  </span>
                </span>
                {isMatched && <span className="sr-only">, đã ghép</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}
