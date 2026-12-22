import { describe, expect, it } from "vitest";
import { alignReading, isValidFurigana, parseFurigana, readingOf, stripFurigana } from "./furigana";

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

describe("alignReading", () => {
  it("puts the reading over the kanji only, leaving okurigana bare", () => {
    expect(alignReading("食べる", "たべる")).toEqual([{ text: "食", ruby: "た" }, { text: "べる" }]);
  });
  it("handles kana between kanji", () => {
    expect(alignReading("食い違う", "くいちがう")).toEqual([
      { text: "食", ruby: "く" },
      { text: "い" },
      { text: "違", ruby: "ちが" },
      { text: "う" },
    ]);
  });
  it("handles a kana prefix", () => {
    expect(alignReading("お弁当", "おべんとう")).toEqual([{ text: "お" }, { text: "弁当", ruby: "べんとう" }]);
  });
  it("keeps an all-kanji word as one ruby", () => {
    expect(alignReading("日曜日", "にちようび")).toEqual([{ text: "日曜日", ruby: "にちようび" }]);
  });
  it("matches katakana in the headword against a hiragana reading", () => {
    expect(alignReading("パン屋", "ぱんや")).toEqual([{ text: "パン" }, { text: "屋", ruby: "や" }]);
  });
  it("needs no ruby for kana-only words", () => {
    expect(alignReading("たべる", "たべる")).toEqual([{ text: "たべる" }]);
  });
  it("falls back to one ruby when the kana do not line up", () => {
    expect(alignReading("食べる", "くう")).toEqual([{ text: "食べる", ruby: "くう" }]);
  });
});
