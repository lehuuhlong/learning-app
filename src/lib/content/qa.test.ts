import { describe, expect, it } from "vitest";

import {
  checkJapanese,
  checkKanjiVi,
  checkMockQuestionShape,
  checkQuestion,
  checkWord,
  checkWordExtra,
  exampleUsesWord,
  readingPattern,
  unannotatedKanji,
} from "./qa";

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

describe("exampleUsesWord", () => {
  it("finds the word in kanji or in kana, conjugated or not", () => {
    expect(exampleUsesWord({ headword: "食べる", reading: "たべる" }, "パンを {食|た}べました。")).toBe(true);
    expect(exampleUsesWord({ headword: "予め", reading: "あらかじめ" }, "あらかじめ {連絡|れんらく}します。")).toBe(true);
    expect(exampleUsesWord({ headword: "高い", reading: "たかい" }, "この {山|やま}は {高|たか}くない。")).toBe(true);
    expect(exampleUsesWord({ headword: "アクセル", reading: "アクセル" }, "アクセルを {踏|ふ}む。")).toBe(true);
    expect(exampleUsesWord({ headword: "〜街", reading: "がい" }, "{商店街|しょうてんがい}で {買|か}う。")).toBe(true);
    expect(exampleUsesWord({ headword: "食べる", reading: "たべる" }, "{水|みず}を {飲|の}む。")).toBe(false);
  });
});

describe("checkWordExtra", () => {
  it("flags unknown topics as warnings and missing furigana as errors", () => {
    const r = checkWordExtra({
      headword: "猫",
      reading: "ねこ",
      examples: [{ ja: "猫が {好|す}きです。", vi: "Tôi thích mèo." }],
      topics: ["animals", "pets"],
    });
    expect(r.errors.join()).toContain("thiếu furigana");
    expect(r.warnings.join()).toContain("pets");
  });
});

describe("checkKanjiVi", () => {
  it("requires upper-case single syllables", () => {
    const r = checkKanjiVi({ character: "日", han_viet: ["nhật", "NHẬT BẢN"], meaning_vi: "mặt trời, ngày", mnemonic_vi: "" });
    expect(r.errors.length).toBe(2);
  });
});

describe("checkJapanese", () => {
  it("accepts a lone Ａ/Ｂ label line but flags other text with no Japanese", () => {
    const r = { errors: [] as string[], warnings: [] as string[] };
    checkJapanese("Ａ", "label", r);
    expect(r.warnings).toEqual([]);
    checkJapanese("hello", "latin", r);
    expect(r.warnings.length).toBe(1);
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

describe("checkMockQuestionShape", () => {
  const q = (mondai_type: string, stem: string, options = ["あ", "い", "う", "え"]) => ({
    mondai_type,
    stem,
    options,
    answer: 0,
    explanation_vi: "Giải thích.",
  });
  const errors = (x: ReturnType<typeof q>) => checkMockQuestionShape(x, "câu").errors;

  it("wants one underlined kanji word without furigana for kanji readings, and kana options", () => {
    expect(errors(q("kanji_reading", "__毎朝__ コーヒーを のみます。", ["まいあさ", "まいばん", "まいにち", "まいしゅう"]))).toEqual([]);
    expect(errors(q("kanji_reading", "__{毎朝|まいあさ}__ のみます。")).join()).toContain("không được có furigana");
    expect(errors(q("kanji_reading", "{毎朝|まいあさ} のみます。")).join()).toContain("gạch chân");
    expect(errors(q("kanji_reading", "__毎朝__ のみます。", ["毎朝", "まいばん", "まいにち", "まいしゅう"])).join()).toContain("bằng kana");
  });

  it("wants a kana target for orthography, a blank for context, and the bare word for usage", () => {
    expect(errors(q("orthography", "__てれび__ を みます。"))).toEqual([]);
    expect(errors(q("orthography", "__{安|やす}い__ です。")).join()).toContain("kana");
    expect(errors(q("context", "{窓|まど}を （　） ください。"))).toEqual([]);
    expect(errors(q("grammar_form", "{窓|まど}を ください。")).join()).toContain("（　）");
    expect(errors(q("usage", "「{中止|ちゅうし}」", ["{雨|あめ}で {試合|しあい}が {中止|ちゅうし}に なった。", "{中止|ちゅうし}する。", "{中止|ちゅうし}だ。", "{中止|ちゅうし}の ため。"]))).toEqual([]);
  });

  it("counts options and wants audio for the spoken mondai", () => {
    expect(errors(q("comprehension", "なぜですか。", ["あ", "い", "う"])).join()).toContain("cần 4 lựa chọn");
    const spoken = { ...q("listening_response", "いちばん いい へんじを えらんで ください。", ["はい。", "いいえ。", "どうも。"]) };
    expect(errors(spoken).join()).toContain("audio_script");
    expect(
      errors({ ...spoken, audio_script: [{ speaker: "男", voice: "male" as const, text: "お{元気|げんき}ですか。" }] } as ReturnType<typeof q>),
    ).toEqual([]);
  });
});
