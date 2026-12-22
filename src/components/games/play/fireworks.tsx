"use client";

import { useState } from "react";

import type { SpellQuestion } from "@/lib/games/questions";
import { shortMeaning } from "@/lib/games/round";
import { cn } from "@/lib/utils";

import { playEffect } from "./sound";
import { Prompt, useQuestions, Verdict, type StageProps, type Status } from "./stage";

const COLORS = ["#ffc247", "#ff7d5c", "#7fc7dc", "#f29ac0", "#b9e08a"];

function Burst({ seed }: { seed: number }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {[
        { left: "50%", top: "50%", r: 6.5, n: 18 },
        { left: "22%", top: "38%", r: 4, n: 12 },
        { left: "78%", top: "42%", r: 4.5, n: 12 },
      ].map(({ left, top, r, n }, b) =>
        Array.from({ length: n }, (_, i) => (
          <span
            key={`${b}-${i}`}
            className="game-motion absolute h-4 w-1.5 rounded-full motion-reduce:hidden"
            style={
              {
                left,
                top,
                backgroundColor: COLORS[(seed + b) % COLORS.length],
                "--a": `${(360 / n) * i}deg`,
                "--r": `${r}rem`,
                animation: `spark 0.8s ${b * 0.08}s ease-out both`,
              } as React.CSSProperties
            }
          />
        )),
      )}
    </span>
  );
}

function Speller({
  question,
  index,
  status,
  sound,
  onDone,
}: {
  question: SpellQuestion;
  index: number;
  status: Status;
  sound: boolean;
  onDone: (ok: boolean) => void;
}) {
  const kana = [...question.word.reading];
  const [used, setUsed] = useState<number[]>([]);
  const [slips, setSlips] = useState(0);
  const [slip, setSlip] = useState<number | null>(null);

  function press(at: number) {
    if (status !== "asking" || used.includes(at)) return;
    if (question.tiles[at] !== kana[used.length]) {
      setSlips(slips + 1);
      setSlip(at);
      if (sound) playEffect("wrong");
      return;
    }
    const next = [...used, at];
    setUsed(next);
    setSlip(null);
    if (next.length === kana.length) onDone(slips <= 1);
    else if (sound) playEffect("tap");
  }

  return (
    <>
      <div className="relative grid min-h-32 place-items-center rounded-md bg-night-deep/60 px-2 py-6">
        {status === "right" && <Burst seed={index} />}
        <p
          className="flex flex-wrap justify-center gap-1.5"
          role="img"
          aria-label={`Đã ghép ${used.map((at) => question.tiles[at]).join("") || "chưa có chữ nào"}, còn ${kana.length - used.length} chữ`}
        >
          {kana.map((k, i) => (
            <span
              key={i}
              lang="ja"
              className={cn(
                "jp grid h-13 w-10 place-items-center rounded-sm text-2xl font-semibold sm:w-12",
                i < used.length ? "bg-glow text-ink" : "border-2 border-dashed border-paper/60",
              )}
            >
              {i < used.length ? k : ""}
            </span>
          ))}
        </p>
      </div>
      <ul className="flex flex-wrap justify-center gap-2">
        {question.tiles.map((tile, at) => (
          <li key={at}>
            <button
              type="button"
              lang="ja"
              onClick={() => press(at)}
              aria-disabled={used.includes(at) || status !== "asking"}
              key={slip === at ? `slip-${slips}` : "tile"}
              className={cn(
                "game-motion jp size-13 rounded-md border-b-4 border-wood bg-paper text-2xl font-semibold text-ink outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-glow sm:size-14",
                used.includes(at) && "opacity-25",
              )}
              style={{ animation: slip === at ? "game-shake 0.35s" : undefined }}
            >
              {tile}
            </button>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="min-h-5 text-center text-sm text-paper/90">
        {status === "asking" && slip !== null
          ? slips === 1
            ? "Chưa phải chữ này. Bấm nhầm thêm lần nữa thì từ này tính là chưa thuộc."
            : `Chữ tiếp theo là ${kana[used.length]}.`
          : ""}
      </p>
    </>
  );
}

export function Fireworks({ questions, ...props }: StageProps & { questions: SpellQuestion[] }) {
  const { index, question, status, settle, next } = useQuestions(questions, props);
  const { word } = question;
  // A kana-only word would give its own spelling away.
  const kanaOnly = word.headword === word.reading;
  return (
    <div className="grid gap-4">
      <Prompt index={index} label={`Câu ${index + 1}: ghép cách đọc của ${kanaOnly ? "" : word.headword} ${shortMeaning(word.meaning)}`}>
        {!kanaOnly && (
          <span lang="ja" className="jp text-4xl leading-tight font-semibold">
            {word.headword}
          </span>
        )}
        <span className={kanaOnly ? "text-2xl font-bold" : "text-lg"}>{shortMeaning(word.meaning)}</span>
      </Prompt>
      <Speller key={index} question={question} index={index} status={status} sound={props.sound} onDone={settle} />
      <Verdict status={status} word={word} hint="Bấm các chữ kana theo đúng thứ tự." onNext={next} />
    </div>
  );
}
