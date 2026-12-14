import { describe, expect, it } from "vitest";

import { checkKanjiVi, checkQuestion, checkWord, readingPattern, unannotatedKanji } from "./qa";

describe("readingPattern", () => {
  it("matches okurigana", () => {
    expect(readingPattern("食べる")?.test("たべる")).toBe(true);
    expect(readingPattern("食べる")?.test("たべた")).toBe(false);
    expect(readingPattern("お茶")?.test("おちゃ")).toBe(true);
    expect(readingPattern("ねこ")).toBeNull();
  });

  it("keeps the long-vowel mark in katakana words", () => {
    expect(readingPattern("ローマ字")?.test("ろーまじ")).toBe(true);
  });
});

describe("unannotatedKanji", () => {
  it("finds kanji without furigana", () => {
    expect(unannotatedKanji("{私|わたし}は学生です")).toEqual(["学", "生"]);
    expect(unannotatedKanji("{私|わたし}は{学生|がくせい}です")).toEqual([]);
  });
});

describe("checkWord", () => {
  const base = {
    headword: "勉強",
    reading: "べんきょう",
    pos: ["noun", "verb-3"],
    meaning_vi: "việc học, học tập",
    han_viet: "MIỄN CƯỜNG",
    senses: [],
    topics: [],
    examples: [{ ja: "{毎日|まいにち}{日本語|にほんご}を{勉強|べんきょう}します。", vi: "Hằng ngày tôi học tiếng Nhật." }],
  };

  it("accepts a well-formed word", () => {
    expect(checkWord(base).errors).toEqual([]);
  });

  it("rejects a Hán Việt reading with the wrong number of syllables", () => {
    expect(checkWord({ ...base, han_viet: "MIỄN" }).errors.join()).toContain("có 1 âm");
  });

  it("rejects mismatched okurigana and kana in glosses", () => {
    const r = checkWord({ ...base, headword: "食べる", reading: "のむ", han_viet: "THỰC", meaning_vi: "ăn たべる" });
    expect(r.errors.length).toBe(2);
  });

  it("accepts a katakana reading with a long-vowel mark", () => {
    expect(checkWord({ ...base, headword: "ローマ字", reading: "ローマじ", han_viet: "TỰ" }).errors).toEqual([]);
  });

  it("rejects examples without furigana", () => {
    const r = checkWord({ ...base, examples: [{ ja: "毎日勉強します。", vi: "Ngày nào tôi cũng học." }] });
    expect(r.errors.join()).toContain("thiếu furigana");
  });
});

describe("checkKanjiVi", () => {
  it("requires upper-case single syllables", () => {
    const r = checkKanjiVi({ character: "日", han_viet: ["nhật", "NHẬT BẢN"], meaning_vi: "mặt trời, ngày", mnemonic_vi: "" });
    expect(r.errors.length).toBe(2);
  });
});

describe("checkQuestion", () => {
  it("validates answers and duplicates", () => {
    const r = checkQuestion(
      { mondai_type: "grammar_form", stem: "{私|わたし}（　）{学生|がくせい}です。", options: ["は", "は", "を"], answer: 3, explanation_vi: "Dùng は để nêu chủ đề." },
      "q",
    );
    expect(r.errors.length).toBe(2);
  });

  it("allows kanji without furigana in kanji reading questions", () => {
    const r = checkQuestion(
      { mondai_type: "kanji_reading", stem: "__日本__へ{行|い}きます。", options: ["にほん", "にっぽん", "ひもと", "にちほん"], answer: 0, explanation_vi: "日本 đọc là にほん." },
      "q",
    );
    expect(r.errors).toEqual([]);
  });
});

describe("sentence order questions", () => {
  const base = {
    mondai_type: "sentence_order",
    stem: "わたしの ＿＿＿ ＿＿＿ ★ ＿＿＿。",
    options: ["{会社員|かいしゃいん}", "は", "です", "{兄|あに}"],
    explanation_vi: "Câu đúng: anh trai tôi là nhân viên công ty.",
  };

  it("accepts a consistent order", () => {
    const r = checkQuestion({ ...base, answer: 0, meta: { order: [3, 1, 0, 2] } }, "q");
    expect(r.errors).toEqual([]);
  });

  it("rejects an answer that is not the starred piece", () => {
    const r = checkQuestion({ ...base, answer: 1, meta: { order: [3, 1, 0, 2] } }, "q");
    expect(r.errors.join()).toMatch(/ô ★/);
  });

  it("rejects a missing or broken order", () => {
    expect(checkQuestion({ ...base, answer: 0 }, "q").errors.join()).toMatch(/meta.order/);
    expect(checkQuestion({ ...base, answer: 0, meta: { order: [0, 0, 1, 2] } }, "q").errors.join()).toMatch(/meta.order/);
  });
});
