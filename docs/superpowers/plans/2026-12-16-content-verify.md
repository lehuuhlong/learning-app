# content:verify: Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lệnh `npm run content:verify` cho Claude giải lại mọi câu trắc nghiệm trong `content/` mà không thấy đáp án, lưu kết quả từng câu vào `content/verify.json` và liệt kê các câu cần người xem trong một báo cáo.

**Architecture:** Phần thuần (gom câu hỏi, chia yêu cầu, prompt, đọc kết quả, sổ kết quả, báo cáo) nằm trong `scripts/content/lib/verify-*.ts` và có unit test. `scripts/content/verify.ts` chỉ làm I/O: đọc tệp, gọi API, ghi tệp. Cách gọi API giống hệt `content:generate` (Batch API, structured outputs, adaptive thinking, gửi lại riêng từng yêu cầu khi bị từ chối), dùng các helper chung được tách ra `scripts/content/lib/claude.ts`.

**Tech Stack:** TypeScript strict (ESM, chạy bằng tsx), `@anthropic-ai/sdk` 1.20 (`messages.batches`, `beta.messages.stream`, `zodOutputFormat`), zod 4, Vitest.

**Spec:** [docs/ROADMAP.md](../../ROADMAP.md) mục 1.7 và 1.8, cùng phần Thiết kế dưới đây.

## Thiết kế

- **Câu được kiểm tra:** mọi câu trắc nghiệm có `answer` gồm bài tập ngữ pháp (`content/grammar`), câu hỏi bài đọc và bài nghe (`content/reading`, `content/listening`), và câu trong đề thi thử (`content/mock-tests`). Lúc lập kế hoạch có 1.662 + 246 + 451 = 2.359 câu.
- **Mã câu** dùng đúng như trình nạp, để tra được trong DB và `/admin`: `grammar:<slug>:<n>`, `passage:<slug>:<n>`, `mock:<slug>:<khoá phần>:<số nhóm>:<số câu>`, đếm từ 1.
- **Gửi gì cho AI:** cấp độ, dạng câu, đề, các lựa chọn, lời nghe (`audio_script`), và bài đọc hoặc lời thoại đi kèm. **Không bao giờ gửi** `answer`, `explanation_vi`, `meta` (thứ tự đúng của câu sắp xếp), `translation_vi`.
- **AI trả về** cho từng câu: lựa chọn đúng nhất, độ chắc (`high`, `medium`, `low`), lý do ngắn, và vấn đề của đề nếu có. Kết quả theo structured output.
- **Đánh giá:** AI chọn khác đáp án thì là *AI chọn khác*. AI chọn đúng nhưng không chắc, hoặc thấy đề có vấn đề, thì là *AI chưa chắc*. Còn lại là *khớp*.
- **Sổ kết quả** `content/verify.json` được commit, mỗi câu một dòng, sắp theo mã. Mỗi mục lưu mã băm của những gì đã gửi cộng với đáp án, nên khi câu được sửa (đề, lựa chọn, bài, đáp án) thì mã băm đổi và câu được kiểm tra lại. Lần chạy sau chỉ gửi câu mới hoặc câu đã đổi.
- **Báo cáo** `content/.work/verify/report.md` (không commit, viết lại sau mỗi lần chạy, viết bằng `--report` mà không gọi API) liệt kê câu *AI chọn khác* và *AI chưa chắc*: đề thi thử trước, rồi từ N1 xuống N5.
- **Bỏ qua:** sau khi xem, nếu đáp án trong tệp vẫn đúng thì `--accept <mã>` đánh dấu câu đó *đã bỏ qua* cho tới khi nó thay đổi.
- **Sửa ở đâu:** trong tệp ở `content/` (nguồn mà lệnh đọc), rồi `content:load`. Lệnh không đổi trạng thái gì trong DB.
- **Mặc định:** model `--model`, rồi `AI_MODEL`, rồi `claude-opus-5-5`; effort `high`; Batch API. Mỗi yêu cầu chứa tối đa 20 câu hoặc 6.000 ký tự; câu của cùng một bài luôn đi chung một yêu cầu.

## Global Constraints

- Node ≥ 22, TypeScript strict có `noUncheckedIndexedAccess`, ESM; script chạy bằng `tsx`. Trong `scripts/content/lib` import từ `src/` bằng đường dẫn tương đối (`../../../src/lib/...`), như code hiện có.
- `scripts/content/lib/*.ts` thuần: không đọc ghi tệp, không gọi mạng (riêng `claude.ts` gọi API). I/O chỉ nằm ở `scripts/content/verify.ts`.
- Mỗi yêu cầu API: `thinking: { type: "adaptive" }`, `output_config: { effort, format }` với format lấy từ `zodOutputFormat(verifyOutputSchema)`, system prompt có `cache_control: { type: "ephemeral" }`. Yêu cầu trong batch không có `fallbacks`; yêu cầu gửi trực tiếp và yêu cầu gửi lại thì stream, có `betas: ["server-side-fallback-2026-07-01"]` và `fallbacks: "default"`.
- Không gửi gì nếu thiếu `--yes`. Chạy thử (không `--yes`) không ghi tệp nào.
- Chi phí: dùng `messageCostUsd` (`src/lib/ai/pricing.ts`), nhân 0,5 cho batch.
- Chữ người dùng thấy (console, báo cáo) viết bằng tiếng Việt; comment trong code viết bằng tiếng Anh.
- Số in ra (console, báo cáo) dùng `toLocaleString()` như `generate.ts`, nên 2359 in thành `2,359`.
- Tệp làm việc nằm trong `content/.work/verify/` (đã được `.gitignore` bỏ qua qua dòng `/content/.work`).

## Review Focus

1. **Câu nghe chỉ có 3 lựa chọn mà AI trả `choice: 3`:** coi là lỗi đọc kết quả, không ghi gì, câu vẫn chờ kiểm tra. Test: Task 3, `rejects a choice the question does not have`.
2. **Yêu cầu bị từ chối, bị cắt hoặc lỗi API:** câu của yêu cầu đó không bao giờ được ghi là *khớp*, và lần chạy sau gửi lại. Test: Task 4, `leaves failed questions unchecked, so the next run sends them again`.
3. **Câu được sửa sau khi đã kiểm tra** (đổi đáp án, lựa chọn hoặc bài), kể cả câu đã *bỏ qua*: phải được gửi lại. Test: Task 2, `changes with the answer, an option or the passage`; Task 4, `sends new and changed questions only, unless asked to recheck`.
4. **Chạy một phần bằng `--only`, `--level` hoặc `--limit`:** không được xoá kết quả của các câu nằm ngoài lần chạy. Test: Task 4, `keeps verdicts of questions outside this run and drops questions that no longer exist`.
5. **Dạng `listening_expression` và `listening_response`:** phải gửi kèm lời nghe, nếu không AI không có gì để giải. Test: Task 3, `includes what the learner hears for spoken questions`.

---

## File Structure

| Tệp | Việc |
|---|---|
| Create `scripts/content/lib/claude.ts` | Helper API dùng chung, chuyển từ `generate.ts` sang: client, pool, answerText, chờ batch, đọc kết quả batch, stream có fallback |
| Create `scripts/content/lib/claude.test.ts` | Test `answerText`, `pool` |
| Modify `scripts/content/generate.ts` | Dùng `./lib/claude`; hành vi giữ nguyên |
| Create `scripts/content/lib/verify.fixtures.ts` | Bộ nội dung nhỏ dùng chung cho các test verify |
| Create `scripts/content/lib/verify-questions.ts` (+ `.test.ts`) | Gom câu hỏi, mã băm, chia yêu cầu |
| Create `scripts/content/lib/verify-prompt.ts` (+ `.test.ts`) | System prompt, user prompt, schema kết quả, đọc kết quả, ước tính chi phí |
| Create `scripts/content/lib/verify-record.ts` (+ `.test.ts`) | Đánh giá, sổ kết quả, câu chờ kiểm tra, bỏ qua, danh sách cần xem, thống kê |
| Create `scripts/content/lib/verify-report.ts` (+ `.test.ts`) | Báo cáo Markdown |
| Create `scripts/content/verify.ts` | CLI |
| Modify `package.json` | Script `content:verify` |
| Modify `content/README.md` | Mục "Kiểm tra đáp án" |

