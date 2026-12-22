"use client";

import { Star } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { WordRuby } from "@/components/japanese/furigana";
import { SpeakButton } from "@/components/japanese/speak-button";
import { reviewMissedWords, type FinishResult } from "@/lib/games/actions";
import { starsFor } from "@/lib/games/catalog";
import { bestCombo, type GameWord } from "@/lib/games/round";
import { cn } from "@/lib/utils";

export type Answer = { word: GameWord; ok: boolean };

const HEADLINE = ["Chơi thêm ván nữa nhé", "Được một sao", "Được hai sao", "Trọn ba sao!"] as const;

export const lanternButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-base font-semibold outline-none focus-visible:ring-4 focus-visible:ring-paper disabled:opacity-60";

function SaveMissed({ words }: { words: GameWord[] }) {
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  return (
    <button
      type="button"
      disabled={pending || saved}
      onClick={() =>
        start(async () => {
          const result = await reviewMissedWords(words.map((w) => w.id));
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          setSaved(true);
          toast.success(result.added > 0 ? `Đã thêm ${result.added} từ vào bộ thẻ ôn tập.` : "Các từ này đã có trong bộ thẻ của bạn.");
        })
      }
      className={cn(lanternButton, "h-11 border-2 border-wood bg-white text-ink hover:bg-paper")}
    >
      {saved ? "Đã thêm vào ôn tập" : "Thêm từ sai vào ôn tập"}
    </button>
  );
}

export function Results({
  answers,
  saved,
  saving,
  onAgain,
  onRetrySave,
  streetHref,
  loginHref,
}: {
  answers: Answer[];
  saved: FinishResult | null;
  saving: boolean;
  onAgain: () => void;
  onRetrySave: () => void;
  streetHref: Route;
  loginHref: Route;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const correct = answers.filter((a) => a.ok).length;
  const stars = starsFor(correct, answers.length);
  const missed = answers.filter((a) => !a.ok).map((a) => a.word);
  const combo = bestCombo(answers);
  const signedIn = saved?.ok && saved.signedIn;

  return (
    <div className="grid gap-6">
      <div className="grid justify-items-center gap-3 text-center text-paper">
        <div className="flex items-end gap-2" role="img" aria-label={`${stars} trên 3 sao`}>
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              aria-hidden
              strokeWidth={1.5}
              className={cn("game-motion", n === 2 ? "size-20" : "size-14", n <= stars ? "fill-glow text-glow" : "text-paper/35")}
              style={n <= stars ? { animation: `star-in 0.45s ${n * 0.15}s cubic-bezier(0.3, 1.5, 0.6, 1) backwards` } : undefined}
            />
          ))}
        </div>
        <h2 ref={heading} tabIndex={-1} className="text-3xl outline-none" style={{ fontFamily: "var(--font-festival)" }}>
          {HEADLINE[stars]}
        </h2>
        <p>
          Đúng {correct}/{answers.length} từ{combo >= 3 ? `, có lúc đúng liền ${combo} từ` : ""}.
        </p>
        <div aria-live="polite" className="min-h-6">
          {saving && <p className="text-sm text-paper/80">Đang lưu kết quả…</p>}
          {!saving && saved && !saved.ok && (
            <p className="flex flex-wrap items-center justify-center gap-2 text-sm">
              {saved.error}
              <button type="button" onClick={onRetrySave} className="font-semibold text-glow underline underline-offset-4">
                Lưu lại
              </button>
            </p>
          )}
          {!saving && saved?.ok && saved.signedIn && (
            <p className="font-semibold text-glow">
              {saved.xp > 0
                ? `+${saved.xp} XP`
                : saved.capped
                  ? "Hôm nay bạn đã nhận đủ XP từ trò chơi. Sao vẫn được tính."
                  : "Đã lưu kết quả."}
            </p>
          )}
          {!saving && saved?.ok && !saved.signedIn && (
            <p className="text-sm">
              <Link href={loginHref} className="font-semibold text-glow underline underline-offset-4">
                Đăng nhập
              </Link>{" "}
              để giữ sao, nhận XP và lưu từ sai vào bộ thẻ ôn tập.
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onAgain} className={cn(lanternButton, "bg-glow text-ink hover:bg-[#ffd27a]")}>
            Chơi ván nữa
          </button>
          <Link href={streetHref} className={cn(lanternButton, "border-2 border-paper/70 text-paper hover:bg-paper/10")}>
            Sang gian hàng khác
          </Link>
        </div>
      </div>

      <section aria-label="Các từ trong ván" className="grid gap-3 rounded-md border-6 border-wood bg-paper p-4 text-ink">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">{missed.length > 0 ? `${missed.length} từ cần xem lại` : "Bạn đã nhớ hết các từ này"}</h3>
          {signedIn && missed.length > 0 && <SaveMissed words={missed} />}
        </div>
        {missed.length > 0 && <p className="text-sm">Bấm “Chơi ván nữa” để gặp lại các từ này.</p>}
        <ul className="divide-y divide-ink/15">
          {[...answers].sort((a, b) => Number(a.ok) - Number(b.ok)).map(({ word, ok }) => (
            <li key={word.id} className="flex items-center gap-3 py-2">
              <span className={cn("w-12 shrink-0 text-xs font-semibold", ok ? "text-[#24633f]" : "text-[#a3231a]")}>{ok ? "Nhớ" : "Quên"}</span>
              <Link href={`/vocab/${word.slug}`} className="grid min-w-0 flex-1 gap-0.5 hover:underline sm:grid-cols-[12rem_1fr] sm:items-center">
                <WordRuby headword={word.headword} reading={word.reading} className="text-lg font-medium [&_rt]:text-ink/80" />
                <span className="text-sm">
                  {word.meaning}
                  {word.hanViet && <span className="ml-2 text-xs font-medium text-[#a3231a]">{word.hanViet}</span>}
                </span>
              </Link>
              <SpeakButton text={word.reading} className="text-ink hover:bg-ink/10 hover:text-ink" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
