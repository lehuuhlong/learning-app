"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { WordRuby } from "@/components/japanese/furigana";
import type { TaikoQuestion } from "@/lib/games/questions";
import { shortMeaning } from "@/lib/games/round";
import { cn } from "@/lib/utils";

import { Drum } from "../art";
import { Prompt, useKeys, useQuestions, Verdict, type StageProps } from "./stage";

const BEAT = 7000;

export function Taiko({ questions, ...props }: StageProps & { questions: TaikoQuestion[] }) {
  const { index, question, status, settle, next } = useQuestions(questions, props, "drum");
  const [late, setLate] = useState(false);
  const { relaxed } = props;

  function hit(saysTrue: boolean) {
    if (status !== "asking") return;
    setLate(false);
    settle(saysTrue === question.truth);
  }
  useKeys((key) => {
    if (key === "f") hit(true);
    if (key === "j") hit(false);
  });

  const timeUp = useEffectEvent(() => {
    setLate(true);
    settle(false);
  });
  useEffect(() => {
    if (status !== "asking" || relaxed) return;
    const timer = setTimeout(() => timeUp(), BEAT);
    return () => clearTimeout(timer);
  }, [index, status, relaxed]);

  const meaning = shortMeaning(question.shown.meaning);
  const side = "h-16 rounded-md text-lg font-bold outline-none focus-visible:ring-4 focus-visible:ring-paper aria-disabled:opacity-50";
  return (
    <div className="grid gap-4">
      <Prompt index={index} label={`Câu ${index + 1}: ${question.word.headword} có nghĩa là ${meaning}, đúng hay sai?`}>
        <WordRuby
          headword={question.word.headword}
          reading={question.word.reading}
          className="text-4xl font-semibold [&_rt]:text-ink"
        />
        <span className="text-xl font-semibold text-balance">{meaning}</span>
      </Prompt>

      <div className="h-2 overflow-hidden rounded-full bg-paper/20" aria-hidden>
        {!relaxed && status === "asking" && (
          <div
            key={index}
            className="h-full origin-left bg-glow"
            style={{ animation: `beat-bar ${BEAT}ms linear forwards` }}
          />
        )}
      </div>

      <div
        key={status === "asking" ? "still" : `hit-${index}`}
        className="game-motion mx-auto"
        style={{ animation: status === "right" ? "game-pop 0.25s" : status === "wrong" ? "game-shake 0.4s" : undefined }}
      >
        <Drum className="h-40 w-56 sm:h-48 sm:w-64" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => hit(true)} aria-disabled={status !== "asking"} className={cn(side, "bg-glow text-ink hover:bg-[#ffd27a]")}>
          Đúng <kbd className="ml-1 hidden text-sm font-medium sm:inline">F</kbd>
        </button>
        <button type="button" onClick={() => hit(false)} aria-disabled={status !== "asking"} className={cn(side, "bg-lantern text-white hover:bg-[#c02f19]")}>
          Sai <kbd className="ml-1 hidden text-sm font-medium sm:inline">J</kbd>
        </button>
      </div>

      <Verdict
        status={status}
        word={question.word}
        hint={relaxed ? "Từ và nghĩa có khớp nhau không?" : "Từ và nghĩa có khớp nhau không? Gõ trước khi hết nhịp."}
        onNext={next}
      />
      {late && status === "wrong" && <p className="text-center text-sm text-paper/80">Hết nhịp. Bật “Thong thả” nếu muốn chơi không tính giờ.</p>}
    </div>
  );
}