---

### Task 1: Tách helper API dùng chung

**Files:**
- Create: `scripts/content/lib/claude.ts`
- Create: `scripts/content/lib/claude.test.ts`
- Modify: `scripts/content/generate.ts` (bỏ `FALLBACK_BETA`, `client`, `pool`, `answerText`, `sleep`; viết lại `sendDirect`, `collectBatch`)

**Interfaces:**
- Produces:
  - `FALLBACK_BETA = "server-side-fallback-2026-07-01"`
  - `client(): Anthropic`
  - `pool<T>(items: T[], size: number, run: (item: T) => Promise<void>): Promise<void>`
  - `answerText(content: readonly { type: string; text?: string }[]): string`
  - `waitForBatch(api: Anthropic, id: string, pollMs: number): Promise<void>`: in tiến độ `  ${processing_status}: ${succeeded} xong, ${processing} đang chạy, ${errored} lỗi` mỗi lần hỏi, như hiện nay
  - `batchMessages(api: Anthropic, id: string): Promise<Map<string, Anthropic.Message>>`: message của mọi yêu cầu `succeeded`, theo `custom_id`
  - `streamWithFallback(api: Anthropic, params: Omit<Parameters<Anthropic["beta"]["messages"]["stream"]>[0], "betas" | "fallbacks">)`: `api.beta.messages.stream({ ...params, betas: [FALLBACK_BETA], fallbacks: "default" }).finalMessage()`

- [ ] **Step 1: Viết test (thất bại)**

```ts
// scripts/content/lib/claude.test.ts
import { describe, expect, it } from "vitest";

import { answerText, pool } from "./claude";

describe("answerText", () => {
  it("joins the text blocks and skips the rest", () => {
    expect(answerText([{ type: "thinking" }, { type: "text", text: '{"a"' }, { type: "text", text: ":1}" }])).toBe('{"a":1}');
  });

  it("keeps only what comes after the last fallback switch", () => {
    expect(answerText([{ type: "text", text: "bị cắt" }, { type: "fallback" }, { type: "text", text: "trả lời" }])).toBe("trả lời");
  });
});

describe("pool", () => {
  it("runs every item, never more than `size` at a time", async () => {
    let running = 0;
    let peak = 0;
    const done: number[] = [];
    await pool([1, 2, 3, 4, 5], 2, async (n) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      done.push(n);
      running -= 1;
    });
    expect(done.sort()).toEqual([1, 2, 3, 4, 5]);
    expect(peak).toBe(2);
  });
});
```

- [ ] **Step 2: Chạy, thấy thất bại**

Run: `npx vitest run scripts/content/lib/claude.test.ts`
Expected: FAIL, không tìm thấy module `./claude`.

- [ ] **Step 3: Tạo `scripts/content/lib/claude.ts`** bằng cách chuyển nguyên `FALLBACK_BETA`, `client`, `pool`, `answerText` và vòng chờ trong `collectBatch` từ `generate.ts` sang. `batchMessages` lặp `await api.messages.batches.results(id)` và chỉ giữ các mục có `entry.result.type === "succeeded"`.

- [ ] **Step 4: Cho `generate.ts` dùng helper mới**, giữ nguyên hành vi: `sendDirect` gọi `streamWithFallback(api, params(state, req, maxTokens))`. `collectBatch` gọi `waitForBatch` rồi `batchMessages`, và gán `{ results: [], costUsd: 0, retry: "error" }` cho mọi yêu cầu không có message.

- [ ] **Step 5: Kiểm tra**

Run: `npx vitest run scripts/content/lib/claude.test.ts && npm run typecheck && npm run lint && npm test`
Expected: tất cả PASS.

Run: `npm run -s content:generate -- mnemonics --level N3`
Expected: vẫn in `Soạn 367 mục mnemonics N3 trong 13 yêu cầu (claude-opus-5-5, effort high).` và `khoảng $0.39 đến $1.20.`

- [ ] **Step 6: Commit**

```bash
git add scripts/content/lib/claude.ts scripts/content/lib/claude.test.ts scripts/content/generate.ts
git commit -m "refactor(content): share the Claude API helpers between scripts"
```

---

### Task 2: Gom câu hỏi, mã băm, chia yêu cầu

**Files:**
- Create: `scripts/content/lib/verify.fixtures.ts`
- Create: `scripts/content/lib/verify-questions.ts`
- Test: `scripts/content/lib/verify-questions.test.ts`

**Interfaces:**
- Consumes: các kiểu `ChoiceQuestion`, `GrammarContent`, `ReadingContent`, `ListeningContent`, `MockTestContent` từ `src/lib/content/schema.ts`; `Level` từ `./open-data`.
- Produces:
  - `type ContentFile<T> = { file: string; items: T[] }`: `file` là đường dẫn tính từ `content/`, ví dụ `grammar/N4-01.json`
  - `type ContentSet = { grammar: ContentFile<GrammarContent>[]; reading: ContentFile<ReadingContent>[]; listening: ContentFile<ListeningContent>[]; mock: ContentFile<MockTestContent>[] }`
  - `type VerifyQuestion = { key: string; level: Level; file: string; contextId: string | null; context: string | null; question: ChoiceQuestion; hash: string }`
  - `type VerifyRequest = { id: string; questions: VerifyQuestion[] }`
  - `collectQuestions(content: ContentSet): VerifyQuestion[]`: theo thứ tự grammar, reading, listening, mock, rồi đến thứ tự trong tệp
  - `questionHash(q: { context: string | null; question: ChoiceQuestion }): string`
  - `unitsOf(questions: VerifyQuestion[]): VerifyQuestion[][]`
  - `planVerifyRequests(questions: VerifyQuestion[], limits?: { maxQuestions: number; maxChars: number }): VerifyRequest[]`, mặc định `{ maxQuestions: 20, maxChars: 6000 }`

- [ ] **Step 1: Viết bộ dữ liệu mẫu**

