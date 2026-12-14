"use client";

import { Languages } from "lucide-react";
import { useEffect } from "react";

import { RichText } from "@/components/content/rich-text";
import { ReadingText } from "@/components/passages/reading-text";
import { QuestionAudio, ScriptPlayer } from "@/components/passages/script-player";
import { ChoiceQuestion } from "@/components/practice/choice-question";
import { type AnswerPaper, type MockAnswers, SPOKEN_OPTION_TYPES } from "@/lib/mock-tests/shared";

const noop = () => {};

/** The result opens after a long test page; start it at the top. */
export function ScrollToTop() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  return null;
}

/** Every question of a submitted test with the learner's choice, the answer and the explanation. */
export function ResultReview({ paper, answers, speechRate }: { paper: AnswerPaper; answers: MockAnswers; speechRate: number }) {
  return (
    <div className="grid gap-4">
      {paper.sections.map((section, si) => {
        const all = section.groups.flatMap((g) => g.questions);
        const correct = all.filter((q) => answers[q.id] === q.answer).length;
        return (
          <details key={section.key} className="group rounded-2xl border bg-card" open={si === 0}>
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-5 [&::-webkit-details-marker]:hidden">
              <span className="text-sm text-muted-foreground">Phần {si + 1}</span>
              <span lang="ja" className="jp font-semibold">
                {section.title}
              </span>
              <span className="ml-auto text-sm tabular-nums">
                Đúng {correct}/{all.length}
              </span>
              <span className="text-sm text-primary group-open:hidden">Xem lại</span>
            </summary>
            <div className="grid gap-6 border-t p-4 sm:p-5">
              {section.groups.map((g, gi) => {
                const start = section.groups.slice(0, gi).reduce((n, x) => n + x.questions.length, 0);
                const header = gi === 0 || section.groups[gi - 1]!.title !== g.title;
                const translation = g.passage ? paper.translations[g.passage.id] : undefined;
                return (
                  <section key={gi} className="grid gap-4">
                    {header && (
                      <h3 lang="ja" className="jp border-l-4 border-primary pl-3 font-semibold">
                        {g.title}
                      </h3>
                    )}
                    {g.passage?.kind === "reading" && <ReadingText paragraphs={g.passage.paragraphs} glossary={{}} />}
                    {g.passage?.kind === "listening" && (
                      <ScriptPlayer lines={g.passage.lines} initialRate={speechRate} defaultShowText />
                    )}
                    {translation && (
                      <details className="rounded-xl bg-muted/60 px-4 py-3 text-sm">
                        <summary className="flex cursor-pointer items-center gap-2 font-medium">
                          <Languages className="size-4 text-primary" aria-hidden /> Bản dịch
                        </summary>
                        <RichText source={translation} className="mt-2" />
                      </details>
                    )}
                    {g.questions.map((q, qi) => (
                      <ChoiceQuestion
                        key={q.id}
                        question={q}
                        number={start + qi + 1}
                        chosen={answers[q.id]}
                        onChoose={noop}
                        reveal
                        review
                      >
                        {q.audio_script && q.audio_script.length > 0 && (
                          <QuestionAudio
                            lines={q.audio_script}
                            rate={speechRate}
                            spokenOptions={SPOKEN_OPTION_TYPES.has(q.mondai_type) ? q.options : undefined}
                          />
                        )}
                      </ChoiceQuestion>
                    ))}
                  </section>
                );
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}
