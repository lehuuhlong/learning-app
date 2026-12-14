import { describe, expect, it } from "vitest";

import { estimateCost, planRequests, readPlanLines, readResponse, systemPrompt, userPrompt, type Job } from "./generate";

const kanjiJob = (character: string): Job => ({ key: character, input: { character, on: [], kun: [], en: ["x"] } });
const kanjiItem = (character: string, hv = "THỬ") => ({
  character,
  han_viet: [hv],
  meaning_vi: "thử nghiệm",
  mnemonic_vi: "Mẹo nhớ.",
});

describe("planRequests", () => {
  it("groups small items and keeps ids stable", () => {
    const jobs = Array.from({ length: 30 }, (_, i) => kanjiJob(String.fromCharCode(0x4e00 + i)));
    const requests = planRequests("kanji", jobs, "kanji-N3");
    expect(requests.map((r) => r.jobs.length)).toEqual([25, 5]);
    expect(requests.map((r) => r.id)).toEqual(["kanji-N3-0001", "kanji-N3-0002"]);
    expect(planRequests("grammar", [{ key: "a", input: {} }, { key: "b", input: {} }], "g")).toHaveLength(2);
  });
});

describe("readResponse", () => {
  const jobs = [kanjiJob("政"), kanjiJob("議"), kanjiJob("化")];

  it("matches items by key, whatever their order", () => {
    const text = JSON.stringify({ items: [kanjiItem("議"), kanjiItem("政")] });
    const results = readResponse("kanji", jobs, text);
    expect(results.map((r) => [r.key, r.ok])).toEqual([["政", true], ["議", true], ["化", false]]);
    expect(results[2]).toMatchObject({ error: "Thiếu mục này trong kết quả" });
  });

  it("passes QA reports through and rejects bad shapes", () => {
    const text = JSON.stringify({ items: [kanjiItem("政", "chính"), { character: "議" }, kanjiItem("化")] });
    const [lower, broken, good] = readResponse("kanji", jobs, text);
    expect(lower?.ok && lower.report.errors.join()).toContain("phải viết hoa");
    expect(broken?.ok).toBe(false);
    expect(good?.ok && good.report.errors).toEqual([]);
  });

  it("handles output that is not JSON", () => {
    expect(readResponse("kanji", jobs, "xin lỗi").every((r) => !r.ok)).toBe(true);
    expect(readResponse("kanji", jobs, "{}").every((r) => !r.ok)).toBe(true);
  });

  it("takes the single item of a one-job request whatever its key", () => {
    const listening = {
      slug: "n4-nghe-thu",
      title: "テスト",
      format: "task",
      lines: [{ speaker: "ナレーター", voice: "narrator", text: "{何|なに}を {買|か}いますか。" }],
      translation_vi: "Người đó sẽ mua gì?",
      questions: [
        { mondai_type: "listening_task", stem: "{何|なに}を {買|か}いますか。", options: ["パン", "みず"], answer: 0, explanation_vi: "Người đó nói sẽ mua bánh mì." },
      ],
    };
    const [r] = readResponse("listening", [{ key: "task: mua sắm", input: {} }], JSON.stringify({ items: [listening] }));
    expect(r?.ok).toBe(true);
  });
});

describe("prompts and estimates", () => {
  it("builds the same system prompt for the same input, so it can be cached", () => {
    expect(systemPrompt("words", "N4", "ví dụ")).toBe(systemPrompt("words", "N4", "ví dụ"));
    expect(systemPrompt("words", "N4", null)).toContain("JLPT N4");
    expect(userPrompt("kanji", [kanjiJob("政")])).toBe('Hãy soạn mục sau:\n{"character":"政","on":[],"kun":[],"en":["x"]}');
  });

  it("halves the estimate for the Batch API", () => {
    const requests = planRequests("kanji", [kanjiJob("政"), kanjiJob("議")], "k");
    const direct = estimateCost({ kind: "kanji", model: "claude-opus-5-5", requests, systemTokens: 1000, batch: false });
    const batch = estimateCost({ kind: "kanji", model: "claude-opus-5-5", requests, systemTokens: 1000, batch: true });
    expect(batch.low).toBeCloseTo(direct.low / 2);
    expect(direct.high).toBeGreaterThan(direct.low);
  });

  it("reads plan files", () => {
    expect(readPlanLines("# ghi chú\n\n〜てもいい ;; xin phép\nmedium ;; thư\n")).toEqual([
      ["〜てもいい", "xin phép"],
      ["medium", "thư"],
    ]);
  });
});
