/**
 * Writes Vietnamese learning content with Claude, then checks it with the same QA as the loader.
 *
 *   npm run content:generate -- kanji --level N3 --limit 25          # plan and cost estimate only
 *   npm run content:generate -- kanji --level N3 --limit 25 --yes    # send (Batch API, half price)
 *   npm run content:generate -- words --level N4 --from content/sources/n4-words.txt --yes
 *   npm run content:generate -- grammar --level N4 --from content/sources/n4-grammar.txt --yes
 *   npm run content:generate -- reading --level N4 --from content/sources/n4-reading.txt --yes
 *   npm run content:generate -- listening --level N4 --from content/sources/n4-listening.txt --yes
 *   npm run content:generate -- examples --level N3 --yes   # example sentences for words that have none
 *   npm run content:generate -- mnemonics --level N1 --yes  # mnemonics for kanji that have none
 *   npm run content:generate -- mock --level N3 --yes       # a full mock test, one request per mondai
 *   npm run content:generate -- --resume msgbatch_…                   # collect a batch later
 *   npm run content:generate -- word-candidates --level N4            # word list from open data
 *
 * Nothing is sent without --yes. Results go to a new file content/<kind>/<level>-ai-NN.json for
 * review; run `npm run content:load` afterwards. Examples and mnemonics go next to the line files
 * instead (content/sources/vocab/N3.examples-ai-01.json, content/sources/kanji/N1.mnemonics-ai-01.json):
 * run `npm run content:lists -- build` or `kanji` to merge them, then load. Items that fail QA are still written: the loader
 * flags them, and they can be fixed in the admin CMS.
 *
 * Mock tests follow the level's blueprint (scripts/content/lib/mock-blueprints.ts). Each mondai
 * that passes QA is kept in content/.work/mock/N3-01.parts.json; running the same command again
 * writes only the missing ones. Once every mondai is there, the test is assembled into
 * content/mock-tests/N3-01.json (slug n3-de-01). `--test 2` starts or continues test number 2.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import { DEFAULT_AI_MODEL } from "../../src/lib/ai/models";
import type { MockPart } from "../../src/lib/content/schema";
import { messageCostUsd } from "../../src/lib/ai/pricing";
import { kanjiIn } from "../../src/lib/japanese/chars";

import { loadEnv } from "./lib/env";
import {
  estimateCost,
  GENERATE_KINDS,
  planRequests,
  readPlanLines,
  readResponse,
  roughTokens,
  specOf,
  systemPrompt,
  userPrompt,
  type Effort,
  type GenerateKind,
  type ItemResult,
  type Job,
  type PlannedRequest,
} from "./lib/generate";
import { readKanjiMnemonics, readWordExtras, wordKey } from "./lib/extras";
import { assembleMockTest, mockJobs, type LevelWord } from "./lib/mock";
import { blueprintFor, MOCK_LEVELS } from "./lib/mock-blueprints";
import { loadCommonWordIndex, loadOpenKanji, type Level } from "./lib/open-data";

const CONTENT_DIR = path.resolve("content");
const WORK_DIR = path.join(CONTENT_DIR, ".work");
const LEVELS: Level[] = ["N5", "N4", "N3", "N2", "N1"];
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    level: { type: "string" },
    from: { type: "string" },
    limit: { type: "string" },
    out: { type: "string" },
    yes: { type: "boolean", default: false },
    direct: { type: "boolean", default: false },
    resume: { type: "string" },
    poll: { type: "string", default: "60" },
    effort: { type: "string", default: "high" },
    model: { type: "string" },
    test: { type: "string" },
  },
});

type State = {
  batchId: string | null;
  kind: GenerateKind;
  level: Level;
  model: string;
  effort: Effort;
  system: string;
  out: string;
  requests: PlannedRequest[];
};

// ── Reading existing content ─────────────────────────────────────────────────────────────────

function contentFiles(dir: string): { file: string; items: Record<string, unknown>[] }[] {
  const full = path.join(CONTENT_DIR, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => {
      const raw: unknown = JSON.parse(readFileSync(path.join(full, file), "utf8"));
      return { file, items: (Array.isArray(raw) ? raw : [raw]) as Record<string, unknown>[] };
    });
}

function existing(dir: string, keyOf: (item: Record<string, unknown>) => string): Set<string> {
  return new Set(contentFiles(dir).flatMap((f) => f.items.map(keyOf)));
}

/** A short approved item that anchors tone and length. Same input → same text, so the prompt caches. */
function styleExample(kind: GenerateKind): string | null {
  // The hand-written N5 files are the reference: later word files have no examples of their own.
  const fromFile = (dir: string, file: string) => contentFiles(dir).find((f) => f.file === file)?.items ?? [];
  let sample: Record<string, unknown>[];
  switch (kind) {
    case "words":
      sample = fromFile("words", "N5-01.json").slice(0, 2);
      break;
    case "examples":
      sample = fromFile("words", "N5-01.json")
        .slice(0, 2)
        .map(({ headword, reading, examples, topics }) => ({ headword, reading, examples, topics }));
      break;
    case "kanji":
      sample = fromFile("kanji", "N5.json").slice(0, 2);
      break;
    case "mnemonics":
      sample = fromFile("kanji", "N5.json")
        .slice(0, 3)
        .map(({ character, mnemonic_vi }) => ({ character, mnemonic_vi }));
      break;
    case "mock": {
      // Three small groups of the hand-written N5 test, in the shape asked for: format only.
      type Group = { passage?: Record<string, unknown>; questions: unknown[] };
      const sections = (fromFile("mock-tests", "N5-01.json")[0]?.sections ?? []) as { groups: Group[] }[];
      const part = (g: Group | undefined, n: number) => {
        if (!g) return null;
        const { kind: _kind, ...passage } = g.passage ?? {};
        return { groups: [{ ...(g.passage ? { passage } : {}), questions: g.questions.slice(0, n) }] };
      };
      sample = [part(sections[0]?.groups[0], 2), part(sections[1]?.groups[1], 1), part(sections[2]?.groups[7], 1)].filter(
        (p): p is NonNullable<typeof p> => p !== null,
      );
      if (!sample.length) return null;
      return `(Ví dụ lấy từ đề N5, chỉ để xem định dạng)\n${sample.map((x) => JSON.stringify(x)).join("\n")}`;
    }
    default:
      sample = contentFiles(specOf(kind).dir)[0]?.items.slice(0, 1) ?? [];
  }
  if (!sample.length) return null;
  return sample.map((s) => JSON.stringify(s)).join("\n");
}

