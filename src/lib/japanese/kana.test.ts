import { describe, expect, it } from "vitest";
import { normaliseReadingInput, readingsMatch, romajiOf } from "./kana";

describe("kana helpers", () => {
  it("accepts romaji, hiragana or katakana answers", () => {
    expect(readingsMatch("benkyou", "べんきょう")).toBe(true);
    expect(readingsMatch("べんきょう", "べんきょう")).toBe(true);
    expect(readingsMatch("ベンキョウ", "べんきょう")).toBe(true);
    expect(readingsMatch("benkyo", "べんきょう")).toBe(false);
    expect(readingsMatch("", "べんきょう")).toBe(false);
  });
  it("handles small tsu and long vowels in katakana answers", () => {
    expect(readingsMatch("kippu", "きっぷ")).toBe(true);
    expect(readingsMatch("ko-hi-", "コーヒー")).toBe(true);
  });
  it("converts readings to romaji (fixes the old ぎゅ → kyu bug)", () => {
    expect(romajiOf("ぎゅうにゅう")).toBe("gyuunyuu");
    expect(normaliseReadingInput(" gyuu nyuu ")).toBe("ぎゅうにゅう");
  });
});
