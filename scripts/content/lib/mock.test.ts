import { describe, expect, it } from "vitest";

import { checkMockPart } from "../../../src/lib/content/qa";
import { mockTestSchema, type MockPart } from "../../../src/lib/content/schema";

import { readResponse } from "./generate";
import { assembleMockTest, mockJobs, mockKeys, mockOutputTokens, type MockJobInput } from "./mock";
import { blueprintFor, MOCK_LEVELS, questionCount, totalMinutes, type Blueprint } from "./mock-blueprints";

const words = [
  { headword: "会議", reading: "かいぎ", meaning_vi: "cuộc họp", pos: ["noun"] },
  { headword: "準備", reading: "じゅんび", meaning_vi: "chuẩn bị", pos: ["noun", "verb-3"] },
  { headword: "しかし", reading: "しかし", meaning_vi: "tuy nhiên", pos: ["conjunction"] },
  { headword: "ノート", reading: "ノート", meaning_vi: "vở", pos: ["noun"] },
];
const hints = { words, grammar: ["〜うちに", "〜ように", "〜ばかり"] };

/** A question of the right type and layout, as a careful writer would return it. */
function question(type: string, blank?: number) {
  const three = type === "listening_expression" || type === "listening_response";
  const stems: Record<string, string> = {
    kanji_reading: "__会議__は {三時|さんじ}からです。",
    orthography: "あしたは __かいぎ__ です。",
    paraphrase: "__じゅんび__ が できました。",
    usage: "{準備|じゅんび}",
    sentence_order: "{机|つくえ}の ＿＿＿ ＿＿＿ ★ ＿＿＿ あります。",
    text_grammar: `［${blank ?? 0}］に {入|はい}るものはどれですか。`,
  };
  const options = type === "kanji_reading" ? ["かいぎ", "かいき", "がいぎ", "かいぎい"] : type === "usage" ? ["{準備|じゅんび}を する。", "{準備|じゅんび}が いい。", "{準備|じゅんび}だ。", "{準備|じゅんび}の ため。"] : ["あ", "い", "う", "え"];
  return {
    mondai_type: type,
    stem: stems[type] ?? "（　）に {入|はい}る ものは どれですか。",
    options: three ? options.slice(0, 3) : options,
    answer: type === "sentence_order" ? 2 : 1,
    explanation_vi: "Giải thích vì sao đáp án này đúng.",
    ...(three ? { audio_script: [{ speaker: "男", voice: "male" as const, text: "{何|なん}と {言|い}いますか。" }] } : {}),
    ...(type === "sentence_order" ? { meta: { order: [1, 0, 2, 3] } } : {}),
  };
}

function partFor(input: MockJobInput): MockPart {
  let blank = 0;
  return {
    groups: input.groups.map((count) => ({
      ...(input.passage?.kind === "reading"
        ? {
            passage: {
              title: "{手紙|てがみ}",
              paragraphs: [input.blanks ? input.blanks.map((n) => `{文|ぶん}［${n}］`).join("、") : "{今日|きょう}は いい {天気|てんき}です。"],
              translation_vi: "Bản dịch tiếng Việt của bài.",
            },
          }
        : {}),
      ...(input.passage?.kind === "listening"
        ? {
            passage: {
              title: "{会話|かいわ}",
              lines: [{ speaker: "ナレーター", voice: "narrator" as const, text: "{男|おとこ}の {人|ひと}が {話|はな}して います。" }],
              translation_vi: "Người đàn ông đang nói.",
            },
          }
        : {}),
      questions: Array.from({ length: count }, () => question(input.mondai_type, input.blanks?.[blank++])),
    })),
  };
}

function fullParts(bp: Blueprint): Record<string, MockPart> {
  return Object.fromEntries(mockJobs(bp, 1, hints).map((j) => [j.key, partFor(j.input as MockJobInput)]));
}

describe("blueprints", () => {
  it("follow the JLPT papers: total minutes and question counts", () => {
    const shape = MOCK_LEVELS.map((l) => {
      const bp = blueprintFor(l)!;
      return [l, totalMinutes(bp), questionCount(bp)];
    });
    expect(shape).toEqual([
      ["N4", 115, 85],
      ["N3", 140, 102],
      ["N2", 155, 99],
      ["N1", 165, 98],
    ]);
  });

  it("score every paper in a section of the scale, out of 180", () => {
    for (const level of MOCK_LEVELS) {
      const bp = blueprintFor(level)!;
      for (const p of bp.papers) expect(bp.scoring.sections).toHaveProperty(p.scoring_section);
      expect(Object.values(bp.scoring.sections).reduce((a, b) => a + b, 0)).toBe(180);
    }
    expect(blueprintFor("N5")).toBeNull();
  });
});