function nextOutFile(kind: GenerateKind, level: Level): string {
  const spec = specOf(kind);
  const dir = path.join(CONTENT_DIR, spec.dir);
  if (kind === "mock" && opts.test) {
    const n = Number(opts.test);
    if (!Number.isInteger(n) || n < 1) fail("--test phải là số đề (1, 2, …).");
    return path.join(dir, spec.outName!(level, n));
  }
  for (let n = 1; ; n++) {
    const file = path.join(dir, spec.outName?.(level, n) ?? `${level}-ai-${String(n).padStart(2, "0")}.json`);
    if (!existsSync(file)) return file;
  }
}

// ── Mock tests ───────────────────────────────────────────────────────────────────────────────

/** The test number in a mock test file name such as N3-02.json. */
function testNumberOf(out: string): number {
  const n = Number(/-(\d+)\.json$/.exec(out)?.[1]);
  if (!Number.isInteger(n) || n < 1) fail(`Tên tệp đề phải kết thúc bằng số đề, ví dụ N3-01.json: ${out}`);
  return n;
}

function mockPartsFile(out: string): string {
  return path.join(WORK_DIR, "mock", `${path.basename(out, ".json")}.parts.json`);
}

function readMockParts(out: string): Record<string, MockPart> {
  const file = mockPartsFile(out);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, MockPart>) : {};
}

function levelHints(level: Level): { words: LevelWord[]; grammar: string[] } {
  const words = contentFiles("words")
    .filter((f) => f.file.startsWith(level))
    .flatMap((f) => f.items)
    .map((w) => ({
      headword: String(w.headword),
      reading: String(w.reading),
      meaning_vi: String(w.meaning_vi),
      pos: Array.isArray(w.pos) ? w.pos.map(String) : [],
    }));
  const planFile = path.join(CONTENT_DIR, "sources", `${level.toLowerCase()}-grammar.txt`);
  const grammar = existsSync(planFile) ? readPlanLines(readFileSync(planFile, "utf8")).map(([p = ""]) => p).filter(Boolean) : [];
  return { words, grammar };
}

