"use client";

import { Volume2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useBrowserValue } from "@/lib/hooks/browser";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { speakJapanese } from "./speech";

export function speak(text: string, rate = 1, onEnd?: () => void) {
  return speakJapanese(text, { rate, onEnd });
}

export function useSpeechSupported() {
  const supported = useBrowserValue(() => "speechSynthesis" in window, false);
  useEffect(() => {
    // Some browsers load voices lazily; asking early makes the first click use a Japanese voice.
    if (supported) window.speechSynthesis.getVoices();
  }, [supported]);
  return supported;
}

/** Reads Japanese text aloud with the browser's speech engine (no audio files needed). */
export function SpeakButton({
  text,
  rate = 1,
  label = "Nghe phát âm",
  className,
  size = "icon",
}: {
  text: string;
  rate?: number;
  label?: string;
  className?: string;
  size?: "icon" | "icon-sm" | "icon-lg";
}) {
  const supported = useSpeechSupported();
  const [playing, setPlaying] = useState(false);
  const onClick = useCallback(() => {
    if (speak(text, rate, () => setPlaying(false))) setPlaying(true);
  }, [text, rate]);

  if (!supported) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("text-muted-foreground hover:text-primary", playing && "text-primary", className)}
    >
      <Volume2 className={cn(playing && "animate-pulse")} aria-hidden />
    </Button>
  );
}
