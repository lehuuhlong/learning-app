"use client";

import { useState } from "react";

import type { ChoiceQuestion } from "@/lib/games/questions";
import { shortMeaning } from "@/lib/games/round";
import { cn } from "@/lib/utils";

import { Daruma as Doll } from "../art";
import { Prompt, useKeys, useQuestions, Verdict, type StageProps } from "./stage";

const BLOCKS = ["#17607b", "#ffc247", "#2f7a4f", "#b03a70", "#5b3a94"];

export function Daruma({ questions, ...props }: StageProps & { questions: ChoiceQuestion[] }) {
  const { index, question, status, settle, next } = useQuestions(questions, props, "drum");
  const [picked, setPicked] = useState<number | null>(null);
  const [knocked, setKnocked] = useState(0);

  function strike(at: number) {
    const option = question.options[at];
    if (!option || status !== "asking") return;
    const ok = option.id === question.word.id;
    setPicked(at);
    if (ok) setKnocked(knocked + 1);
    settle(ok);
  }
  useKeys((key) => strike(Number(key) - 1));

  // The block being knocked out stays until its animation has played.
  const flying = status === "right" ? 1 : 0;
  const blocks = questions.length - knocked + flying;

  return (
    <div className="grid gap-4">
      <Prompt index={index} label={`Câu ${index + 1}: âm Hán Việt của ${question.word.headword}`}>
        <span lang="ja" className="jp text-5xl leading-tight font-semibold">
          {question.word.headword}
        </span>
        <span className="text-base">{shortMeaning(question.word.meaning)}</span>
      </Prompt>

      <div className="grid gap-4 sm:grid-cols-[14rem_1fr] sm:items-end">
        <div
          role="img"
          aria-label={`Còn ${questions.length - knocked} khối gỗ dưới chân daruma`}
          className="flex h-60 flex-col items-center justify-end overflow-hidden border-b-8 border-wood"
        >
          <span
            className="game-motion"
            key={`${index}-${status}`}
            style={{ animation: status === "wrong" ? "game-shake 0.5s" : undefined }}
          >
            <Doll sad={status === "wrong"} className="h-20 w-20" />
          </span>
          {Array.from({ length: blocks }, (_, i) => {
            const bottom = i === blocks - 1;
            // Counted from the top, so a block keeps its colour as the ones below go.
            return (
              <span
                key={i}
                className="game-motion h-4 w-24 shrink-0 rounded-sm border-b-2 border-black/30 motion-reduce:data-[fly=true]:hidden"
                data-fly={Boolean(flying && bottom)}
                style={{
                  backgroundColor: BLOCKS[i % BLOCKS.length],
                  animation: flying && bottom ? "block-out 0.6s ease-out forwards" : undefined,
                }}
              />
            );
          })}
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-1">
          {question.options.map((option, at) => {
            const right = option.id === question.word.id;
            const shown = status !== "asking" && right;
            const missed = status === "wrong" && picked === at;
            return (
              <li key={`${index}-${option.id}`}>
                <button
                  type="button"
                  onClick={() => strike(at)}
                  aria-disabled={status !== "asking"}
                  className={cn(
                    "h-full min-h-13 w-full rounded-md border-b-4 border-wood bg-paper px-3 py-2 font-bold text-ink outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-glow",
                    shown && "bg-glow",
                    missed && "line-through",
                    status !== "asking" && !shown && !missed && "opacity-40",
                  )}
                >
                  {option.hanViet}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <Verdict status={status} word={question.word} hint="Chọn âm Hán Việt, hoặc dùng phím 1 đến 4." onNext={next} />
    </div>
  );
}
