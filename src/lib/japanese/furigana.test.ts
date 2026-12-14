import { describe, expect, it } from "vitest";
import { isValidFurigana, parseFurigana, readingOf, stripFurigana } from "./furigana";

describe("furigana markup", () => {
  it("splits plain and annotated parts", () => {
    expect(parseFurigana("{日本語|にほんご}を{勉強|べんきょう}します。")).toEqual([
      { text: "日本語", ruby: "にほんご" },
      { text: "を" },
      { text: "勉強", ruby: "べんきょう" },
      { text: "します。" },
    ]);
  });
  it("strips readings and produces the reading", () => {
    const m = "{毎日|まいにち}{学校|がっこう}へ{行|い}きます";
    expect(stripFurigana(m)).toBe("毎日学校へ行きます");
    expect(readingOf(m)).toBe("まいにちがっこうへいきます");
  });
  it("keeps escaped braces as text", () => {
    expect(stripFurigana("a\\{b\\}")).toBe("a{b}");
  });
  it("validates markup", () => {
    expect(isValidFurigana("{日|ひ}と{月|つき}")).toBe(true);
    expect(isValidFurigana("{日|ひと{月|つき}")).toBe(false);
    expect(isValidFurigana("ひらがなだけ")).toBe(true);
  });
});