describe("mockJobs", () => {
  const bp = blueprintFor("N3")!;

  it("makes one job per mondai with the hints it needs", () => {
    const jobs = mockJobs(bp, 1, hints);
    expect(jobs.map((j) => j.key)).toEqual(mockKeys(bp));
    const byKey = Object.fromEntries(jobs.map((j) => [j.key, j.input as MockJobInput]));
    expect(byKey["vocabulary-1"]?.words?.join()).not.toContain("しかし");
    expect(byKey["vocabulary-1"]?.words?.join()).not.toContain("ノート");
    expect(byKey["grammar-1"]?.grammar?.length).toBe(3);
    // Blanks are numbered as the test runner numbers the grammar paper: 13 + 5 questions come first.
    expect(byKey["grammar-3"]?.blanks).toEqual([19, 20, 21, 22, 23]);
    expect(byKey["reading-5"]?.themes).toHaveLength(2);
  });

  it("is stable, gives each passage its own theme, and skips finished mondai", () => {
    const a = mockJobs(bp, 1, hints);
    expect(mockJobs(bp, 1, hints)).toEqual(a);
    expect(mockJobs(bp, 2, hints)).not.toEqual(a);
    const themes = a.flatMap((j) => (j.input as MockJobInput).themes ?? []);
    expect(new Set(themes).size).toBe(themes.length);
    const rest = mockJobs(bp, 1, hints, new Set(["vocabulary-1", "listening-5"]));
    expect(rest.map((j) => j.key)).toEqual(a.map((j) => j.key).filter((k) => k !== "vocabulary-1" && k !== "listening-5"));
    expect(rest.find((j) => j.key === "reading-5")).toEqual(a.find((j) => j.key === "reading-5"));
  });

  it("estimates more output for long passages than for a vocabulary mondai", () => {
    const n1 = Object.fromEntries(mockJobs(blueprintFor("N1")!, 1, hints).map((j) => [j.key, j.input]));
    expect(mockOutputTokens(n1["reading-10"]!)).toBeGreaterThan(mockOutputTokens(n1["language-1"]!));
  });
});

describe("checkMockPart and readResponse", () => {
  const job = mockJobs(blueprintFor("N4")!, 1, hints).find((j) => j.key === "grammar_reading-3")!;
  const input = job.input as MockJobInput;

  it("accepts a part with the planned groups, counts and blanks", () => {
    expect(input.blanks).toEqual([18, 19, 20, 21]);
    const [r] = readResponse("mock", [job], JSON.stringify({ items: [partFor(input)] }));
    expect(r?.ok && r.report.errors).toEqual([]);
  });

  it("reports a wrong question count, type or missing blank", () => {
    const part = partFor(input);
    part.groups[0]!.questions.pop();
    expect(checkMockPart(part, input).errors.join()).toContain("cần 4 câu, có 3");

    const typed = partFor(input);
    typed.groups[0]!.questions[0]!.mondai_type = "grammar_form";
    expect(checkMockPart(typed, input).errors.join()).toContain("dạng câu phải là text_grammar");

    const blanks = partFor(input);
    blanks.groups[0]!.passage!.paragraphs = ["{文|ぶん}［18］、［19］、［21］"];
    expect(checkMockPart(blanks, input).errors.join()).toContain("［20］");
  });

  it("reports a missing passage and too many groups", () => {
    const part = partFor(input);
    delete part.groups[0]!.passage;
    expect(checkMockPart(part, input).errors.join()).toContain("thiếu bài đọc");
    const two = partFor(input);
    two.groups.push(two.groups[0]!);
    expect(checkMockPart(two, input).errors.join()).toContain("cần 1 nhóm câu, có 2");
  });
});

describe("assembleMockTest", () => {
  it("lists what is missing until every mondai is there", () => {
    const bp = blueprintFor("N2")!;
    const parts = fullParts(bp);
    delete parts["reading-11"];
    expect(assembleMockTest(bp, 1, parts)).toEqual({ missing: ["reading-11"] });
  });

  it("builds a test the loader accepts, in the blueprint's order", () => {
    for (const level of MOCK_LEVELS) {
      const bp = blueprintFor(level)!;
      const done = assembleMockTest(bp, 3, fullParts(bp));
      if (!("test" in done)) throw new Error(`missing ${done.missing.join()}`);
      const test = mockTestSchema.parse(done.test);
      expect(test.slug).toBe(`${level.toLowerCase()}-de-03`);
      expect(test.sections.map((s) => s.key)).toEqual(bp.papers.map((p) => p.key));
      expect(test.sections.flatMap((s) => s.groups.flatMap((g) => g.questions))).toHaveLength(questionCount(bp));
      for (const s of test.sections) expect(test.scoring.sections).toHaveProperty(s.scoring_section);
    }
  });

  it("fills in titles, blank numbers and listening item numbers", () => {
    const bp = blueprintFor("N3")!;
    const done = assembleMockTest(bp, 1, fullParts(bp));
    if (!("test" in done)) throw new Error("incomplete");
    const grammar = done.test.sections.find((s) => s.key === "grammar")!;
    expect(grammar.groups.map((g) => g.title)).toEqual(["問題1 Chọn ngữ pháp", "問題2 Sắp xếp câu", "問題3 Ngữ pháp trong đoạn văn"]);
    expect(grammar.groups[2]?.instructions_vi).toContain("［19］～［23］");
    const listening = done.test.sections.find((s) => s.key === "listening")!;
    expect(listening.groups.slice(0, 3).map((g) => g.passage?.title)).toEqual(["1番", "2番", "3番"]);
    expect(listening.groups.at(-1)?.passage).toBeUndefined();
  });
});
