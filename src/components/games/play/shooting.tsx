"use client";

import { Volume2 } from "lucide-react";
import { useEffect, useState } from "react";

import { speakJapanese } from "@/components/japanese/speech";
import type { ChoiceQuestion } from "@/lib/games/questions";
import { shortMeaning } from "@/lib/games/round";
import { cn } from "@/lib/utils";

import { Prize } from "../art";
import { Prompt, useJapaneseVoice, useKeys, useQuestions, Verdict, type StageProps } from "./stage";

export function Shooting({ questions, ...props }: StageProps & { questions: ChoiceQuestion[] }) {
  const { index, question, status, settle, next } = useQuestions(questions, props);
  const [picked, setPicked] = useState<number | null>(null);
  const voice = useJapaneseVoice();
  const { speechRate } = props;
  const reading = question.word.reading;

  // The word is the question here, so it is read out even with the effects muted.
  useEffect(() => {
    if (voice) speakJapanese(reading, { rate: speechRate });
  }, [voice, reading, index, speechRate]);

  function shoot(at: number) {
    const target = question.options[at];
    if (!target || status !== "asking") return;
    setPicked(at);
    settle(target.id === question.word.id);
  }
  useKeys((key) => {
    if (key === "r" && voice) speakJapanese(reading, { rate: speechRate });
    else shoot(Number(key) - 1);
  });

  return (
    <div className="grid gap-4">
      <Prompt index={index} label={`Câu ${index + 1}: chọn nghĩa của từ ${voice ? "vừa nghe" : reading}`}>
        {voice ? (
          <button
            type="button"
            onClick={() => speakJapanese(reading, { rate: speechRate })}
            className="inline-flex h-14 items-center gap-2 rounded-md bg-lantern px-5 text-lg font-semibold text-white outline-none hover:bg-[#c02f19] focus-visible:ring-4 focus-visible:ring-glow"
          >
            <Volume2 className="size-6" aria-hidden /> Nghe lại
          </button>
        ) : (
          <>
            <span lang="ja" className="jp text-3xl font-semibold">
              {reading}
            </span>
            <span className="text-sm">Trình duyệt này chưa có giọng tiếng Nhật, nên hãy đọc thay vì nghe.</span>
          </>
        )}
      </Prompt>

      <ul className="grid cursor-crosshair grid-cols-2 gap-x-3 gap-y-5 rounded-md bg-[#1d4d33] p-3 pb-5">
        {question.options.map((option, at) => {
          const right = option.id === question.word.id;
          const shown = status !== "asking" && right;
          const missed = status === "wrong" && picked === at;
          return (
            <li key={`${index}-${option.id}`} className="border-b-8 border-wood">
              <button
                type="button"
                onClick={() => shoot(at)}
                aria-disabled={status !== "asking"}
                className={cn(
                  "grid h-full w-full cursor-crosshair grid-rows-[1fr_auto] justify-items-center gap-1 rounded-t-md px-1 pt-2 outline-none hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-glow",
                  status !== "asking" && !shown && !missed && "opacity-40",
                )}
              >
                <span
                  className="game-motion origin-bottom-right"
                  style={{ animation: status === "right" && right ? "game-fall 0.6s ease-in forwards" : missed ? "game-shake 0.4s" : undefined }}
                >
                  <Prize kind={index + at} className="h-20 w-16" />
                </span>
                <span
                  className={cn(
                    "grid min-h-13 w-full place-content-center rounded-t-sm bg-paper px-2 py-1 text-center text-sm leading-snug font-semibold text-balance text-ink sm:text-base",
                    shown && "bg-glow",
                    missed && "line-through",
                  )}
                >
                  {shortMeaning(option.meaning)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <Verdict
        status={status}
        word={question.word}
        hint={voice ? "Bấm vào món quà, hoặc dùng phím 1 đến 4. Phím R để nghe lại." : "Bấm vào món quà, hoặc dùng phím 1 đến 4."}
        onNext={next}
      />
    </div>
  );
}
