"use client";

import { AlertTriangle, Check, CloudOff, Loader2, Timer } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { FuriganaToggle } from "@/components/japanese/furigana-toggle";
import { stopSpeaking } from "@/components/japanese/speech";
import { ReadingText } from "@/components/passages/reading-text";
import { QuestionAudio, ScriptPlayer } from "@/components/passages/script-player";
import { ChoiceQuestion } from "@/components/practice/choice-question";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { nextMockSection, saveMockProgress, submitMockTest } from "@/lib/mock-tests/actions";
import {
  formatClock,
  type MockAnswers,
  type SectionTimes,
  secondsLeft,
  SPOKEN_OPTION_TYPES,
  type TestPaper,
} from "@/lib/mock-tests/shared";
import { cn } from "@/lib/utils";

import { useServerClock } from "./use-server-clock";

type SaveState = "saved" | "dirty" | "saving" | "error";

/**
 * Runs a timed mock test: one section at a time, a countdown per section, answers saved as
 * they are chosen. A finished section is locked; when time runs out the test moves on alone.
 */
export function TestRunner({
  attemptId,
  paper,
  initialAnswers,
  initialSection,
  initialTimes,
  serverNow,
  speechRate,
}: {
  attemptId: string;
  paper: TestPaper;
  initialAnswers: MockAnswers;
  initialSection: string;
  initialTimes: SectionTimes;
  serverNow: number;
  speechRate: number;
}) {
  const [answers, setAnswers] = useState<MockAnswers>(initialAnswers);
  const [current, setCurrent] = useState(initialSection);
  const [times, setTimes] = useState<SectionTimes>(initialTimes);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const latest = useRef(answers);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expiredFor = useRef<string | null>(null);

  const now = useServerClock(serverNow);
  const index = Math.max(0, paper.sections.findIndex((s) => s.key === current));
  const section = paper.sections[index]!;
  const isLast = index === paper.sections.length - 1;
  const remaining = now === null ? null : secondsLeft(section.minutes, times[current]?.started_at, now * 1000);

  const questions = section.groups.flatMap((g) => g.questions);
  const unanswered = questions.filter((q) => answers[q.id] === undefined).length;

  async function save() {
    setSaveState("saving");
    const res = await saveMockProgress({ attemptId, answers: latest.current });
    if (res.ok) {
      setSaveState((s) => (s === "saving" ? "saved" : s));
    } else {
      setSaveState("error");
      saveTimer.current = setTimeout(save, 5000);
    }
  }

  function choose(questionId: number, option: number) {
    const next = { ...latest.current, [questionId]: option };
    latest.current = next;
    setAnswers(next);
    setSaveState("dirty");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(save, 800);
  }

  function finishSection(reason: "user" | "time") {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    stopSpeaking();
    startTransition(async () => {
      if (isLast) {
        // On success the server redirects to the result page.
        const res = await submitMockTest({ attemptId, answers: latest.current });
        if (!res.ok) toast.error(res.error);
        return;
      }
      const res = await nextMockSection({ attemptId, answers: latest.current });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSaveState("saved");
      setTimes(res.sectionTimes);
      setCurrent(res.currentSection);
      setConfirming(false);
      window.scrollTo({ top: 0 });
      if (reason === "time") toast.info("Hết giờ phần trước. Bài làm đã được lưu và chuyển sang phần tiếp theo.");
    });
  }

  // Time is up: move on (or submit) without asking, once per section.
  useEffect(() => {
    if (remaining !== 0 || expiredFor.current === current || pending) return;
    expiredFor.current = current;
    finishSection("time");
    // finishSection reads the latest state through refs; it is not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, current, pending]);

  // Warn before closing the tab with answers not yet saved.
  useEffect(() => {
    if (saveState === "saved") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const low = remaining !== null && remaining <= 300;
  // Questions are numbered through the section; a group's heading shows when its title changes.
  const groups = section.groups.map((g, gi) => ({
    ...g,
    start: section.groups.slice(0, gi).reduce((n, x) => n + x.questions.length, 0),
    header: gi === 0 || section.groups[gi - 1]!.title !== g.title,
  }));

  return (
    <div className="grid gap-6">
      <div className="sticky top-16 z-30 -mx-4 grid gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="grid min-w-0">
            <span className="text-xs text-muted-foreground">
              Phần {index + 1}/{paper.sections.length}
            </span>
            <span lang="ja" className="jp truncate font-semibold">
              {section.title}
            </span>
          </div>
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-lg tabular-nums",
              low && "border-destructive/50 bg-destructive/10 text-destructive",
            )}
            role="timer"
            aria-label="Thời gian còn lại"
          >
            <Timer className="size-4" aria-hidden />
            {remaining === null ? "--:--" : formatClock(remaining)}
          </div>
          <span className="sr-only" aria-live="assertive">
            {remaining !== null && remaining <= 60 ? "Còn 1 phút" : low ? "Còn 5 phút" : ""}
          </span>
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Đã làm {questions.length - unanswered}/{questions.length}
          </span>
          <SaveStatus state={saveState} />
          <Button size="lg" className="ml-auto" onClick={() => setConfirming(true)} disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            {isLast ? "Nộp bài" : "Nộp phần này"}
          </Button>
        </div>
        <nav aria-label="Danh sách câu hỏi" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
          {questions.map((q, i) => {
            const done = answers[q.id] !== undefined;
            return (
              <a
                key={q.id}
                href={`#mq-${q.id}`}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg border text-sm tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  done ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
                aria-label={`Câu ${i + 1}${done ? ", đã trả lời" : ", chưa trả lời"}`}
              >
                {i + 1}
              </a>
            );
          })}
        </nav>
      </div>

      <div className="flex justify-end">
        <FuriganaToggle targetId="mock-paper" />
      </div>

      <div id="mock-paper" className="grid gap-6">
        {groups.map((g, gi) => (
            <section key={`${current}-${gi}`} className="grid gap-4">
              {g.header && (
                <div className="grid gap-1 border-l-4 border-primary pl-3">
                  <h2 lang="ja" className="jp text-lg font-semibold">
                    {g.title}
                  </h2>
                  {g.instructions_vi && <p className="text-sm text-muted-foreground">{g.instructions_vi}</p>}
                </div>
              )}
              {g.passage?.kind === "reading" && <ReadingText paragraphs={g.passage.paragraphs} glossary={{}} />}
              {g.passage?.kind === "listening" && <ScriptPlayer lines={g.passage.lines} initialRate={speechRate} test />}
              {g.questions.map((q, qi) => {
                const number = g.start + qi + 1;
                const spoken = SPOKEN_OPTION_TYPES.has(q.mondai_type);
                return (
                  <div key={q.id} id={`mq-${q.id}`} className="scroll-mt-48">
                    <ChoiceQuestion
                      question={q}
                      number={number}
                      chosen={answers[q.id]}
                      onChoose={(option) => choose(q.id, option)}
                      hideOptionText={spoken}
                    >
                      {q.audio_script && q.audio_script.length > 0 && (
                        <QuestionAudio
                          lines={q.audio_script}
                          rate={speechRate}
                          spokenOptions={spoken ? q.options : undefined}
                          allowText={false}
                        />
                      )}
                    </ChoiceQuestion>
                  </div>
                );
              })}
            </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5">
        <p className="text-sm text-muted-foreground">
          {unanswered > 0 ? `Còn ${unanswered} câu chưa trả lời.` : "Bạn đã trả lời hết các câu của phần này."}
        </p>
        <Button size="xl" onClick={() => setConfirming(true)} disabled={pending}>
          {isLast ? "Nộp bài" : "Nộp phần này"}
        </Button>
      </div>

      <Dialog open={confirming} onOpenChange={(open) => !pending && setConfirming(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isLast ? "Nộp bài và xem kết quả?" : "Chuyển sang phần tiếp theo?"}</DialogTitle>
            <DialogDescription>
              {unanswered > 0 && (
                <span className="mb-2 flex items-center gap-1.5 font-medium text-foreground">
                  <AlertTriangle className="size-4 text-warning" aria-hidden /> Còn {unanswered} câu chưa trả lời.
                </span>
              )}
              {isLast
                ? "Bài thi sẽ được chấm ngay. Sau khi nộp, bạn không thể sửa câu trả lời."
                : "Giống kỳ thi thật, bạn không thể quay lại phần này sau khi chuyển."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)} disabled={pending}>
              Làm tiếp
            </Button>
            <Button onClick={() => finishSection("user")} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              {isLast ? "Nộp bài" : "Chuyển phần"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SaveStatus({ state }: { state: SaveState }) {
  if (state === "error") {
    return (
      <span className="flex items-center gap-1 text-sm text-destructive" role="status">
        <CloudOff className="size-4" aria-hidden /> Chưa lưu được, đang thử lại
      </span>
    );
  }
  if (state === "saving" || state === "dirty") {
    return (
      <span className="flex items-center gap-1 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Đang lưu
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-sm text-muted-foreground" role="status">
      <Check className="size-4" aria-hidden /> Đã lưu
    </span>
  );
}
