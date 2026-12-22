"use client";

import type { ChoiceQuestion } from "@/lib/games/questions";
import { shortMeaning } from "@/lib/games/round";
import { cn } from "@/lib/utils";

import { Fish, Scoop } from "../art";
import { Prompt, useKeys, useQuestions, Verdict, type StageProps } from "./stage";
import { useState } from "react";

/** Where a lane's fish starts and how fast it swims; keeps neighbours out of step. */
const LANES = [
  { x: 0.1, lap: 17, start: -2 },
  { x: 0.75, lap: 14, start: -9 },
  { x: 0.35, lap: 19, start: -5 },
  { x: 0.9, lap: 15, start: -12 },
  { x: 0.2, lap: 18, start: -14 },
] as const;

export function Goldfish({ questions, relaxed, ...props }: StageProps & { questions: ChoiceQuestion[] }) {
  const { index, question, status, settle, next } = useQuestions(questions, props);
  const [picked, setPicked] = useState<number | null>(null);
  const [caught, setCaught] = useState<number[]>([]);
  const [tears, setTears] = useState(0);

  function scoop(at: number) {
    const fish = question.options[at];
    if (!fish || status !== "asking") return;
    const ok = fish.id === question.word.id;
    setPicked(at);
    if (ok) setCaught([...caught, index + at]);
    else setTears(tears + 1);
    settle(ok);
  }
  useKeys((key) => scoop(Number(key) - 1));

  return (
    <div className="grid gap-4">
      <Prompt index={index} label={`Câu ${index + 1}: tìm từ có nghĩa là ${shortMeaning(question.word.meaning)}`}>
        <span className="text-sm">Vớt con cá mang từ</span>
        <span className="text-2xl leading-tight font-bold text-balance">{shortMeaning(question.word.meaning)}</span>
      </Prompt>

      <div className="pond relative overflow-hidden rounded-xl border-6 border-[#7fc7dc]" data-still={status !== "asking"}>
        <ul className="grid py-2">
          {question.options.map((option, at) => {
            const lane = LANES[at]!;
            const right = option.id === question.word.id;
            const shown = status !== "asking" && right;
            const missed = status === "wrong" && picked === at;
            return (
              <li key={`${index}-${option.id}`} className="h-16">
                <button
                  type="button"
                  onClick={() => scoop(at)}
                  aria-disabled={status !== "asking"}
                  className={cn(
                    "fish inline-flex h-16 items-center outline-none",
                    !relaxed && "fish-swim",
                    status !== "asking" && !shown && !missed && "opacity-40",
                  )}
                  style={{ "--x": lane.x, "--lap": `${lane.lap}s`, "--start": `${lane.start}s` } as React.CSSProperties}
                >
                  <span
                    className="game-motion flex items-center"
                    style={{ animation: shown ? "game-pop 0.4s" : missed ? "game-shake 0.4s" : undefined }}
                  >
                    <Fish tone={index + at} className="fish-body h-11 w-[4.4rem] shrink-0" />
                    <span
                      className={cn(
                        "-ml-1 grid min-w-14 rounded-sm border-2 bg-paper px-2 py-0.5 text-center leading-tight text-ink in-focus-visible:ring-4 in-focus-visible:ring-glow",
                        shown ? "border-glow ring-3 ring-glow" : missed ? "border-[#a3231a] line-through" : "border-wood",
                      )}
                    >
                      <span lang="ja" className="jp text-lg font-semibold whitespace-nowrap">
                        {option.headword}
                      </span>
                      {option.reading !== option.headword && (
                        <span lang="ja" className="jp text-xs whitespace-nowrap">
                          {option.reading}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex items-center gap-3 text-paper" aria-label={`Đã vớt ${caught.length} con cá`} role="img">
        <Scoop tears={Math.min(tears, 4)} className="h-12 w-8 shrink-0" />
        <div className="flex h-12 flex-1 flex-wrap items-center gap-1 overflow-hidden rounded-b-3xl border-x-3 border-b-3 border-paper/60 bg-water/60 px-4">
          {caught.map((tone, i) => (
            <Fish key={i} tone={tone} className="h-5 w-8" />
          ))}
        </div>
      </div>

      <Verdict
        status={status}
        word={question.word}
        hint="Bấm vào con cá, hoặc dùng phím 1 đến 5 tính từ trên xuống."
        onNext={next}
      />
    </div>
  );
}
