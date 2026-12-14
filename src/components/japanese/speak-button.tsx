"use client";

import { Volume2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useBrowserValue } from "@/lib/hooks/browser";

import { Button } from "@/components/ui/button";
import { stripFurigana } from "@/lib/japanese/furigana";
import { cn } from "@/lib/utils";

function japaneseVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === "ja-JP" && /google|kyoko|otoya|haruka|nanami/i.test(v.name)) ??
    voices.find((v) => v.lang.replace("_", "-").startsWith("ja"));
}

export function speak(text: string, rate = 1, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(stripFurigana(text));
  utterance.lang = "ja-JP";
  utterance.rate = rate;
  const voice = japaneseVoice();
  if (voice) utterance.voice = voice;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  synth.speak(utterance);
  return true;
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