```ts
// scripts/content/lib/verify.fixtures.ts
/** A small content set for the verify tests: one of each source of questions. */
import type {
  ChoiceQuestion,
  GrammarContent,
  ListeningContent,
  MockTestContent,
  ReadingContent,
} from "../../../src/lib/content/schema";

import type { ContentSet } from "./verify-questions";

export const choice = (over: Partial<ChoiceQuestion> = {}): ChoiceQuestion => ({
  mondai_type: "grammar_form",
  stem: "{雨|あめ}が {降|ふ}って（　）{行|い}きます。",
  options: ["も", "は", "が", "を"],
  answer: 0,
  explanation_vi: "Dù trời mưa vẫn đi.",
  ...over,
});

const grammar: GrammarContent = {
  slug: "n4-te-mo",
  pattern: "〜ても",
  meaning_vi: "dù",
  formation: "Vて + も",
  explanation_md: "Dù… vẫn…",
  nuance_md: "",
  examples: [
    { ja: "{雨|あめ}が {降|ふ}っても {行|い}きます。", vi: "Dù mưa tôi vẫn đi." },
    { ja: "{高|たか}くても {買|か}います。", vi: "Dù đắt tôi vẫn mua." },
  ],
  confusables: [],
  exercises: [choice(), choice({ options: ["が", "も", "を", "に"], answer: 1 })],
};

const reading: ReadingContent = {
  slug: "n3-doc-thu",
  title: "{手紙|てがみ}",
  format: "short",
  estimated_minutes: 3,
  paragraphs: ["{先週|せんしゅう}、{京都|きょうと}へ {行|い}きました。", "{雨|あめ}でしたが、{楽|たの}しかったです。"],
  translation_vi: "Tuần trước tôi đi Kyoto. Trời mưa nhưng vui.",
  questions: [
    choice({ mondai_type: "comprehension", stem: "どこへ {行|い}きましたか。", options: ["{京都|きょうと}", "{大阪|おおさか}", "{東京|とうきょう}", "{奈良|なら}"] }),
    choice({ mondai_type: "comprehension", stem: "{天気|てんき}は どうでしたか。", options: ["{晴|は}れ", "{雨|あめ}", "{雪|ゆき}", "くもり"], answer: 1 }),
  ],
};

const listening: ListeningContent = {
  slug: "n5-nghe-thu",
  title: "{買|か}い{物|もの}",
  format: "task",
  estimated_minutes: 2,
  lines: [
    { speaker: "ナレーター", voice: "narrator", text: "{女|おんな}の{人|ひと}は {何|なに}を {買|か}いますか。" },
    { speaker: "女の人", voice: "female", text: "パンを {買|か}います。" },
  ],
  translation_vi: "Người phụ nữ mua gì? Tôi mua bánh mì.",
  questions: [choice({ mondai_type: "listening_task", stem: "{何|なに}を {買|か}いますか。", options: ["パン", "みず", "たまご", "にく"] })],
};

const mock: MockTestContent = {
  slug: "n5-de-01",
  level: "N5",
  title: "Đề thi thử N5 số 1",
  description: "",
  scoring: { sections: { language: 120, listening: 60 }, pass_total: 80, pass_section: 19 },
  sections: [
    {
      key: "vocabulary",
      title: "Từ vựng",
      minutes: 20,
      scoring_section: "language",
      groups: [
        {
          title: "問題1 Cách đọc kanji",
          instructions_vi: "",
          section: "vocabulary",
          questions: [
            choice({ mondai_type: "kanji_reading", stem: "__山__に のぼります。", options: ["やま", "かわ", "うみ", "そら"] }),
            choice({ mondai_type: "kanji_reading", stem: "__川__で あそびます。", options: ["やま", "かわ", "うみ", "そら"], answer: 1 }),
          ],
        },
      ],
    },
    {
      key: "listening",
      title: "Nghe",
      minutes: 30,
      scoring_section: "listening",
      groups: [
        {
          title: "問題1 Nghe hiểu nhiệm vụ",
          instructions_vi: "",
          section: "listening",
          passage: {
            kind: "listening",
            title: "{会話|かいわ}",
            lines: [{ speaker: "男の人", voice: "male", text: "コーヒーを ください。" }],
            translation_vi: "",
          },
          questions: [
            choice({ mondai_type: "listening_task", stem: "{男|おとこ}の{人|ひと}は {何|なに}を {飲|の}みますか。", options: ["コーヒー", "おちゃ", "みず", "ジュース"] }),
          ],
        },
        {
          title: "問題4 Trả lời nhanh",
          instructions_vi: "",
          section: "listening",
          questions: [
            choice({
              mondai_type: "listening_response",
              stem: "いちばん いい {返事|へんじ}を {選|えら}んで ください。",
              options: ["はい、どうぞ。", "いいえ、けっこうです。", "どういたしまして。"],
              audio_script: [{ speaker: "女", voice: "female", text: "この いす、つかっても いいですか。" }],
            }),
          ],
        },
      ],
    },
  ],
};

export const content: ContentSet = {
  grammar: [{ file: "grammar/N4-01.json", items: [grammar] }],
  reading: [{ file: "reading/N3-01.json", items: [reading] }],
  listening: [{ file: "listening/N5-01.json", items: [listening] }],
  mock: [{ file: "mock-tests/N5-01.json", items: [mock] }],
};

/** Keys of `content`, in collection order. */
export const KEYS = [
  "grammar:n4-te-mo:1",
  "grammar:n4-te-mo:2",
  "passage:n3-doc-thu:1",
  "passage:n3-doc-thu:2",
  "passage:n5-nghe-thu:1",
  "mock:n5-de-01:vocabulary:1:1",
  "mock:n5-de-01:vocabulary:1:2",
  "mock:n5-de-01:listening:1:1",
  "mock:n5-de-01:listening:2:1",
];
```

- [ ] **Step 2: Viết test (thất bại)**

```ts
// scripts/content/lib/verify-questions.test.ts
import { describe, expect, it } from "vitest";

import { choice, content, KEYS } from "./verify.fixtures";
import { collectQuestions, planVerifyRequests, questionHash } from "./verify-questions";

const questions = collectQuestions(content);
const byKey = new Map(questions.map((q) => [q.key, q]));

describe("collectQuestions", () => {
  it("uses the loader's question keys, in file order", () => {
    expect(questions.map((q) => q.key)).toEqual(KEYS);
  });

  it("takes the level from the file name, or from the test", () => {
    expect(questions.map((q) => q.level)).toEqual(["N4", "N4", "N3", "N3", "N5", "N5", "N5", "N5", "N5"]);
    expect(byKey.get("grammar:n4-te-mo:1")?.file).toBe("grammar/N4-01.json");
  });

  it("gives each question the passage as the learner reads or hears it", () => {
    const read = byKey.get("passage:n3-doc-thu:2");
    expect(read?.contextId).toBe("passage:n3-doc-thu");
    expect(read?.context).toBe(
      "Bài đọc 「{手紙|てがみ}」:\n{先週|せんしゅう}、{京都|きょうと}へ {行|い}きました。\n{雨|あめ}でしたが、{楽|たの}しかったです。",
    );
    expect(byKey.get("passage:n5-nghe-thu:1")?.context).toBe(
      "Bài nghe 「{買|か}い{物|もの}」:\nナレーター: {女|おんな}の{人|ひと}は {何|なに}を {買|か}いますか。\n女の人: パンを {買|か}います。",
    );
    expect(byKey.get("mock:n5-de-01:listening:1:1")?.contextId).toBe("mock:n5-de-01:listening:1");
    expect(byKey.get("mock:n5-de-01:listening:2:1")?.context).toBeNull();
    expect(byKey.get("grammar:n4-te-mo:1")?.contextId).toBeNull();
  });
});

describe("questionHash", () => {
  const first = byKey.get("grammar:n4-te-mo:1")!;
  const base = { context: first.context, question: first.question };

  it("is stable and matches the collected hash", () => {
    expect(first.hash).toMatch(/^[0-9a-f]{16}$/);
    expect(questionHash(base)).toBe(first.hash);
  });

  it("changes with the answer, an option or the passage", () => {
    expect(questionHash({ ...base, question: { ...first.question, answer: 2 } })).not.toBe(first.hash);
    expect(questionHash({ ...base, question: { ...first.question, options: ["も", "は", "が", "に"] } })).not.toBe(first.hash);
    expect(questionHash({ ...base, context: "Bài đọc 「x」:\ny" })).not.toBe(first.hash);
  });

  it("ignores what is never sent: the explanation and the solved order", () => {
    expect(questionHash({ ...base, question: { ...first.question, explanation_vi: "Khác." } })).toBe(first.hash);
    expect(questionHash({ context: null, question: choice({ meta: { order: [1, 0, 2, 3] } }) })).toBe(
      questionHash({ context: null, question: choice() }),
    );
  });
});

describe("planVerifyRequests", () => {
  it("keeps a passage's questions in one request and packs the rest", () => {
    const requests = planVerifyRequests(questions, { maxQuestions: 3, maxChars: 6000 });
    expect(requests.map((r) => r.questions.map((q) => q.key))).toEqual([
      ["grammar:n4-te-mo:1", "grammar:n4-te-mo:2"],
      ["passage:n3-doc-thu:1", "passage:n3-doc-thu:2", "passage:n5-nghe-thu:1"],
      ["mock:n5-de-01:vocabulary:1:1", "mock:n5-de-01:vocabulary:1:2", "mock:n5-de-01:listening:1:1"],
      ["mock:n5-de-01:listening:2:1"],
    ]);
    expect(requests.map((r) => r.id)).toEqual(["verify-0001", "verify-0002", "verify-0003", "verify-0004"]);
  });

  it("starts a new request when the text grows too long, but never splits a passage", () => {
    const requests = planVerifyRequests(questions, { maxQuestions: 20, maxChars: 1 });
    expect(requests).toHaveLength(8);
    expect(requests.find((r) => r.questions[0]?.key === "passage:n3-doc-thu:1")?.questions.map((q) => q.key)).toEqual([
      "passage:n3-doc-thu:1",
      "passage:n3-doc-thu:2",
    ]);
  });
});
```

