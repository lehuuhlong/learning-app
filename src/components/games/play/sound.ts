/** Short synthesised effects, so the games need no audio files. */
export type Effect = "right" | "wrong" | "drum" | "tap" | "finish";

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

function note(ctx: AudioContext, from: number, at: number, length: number, type: OscillatorType, volume: number, to = from) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

/** Call from a click or key press: browsers keep audio off until then. */
export function playEffect(effect: Effect) {
  try {
    const ctx = audio();
    if (!ctx) return;
    switch (effect) {
      // Notes of a Japanese pentatonic scale, so quick answers never clash.
      case "right":
        note(ctx, 587, 0, 0.12, "triangle", 0.16);
        note(ctx, 880, 0.08, 0.22, "triangle", 0.16);
        break;
      case "wrong":
        note(ctx, 220, 0, 0.25, "triangle", 0.14, 140);
        break;
      case "drum":
        note(ctx, 150, 0, 0.28, "sine", 0.45, 48);
        break;
      case "tap":
        note(ctx, 740, 0, 0.06, "triangle", 0.1);
        break;
      case "finish":
        [440, 587, 659, 880].forEach((f, i) => note(ctx, f, i * 0.12, 0.35, "triangle", 0.14));
        break;
    }
  } catch {
    // Sound is a bonus; a browser that refuses it must not stop the game.
  }
}
