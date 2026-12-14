import { afterEach, describe, expect, it, vi } from "vitest";

import { castVoices, voiceFor } from "./speech";

function withVoices(names: string[]) {
  const voices = names.map((name) => ({ name, lang: "ja-JP" }) as SpeechSynthesisVoice);
  vi.stubGlobal("window", { speechSynthesis: { getVoices: () => voices } });
}

afterEach(() => vi.unstubAllGlobals());

// The Japanese voices Chrome lists on a stock macOS install.
const MAC_VOICES = [
  "Eddy (Japanese (Japan))",
  "Flo (Japanese (Japan))",
  "Grandma (Japanese (Japan))",
  "Grandpa (Japanese (Japan))",
  "Kyoko",
  "Reed (Japanese (Japan))",
  "Rocko (Japanese (Japan))",
  "Sandy (Japanese (Japan))",
  "Shelley (Japanese (Japan))",
];
const MALE_POOL = ["Eddy (Japanese (Japan))", "Reed (Japanese (Japan))", "Rocko (Japanese (Japan))"];
const FEMALE_POOL = ["Flo (Japanese (Japan))", "Sandy (Japanese (Japan))", "Shelley (Japanese (Japan))"];

/** A fixed sequence standing in for Math.random. */
function sequence(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
}

describe("voiceFor", () => {
  it("reads the narrator, questions and single words with one fixed female voice", () => {
    withVoices(MAC_VOICES);
    expect(voiceFor("narrator")).toEqual({ voice: expect.objectContaining({ name: "Kyoko" }), pitch: 1 });
  });

  it("prefers the high-quality male voices when the system has them", () => {
    withVoices([...MAC_VOICES, "Otoya"]);
    expect(voiceFor("male").voice?.name).toBe("Otoya");
  });

  it("never takes a voice named 'female' for a male speaker", () => {
    withVoices(["Kyoko", "Japanese Female"]);
    const male = voiceFor("male");
    expect(male.voice?.name).toBe("Kyoko");
    expect(male.pitch).toBe(0.75);
  });
});

describe("castVoices", () => {
  const dialogue = [
    { speaker: "ナレーター", voice: "narrator" as const },
    { speaker: "男", voice: "male" as const },
    { speaker: "女", voice: "female" as const },
    { speaker: "ナレーター", voice: "narrator" as const },
  ];

  it("gives each speaker a voice of their role, never the narrator's", () => {
    withVoices(MAC_VOICES);
    const cast = castVoices(dialogue, sequence(0.5, 0.2, 0.9));
    expect(cast.get("ナレーター")?.voice?.name).toBe("Kyoko");
    expect(MALE_POOL).toContain(cast.get("男")?.voice?.name);
    expect(FEMALE_POOL).toContain(cast.get("女")?.voice?.name);
  });

  it("picks at random, so different draws can cast different voices", () => {
    withVoices(MAC_VOICES);
    const low = castVoices(dialogue, () => 0).get("男")?.voice?.name;
    const high = castVoices(dialogue, () => 0.99).get("男")?.voice?.name;
    expect(low).not.toBe(high);
  });

  it("keeps two speakers of the same role apart when there are enough voices", () => {
    withVoices(MAC_VOICES);
    const cast = castVoices(
      [
        { speaker: "店の人", voice: "female" },
        { speaker: "女", voice: "female" },
      ],
      () => 0,
    );
    expect(cast.get("店の人")?.voice?.name).not.toBe(cast.get("女")?.voice?.name);
  });

  it("does not cast the elderly novelty voices while others are available", () => {
    withVoices(MAC_VOICES);
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const cast = castVoices(dialogue, () => r);
      expect(cast.get("男")?.voice?.name).not.toMatch(/Grandpa/);
      expect(cast.get("女")?.voice?.name).not.toMatch(/Grandma/);
    }
  });

  it("lifts the pitch of the low macOS bundled voices so they sound bright and clear", () => {
    withVoices(MAC_VOICES);
    const cast = castVoices(dialogue, () => 0);
    expect(cast.get("男")?.pitch).toBeGreaterThan(1);
    expect(cast.get("女")?.pitch).toBeGreaterThan(1);
  });

  it("casts the high-quality voices ahead of the bundled ones whenever the system has them", () => {
    withVoices([...MAC_VOICES, "Otoya"]);
    for (const r of [0, 0.5, 0.99]) expect(castVoices(dialogue, () => r).get("男")?.voice?.name).toBe("Otoya");
  });

  it("keeps the natural pitch of the high-quality voices", () => {
    withVoices(["Kyoko", "Otoya", "Nanami"]);
    const cast = castVoices(dialogue, () => 0);
    expect(cast.get("男")).toEqual({ voice: expect.objectContaining({ name: "Otoya" }), pitch: 1 });
    expect(cast.get("女")).toEqual({ voice: expect.objectContaining({ name: "Nanami" }), pitch: 1 });
    expect(cast.get("ナレーター")?.pitch).toBe(1);
  });

  it("falls back to the narrator's voice at a different pitch when the system has only one voice", () => {
    withVoices(["Kyoko"]);
    const cast = castVoices(dialogue, () => 0);
    expect(cast.get("男")).toEqual({ voice: expect.objectContaining({ name: "Kyoko" }), pitch: 0.75 });
    expect(cast.get("女")).toEqual({ voice: expect.objectContaining({ name: "Kyoko" }), pitch: 1.2 });
  });
});