- [ ] **Step 3: Chạy, thấy thất bại**

Run: `npx vitest run scripts/content/lib/verify-questions.test.ts`
Expected: FAIL, không tìm thấy module `./verify-questions`.

- [ ] **Step 4: Viết `scripts/content/lib/verify-questions.ts`**
  - Cấp độ lấy từ đầu tên tệp (`N4-01.json` → `N4`) với grammar, reading, listening; lấy từ `test.level` với đề thi. Tên tệp không bắt đầu bằng cấp độ thì `throw new Error(\`${file}: tên tệp phải bắt đầu bằng cấp độ (N5…)\`)`.
  - Bài đọc: `` `Bài đọc 「${title}」:\n${paragraphs.join("\n")}` ``. Bài nghe: `` `Bài nghe 「${title}」:\n${lines.map((l) => `${l.speaker}: ${l.text}`).join("\n")}` ``. Bài trong đề thi dùng `passage.kind`, với `paragraphs ?? []` hoặc `lines ?? []`.
  - `contextId`: `passage:<slug>` cho bài đọc và bài nghe; `mock:<slug>:<khoá phần>:<số nhóm>` cho nhóm đề có bài; `null` khi không có bài.
  - `questionHash`: SHA-256 (`node:crypto`) của `JSON.stringify([context, mondai_type, stem, options, audio_script ?? null, answer])`, lấy 16 ký tự hex đầu.
  - `unitsOf`: các câu liền nhau có cùng `contextId` khác `null` gộp thành một đơn vị; câu không có bài thì mỗi câu một đơn vị.
  - `planVerifyRequests`: xếp lần lượt từng đơn vị vào yêu cầu. Kích thước một đơn vị bằng độ dài bài (tính một lần), cộng độ dài đề, các lựa chọn và lời nghe của mọi câu. Mở yêu cầu mới khi yêu cầu hiện tại đã có câu mà thêm đơn vị sẽ vượt `maxQuestions` hoặc `maxChars`. Mã yêu cầu là `verify-0001`, `verify-0002`…

- [ ] **Step 5: Chạy test, thấy qua**

Run: `npx vitest run scripts/content/lib/verify-questions.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add scripts/content/lib/verify.fixtures.ts scripts/content/lib/verify-questions.ts scripts/content/lib/verify-questions.test.ts
git commit -m "feat(content): collect every multiple-choice question for an answer check"
```

---

### Task 3: Prompt, kết quả của AI, ước tính chi phí

**Files:**
- Create: `scripts/content/lib/verify-prompt.ts`
- Test: `scripts/content/lib/verify-prompt.test.ts`

**Interfaces:**
- Consumes: `VerifyQuestion`, `VerifyRequest`, `unitsOf` (Task 2); `roughTokens` từ `./generate`; `priceFor` từ `src/lib/ai/pricing.ts`.
- Produces:
  - `VERIFY_MAX_TOKENS = 32000`
  - `verdictSchema = z.object({ id: z.string(), choice: z.number().int().min(0).max(3), confidence: z.enum(["high", "medium", "low"]), reason_vi: z.string(), issue_vi: z.string() })`, mỗi trường có `.describe()` ngắn bằng tiếng Việt
  - `verifyOutputSchema = z.object({ items: z.array(verdictSchema) })`
  - `type Verdict = { choice: number; confidence: "high" | "medium" | "low"; reason_vi: string; issue_vi: string }`
  - `type VerdictResult = { key: string; verdict: Verdict } | { key: string; error: string }`
  - `verifySystemPrompt(): string`
  - `verifyUserPrompt(req: VerifyRequest): string`
  - `readVerdicts(req: VerifyRequest, text: string): VerdictResult[]`: theo thứ tự `req.questions`
  - `estimateVerifyCost(opts: { model: string; requests: VerifyRequest[]; batch: boolean }): { low: number; high: number; inputTokens: number; outputTokens: number }`

- [ ] **Step 1: Viết test (thất bại)**

```ts
// scripts/content/lib/verify-prompt.test.ts
import { describe, expect, it } from "vitest";

import { content } from "./verify.fixtures";
import { estimateVerifyCost, readVerdicts, verifySystemPrompt, verifyUserPrompt } from "./verify-prompt";
import { collectQuestions, planVerifyRequests } from "./verify-questions";

const questions = collectQuestions(content);
const all = planVerifyRequests(questions, { maxQuestions: 50, maxChars: 100_000 })[0]!;
const item = (id: string, choice: number, over: Record<string, unknown> = {}) => ({
  id,
  choice,
  confidence: "high",
  reason_vi: "Vì…",
  issue_vi: "",
  ...over,
});

describe("verifySystemPrompt", () => {
  it("is the same for every request, so it caches", () => {
    expect(verifySystemPrompt()).toBe(verifySystemPrompt());
  });

  it("explains the notation of every question type", () => {
    for (const mark of ["{漢字|かんじ}", "__", "（　）", "★", "［n］", "listening_expression", "listening_response"]) {
      expect(verifySystemPrompt()).toContain(mark);
    }
  });
});

describe("verifyUserPrompt", () => {
  const text = verifyUserPrompt(all);

  it("never shows the answer, the explanation or the solved order", () => {
    expect(text).not.toMatch(/answer|explanation|order/);
    expect(text).not.toContain("Dù trời mưa vẫn đi.");
  });

  it("numbers the questions and shows each passage once, before its questions", () => {
    expect(text.startsWith("Hãy giải 9 câu sau.")).toBe(true);
    expect(text).toContain(
      '{"id":"q1","level":"N4","mondai_type":"grammar_form","stem":"{雨|あめ}が {降|ふ}って（　）{行|い}きます。","options":["も","は","が","を"]}',
    );
    expect(text.match(/Bài đọc 「\{手紙\|てがみ\}」/g)).toHaveLength(1);
    expect(text.indexOf("Bài đọc")).toBeLessThan(text.indexOf('"id":"q3"'));
  });

  it("includes what the learner hears for spoken questions", () => {
    expect(text).toContain('"audio":["女: この いす、つかっても いいですか。"]');
  });
});

describe("readVerdicts", () => {
  const twoGrammar = { id: "verify-0001", questions: questions.slice(0, 2) };

  it("maps answers back to question keys, whatever their order", () => {
    expect(readVerdicts(twoGrammar, JSON.stringify({ items: [item("q2", 1), item("q1", 0)] }))).toEqual([
      { key: "grammar:n4-te-mo:1", verdict: { choice: 0, confidence: "high", reason_vi: "Vì…", issue_vi: "" } },
      { key: "grammar:n4-te-mo:2", verdict: { choice: 1, confidence: "high", reason_vi: "Vì…", issue_vi: "" } },
    ]);
  });

  it("reports a missing answer, a bad shape and output that is not JSON", () => {
    const [missing, bad] = readVerdicts(twoGrammar, JSON.stringify({ items: [item("q2", 1, { confidence: "sure" })] }));
    expect(missing).toEqual({ key: "grammar:n4-te-mo:1", error: "Thiếu câu này trong kết quả" });
    expect(bad).toMatchObject({ key: "grammar:n4-te-mo:2" });
    expect(bad && "error" in bad).toBe(true);
    expect(readVerdicts(twoGrammar, "xin lỗi")).toEqual([
      { key: "grammar:n4-te-mo:1", error: "Kết quả không phải JSON hợp lệ" },
      { key: "grammar:n4-te-mo:2", error: "Kết quả không phải JSON hợp lệ" },
    ]);
  });

  it("rejects a choice the question does not have", () => {
    const spoken = questions.find((q) => q.question.mondai_type === "listening_response")!;
    const [r] = readVerdicts({ id: "verify-0001", questions: [spoken] }, JSON.stringify({ items: [item("q1", 3)] }));
    expect(r).toEqual({ key: spoken.key, error: "AI chọn lựa chọn 4 nhưng câu chỉ có 3 lựa chọn" });
  });
});

describe("estimateVerifyCost", () => {
  it("halves the estimate for the Batch API", () => {
    const requests = planVerifyRequests(questions);
    const direct = estimateVerifyCost({ model: "claude-opus-5-5", requests, batch: false });
    const batch = estimateVerifyCost({ model: "claude-opus-5-5", requests, batch: true });
    expect(batch.low).toBeCloseTo(direct.low / 2);
    expect(direct.high).toBeGreaterThan(direct.low);
    expect(direct.outputTokens).toBe(questions.length * 120);
  });
});
```