/** Keeps the mondai that passed QA, and writes the test once every mondai is there. */
function saveMockRun(state: State, accepted: { key: string; item: unknown }[], rejected: { key: string; item: unknown }[]) {
  const bp = blueprintFor(state.level);
  if (!bp) fail(`Chưa có khung đề cho ${state.level}.`);
  const file = mockPartsFile(state.out);
  const parts = readMockParts(state.out);
  for (const a of accepted) parts[a.key] = a.item as MockPart;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(parts, null, 1)}\n`);
  if (rejected.length) {
    const bad = file.replace(/\.parts\.json$/, `.rejected-${state.batchId ?? "direct"}.json`);
    writeFileSync(bad, `${JSON.stringify(Object.fromEntries(rejected.map((r) => [r.key, r.item])), null, 1)}\n`);
    console.log(`  Các phần bị loại vì lỗi QA đã lưu ở ${path.relative(".", bad)} để xem lại.`);
  }
  const done = assembleMockTest(bp, testNumberOf(state.out), parts);
  if ("missing" in done) {
    console.log(`\nĐã có ${Object.keys(parts).length} phần, còn thiếu ${done.missing.length}: ${done.missing.join(", ")}.`);
    console.log("Chạy lại đúng lệnh này để soạn các phần còn thiếu.");
    return;
  }
  writeFileSync(state.out, `${JSON.stringify(done.test, null, 2)}\n`);
  console.log(`\nĐề ${done.test.slug} đã ghép đủ vào ${path.relative(".", state.out)}.`);
}

// ── Building jobs ────────────────────────────────────────────────────────────────────────────

function readPlan(): string[][] {
  if (!opts.from) fail("Cần --from <tệp> liệt kê nội dung cần soạn (xem đầu tệp scripts/content/generate.ts).");
  return readPlanLines(readFileSync(opts.from, "utf8"));
}

async function buildJobs(kind: GenerateKind, level: Level): Promise<Job[]> {
  switch (kind) {
    case "kanji": {
      const done = existing("kanji", (i) => String(i.character));
      const open = [...(await loadOpenKanji()).values()]
        .filter((k) => k.level === level && !done.has(k.character))
        .sort((a, b) => a.position - b.position);
      return open.map((k) => ({
        key: k.character,
        input: { character: k.character, on: k.onyomi, kun: k.kunyomi, en: k.meaningsEn.slice(0, 5) },
      }));
    }
    case "words": {
      const done = existing("words", (i) => `${String(i.headword)}|${String(i.reading)}`);
      const index = await loadCommonWordIndex();
      return readPlan()
        .map(([headword = "", reading = "", note]) => ({ headword, reading, note }))
        .filter(({ headword, reading }) => headword && reading && !done.has(`${headword}|${reading}`))
        .map(({ headword, reading, note }) => {
          const en = index.find(headword, reading)?.meaningEn;
          return {
            key: `${headword}|${reading}`,
            input: { headword, reading, ...(en ? { en } : {}), ...(note ? { note } : {}) },
          };
        });
    }
    case "grammar": {
      const done = existing("grammar", (i) => String(i.pattern));
      return readPlan()
        .map(([pattern = "", note]) => ({ pattern, note }))
        .filter(({ pattern }) => pattern && !done.has(pattern))
        .map(({ pattern, note }) => ({ key: pattern, input: { pattern, ...(note ? { note } : {}) } }));
    }
    case "reading":
    case "listening":
      return readPlan()
        .map(([format = "", topic = ""]) => ({ format, topic }))
        .filter(({ format, topic }) => format && topic)
        .map(({ format, topic }) => ({ key: `${format}: ${topic}`, input: { format, topic } }));
    case "examples": {
      const done = readWordExtras(level);
      return contentFiles("words")
        .filter((f) => f.file.startsWith(level))
        .flatMap((f) => f.items)
        .filter((w) => !(w.examples as unknown[] | undefined)?.length)
        .map((w) => ({ headword: String(w.headword), reading: String(w.reading), pos: w.pos, meaning_vi: w.meaning_vi }))
        .filter((w) => !done.get(wordKey(w))?.examples.length)
        .map((w) => ({ key: wordKey(w), input: w }));
    }
    case "mnemonics": {
      const done = readKanjiMnemonics(level);
      const open = await loadOpenKanji();
      return (contentFiles("kanji").find((f) => f.file === `${level}.json`)?.items ?? [])
        .filter((k) => !k.mnemonic_vi && !done.has(String(k.character)))
        .map((k) => {
          const o = open.get(String(k.character));
          return {
            key: String(k.character),
            input: {
              character: k.character,
              han_viet: k.han_viet,
              meaning_vi: k.meaning_vi,
              on: o?.onyomi ?? [],
              kun: o?.kunyomi.slice(0, 4) ?? [],
              en: o?.meaningsEn.slice(0, 4) ?? [],
            },
          };
        });
    }
    case "mock": {
      const bp = blueprintFor(level);
      if (!bp) fail(`Chưa có khung đề cho ${level} (có: ${MOCK_LEVELS.join(", ")}).`);
      const out = path.resolve(opts.out ?? nextOutFile(kind, level));
      if (existsSync(out)) return [];
      const done = new Set(Object.keys(readMockParts(out)));
      return mockJobs(bp, testNumberOf(out), levelHints(level), done);
    }
  }
}

// ── Talking to the API ───────────────────────────────────────────────────────────────────────

function client(): Anthropic {
  // Credentials come from ANTHROPIC_API_KEY or a signed-in `ant` profile; a missing one fails on the first call.
  return new Anthropic();
}

function params(state: State, req: PlannedRequest, maxTokens = specOf(state.kind).maxTokens) {
  const { type, schema } = zodOutputFormat(specOf(state.kind).output);
  return {
    model: state.model,
    max_tokens: maxTokens,
    thinking: { type: "adaptive" as const },
    output_config: { effort: state.effort, format: { type, schema } },
    // The system prompt is identical for every request of a run: cache it.
    system: [{ type: "text" as const, text: state.system, cache_control: { type: "ephemeral" as const } }],
    messages: [{ role: "user" as const, content: userPrompt(state.kind, req.jobs) }],
  };
}

type Outcome = { results: ItemResult[]; costUsd: number; retry?: "refusal" | "max_tokens" | "error"; raw?: string };

/** Text of the answer. With a fallback, only what comes after the last switch belongs to it. */
function answerText(content: readonly { type: string; text?: string }[]): string {
  const lastSwitch = content.map((b) => b.type).lastIndexOf("fallback");
  return content
    .slice(lastSwitch + 1)
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("");
}

function outcomeOf(
  state: State,
  req: PlannedRequest,
  message: { stop_reason: string | null; content: readonly { type: string; text?: string }[]; model: string; usage: Parameters<typeof messageCostUsd>[0] },
  priceFactor: number,
): Outcome {
  const costUsd = messageCostUsd(message.usage, state.model, message.model).costUsd * priceFactor;
  if (message.stop_reason === "refusal") return { results: [], costUsd, retry: "refusal" };
  if (message.stop_reason === "max_tokens") return { results: [], costUsd, retry: "max_tokens" };
  const text = answerText(message.content);
  return { results: readResponse(state.kind, req.jobs, text), costUsd, raw: text };
}

/** One request outside the batch: streamed, with server-side fallback if the model declines. */
async function sendDirect(api: Anthropic, state: State, req: PlannedRequest, maxTokens?: number): Promise<Outcome> {
  const stream = api.beta.messages.stream({
    ...params(state, req, maxTokens),
    betas: [FALLBACK_BETA],
    fallbacks: "default",
  });
  const message = await stream.finalMessage();
  return outcomeOf(state, req, message, 1);
}

async function pool<T>(items: T[], size: number, run: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(size, queue.length) }, async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) await run(next);
    }),
  );
}

function saveState(state: State) {
  const dir = path.join(WORK_DIR, "batches");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${state.batchId}.json`), JSON.stringify(state, null, 1));
}

