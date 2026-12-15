"use client";

import { Check, X } from "lucide-react";

import { RichText } from "@/components/content/rich-text";
import { Furigana } from "@/components/japanese/furigana";
import { MONDAI_LABELS, type PracticeQuestion, type QuestionView } from "@/lib/content/questions";
import { cn } from "@/lib/utils";

import { QuestionStem } from "./question-stem";

/**
 * One multiple-choice question. In practice mode (`reveal`), the right answer, the learner's
 * mistake and the explanation are shown; in test mode only the choice is highlighted.
 */
export function ChoiceQuestion({
  question,
  number,
  chosen,
  onChoose,
  reveal = false,
  review = false,
  hideOptionText = false,
  children,
}: {
  question: QuestionView | PracticeQuestion;
  number: number;
  chosen: number | undefined;
  onChoose: (option: number) => void;
  reveal?: boolean;
  /** Result page: show the answer even when the question was left blank. */
  review?: boolean;
  /** Options that are only heard (listening): show their numbers, not their text. */
  hideOptionText?: boolean;
  /** Extra content between the stem and the options, e.g. an audio player. */
  children?: React.ReactNode;
}) {
  const practice = "answer" in question ? question : null;
  const shown = reveal && practice !== null && (chosen !== undefined || review);
  const isSentenceOrder = question.mondai_type === "sentence_order";
  const solved = shown && isSentenceOrder && practice.order ? practice.order.map((i) => question.options[i] ?? "") : undefined;
  const labelId = `q-${question.id}-label`;

  return (
    <fieldset className="grid gap-4 rounded-2xl border bg-card p-5" aria-labelledby={labelId}>
      <legend id={labelId} className="sr-only">
        Câu {number}
      </legend>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="grid size-6 place-items-center rounded-full bg-muted font-semibold text-foreground">{number}</span>
        <span>{MONDAI_LABELS[question.mondai_type] ?? "Trắc nghiệm"}</span>
        {isSentenceOrder && <span>· chọn mảnh đặt vào ô ★</span>}
      </div>
      {question.stem && (
        <QuestionStem stem={question.stem} fill={solved} blank={shown ? question.options[practice.answer] : undefined} />
      )}
      {children}
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={cn("grid gap-2", hideOptionText ? "grid-cols-4 sm:max-w-md" : "sm:grid-cols-2")}
      >
        {question.options.map((option, i) => {
          const selected = chosen === i;
          const right = shown && i === practice.answer;
          const wrong = shown && selected && i !== practice.answer;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={shown}
              onClick={() => onChoose(i)}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-xl border bg-background px-4 py-2 text-left transition-colors",
                "hover:border-primary/50 disabled:cursor-default",
                selected && !shown && "border-primary bg-primary/5 ring-2 ring-primary/30",
                right && "border-success bg-success/10",
                wrong && "border-destructive bg-destructive/10",
              )}
            >
              <span className="w-4 shrink-0 text-sm font-semibold text-muted-foreground">{i + 1}</span>
              {hideOptionText ? (
                <span className="sr-only">Lựa chọn {i + 1}</span>
              ) : (
                <Furigana text={option} className="flex-1 text-base leading-loose" />
              )}
              {right && <Check className="size-5 text-success" aria-label="Đáp án đúng" />}
              {wrong && <X className="size-5 text-destructive" aria-label="Bạn chọn sai" />}
            </button>
          );
        })}
      </div>
      {shown && (
        <div
          role="status"
          className={cn(
            "rounded-xl px-4 py-3 text-sm",
            chosen === practice.answer ? "bg-success/10" : "bg-destructive/10",
          )}
        >
          <p className="font-semibold">
            {chosen === undefined
              ? `Bạn chưa trả lời câu này. Đáp án là ${practice.answer + 1}.`
              : chosen === practice.answer
                ? "Chính xác!"
                : `Chưa đúng. Đáp án là ${practice.answer + 1}.`}
          </p>
          {/* Explanations quote Japanese with furigana markup, like the rest of the content. */}
          <RichText source={practice.explanation_vi} className="mt-1 text-foreground/90" />
        </div>
      )}
    </fieldset>
  );
}