- [ ] **Step 2: Chạy, thấy thất bại**

Run: `npx vitest run scripts/content/lib/verify-prompt.test.ts`
Expected: FAIL, không tìm thấy module `./verify-prompt`.

- [ ] **Step 3: Viết `scripts/content/lib/verify-prompt.ts`**

System prompt, chép nguyên văn:

```text
Bạn là giáo viên luyện thi JLPT, đang kiểm tra lại đáp án các câu trắc nghiệm của Longtime, một trang học tiếng Nhật miễn phí cho người Việt. Bạn không được xem đáp án dự kiến: hãy tự giải từng câu như một thí sinh giỏi, rồi cho biết bạn chọn lựa chọn nào và chắc chắn đến đâu.

Cách đọc đề:
- {漢字|かんじ} là chữ kanji kèm cách đọc (furigana) mà người học thấy phía trên chữ.
- __từ__ là phần được gạch chân.
- （　） là chỗ trống cần điền.
- sentence_order: đề có bốn ô ＿＿＿, một trong số đó là ★, và options là bốn mảnh. Hãy ghép thành câu đúng, rồi chọn mảnh nằm ở ô ★.
- ［n］ trong bài đọc là chỗ trống số n; câu "［n］に入るものはどれですか" hỏi chỗ trống đó.
- Bài nghe được ghi thành lời thoại "người nói: lời". Với listening_expression và listening_response, audio là những gì người học nghe thấy; các lựa chọn cũng được đọc lên chứ không in ra.
- Mỗi câu ghi cấp độ (N5 đến N1): chọn đáp án đúng nhất theo cách đề JLPT ở cấp đó chấm.

Với mỗi câu, trả về:
- id: chép đúng mã câu (q1, q2…).
- choice: chỉ số (bắt đầu từ 0) của lựa chọn đúng nhất.
- confidence: "high" nếu chắc chắn chỉ có một lựa chọn đúng; "medium" nếu nghiêng về một lựa chọn nhưng lựa chọn khác cũng có thể chấp nhận; "low" nếu không chắc.
- reason_vi: một đến hai câu tiếng Việt nói vì sao chọn.
- issue_vi: chuỗi rỗng nếu câu ổn. Nếu đề có vấn đề làm sai đáp án, ghi ngắn: có hơn một đáp án đúng, không có đáp án nào đúng, câu hỏi không khớp bài đọc hoặc lời thoại, lỗi chính tả, furigana ghi sai cách đọc.

Trả về đúng cấu trúc JSON được yêu cầu, mỗi câu một mục.
```

  - User prompt: dòng đầu là `Hãy giải ${n} câu sau. Câu hỏi nằm cùng khối với một bài đọc hoặc bài nghe thì hỏi về bài đó.`, sau đó mỗi đơn vị (`unitsOf`) là một khối, các khối cách nhau bởi `\n---\n`. Một khối gồm bài (nếu có) rồi mỗi câu một dòng `JSON.stringify({ id, level, mondai_type, stem, options, ...(audio ? { audio } : {}) })`. Trong đó `id` là `q1`, `q2`… theo thứ tự `req.questions`, còn `audio` là `audio_script.map((l) => \`${l.speaker}: ${l.text}\`)`.
  - `readVerdicts`: `JSON.parse` lỗi thì trả `Kết quả không phải JSON hợp lệ` cho mọi câu; không có mảng `items` thì trả `Kết quả thiếu danh sách items`; ghép kết quả theo `id`; không có kết quả thì `Thiếu câu này trong kết quả`; sai schema thì `z.prettifyError(...)`; nếu `choice >= options.length` thì `` `AI chọn lựa chọn ${choice + 1} nhưng câu chỉ có ${n} lựa chọn` ``.
  - `estimateVerifyCost`: token vào của mỗi yêu cầu là `roughTokens(system) + roughTokens(userPrompt)`; token ra là 120 cho mỗi câu; mức thấp tính `input × giá vào + output × giá ra`; mức cao lấy output nhân 1,5 cộng `VERIFY_MAX_TOKENS / 4` cho mỗi yêu cầu (token suy nghĩ); chia đôi khi dùng batch. Cách tính giống `estimateCost` trong `./generate`.

- [ ] **Step 4: Chạy test, thấy qua**

Run: `npx vitest run scripts/content/lib/verify-prompt.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/content/lib/verify-prompt.ts scripts/content/lib/verify-prompt.test.ts
git commit -m "feat(content): prompt Claude to solve questions blind and read its verdicts"
```

---

### Task 4: Sổ kết quả

**Files:**
- Create: `scripts/content/lib/verify-record.ts`
- Test: `scripts/content/lib/verify-record.test.ts`

**Interfaces:**
- Consumes: `VerifyQuestion` (Task 2); `Verdict`, `VerdictResult` (Task 3).
- Produces:
  - `type Judgement = "agree" | "disagree" | "unsure"`
  - `type RecordEntry = { hash: string; status: Judgement | "accepted"; model: string; at: string; choice?: number; confidence?: Verdict["confidence"]; reason_vi?: string; issue_vi?: string }`: thứ tự trường đúng như trên
  - `type VerifyRecord = Record<string, RecordEntry>`
  - `type RunMeta = { model: string; at: string }`: `at` có dạng `YYYY-MM-DD`
  - `type OpenItem = { question: VerifyQuestion; entry: RecordEntry }`
  - `type VerifySummary = { total: number; checked: number; pending: number; disagree: number; unsure: number; accepted: number }`
  - `judge(q: VerifyQuestion, v: Verdict): Judgement`
  - `applyRun(record: VerifyRecord, all: VerifyQuestion[], sent: VerifyQuestion[], results: VerdictResult[], meta: RunMeta): VerifyRecord`: ghi kết quả theo mã băm đã gửi, rồi bỏ những mã không còn trong `all`
  - `pendingQuestions(questions: VerifyQuestion[], record: VerifyRecord, recheck: boolean): VerifyQuestion[]`
  - `acceptKeys(record: VerifyRecord, keys: string[], questions: VerifyQuestion[]): { record: VerifyRecord; rejected: string[] }`
  - `openItems(questions: VerifyQuestion[], record: VerifyRecord): OpenItem[]`
  - `summarize(questions: VerifyQuestion[], record: VerifyRecord): VerifySummary`
  - `serializeRecord(record: VerifyRecord): string`, `parseRecord(text: string): VerifyRecord`

- [ ] **Step 1: Viết test (thất bại)**

