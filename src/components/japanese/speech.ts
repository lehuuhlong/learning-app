import { stripFurigana } from "@/lib/japanese/furigana";

export type VoiceRole = "male" | "female" | "narrator";

export type CastVoice = { voice: SpeechSynthesisVoice | undefined; pitch: number };

const PREFERRED = /google|kyoko|otoya|haruka|nanami|keita|ayumi|ichiro|sayaka/i;
/**
 * Named voices per role, best first: the high-quality Apple, Microsoft and Google voices, then
 * the voices every macOS install ships (Reed, Eddy…), which are what Chrome on a Mac usually has.
 * "male" and "female" only match as whole words, so "female" never reads as male.
 */
const MALE = ["otoya", "keita", "ichiro", "reed", "eddy", "rocko", "grandpa", /\bmale\b/i, /男/];
const FEMALE = ["kyoko", "nanami", "haruka", "ayumi", "sayaka", "shelley", "flo", "sandy", "grandma", /\bfemale\b/i, /女/];
/** Elderly or comic voices: cast only when nothing else fits the role. */
const NOVELTY = /grandma|grandpa/i;
/**
 * The compact voices bundled with macOS read low and muffled at their own pitch; a lift makes them
 * bright and clear next to the narrator. The high-quality voices keep their natural pitch.
 */
const BUNDLED = /eddy|flo|reed|rocko|sandy|shelley|grandma|grandpa/i;
const BUNDLED_LIFT = { male: 1.1, female: 1.2 } as const;

export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function japaneseVoices(): SpeechSynthesisVoice[] {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").startsWith("ja"));
  return voices.sort((a, b) => Number(PREFERRED.test(b.name)) - Number(PREFERRED.test(a.name)));
}

/** False until the browser has listed its voices (Chrome lists them a moment after load). */
export function hasJapaneseVoices(): boolean {
  return speechSupported() && japaneseVoices().length > 0;
}

function matches(voice: SpeechSynthesisVoice, names: (string | RegExp)[]): boolean {
  return names.some((name) => (typeof name === "string" ? voice.name.toLowerCase().includes(name) : name.test(voice.name)));
}

/** The first voice matching the names, in the names' order of preference. */
function pick(voices: SpeechSynthesisVoice[], names: (string | RegExp)[]): SpeechSynthesisVoice | undefined {
  for (const name of names) {
    const match = voices.find((v) => matches(v, [name]));
    if (match) return match;
  }
  return undefined;
}

/** The one voice for the narrator, questions and single words: the best female voice there is. */
function narratorVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return pick(voices, FEMALE) ?? voices[0];
}

/** Without a voice for the role: the narrator's voice lower or higher, so speakers still differ. */
function fallbackFor(role: "male" | "female", narrator: SpeechSynthesisVoice | undefined): CastVoice {
  return { voice: narrator, pitch: role === "male" ? 0.75 : 1.2 };
}

/** The voice for a role outside a dialogue cast: the narrator's for "narrator", else the best fit. */
export function voiceFor(role: VoiceRole): CastVoice {
  const voices = japaneseVoices();
  const narrator = narratorVoice(voices);
  if (role === "narrator") return { voice: narrator, pitch: 1 };
  const voice = pick(voices, role === "male" ? MALE : FEMALE);
  if (!voice) return fallbackFor(role, narrator);
  return { voice, pitch: BUNDLED.test(voice.name) ? BUNDLED_LIFT[role] : 1 };
}

/**
 * Voices for the speakers of one dialogue, keyed by speaker name. The narrator keeps its fixed
 * voice; every other speaker draws a random voice of their role, never the narrator's and, while
 * the system has enough, not one already drawn for this dialogue.
 */
export function castVoices(
  lines: { speaker: string; voice: VoiceRole }[],
  random: () => number = Math.random,
): Map<string, CastVoice> {
  const voices = japaneseVoices();
  const narrator = narratorVoice(voices);
  const used = new Set<SpeechSynthesisVoice>();
  const cast = new Map<string, CastVoice>();
  for (const { speaker, voice: role } of lines) {
    if (cast.has(speaker)) continue;
    if (role === "narrator") {
      cast.set(speaker, { voice: narrator, pitch: 1 });
      continue;
    }
    const fitting = voices.filter((v) => v !== narrator && matches(v, role === "male" ? MALE : FEMALE));
    // Best tier that has a voice: high quality, then the bundled voices, then the novelty ones.
    const tiers = [
      fitting.filter((v) => !BUNDLED.test(v.name)),
      fitting.filter((v) => BUNDLED.test(v.name) && !NOVELTY.test(v.name)),
      fitting,
    ];
    const pool = tiers.find((tier) => tier.length > 0) ?? [];
    const unused = pool.filter((v) => !used.has(v));
    const choices = unused.length > 0 ? unused : pool;
    const voice = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
    if (!voice) {
      cast.set(speaker, fallbackFor(role, narrator));
      continue;
    }
    used.add(voice);
    cast.set(speaker, { voice, pitch: BUNDLED.test(voice.name) ? BUNDLED_LIFT[role] : 1 });
  }
  return cast;
}

/** The utterance this page started last; anything else ending was cut off. */
let current: SpeechSynthesisUtterance | null = null;

/**
 * Speaks one piece of Japanese (furigana markup allowed). Cancels anything already speaking.
 * `cast` (a dialogue speaker's voice) wins over `role`. `onEnd(finished)` runs once: `finished`
 * is false when the speech was cut off by another call or by stopSpeaking() (browsers report
 * that as either an "end" or an "error" event).
 */
export function speakJapanese(
  text: string,
  {
    rate = 1,
    role = "narrator",
    cast,
    onEnd,
  }: { rate?: number; role?: VoiceRole; cast?: CastVoice; onEnd?: (finished: boolean) => void } = {},
): boolean {
  if (!speechSupported()) return false;
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(stripFurigana(text));
  // Mark the new utterance first, so the old one's end event (sync in some browsers) reads as cut off.
  current = utterance;
  synth.cancel();
  utterance.lang = "ja-JP";
  utterance.rate = rate;
  const { voice, pitch } = cast ?? voiceFor(role);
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
