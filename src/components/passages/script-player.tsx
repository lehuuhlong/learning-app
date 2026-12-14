"use client";

import { Eye, EyeOff, Play, Square, Volume2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Furigana } from "@/components/japanese/furigana";
import {
  castVoices,
  hasJapaneseVoices,
  speakJapanese,
  speechSupported,
  stopSpeaking,
  type CastVoice,
} from "@/components/japanese/speech";
import { Button } from "@/components/ui/button";
import type { ScriptLine } from "@/lib/content/questions";
import { useBrowserValue } from "@/lib/hooks/browser";
import { SPEECH_RATES } from "@/lib/profile/constants";
import { cn } from "@/lib/utils";

/** Pause between two lines of a dialogue, in ms. */
const LINE_GAP = 450;

function usePlayer(lines: ScriptLine[], rate: number) {
  const [current, setCurrent] = useState<number | null>(null);
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Drawn on the first play and kept, so replaying a line keeps each speaker's voice. Chrome lists
  // its voices a moment after load, so nothing is kept until there are voices to draw from.
  const cast = useRef<Map<string, CastVoice> | null>(null);

  function stop() {
    run.current += 1;
    if (timer.current) clearTimeout(timer.current);
    stopSpeaking();
    setCurrent(null);
  }

  /** Plays line `from`, then the following ones unless `single`. */
  function play(from: number, single = false) {
    stop();
    if (!cast.current && hasJapaneseVoices()) cast.current = castVoices(lines);
    const voices = cast.current;
    const id = run.current;
    const step = (i: number) => {
      const line = lines[i];
      if (!line || run.current !== id) {
        if (run.current === id) setCurrent(null);
        return;
      }
      setCurrent(i);
      speakJapanese(line.text, {
        rate,
        role: line.voice,
        cast: voices?.get(line.speaker),
        onEnd: (finished) => {
          if (run.current !== id) return;
          // Cut off (another voice started, e.g. a word's speak button): stop the dialogue too.
          if (single || !finished) {
            setCurrent(null);
            return;
          }
          timer.current = setTimeout(() => step(i + 1), LINE_GAP);
        },
      });
    };
    step(from);
  }

  // Leaving the page stops the voice.
  useEffect(
    () => () => {
      run.current += 1;
      if (timer.current) clearTimeout(timer.current);
      stopSpeaking();
    },
    [],
  );

  return { current, play, stop };
}

function useSupport() {
  // null until hydrated, so the "not supported" note does not flash.
  return useBrowserValue<boolean | null>(() => speechSupported(), null);
}

/**
 * Dialogue player for a listening passage: play all, speed, transcript hidden until asked. In a
 * test (`test`), the transcript cannot be opened unless the browser has no Japanese voice.
 */
export function ScriptPlayer({
  lines,
  initialRate = 1,
  transcriptId,
  test = false,
  defaultShowText = false,
}: {
  lines: ScriptLine[];
  initialRate?: number;
  transcriptId?: string;
  test?: boolean;
  defaultShowText?: boolean;
}) {
  const rateId = useId();
  const supported = useSupport();
  const [rate, setRate] = useState(initialRate);
  const [showText, setShowText] = useState(defaultShowText);
  const { current, play, stop } = usePlayer(lines, rate);
  const playing = current !== null;
  const transcriptVisible = (!test && showText) || supported === false;

  return (
    <div className="grid gap-4 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="xl" onClick={() => (playing ? stop() : play(0))} disabled={supported === false}>
          {playing ? <Square aria-hidden /> : <Play aria-hidden />}
          {playing ? "Dừng" : "Nghe bài"}
        </Button>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {playing ? `Đang đọc câu ${current + 1}/${lines.length}` : `${lines.length} câu`}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <label htmlFor={rateId} className="flex items-center gap-2 text-sm">
            Tốc độ
            <select
              id={rateId}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="h-9 rounded-lg border bg-background px-2 text-sm"
            >
              {SPEECH_RATES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          {!test && (
            <Button
              variant="outline"
              onClick={() => setShowText((v) => !v)}
              aria-expanded={transcriptVisible}
              disabled={supported === false}
            >
              {transcriptVisible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              {transcriptVisible ? "Ẩn lời thoại" : "Hiện lời thoại"}
            </Button>
          )}
        </div>
      </div>

      {supported === false && (
        <p className="rounded-xl bg-warning/10 px-4 py-3 text-sm">
          Trình duyệt này chưa đọc được tiếng Nhật, nên lời thoại được hiện sẵn để bạn đọc. Hãy thử Chrome, Edge hoặc Safari
          để nghe.
        </p>
      )}

      {transcriptVisible ? (
        <ol id={transcriptId} className="grid gap-1">
          {lines.map((line, i) => (
            <li
              key={i}
              className={cn(
                "grid grid-cols-[5.5rem_1fr_auto] items-start gap-3 rounded-xl px-3 py-2 transition-colors",
                current === i && "bg-primary/10",
              )}
            >
              <span lang="ja" className="jp pt-1 text-xs font-medium text-muted-foreground">
                {line.speaker}
              </span>
              <Furigana text={line.text} className="text-base leading-loose" />
              {supported && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => play(i, true)}
                  aria-label={`Nghe câu ${i + 1}`}
                  className="text-muted-foreground hover:text-primary"
                >
                  <Volume2 aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">
          {test
            ? "Trong kỳ thi thật, mỗi bài chỉ được nghe một lần. Lời thoại sẽ hiện ở trang kết quả."
            : "Lời thoại đang ẩn. Hãy nghe và trả lời trước, rồi mở lời thoại để kiểm tra."}
        </p>
      )}
    </div>
  );
}

/**
 * Small player for a question whose prompt is spoken (e.g. quick-response items). With
 * `spokenOptions`, the numbered options are read after the prompt, as in the exam. In a test
 * (`allowText` false) the text only appears when the browser cannot speak Japanese.
 */
export function QuestionAudio({
  lines: prompt,
  rate = 1,
  spokenOptions,
  allowText = true,
}: {
  lines: ScriptLine[];
  rate?: number;
  spokenOptions?: string[];
  allowText?: boolean;
}) {
  const lines: ScriptLine[] = spokenOptions
    ? [...prompt, ...spokenOptions.map((o, i) => ({ speaker: String(i + 1), voice: "narrator" as const, text: `${i + 1}。${o}` }))]
    : prompt;
  const supported = useSupport();
  const [showText, setShowText] = useState(false);
  const { current, play, stop } = usePlayer(lines, rate);
  const playing = current !== null;
  const visible = (allowText && showText) || supported === false;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {supported !== false && (
        <Button variant="secondary" onClick={() => (playing ? stop() : play(0))}>
          {playing ? <Square aria-hidden /> : <Volume2 aria-hidden />}
          {playing ? "Dừng" : spokenOptions ? "Nghe câu hỏi" : "Nghe câu nói"}
        </Button>
      )}
      {supported !== false && allowText && (
        <Button variant="ghost" size="sm" onClick={() => setShowText((v) => !v)} aria-expanded={visible}>
          {visible ? "Ẩn chữ" : "Hiện chữ"}
        </Button>
      )}
      {visible && (
        <div className="w-full rounded-xl bg-muted px-4 py-2">
          {lines.map((l, i) => (
            <Furigana key={i} as="p" text={l.text} className="leading-loose" />
          ))}
        </div>
      )}
    </div>
  );
}