```ts
// scripts/content/lib/verify-record.test.ts
import { describe, expect, it } from "vitest";

import { content } from "./verify.fixtures";
import type { Verdict } from "./verify-prompt";
import { collectQuestions, type VerifyQuestion } from "./verify-questions";
import {
  acceptKeys,
  applyRun,
  judge,
  openItems,
  parseRecord,
  pendingQuestions,
  serializeRecord,
  summarize,
  type RunMeta,
  type VerifyRecord,
} from "./verify-record";

const questions = collectQuestions(content);
const g1 = questions[0]!; // answer 0
const g2 = questions[1]!; // answer 1
const meta: RunMeta = { model: "claude-opus-5-5", at: "2026-12-17" };
const verdict = (choice: number, over: Partial<Verdict> = {}): Verdict => ({
  choice,
  confidence: "high",
  reason_vi: "Vì…",
  issue_vi: "",
  ...over,
});
const wrong = (q: VerifyQuestion) => ({ key: q.key, verdict: verdict(q.question.answer === 2 ? 1 : 2) });

describe("judge", () => {
  it("agrees only when the AI is sure of the stored answer and sees no problem", () => {
    expect(judge(g1, verdict(0))).toBe("agree");
    expect(judge(g1, verdict(2))).toBe("disagree");
    expect(judge(g1, verdict(0, { confidence: "medium" }))).toBe("unsure");
    expect(judge(g1, verdict(0, { issue_vi: "Hai đáp án đều đúng." }))).toBe("unsure");
  });
});

describe("applyRun", () => {
  it("records verdicts against the hash that was sent, with details only when it needs a look", () => {
    const record = applyRun(
      {},
      questions,
      [g1, g2],
      [
        { key: g1.key, verdict: verdict(0) },
        { key: g2.key, verdict: verdict(3, { reason_vi: "Phải là を." }) },
      ],
      meta,
    );
    expect(record[g1.key]).toEqual({ hash: g1.hash, status: "agree", model: "claude-opus-5-5", at: "2026-12-17" });
    expect(record[g2.key]).toEqual({
      hash: g2.hash,
      status: "disagree",
      model: "claude-opus-5-5",
      at: "2026-12-17",
      choice: 3,
      confidence: "high",
      reason_vi: "Phải là を.",
      issue_vi: "",
    });
  });

  it("leaves failed questions unchecked, so the next run sends them again", () => {
    const record = applyRun({}, questions, [g1], [{ key: g1.key, error: "Lỗi API" }], meta);
    expect(record).toEqual({});
    expect(pendingQuestions([g1], record, false)).toEqual([g1]);
  });

  it("keeps verdicts of questions outside this run and drops questions that no longer exist", () => {
    const before: VerifyRecord = {
      [g2.key]: { hash: g2.hash, status: "agree", ...meta },
      "grammar:da-xoa:1": { hash: "0123456789abcdef", status: "agree", ...meta },
    };
    const record = applyRun(before, questions, [g1], [{ key: g1.key, verdict: verdict(0) }], meta);
    expect(Object.keys(record).sort()).toEqual([g1.key, g2.key]);
  });
});

describe("pendingQuestions", () => {
  it("sends new and changed questions only, unless asked to recheck", () => {
    const third = questions[2]!;
    const record: VerifyRecord = {
      [g1.key]: { hash: g1.hash, status: "agree", ...meta },
      [g2.key]: { hash: "0123456789abcdef", status: "accepted", ...meta },
    };
    expect(pendingQuestions([g1, g2, third], record, false)).toEqual([g2, third]);
    expect(pendingQuestions([g1, g2, third], record, true)).toEqual([g1, g2, third]);
  });
});

describe("acceptKeys", () => {
  it("accepts a reviewed question until it changes, and refuses anything else", () => {
    const before = applyRun({}, questions, [g1, g2], [{ key: g1.key, verdict: verdict(0) }, wrong(g2)], meta);
    const { record, rejected } = acceptKeys(before, [g2.key, g1.key, "grammar:khong-co:1"], questions);
    expect(record[g2.key]?.status).toBe("accepted");
    expect(rejected).toEqual([g1.key, "grammar:khong-co:1"]);
    expect(openItems(questions, record)).toEqual([]);
  });
});

describe("openItems", () => {
  it("lists what needs a look: mock tests first, then N1 down to N5, in paper order", () => {
    const record = applyRun({}, questions, questions, questions.map(wrong), meta);
    expect(openItems(questions, record).map((i) => i.question.key)).toEqual([
      "mock:n5-de-01:vocabulary:1:1",
      "mock:n5-de-01:vocabulary:1:2",
      "mock:n5-de-01:listening:1:1",
      "mock:n5-de-01:listening:2:1",
      "passage:n3-doc-thu:1",
      "passage:n3-doc-thu:2",
      "grammar:n4-te-mo:1",
      "grammar:n4-te-mo:2",
      "passage:n5-nghe-thu:1",
    ]);
  });

  it("ignores a verdict on an older version of the question", () => {
    const record: VerifyRecord = {
      [g1.key]: { hash: "0123456789abcdef", status: "disagree", ...meta, choice: 2, confidence: "high", reason_vi: "x", issue_vi: "" },
    };
    expect(openItems(questions, record)).toEqual([]);
  });
});

describe("summarize", () => {
  it("counts checked, pending and open questions", () => {
    const record = applyRun({}, questions, [g1, g2], [{ key: g1.key, verdict: verdict(0) }, wrong(g2)], meta);
    expect(summarize(questions, record)).toEqual({ total: 9, checked: 2, pending: 7, disagree: 1, unsure: 0, accepted: 0 });
  });
});

describe("serializeRecord / parseRecord", () => {
  it("writes one sorted line per question and reads it back", () => {
    const record: VerifyRecord = {
      "grammar:b:1": { hash: "2222222222222222", status: "agree", model: "m", at: "2026-12-17" },
      "grammar:a:1": { hash: "1111111111111111", status: "agree", model: "m", at: "2026-12-17" },
    };
    const text = serializeRecord(record);
    expect(text).toBe(
      '{\n"grammar:a:1": {"hash":"1111111111111111","status":"agree","model":"m","at":"2026-12-17"},\n' +
        '"grammar:b:1": {"hash":"2222222222222222","status":"agree","model":"m","at":"2026-12-17"}\n}\n',
    );
    expect(parseRecord(text)).toEqual(record);
  });

  it("reads an empty file as an empty record and refuses a broken one", () => {
    expect(parseRecord("")).toEqual({});
    expect(serializeRecord({})).toBe("{}\n");
    expect(() => parseRecord('{"grammar:a:1": {"hash": 1}}')).toThrow();
  });
});
```

- [ ] **Step 2: Chạy, thấy thất bại**

Run: `npx vitest run scripts/content/lib/verify-record.test.ts`
Expected: FAIL, không tìm thấy module `./verify-record`.

- [ ] **Step 3: Viết `scripts/content/lib/verify-record.ts`**
  - `judge`: `choice !== answer` thì `disagree`; nếu không thì `confidence !== "high"` hoặc `issue_vi.trim()` khác rỗng là `unsure`; còn lại là `agree`.
  - `applyRun`: trả về bản sao, không sửa `record` truyền vào. Với mỗi kết quả có `verdict`, lấy câu đã gửi theo `key` và ghi `{ hash: câu đã gửi.hash, status, model, at }`. Khi status khác `agree` thì thêm `choice, confidence, reason_vi, issue_vi`. Kết quả lỗi thì bỏ qua. Cuối cùng xoá các mã không có trong `all`.
  - `pendingQuestions`: `recheck` thì trả hết; không thì trả câu chưa có mục, hoặc có mục nhưng `hash` khác.
  - `acceptKeys`: chỉ nhận mã có mục `disagree` hoặc `unsure` mà `hash` trùng với câu hiện tại; đổi `status` thành `accepted`, giữ nguyên các trường khác. Mọi mã khác cho vào `rejected`, giữ thứ tự đầu vào.
  - `openItems`: câu có mục `disagree` hoặc `unsure` với `hash` trùng câu hiện tại. Sắp xếp: đề thi (`mock:`) trước, rồi cấp N1 → N5, cùng nhóm thì giữ thứ tự trong `questions`.
  - `summarize`: `checked` là số câu có mục mà `hash` trùng (mọi trạng thái); `pending = total − checked`; `disagree`, `unsure`, `accepted` đếm trong số câu đã `checked`.
  - `serializeRecord`: rỗng thì `"{}\n"`; nếu không thì `{`, mỗi mã một dòng `` `${JSON.stringify(key)}: ${JSON.stringify(entry)}` `` sắp theo mã, nối bằng `,\n`, rồi `}` và xuống dòng.
  - `parseRecord`: chuỗi rỗng hoặc chỉ có khoảng trắng thì trả `{}`; nếu không thì `JSON.parse` rồi kiểm tra bằng schema zod của `RecordEntry`, sai thì throw lỗi có tên mã câu.