function loadState(batchId: string): State {
  const file = path.join(WORK_DIR, "batches", `${batchId}.json`);
  if (!existsSync(file)) fail(`Không tìm thấy trạng thái của ${batchId} trong ${path.relative(".", file)}.`);
  return JSON.parse(readFileSync(file, "utf8")) as State;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function collectBatch(api: Anthropic, state: State): Promise<Map<string, Outcome>> {
  const id = state.batchId!;
  const pollMs = Math.max(1, Number(opts.poll) || 60) * 1000;
  for (;;) {
    const batch = await api.messages.batches.retrieve(id);
    const c = batch.request_counts;
    console.log(`  ${batch.processing_status}: ${c.succeeded} xong, ${c.processing} đang chạy, ${c.errored} lỗi`);
    if (batch.processing_status === "ended") break;
    await sleep(pollMs);
  }
  const byId = new Map(state.requests.map((r) => [r.id, r]));
  const outcomes = new Map<string, Outcome>();
  for await (const entry of await api.messages.batches.results(id)) {
    const req = byId.get(entry.custom_id);
    if (!req) continue;
    if (entry.result.type === "succeeded") outcomes.set(req.id, outcomeOf(state, req, entry.result.message, 0.5));
    else outcomes.set(req.id, { results: [], costUsd: 0, retry: "error" });
  }
  for (const req of state.requests) if (!outcomes.has(req.id)) outcomes.set(req.id, { results: [], costUsd: 0, retry: "error" });
  return outcomes;
}

// ── Writing results ──────────────────────────────────────────────────────────────────────────

/** Passage slugs come from the model: keep them unique across content/ and this run. */
function uniqueSlugs(kind: GenerateKind, items: Record<string, unknown>[]) {
  if (kind !== "reading" && kind !== "listening" && kind !== "grammar") return;
  const taken = existing(specOf(kind).dir, (i) => String(i.slug));
  for (const item of items) {
    const base = String(item.slug);
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    item.slug = slug;
    taken.add(slug);
  }
}

function writeItems(kind: GenerateKind, file: string, items: Record<string, unknown>[]) {
  mkdirSync(path.dirname(file), { recursive: true });
  const oneLineEach = kind === "kanji" || kind === "words" || kind === "examples" || kind === "mnemonics";
  const body = oneLineEach ? `[\n${items.map((i) => JSON.stringify(i)).join(",\n")}\n]\n` : `${JSON.stringify(items, null, 2)}\n`;
  writeFileSync(file, body);
}

async function finish(api: Anthropic, state: State, outcomes: Map<string, Outcome>) {
  // Declined, cut-off or failed requests get one more try on their own, with fallback enabled.
  const retries = state.requests.filter((r) => outcomes.get(r.id)?.retry);
  if (retries.length) {
    console.log(`\nGửi lại ${retries.length} yêu cầu (bị từ chối, bị cắt hoặc lỗi), từng yêu cầu riêng…`);
    await pool(retries, 3, async (req) => {
      const first = outcomes.get(req.id)!;
      const maxTokens = first.retry === "max_tokens" ? specOf(state.kind).maxTokens * 2 : undefined;
      try {
        const again = await sendDirect(api, state, req, maxTokens);
        again.costUsd += first.costUsd;
        outcomes.set(req.id, again);
      } catch (err) {
        console.error(`  ${req.id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
  }

  const good: { key: string; item: Record<string, unknown>; flagged: boolean }[] = [];
  const failed: { key: string; error: string }[] = [];
  let flagged = 0;
  let warnings = 0;
  let cost = 0;
  const raws: Record<string, string> = {};
  for (const req of state.requests) {
    const o = outcomes.get(req.id)!;
    cost += o.costUsd;
    if (o.retry) {
      for (const j of req.jobs) failed.push({ key: j.key, error: o.retry === "refusal" ? "Mô hình từ chối" : o.retry === "max_tokens" ? "Kết quả quá dài, bị cắt" : "Lỗi API" });
      continue;
    }
    for (const r of o.results) {
      if (!r.ok) {
        failed.push({ key: r.key, error: r.error });
        if (o.raw) raws[req.id] = o.raw;
        continue;
      }
      good.push({ key: r.key, item: r.item as Record<string, unknown>, flagged: r.report.errors.length > 0 });
      if (r.report.errors.length) {
        flagged++;
        console.log(`  ⚑ ${r.key}: ${r.report.errors.join("; ")}`);
      }
      if (state.kind === "mock") for (const w of r.report.warnings) console.log(`  · ${r.key}: ${w}`);
      warnings += r.report.warnings.length;
    }
  }

  if (Object.keys(raws).length) {
    const file = path.join(WORK_DIR, `failed-${state.batchId ?? "direct"}.json`);
    writeFileSync(file, JSON.stringify(raws, null, 1));
    console.log(`  Kết quả không đọc được đã lưu ở ${path.relative(".", file)}`);
  }
  for (const f of failed) console.log(`  ✗ ${f.key}: ${f.error.split("\n")[0]}`);

  if (state.kind === "mock") {
    // A mondai with QA errors would flag the whole test, so it is left out and written again next run.
    const accepted = good.filter((g) => !g.flagged);
    console.log(`\n${accepted.length} phần đạt QA (${warnings} cảnh báo), ${flagged} phần bị loại, ${failed.length} phần không soạn được.`);
    console.log(`Chi phí thực tế khoảng $${cost.toFixed(2)}.`);
    saveMockRun(state, accepted, good.filter((g) => g.flagged));
    if (failed.length || flagged) process.exitCode = 2;
    return;
  }

  const items = good.map((g) => g.item);
  uniqueSlugs(state.kind, items);
  if (items.length) writeItems(state.kind, state.out, items);

  console.log(
    `\n${good.length} mục đã ghi${good.length ? ` vào ${path.relative(".", state.out)}` : ""}` +
      ` (${flagged} còn lỗi QA, ${warnings} cảnh báo), ${failed.length} mục không soạn được.`,
  );
  console.log(`Chi phí thực tế khoảng $${cost.toFixed(2)}.`);
  if (good.length) {
    const merge =
      state.kind === "examples" ? "npm run content:lists -- build, " : state.kind === "mnemonics" ? "npm run content:lists -- kanji, " : "";
    console.log(`Bước tiếp: xem lại tệp, rồi chạy ${merge}npm run content:load -- --dry-run --verbose và npm run content:load.`);
  }
  if (failed.length) process.exitCode = 2;
}

// ── Commands ─────────────────────────────────────────────────────────────────────────────────

/** Common JMdict words whose kanji belong to `level` (and easier levels): a starting list to prune. */
async function wordCandidates(level: Level) {
  const { allWords, loadCommonWords } = await import("@johnmorrisdotca/jisho/words");
  const open = await loadOpenKanji();
  const rank = (l: Level) => LEVELS.indexOf(l);
  const done = existing("words", (i) => `${String(i.headword)}|${String(i.reading)}`);
  const seen = new Set<string>();
  const lines: string[] = [];
  const words = allWords(await loadCommonWords())
    .filter((w) => w.common)
    .sort((a, b) => a.rank - b.rank);
  for (const w of words) {
    const chars = kanjiIn(w.written);
    if (chars.length === 0) continue;
    const levels = chars.map((c) => open.get(c)?.level);
    // Every kanji at this level or easier, and at least one at this level.
    if (levels.some((l) => !l || rank(l) > rank(level))) continue;
    if (!levels.includes(level)) continue;
    const key = `${w.written}|${w.reading}`;
    if (done.has(key) || seen.has(key)) continue;
    seen.add(key);
    lines.push(`${w.written} ;; ${w.reading} ;; ${w.senses[0]?.glosses.slice(0, 3).join("; ") ?? ""}`);
    if (lines.length >= Number(opts.limit ?? 800)) break;
  }
  const file = opts.out ?? path.join(CONTENT_DIR, "sources", `${level.toLowerCase()}-words-candidates.txt`);
  writeFileSync(
    file,
    `# Từ thông dụng (JMdict) có kanji cấp ${level}, xếp theo độ phổ biến. Xóa bớt từ không cần,\n` +
      `# rồi chạy: npm run content:generate -- words --level ${level} --from ${path.relative(".", file)}\n` +
      `# Mỗi dòng: cách viết ;; cách đọc ;; nghĩa tiếng Anh (chỉ để tham khảo)\n${lines.join("\n")}\n`,
  );
  console.log(`${lines.length} từ → ${path.relative(".", file)}`);
}

async function generate(kind: GenerateKind) {
  const level = LEVELS.find((l) => l === opts.level?.toUpperCase());
  if (!level) fail("Cần --level N5|N4|N3|N2|N1.");
  const effort = opts.effort as Effort;
  if (!["low", "medium", "high", "xhigh", "max"].includes(effort)) fail("--effort phải là low, medium, high, xhigh hoặc max.");
  const model = opts.model ?? process.env.AI_MODEL?.trim() ?? DEFAULT_AI_MODEL;

  let jobs = await buildJobs(kind, level);
  if (opts.limit) jobs = jobs.slice(0, Math.max(0, Number(opts.limit)));
  if (jobs.length === 0) {
    console.log("Không còn gì để soạn (mọi mục đã có trong content/).");
    return;
  }
  const system = systemPrompt(kind, level, styleExample(kind));
  const requests = planRequests(kind, jobs, `${kind}-${level}`);
  const batch = !opts.direct;
  const est = estimateCost({ kind, model, requests, systemTokens: roughTokens(system), batch });
  const out = path.resolve(opts.out ?? nextOutFile(kind, level));

  console.log(`Soạn ${jobs.length} mục ${kind} ${level} trong ${requests.length} yêu cầu (${model}, effort ${effort}).`);
  console.log(`Gửi qua ${batch ? "Batch API (giảm 50%, thường xong trong vòng 1 giờ)" : "từng yêu cầu trực tiếp"}.`);
  console.log(
    `Ước tính: ~${est.inputTokens.toLocaleString()} token vào, ~${est.outputTokens.toLocaleString()} token ra (chưa kể suy nghĩ), ` +
      `khoảng $${est.low.toFixed(2)} đến $${est.high.toFixed(2)}.`,
  );
  if (kind === "mock") {
    console.log(`Các phần đạt QA lưu ở ${path.relative(".", mockPartsFile(out))}; khi đủ phần, đề được ghép vào ${path.relative(".", out)}.`);
  } else {
    console.log(`Kết quả sẽ ghi vào ${path.relative(".", out)}.`);
  }
  if (!opts.yes) {
    console.log("\nChưa gửi gì. Thêm --yes để gửi thật.");
    return;
  }

  const api = client();
  const state: State = { batchId: null, kind, level, model, effort, system, out, requests };
  if (!batch) {
    const outcomes = new Map<string, Outcome>();
    let done = 0;
    await pool(requests, 3, async (req) => {
      try {
        outcomes.set(req.id, await sendDirect(api, state, req));
      } catch (err) {
        console.error(`  ${req.id}: ${err instanceof Error ? err.message : String(err)}`);
        outcomes.set(req.id, { results: [], costUsd: 0, retry: "error" });
      }
      console.log(`  ${++done}/${requests.length}`);
    });
    await finish(api, state, outcomes);
    return;
  }

  const created = await api.messages.batches.create({
    requests: requests.map((r) => ({ custom_id: r.id, params: params(state, r) })),
  });
  state.batchId = created.id;
  saveState(state);
  console.log(`\nĐã gửi batch ${created.id}. Có thể dừng (Ctrl+C) và lấy kết quả sau bằng --resume ${created.id}.`);
  await finish(api, state, await collectBatch(api, state));
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  loadEnv();
  if (opts.resume) {
    const state = loadState(opts.resume);
    const api = client();
    console.log(`Lấy kết quả batch ${state.batchId} (${state.kind} ${state.level})…`);
    await finish(api, state, await collectBatch(api, state));
    return;
  }
  const command = positionals[0];
  if (command === "word-candidates") {
    const level = LEVELS.find((l) => l === opts.level?.toUpperCase());
    if (!level) fail("Cần --level N5|N4|N3|N2|N1.");
    await wordCandidates(level);
    return;
  }
  const kind = GENERATE_KINDS.find((k) => k === command);
  if (!kind) fail(`Lệnh: ${[...GENERATE_KINDS, "word-candidates"].join(" | ")} (xem đầu tệp scripts/content/generate.ts).`);
  await generate(kind);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  if (/authentication method|api[_ ]?key/i.test(message)) {
    console.error("Không có thông tin xác thực Claude API. Đặt ANTHROPIC_API_KEY trong .env.local rồi chạy lại.");
  } else {
    console.error(message);
  }
  process.exit(1);
});
