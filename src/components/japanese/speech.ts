import { stripFurigana } from "@/lib/japanese/furigana";

export type VoiceRole = "male" | "female" | "narrator";

const PREFERRED = /google|kyoko|otoya|haruka|nanami|keita|ayumi|ichiro|sayaka/i;
const MALE = /otoya|keita|ichiro|male|男/i;
const FEMALE = /kyoko|haruka|nanami|ayumi|sayaka|female|女/i;

export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function japaneseVoices(): SpeechSynthesisVoice[] {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").startsWith("ja"));
  return voices.sort((a, b) => Number(PREFERRED.test(b.name)) - Number(PREFERRED.test(a.name)));
}

/**
 * A voice and pitch for a role. Uses a matching named voice when the system has one, otherwise
 * the default Japanese voice with a lower or higher pitch, so two speakers still sound different.
 */
export function voiceFor(role: VoiceRole): { voice: SpeechSynthesisVoice | undefined; pitch: number } {
  const voices = japaneseVoices();
  const fallback = voices[0];
  if (role === "male") {
    const v = voices.find((x) => MALE.test(x.name));
    return { voice: v ?? fallback, pitch: v ? 1 : 0.75 };
  }
  if (role === "female") {
    const v = voices.find((x) => FEMALE.test(x.name));
    return { voice: v ?? fallback, pitch: v ? 1 : 1.2 };
  }
  return { voice: fallback, pitch: 1 };
}

/** The utterance this page started last; anything else ending was cut off. */
let current: SpeechSynthesisUtterance | null = null;

/**
 * Speaks one piece of Japanese (furigana markup allowed). Cancels anything already speaking.
 * `onEnd(finished)` runs once: `finished` is false when the speech was cut off by another call
 * or by stopSpeaking() (browsers report that as either an "end" or an "error" event).
 */
export function speakJapanese(
  text: string,
  { rate = 1, role = "narrator", onEnd }: { rate?: number; role?: VoiceRole; onEnd?: (finished: boolean) => void } = {},
): boolean {
  if (!speechSupported()) return false;
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(stripFurigana(text));
  // Mark the new utterance first, so the old one's end event (sync in some browsers) reads as cut off.
  current = utterance;
  synth.cancel();
  utterance.lang = "ja-JP";
  utterance.rate = rate;
  const { voice, pitch } = voiceFor(role);
  if (voice) utterance.voice = voice;
  utterance.pitch = pitch;
  let called = false;
  const finish = (finished: boolean) => {
    if (called) return;
    called = true;
    const interrupted = current !== utterance;
    if (!interrupted) current = null;
    onEnd?.(finished && !interrupted);
  };
  utterance.onend = () => finish(true);
  utterance.onerror = () => finish(false);
  synth.speak(utterance);
  return true;
}

export function stopSpeaking() {
  current = null;
  if (speechSupported()) window.speechSynthesis.cancel();
}