- [ ] **Step 4: Chạy test, thấy qua**

Run: `npx vitest run scripts/content/lib/verify-record.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/content/lib/verify-record.ts scripts/content/lib/verify-record.test.ts
git commit -m "feat(content): keep a record of answer checks and what needs a look"
```

---

### Task 5: Báo cáo

**Files:**
- Create: `scripts/content/lib/verify-report.ts`
- Test: `scripts/content/lib/verify-report.test.ts`

**Interfaces:**
- Consumes: `OpenItem`, `VerifySummary` (Task 4); `parseFurigana` từ `src/lib/japanese/furigana.ts`.
- Produces: `renderReport(items: OpenItem[], summary: VerifySummary, date: string): string` (Markdown).

- [ ] **Step 1: Viết test (thất bại)**

```ts
// scripts/content/lib/verify-report.test.ts
import { describe, expect, it } from "vitest";

import { content } from "./verify.fixtures";
import { collectQuestions } from "./verify-questions";
import { applyRun, openItems, summarize } from "./verify-record";
import { renderReport } from "./verify-report";

const questions = collectQuestions(content);
const byKey = new Map(questions.map((q) => [q.key, q]));
const g1 = byKey.get("grammar:n4-te-mo:1")!;
const read = byKey.get("passage:n3-doc-thu:1")!;
const spoken = byKey.get("mock:n5-de-01:listening:2:1")!;
const record = applyRun(
  {},
  questions,
  [g1, read, spoken],
  [
    { key: g1.key, verdict: { choice: 2, confidence: "high", reason_vi: "Phải là が.", issue_vi: "" } },
    { key: read.key, verdict: { choice: 0, confidence: "medium", reason_vi: "Bài nói đi Kyoto.", issue_vi: "Câu hỏi hơi mơ hồ." } },
    { key: spoken.key, verdict: { choice: 0, confidence: "high", reason_vi: "Đồng ý cho dùng ghế.", issue_vi: "" } },
  ],
  { model: "claude-opus-5-5", at: "2026-12-17" },
);
const text = renderReport(openItems(questions, record), summarize(questions, record), "2026-12-17");

describe("renderReport", () => {
  it("opens with the counts and how to act on them", () => {
    expect(text).toContain("Cập nhật 2026-12-17. 9 câu: 3 đã kiểm tra, 6 chưa kiểm tra. Cần xem 2 câu: 1 AI chọn khác, 1 AI chưa chắc.");
    expect(text).toContain("npm run content:verify -- --accept <mã câu>");
  });

  it("marks the stored answer and the AI's choice, with readable furigana", () => {
    expect(text).toContain("## grammar:n4-te-mo:1 · N4 · AI chọn khác");
    expect(text).toContain("Đề: 雨(あめ)が 降(ふ)って（　）行(い)きます。");
    expect(text).toContain("1. も ← đáp án trong tệp");
    expect(text).toContain("3. が ← AI chọn (chắc chắn)");
    expect(text).toContain("AI: Phải là が.");
    expect(text).toContain("Lời giải trong tệp: Dù trời mưa vẫn đi.");
  });

  it("shows the passage of a reading question and the AI's doubt", () => {
    expect(text).toContain("## passage:n3-doc-thu:1 · N3 · AI chưa chắc");
    expect(text).toContain("1. 京都(きょうと) ← đáp án trong tệp, AI cũng chọn (khá chắc)");
    expect(text).toContain("Vấn đề AI thấy: Câu hỏi hơi mơ hồ.");
    expect(text).toContain("<details><summary>Bài đọc</summary>");
  });

  it("leaves out questions the AI agrees with", () => {
    expect(text).not.toContain("## mock:n5-de-01:listening:2:1");
  });

  it("says so when nothing needs a look", () => {
    const empty = renderReport([], { total: 9, checked: 9, pending: 0, disagree: 0, unsure: 0, accepted: 0 }, "2026-12-17");
    expect(empty).toContain("Không có câu nào cần xem.");
  });
});
```

- [ ] **Step 2: Chạy, thấy thất bại**

Run: `npx vitest run scripts/content/lib/verify-report.test.ts`
Expected: FAIL, không tìm thấy module `./verify-report`.

- [ ] **Step 3: Viết `scripts/content/lib/verify-report.ts`**
  - Furigana dễ đọc: `parseFurigana(text).map((s) => (s.ruby ? `${s.text}(${s.ruby})` : s.text)).join("")`.
  - Đầu báo cáo: `# Kiểm tra đáp án`, rồi `Cập nhật ${date}. ${total} câu: ${checked} đã kiểm tra, ${pending} chưa kiểm tra.`, rồi ` Cần xem ${open} câu: ${disagree} AI chọn khác, ${unsure} AI chưa chắc.` hoặc ` Không có câu nào cần xem.`, rồi ` Đã bỏ qua ${accepted} câu.` khi có. Tiếp theo là đoạn hướng dẫn: sửa câu trong tệp ở `content/`, chạy `npm run content:verify -- --yes` (chỉ gửi lại câu đã sửa) rồi `npm run content:load`; nếu đáp án trong tệp vẫn đúng thì chạy `npm run content:verify -- --accept <mã câu>`.
  - Mỗi câu: `## ${key} · ${level} · ${"AI chọn khác" | "AI chưa chắc"}`; dòng `Tệp: content/${file} · Dạng: ${mondai_type}`; bài trong `<details><summary>Bài đọc|Bài nghe</summary>` (lấy theo đầu `context`); dòng `Nghe: …` nếu có `audio_script`; dòng `Đề: …`; danh sách lựa chọn đánh số từ 1, với nhãn `← đáp án trong tệp`, `← AI chọn (${nhãn độ chắc})` hoặc `← đáp án trong tệp, AI cũng chọn (${nhãn độ chắc})`; `AI: ${reason_vi}`; `Vấn đề AI thấy: ${issue_vi}` khi có; `Lời giải trong tệp: ${explanation_vi}`; cuối cùng là lệnh `npm run content:verify -- --accept ${key}`.
  - Nhãn độ chắc: `high` là `chắc chắn`, `medium` là `khá chắc`, `low` là `không chắc`.

- [ ] **Step 4: Chạy test, thấy qua**

Run: `npx vitest run scripts/content/lib/verify-report.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/content/lib/verify-report.ts scripts/content/lib/verify-report.test.ts
git commit -m "feat(content): report the questions an answer check wants a person to see"
```

---

### Task 6: Lệnh `content:verify`

**Files:**
- Create: `scripts/content/verify.ts`
- Modify: `package.json` (thêm `"content:verify": "tsx scripts/content/verify.ts"` ngay sau `content:load`)
- Modify: `content/README.md` (thêm mục "Kiểm tra đáp án" ngay sau mục "Quy trình")

**Interfaces:**
- Consumes: mọi thứ ở Task 1 đến 5; `loadEnv` (`./lib/env`); `grammarSchema`, `readingSchema`, `listeningSchema`, `mockTestSchema`; `messageCostUsd`; `DEFAULT_AI_MODEL`; `Effort` (`./lib/generate`); `zodOutputFormat` (`@anthropic-ai/sdk/helpers/zod`).
- Produces: CLI có các tuỳ chọn `--level`, `--only <tiền tố mã>`, `--limit`, `--yes`, `--direct`, `--resume <batch_id>`, `--poll` (giây, mặc định 60), `--effort` (mặc định `high`), `--model`, `--recheck`, `--report`, `--accept <mã>[,<mã>…]`.

