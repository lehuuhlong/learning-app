"use client";

import { Loader2, RotateCcw, Trophy } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { celebrateBadges } from "@/components/badges/celebrate";
import { QuestionAudio } from "@/components/passages/script-player";
import { Button } from "@/components/ui/button";
import type { PracticeQuestion } from "@/lib/content/questions";
import { completeLesson, type LessonResult } from "@/lib/lessons/actions";

import { ChoiceQuestion } from "./choice-question";

/**
 * Practice questions answered one by one with instant feedback. When every question has an
 * answer, the set is graded on the server, which also records progress and XP.
 */
export function ExerciseSet({
  kind,
  lessonId,
  questions,
  loginHref,
  speechRate = 1,
}: {
  kind: "grammar" | "passage";
  lessonId: number;
  questions: PracticeQuestion[];
  loginHref: Route;
  /** Reading speed for questions with their own spoken prompt (listening). */
  speechRate?: number;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LessonResult | null>(null);
  const [pending, startTransition] = useTransition();
  const done = questions.length > 0 && questions.every((q) => answers[q.id] !== undefined);

  function choose(questionId: number, option: number) {
    if (answers[questionId] !== undefined) return;
    const next = { ...answers, [questionId]: option };
    setAnswers(next);
    if (!questions.every((q) => next[q.id] !== undefined)) return;
    startTransition(async () => {
      const res = await completeLesson({ kind, id: lessonId, answers: next });
      setResult(res);
      if (res.ok && res.xp > 0) toast.success(`+${res.xp} XP. Đã hoàn thành bài học!`);
      if (res.ok) celebrateBadges(res.badges);
      if (!res.ok) toast.error(res.error);
    });
  }

  function reset() {
    setAnswers({});
    setResult(null);
    setAttempt((a) => a + 1);
  }

  if (questions.length === 0) return null;
  const correctLocal = questions.filter((q) => answers[q.id] === q.answer).length;

  return (
    <div className="grid gap-4" key={attempt}>
      {questions.map((q, i) => (
        <ChoiceQuestion
          key={q.id}
          question={q}
          number={i + 1}
          chosen={answers[q.id]}
          onChoose={(option) => choose(q.id, option)}
          reveal
        >
          {q.audio_script && q.audio_script.length > 0 && <QuestionAudio lines={q.audio_script} rate={speechRate} />}
        </ChoiceQuestion>
      ))}
      {done && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5" aria-live="polite">
          <div className="flex items-center gap-3">
            <Trophy className="size-8 text-shu" aria-hidden />
            <div className="grid">
              <span className="text-lg font-semibold">
                Đúng {result?.ok ? result.correct : correctLocal}/{questions.length} câu
              </span>
              <span className="text-sm text-muted-foreground">
                {pending ? (
                  <span className="inline-flex items-center gap-1">
                    <Loader2 className="size-3.5 animate-spin" aria-hidden /> Đang lưu kết quả…
                  </span>
                ) : result?.ok && !result.signedIn ? (
                  <>
                    <Link href={loginHref} className="text-primary underline underline-offset-4">
                      Đăng nhập
                    </Link>{" "}
                    để lưu tiến độ và nhận XP.
                  </>
                ) : result?.ok ? (
                  "Đã lưu tiến độ."
                ) : null}
              </span>
            </div>
          </div>
          <Button variant="outline" onClick={reset}>
            <RotateCcw aria-hidden /> Làm lại
          </Button>
        </div>
      )}
    </div>
  );
}
