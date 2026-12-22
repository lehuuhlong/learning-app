"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/lib/hooks/browser";

const STROKE_MS = 650;

/**
 * Animated stroke order from KanjiVG paths (109×109 box). Respects reduced motion by showing the
 * finished character with stroke numbers.
 */
export function StrokeOrder({ strokes, character }: { strokes: string[]; character: string }) {
  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  if (strokes.length === 0) return null;

  return (
    <figure className="grid w-full max-w-64 content-start justify-self-center gap-2 sm:w-64 sm:justify-self-start">
      <div className="relative aspect-square w-full rounded-2xl border bg-card">
        <svg
          key={run}
          viewBox="0 0 109 109"
          role="img"
          aria-label={`Thứ tự ${strokes.length} nét của chữ ${character}`}
          className="size-full"
        >
          <g stroke="currentColor" className="text-border" strokeWidth="0.5" strokeDasharray="2 2">
            <line x1="54.5" y1="0" x2="54.5" y2="109" />
            <line x1="0" y1="54.5" x2="109" y2="54.5" />
          </g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5">
            {strokes.map((d, i) => (
              <path key={`ghost-${i}`} d={d} stroke="currentColor" className="text-muted-foreground/20" />
            ))}
            {strokes.map((d, i) => (
              <path
                key={i}
                d={d}
                pathLength={1}
                stroke="currentColor"
                className="text-foreground"
                style={
                  reduced
                    ? undefined
                    : {
                        strokeDasharray: 1,
                        strokeDashoffset: 1,
                        animation: `stroke-draw ${STROKE_MS}ms ease-in-out ${i * STROKE_MS}ms forwards`,
                        animationPlayState: paused ? "paused" : "running",
                      }
                }
              />
            ))}
          </g>
          {reduced &&
            strokes.map((d, i) => {
              const m = /M\s*([\d.]+)[ ,]([\d.]+)/.exec(d);
              return m ? (
                <text key={`n-${i}`} x={Number(m[1]) - 4} y={Number(m[2]) - 2} fontSize="7" className="fill-shu">
                  {i + 1}
                </text>
              ) : null;
            })}
        </svg>
      </div>
      <figcaption className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="mr-auto">{strokes.length} nét</span>
        {!reduced && (
          <>
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Tiếp tục" : "Tạm dừng"}
            >
              {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              onClick={() => {
                setPaused(false);
                setRun((r) => r + 1);
              }}
              aria-label="Xem lại"
            >
              <RotateCcw aria-hidden />
            </Button>
          </>
        )}
      </figcaption>
    </figure>
  );
}