- [ ] **Step 1: Viết `scripts/content/verify.ts`**, theo khuôn của `generate.ts`:
  - Comment đầu tệp liệt kê cách dùng, như đầu `generate.ts`.
  - `readContentSet()`: đọc `content/{grammar,reading,listening,mock-tests}/*.json` theo thứ tự tên; mỗi tệp là một mảng hoặc một đối tượng; parse bằng schema tương ứng; nếu sai thì throw `` `${dir}/${file} #${i + 1}: ${z.prettifyError(...)}` ``; `file` ghi là `` `${dir}/${tên tệp}` ``.
  - Sổ kết quả nằm ở `content/verify.json` (đọc bằng `parseRecord`, chưa có tệp thì là `{}`). Báo cáo ở `content/.work/verify/report.md`. Trạng thái batch ở `content/.work/verify/batches/<batch_id>.json`, có dạng `{ batchId, model, effort, requests: VerifyRequest[] }`.
  - `params(model, effort, req, maxTokens = VERIFY_MAX_TOKENS)` trả về `{ model, max_tokens, thinking: { type: "adaptive" }, output_config: { effort, format: { type, schema } }, system: [{ type: "text", text: verifySystemPrompt(), cache_control: { type: "ephemeral" } }], messages: [{ role: "user", content: verifyUserPrompt(req) }] }`.
  - Kết quả của một yêu cầu: `refusal` hoặc `max_tokens` thì đánh dấu gửi lại; nếu không thì `readVerdicts(req, answerText(message.content))`. Chi phí tính bằng `messageCostUsd(message.usage, model, message.model).costUsd`, nhân 0,5 với batch.
  - Thứ tự xử lý:
    1. `--accept`: chạy `acceptKeys`; nếu có câu được bỏ qua thì ghi sổ và báo cáo và in `Đã bỏ qua ${n} câu.` (không có câu nào thì không ghi tệp nào); in `Không bỏ qua được (không có trong danh sách cần xem): …` rồi `exitCode = 1` nếu có mã bị từ chối.
    2. `--report`: ghi báo cáo, in `Báo cáo: content/.work/verify/report.md`.
    3. `--resume`: nạp trạng thái batch rồi hoàn tất.
    4. Còn lại: lấy câu chờ bằng `pendingQuestions`, lọc theo `--level`, rồi `--only` (`key.startsWith`), rồi `--limit`; chia yêu cầu và in kế hoạch:
       - `${total} câu trong content/: ${checked} đã kiểm tra, ${pending} chưa.`
       - `Sẽ kiểm tra ${n} câu trong ${requests} yêu cầu (${model}, effort ${effort}).` (không còn câu nào thì in `Không còn câu nào cần kiểm tra.` và dừng)
       - Dòng nói gửi qua Batch API hay gửi trực tiếp, và dòng `Ước tính: ~… token vào, ~… token ra (chưa kể suy nghĩ), khoảng $… đến $….`
       - Thiếu `--yes` thì in `\nChưa gửi gì. Thêm --yes để gửi thật.` và dừng mà không ghi tệp nào.
  - Gửi: dùng batch (lưu trạng thái, in `Đã gửi batch ${id}. Có thể dừng (Ctrl+C) và lấy kết quả sau bằng --resume ${id}.`, `waitForBatch`, `batchMessages`) hoặc `--direct` (`pool` 3 luồng, `streamWithFallback`).
  - Hoàn tất:
    - Yêu cầu bị từ chối, bị cắt hoặc lỗi được gửi lại một lần bằng `streamWithFallback`; nếu bị cắt thì gửi lại với `max_tokens` gấp đôi.
    - Gọi `applyRun(record, all, sent, results, { model, at: hôm nay YYYY-MM-DD })`, ghi `content/verify.json` và báo cáo.
    - In `Đã kiểm tra ${ok} câu: ${agree} khớp, ${disagree} AI chọn khác, ${unsure} AI chưa chắc; ${failed} câu lỗi sẽ được gửi lại ở lần chạy sau.`, rồi `Chi phí thực tế khoảng $….`, rồi đường dẫn sổ và báo cáo.
    - `exitCode = 2` nếu còn câu cần xem hoặc câu lỗi.
  - Lỗi xác thực in cùng thông báo như `generate.ts`.

- [ ] **Step 2: Thêm script vào `package.json`, và mục này vào `content/README.md`:**

```markdown
## Kiểm tra đáp án

`npm run content:verify` đưa từng câu trắc nghiệm (bài tập ngữ pháp, câu hỏi bài đọc và bài nghe, câu trong đề thi
thử) cho Claude giải lại mà **không kèm đáp án**, rồi so với đáp án trong tệp. Lệnh in kế hoạch và ước tính chi phí;
chỉ gửi khi thêm `--yes` (mặc định qua Batch API, giảm 50%; lấy kết quả sau bằng `--resume <batch_id>`).

- Kết quả từng câu lưu ở `content/verify.json` (commit tệp này). Lần chạy sau chỉ gửi câu mới hoặc câu đã sửa;
  `--recheck` gửi lại tất cả.
- Câu AI chọn khác hoặc chưa chắc được liệt kê ở `content/.work/verify/report.md`: đề thi thử trước, rồi từ N1
  xuống N5. Sửa trong tệp ở `content/` (lệnh đọc tệp, không đọc `/admin`), chạy lại lệnh để kiểm tra câu đã sửa,
  rồi `npm run content:load`.
- Đáp án trong tệp vẫn đúng: `npm run content:verify -- --accept <mã câu>` để bỏ qua câu đó cho tới khi nó thay đổi.
- Kiểm tra một phần: `--only mock:n3-de-01` (tiền tố mã câu), `--level N3`, `--limit 50`. `--report` viết lại báo
  cáo mà không gọi API.
```

- [ ] **Step 3: Kiểm tra mà không gọi API**

Run: `npm run content:verify`
Expected: in `2,359 câu trong content/: 0 đã kiểm tra, 2,359 chưa.`, `Sẽ kiểm tra 2,359 câu trong … yêu cầu (claude-opus-5-5, effort high).`, một dòng ước tính và `Chưa gửi gì. Thêm --yes để gửi thật.`; `git status --short` không có tệp mới.

Run: `npm run content:verify -- --only mock:n3-de-01`
Expected: `Sẽ kiểm tra 102 câu …`.

Run: `npm run content:verify -- --level N5 --limit 5`
Expected: `Sẽ kiểm tra 5 câu trong 1 yêu cầu …`.

Run: `npm run content:verify -- --report && head -5 content/.work/verify/report.md`
Expected: báo cáo có `2,359 câu: 0 đã kiểm tra, 2,359 chưa kiểm tra. Không có câu nào cần xem.`

Run: `npm run content:verify -- --accept grammar:khong-co:1; echo "exit $?"; git status --short content/`
Expected: `Không bỏ qua được (không có trong danh sách cần xem): grammar:khong-co:1`, `exit 1`, và không có `content/verify.json`.

Run: `npm run typecheck && npm run lint && npm test`
Expected: tất cả PASS.

- [ ] **Step 4: Commit**

```bash
git add scripts/content/verify.ts package.json content/README.md
git commit -m "feat(content): content:verify checks every answer with Claude, blind"
```

---

### Task 7: Chạy thử thật (cần chủ dự án đồng ý)

Task này tốn tiền API và cần khoá. Hỏi chủ dự án trước mỗi lần chạy có `--yes`.

- [ ] **Step 1: Thông tin xác thực.** `ANTHROPIC_API_KEY` trong `.env.local` (hiện đang trống), hoặc `ant auth login` nếu đã cài `ant`.
- [ ] **Step 2: Chạy thử trên một đề.** `npm run content:verify -- --only mock:n5-de-01` để xem ước tính (67 câu), rồi chạy lại có `--yes` khi được đồng ý.
- [ ] **Step 3: Đọc báo cáo** `content/.work/verify/report.md`, tự giải lại vài câu AI chọn khác để xem AI có đáng tin không, rồi commit `content/verify.json`.
- [ ] **Step 4: Chạy toàn bộ** (`npm run content:verify -- --yes`) sau khi chủ dự án đồng ý mức chi phí ước tính. Sau đó là việc 1.8 trong ROADMAP: sửa từng câu trong báo cáo.
