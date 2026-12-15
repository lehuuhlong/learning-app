/**
 * Loads the authored content in `content/` (plus open data) into Supabase.
 *
 *   npm run content:load                 # everything
 *   npm run content:load -- --only kanji,words
 *   npm run content:load -- --dry-run    # validate and QA only
 *
 * Items that fail QA are stored with status "flagged" and stay hidden from learners.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { toRomaji } from "wanakana";
import { z } from "zod";

import {
  checkGrammar,
  checkKanjiVi,
  checkListening,
  checkMockQuestionShape,
  checkQuestion,
  checkReading,
  checkWord,
  type QaReport,
} from "../../src/lib/content/qa";
import {
  grammarSchema,
  kanjiViSchema,
  listeningSchema,
  mockTestSchema,
  readingSchema,
  wordSchema,
  type ChoiceQuestion,
} from "../../src/lib/content/schema";
import type { Database, Json as JsonOrNull } from "../../src/lib/supabase/database.types";
import { kanjiIn } from "../../src/lib/japanese/chars";

import { loadEnv } from "./lib/env";
import { loadCommonWordIndex, loadOpenKanji, type Level } from "./lib/open-data";
import { adminClient, chunk, type Admin } from "./lib/supabase";
import { getTokenizer, tokenizeMarkup } from "./lib/tokenize";

type Tables = Database["public"]["Tables"];
type Json = NonNullable<JsonOrNull>;
type QuestionInsert = Tables["questions"]["Insert"];

const CONTENT_DIR = path.join(process.cwd(), "content");
const LEVELS: Level[] = ["N5", "N4", "N3", "N2", "N1"];
const KINDS = ["kanji", "words", "grammar", "reading", "listening", "mock"] as const;
type Kind = (typeof KINDS)[number];

const { values: args } = parseArgs({
  options: {
    only: { type: "string" },
    "dry-run": { type: "boolean", default: false },
    verbose: { type: "boolean", default: false },
    // Overwrite rows an editor changed in the admin CMS (kept by default).
    force: { type: "boolean", default: false },
  },
});
const only = new Set((args.only?.split(",") ?? KINDS) as Kind[]);
const dryRun = args["dry-run"] ?? false;
const verbose = args.verbose ?? false;
const force = args.force ?? false;

/** Content tables whose rows can be edited in the CMS (marked with ai_meta.edited). */
const EDITABLE = new Set<keyof Tables>(["kanji", "words", "grammar_points", "passages", "questions", "mock_tests"]);
const editedCache = new Map<string, Set<string>>();

/** Keys of rows an editor changed in the CMS; the loader leaves them alone unless --force. */
async function editedKeys(db: Admin, table: keyof Tables, keyColumn: string): Promise<Set<string>> {
  const cacheKey = `${table}.${keyColumn}`;
  const cached = editedCache.get(cacheKey);
  if (cached) return cached;
  const { data, error } = await db.from(table).select(keyColumn).not("ai_meta->edited", "is", null);
  if (error) throw new Error(`${table}: ${error.message}`);
  const keys = new Set((data as unknown as Record<string, unknown>[]).map((r) => String(r[keyColumn])));
  editedCache.set(cacheKey, keys);
  if (keys.size) console.log(`  (${table}: giữ nguyên ${keys.size} mục đã sửa trong CMS; dùng --force để ghi đè)`);
  return keys;
}

const stats = { published: 0, flagged: 0, warnings: 0 };

function readJsonFiles<T>(dir: string, schema: z.ZodType<T>): { level: Level | null; file: string; items: T[] }[] {
  const full = path.join(CONTENT_DIR, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => {
      const raw: unknown = JSON.parse(readFileSync(path.join(full, file), "utf8"));
      const list = Array.isArray(raw) ? raw : [raw];
      const items = list.map((item, i) => {
        const parsed = schema.safeParse(item);
        if (!parsed.success) {
          throw new Error(`${dir}/${file} #${i + 1}: ${z.prettifyError(parsed.error)}`);
        }
        return parsed.data;
      });
      const level = LEVELS.find((l) => file.toUpperCase().startsWith(l)) ?? null;
      return { level, file, items };
    });
}

/** Curriculum order within a level, continuing across files (N5-01.json, N5-02.json…). */
function positionCounter() {
  const next = new Map<string, number>();
  return (level: string) => {
    const position = next.get(level) ?? 0;
    next.set(level, position + 1);
    return position;
  };
}

function statusOf(report: QaReport, label: string): "published" | "flagged" {
  if (report.warnings.length) {
    stats.warnings += report.warnings.length;
    if (verbose) for (const w of report.warnings) console.warn(`  ⚠ ${w}`);
  }
  if (report.errors.length) {
    stats.flagged += 1;
    console.error(`  ✗ ${label}`);
    for (const e of report.errors) console.error(`      ${e}`);
    return "flagged";
  }
  stats.published += 1;
  return "published";
}

function qaMeta(report: QaReport, extra: Record<string, unknown> = {}): Json {
  return { ...extra, qa: { errors: report.errors, warnings: report.warnings, at: new Date().toISOString() } } as Json;
}

async function upsertMany<T extends Record<string, unknown>>(
  db: Admin,
  table: keyof Tables,
  rows: T[],
  onConflict: string,
) {
  if (!force && EDITABLE.has(table) && !onConflict.includes(",")) {
    const edited = await editedKeys(db, table, onConflict);
    if (edited.size) rows = rows.filter((r) => !edited.has(String(r[onConflict])));
  }
  for (const part of chunk(rows, 400)) {
    const { error } = await db.from(table).upsert(part as never, { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

// ── Kanji ───────────────────────────────────────────────────────────────────────────────────

async function loadKanji(db: Admin | null) {
  console.log("Kanji");
  const open = await loadOpenKanji();
  const vi = new Map<string, z.infer<typeof kanjiViSchema>>();
  for (const { items } of readJsonFiles("kanji", kanjiViSchema)) for (const k of items) vi.set(k.character, k);

  const rows: Tables["kanji"]["Insert"][] = [];
  for (const k of open.values()) {
    const layer = vi.get(k.character);
    let status: "published" | "flagged" | "draft" = "draft";
    let meta: Json = {};
    if (layer) {
      const report = checkKanjiVi(layer);
      if (k.strokes.length === 0) report.warnings.push(`kanji ${k.character}: thiếu dữ liệu nét viết`);
      status = statusOf(report, `kanji ${k.character}`);
      meta = qaMeta(report, { author: "ai" });
    }
    rows.push({
      character: k.character,
      jlpt_level: k.level,
      position: k.position,
      grade: k.grade,
      stroke_count: k.strokeCount,
      frequency_rank: k.frequency,
      onyomi: k.onyomi,
      kunyomi: k.kunyomi,
      meaning_en: k.meaningsEn,
      strokes: k.strokes,
      han_viet: layer?.han_viet ?? [],
      meaning_vi: layer?.meaning_vi ?? null,
      mnemonic_vi: layer?.mnemonic_vi || null,
      status,
      ai_meta: meta,
      published_at: status === "published" ? new Date().toISOString() : null,
    });
  }
  for (const ch of vi.keys()) if (!open.has(ch)) console.warn(`  ⚠ ${ch} không có trong danh sách JLPT`);
  console.log(`  ${rows.length} kanji, ${vi.size} có lớp tiếng Việt`);
  if (db) await upsertMany(db, "kanji", rows, "character");
}

// ── Words ───────────────────────────────────────────────────────────────────────────────────

function slugify(reading: string): string {
  return (
    toRomaji(reading)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "tu"
  );
}

async function loadWords(db: Admin | null) {
  console.log("Từ vựng");
  const index = await loadCommonWordIndex();
  const files = readJsonFiles("words", wordSchema);

  // Keep slugs that already exist so URLs stay stable.
  const existing = new Map<string, string>();
  if (db) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from("words").select("headword, reading, slug").range(from, from + 999);
      if (error) throw error;
      for (const w of data) existing.set(`${w.headword}|${w.reading}`, w.slug);
      if (data.length < 1000) break;
    }
  }
  const usedSlugs = new Set(existing.values());

  const rows: Tables["words"]["Insert"][] = [];
  const seen = new Set<string>();
  const nextPosition = positionCounter();
  for (const { level, file, items } of files) {
    for (const w of items) {
      const position = nextPosition(level ?? "");
      const key = `${w.headword}|${w.reading}`;
      if (seen.has(key)) {
        console.warn(`  ⚠ trùng từ ${w.headword} (${w.reading}) trong ${file}`);
        continue;
      }
      seen.add(key);
      const open = index.find(w.headword, w.reading);
      let slug = existing.get(key);
      if (!slug) {
        const base = slugify(w.reading);
        slug = usedSlugs.has(base) ? `${base}-${open?.id ?? usedSlugs.size}` : base;
        usedSlugs.add(slug);
      }
      const report = checkWord(w);
      const status = statusOf(report, `từ ${w.headword}`);
      rows.push({
        slug,
        jmdict_id: open?.id ?? null,
        headword: w.headword,
        reading: w.reading,
        romaji: toRomaji(w.reading),
        jlpt_level: level,
        position,
        frequency_rank: open?.rank ?? null,
        is_common: open?.common ?? false,
        pos: w.pos,
        meaning_vi: w.meaning_vi,
        meaning_en: open?.meaningEn ?? null,
        han_viet: w.han_viet || null,
        senses: w.senses as Json,
        examples: w.examples.map((e) => ({ ...e, source: "ai" })) as Json,
        topics: w.topics,
        status,
        source: open ? "JMdict + Longtime" : "Longtime",
        license: open ? "CC BY-SA 4.0" : "Longtime",
        ai_meta: qaMeta(report, { author: "ai" }),
        published_at: status === "published" ? new Date().toISOString() : null,
      });
    }
  }
  console.log(`  ${rows.length} từ`);
  if (!db) return;
  await upsertMany(db, "words", rows, "slug");

  // Link words to the kanji they are written with.
  const { data: kanjiRows, error: kErr } = await db.from("kanji").select("character");
  if (kErr) throw kErr;
  const known = new Set(kanjiRows.map((k) => k.character));
  const ids = new Map<string, number>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("words").select("id, slug").range(from, from + 999);
    if (error) throw error;
    for (const w of data) ids.set(w.slug, w.id);
    if (data.length < 1000) break;
  }
  const links: Tables["word_kanji"]["Insert"][] = [];
  for (const row of rows) {
    const id = ids.get(row.slug);
    if (!id) continue;
    for (const ch of kanjiIn(row.headword)) if (known.has(ch)) links.push({ word_id: id, character: ch });
  }
  await upsertMany(db, "word_kanji", links, "word_id,character");
}

// ── Questions shared by grammar, passages and mock tests ───────────────────────────────────

function questionRow(
  q: ChoiceQuestion,
  key: string,
  base: Pick<QuestionInsert, "jlpt_level" | "section"> & Partial<QuestionInsert>,
  position: number,
  status: "published" | "flagged",
): QuestionInsert {
  return {
    key,
    mondai_type: q.mondai_type,
    stem: q.stem,
    options: q.options as Json,
    answer: q.answer,
    explanation_vi: q.explanation_vi,
    audio_script: (q.audio_script ?? null) as JsonOrNull,
    meta: (q.meta ?? {}) as Json,
    position,
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
    ...base,
  };
}

/** Deletes questions under `prefix` whose key is no longer in the content files. */
async function pruneQuestions(db: Admin, prefix: string, keep: Set<string>) {
  const { data, error } = await db.from("questions").select("id, key").like("key", `${prefix}%`);
  if (error) throw error;
  const stale = data.filter((q) => q.key && !keep.has(q.key)).map((q) => q.id);
  for (const part of chunk(stale, 200)) {
    const { error: delErr } = await db.from("questions").delete().in("id", part);
    if (delErr) throw delErr;
  }
}

// ── Grammar ─────────────────────────────────────────────────────────────────────────────────

async function loadGrammar(db: Admin | null) {
  console.log("Ngữ pháp");
  const files = readJsonFiles("grammar", grammarSchema);
  // Confusables link to /grammar/{slug}, so every slug they name must exist somewhere.
  const slugs = new Set<string>();
  for (const { file, items } of files) {
    for (const g of items) {
      if (slugs.has(g.slug)) throw new Error(`grammar/${file}: slug ${g.slug} bị trùng`);
      slugs.add(g.slug);
    }
  }
  const nextPosition = positionCounter();
  let count = 0;
  for (const { level, file, items } of files) {
    if (!level) throw new Error(`grammar/${file}: tên tệp phải bắt đầu bằng cấp độ (N5…)`);
    for (const g of items) {
      const position = nextPosition(level);
      count += 1;
      const report = checkGrammar(g);
      for (const c of g.confusables) {
        if (!slugs.has(c.slug)) report.warnings.push(`dễ nhầm với ${c.slug}: chưa có mẫu này, liên kết sẽ dẫn tới trang 404`);
      }
      const status = statusOf(report, `ngữ pháp ${g.pattern}`);
      if (!db) continue;
      const { data, error } = await db
        .from("grammar_points")
        .upsert(
          {
            slug: g.slug,
            pattern: g.pattern,
            reading: g.reading ?? null,
            jlpt_level: level,
            position,
            meaning_vi: g.meaning_vi,
            formation: g.formation,
            explanation_md: g.explanation_md,
            nuance_md: g.nuance_md,
            examples: g.examples as Json,
            confusables: g.confusables as Json,
            status,
            ai_meta: qaMeta(report, { author: "ai" }),
            published_at: status === "published" ? new Date().toISOString() : null,
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single();
      if (error) throw new Error(`grammar ${g.slug}: ${error.message}`);
      const keys = new Set<string>();
      const rows = g.exercises.map((q, i) => {
        const key = `grammar:${g.slug}:${i + 1}`;
        keys.add(key);
        return questionRow(q, key, { jlpt_level: level, section: "grammar", grammar_id: data.id }, i, status);
      });
      await upsertMany(db, "questions", rows, "key");
      await pruneQuestions(db, `grammar:${g.slug}:`, keys);
    }
  }
  console.log(`  ${count} mẫu ngữ pháp`);
}

// ── Reading & listening ─────────────────────────────────────────────────────────────────────

async function wordLookup(db: Admin | null) {
  const byHeadword = new Map<string, string>();
  const byReading = new Map<string, string>();
  if (db) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db
        .from("words")
        .select("slug, headword, reading")
        .eq("status", "published")
        .range(from, from + 999);
      if (error) throw error;
      for (const w of data) {
        if (!byHeadword.has(w.headword)) byHeadword.set(w.headword, w.slug);
        if (!byReading.has(w.reading)) byReading.set(w.reading, w.slug);
      }
      if (data.length < 1000) break;
    }
  }
  return (base: string, reading: string) =>
    byHeadword.get(base) ?? (base === reading ? byReading.get(base) : undefined);
}

type PassageInput = {
  slug: string;
  kind: "reading" | "listening";
  level: Level;
  title: string;
  topic?: string;
  format: string;
  position: number;
  minutes: number;
  body: Json;
  translation: string;
  status: "published" | "flagged";
  report: QaReport;
};

async function keepEdited(db: Admin, table: "passages" | "mock_tests", slug: string): Promise<number | null> {
  if (force || !(await editedKeys(db, table, "slug")).has(slug)) return null;
  const { data, error } = await db.from(table).select("id").eq("slug", slug).single();
  if (error) throw new Error(`${table} ${slug}: ${error.message}`);
  return data.id;
}

async function upsertPassage(db: Admin, p: PassageInput): Promise<number> {
  const kept = await keepEdited(db, "passages", p.slug);
  if (kept !== null) return kept;
  const { data, error } = await db
    .from("passages")
    .upsert(
      {
        slug: p.slug,
        kind: p.kind,
        jlpt_level: p.level,
        format: p.format,
        title: p.title,
        topic: p.topic ?? null,
        position: p.position,
        body: p.body,
        translation_vi: p.translation,
        estimated_minutes: p.minutes,
        status: p.status,
        ai_meta: qaMeta(p.report, { author: "ai" }),
        published_at: p.status === "published" ? new Date().toISOString() : null,
      },
      { onConflict: "slug" },
    )
    .select("id")
    .single();
  if (error) throw new Error(`passage ${p.slug}: ${error.message}`);
  return data.id;
}

async function readingBody(paragraphs: string[], lookup: Awaited<ReturnType<typeof wordLookup>>) {
  const tokenizer = await getTokenizer();
  return paragraphs.map((text) => ({ t: "p", text, tokens: tokenizeMarkup(tokenizer, text, lookup) })) as Json;
}

async function loadPassages(db: Admin | null) {
  const lookup = await wordLookup(db);
  for (const kind of ["reading", "listening"] as const) {
    console.log(kind === "reading" ? "Đọc hiểu" : "Nghe hiểu");
    const files =
      kind === "reading" ? readJsonFiles("reading", readingSchema) : readJsonFiles("listening", listeningSchema);
    let count = 0;
    const nextPosition = positionCounter();
    for (const { level, file, items } of files) {
      if (!level) throw new Error(`${kind}/${file}: tên tệp phải bắt đầu bằng cấp độ`);
      for (const item of items) {
        const position = nextPosition(level);
        count += 1;
        const isReading = "paragraphs" in item;
        const report = isReading ? checkReading(item) : checkListening(item);
        const status = statusOf(report, `${kind} ${item.slug}`);
        if (!db) continue;
        const body = isReading ? await readingBody(item.paragraphs, lookup) : (item.lines as Json);
        const id = await upsertPassage(db, {
          slug: item.slug,
          kind,
          level,
          title: item.title,
          topic: item.topic,
          format: item.format,
          position,
          minutes: item.estimated_minutes,
          body,
          translation: item.translation_vi,
          status,
          report,
        });
        const keys = new Set<string>();
        const section = kind === "reading" ? "reading" : "listening";
        const rows = item.questions.map((q, i) => {
          const key = `passage:${item.slug}:${i + 1}`;
          keys.add(key);
          return questionRow(q, key, { jlpt_level: level, section, passage_id: id }, i, status);
        });
        await upsertMany(db, "questions", rows, "key");
        await pruneQuestions(db, `passage:${item.slug}:`, keys);
      }
    }
    console.log(`  ${count} bài`);
  }
}

// ── Mock tests ──────────────────────────────────────────────────────────────────────────────

async function loadMockTests(db: Admin | null) {
  console.log("Đề thi thử");
  const lookup = await wordLookup(db);
  const files = readJsonFiles("mock-tests", mockTestSchema);
  for (const { items } of files) {
    for (const test of items) {
      const report: QaReport = { errors: [], warnings: [] };
      for (const s of test.sections) {
        if (!(s.scoring_section in test.scoring.sections)) {
          report.errors.push(`phần ${s.key}: scoring_section "${s.scoring_section}" không có trong thang điểm`);
        }
        s.groups.forEach((g, gi) =>
          g.questions.forEach((q, qi) => {
            const label = `${s.key} nhóm ${gi + 1} câu ${qi + 1}`;
            checkQuestion(q, label, report);
            checkMockQuestionShape(q, label, report);
          }),
        );
      }
      const status = statusOf(report, `đề ${test.slug}`);
      if (!db) continue;

      const keptId = await keepEdited(db, "mock_tests", test.slug);
      const { data: mt, error } = keptId !== null
        ? { data: { id: keptId }, error: null }
        : await db
        .from("mock_tests")
        .upsert(
          {
            slug: test.slug,
            jlpt_level: test.level,
            title: test.title,
            description: test.description,
            sections: test.sections.map(({ key, title, minutes, scoring_section, groups }) => ({
              key,
              title,
              minutes,
              scoring_section,
              groups: groups.map((g) => ({ title: g.title, instructions_vi: g.instructions_vi, count: g.questions.length })),
            })) as Json,
            scoring: test.scoring as Json,
            status,
            ai_meta: qaMeta(report, { author: "ai" }),
            published_at: status === "published" ? new Date().toISOString() : null,
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single();
      if (error) throw new Error(`mock ${test.slug}: ${error.message}`);

      const keys = new Set<string>();
      const items: Tables["mock_test_items"]["Insert"][] = [];
      for (const s of test.sections) {
        let position = 0;
        for (const [gi, g] of s.groups.entries()) {
          let passageId: number | null = null;
          if (g.passage) {
            const body =
              g.passage.kind === "reading"
                ? await readingBody(g.passage.paragraphs ?? [], lookup)
                : ((g.passage.lines ?? []) as Json);
            passageId = await upsertPassage(db, {
              slug: `${test.slug}-${s.key}-${gi + 1}`.replace(/_/g, "-"),
              kind: g.passage.kind,
              level: test.level,
              title: g.passage.title,
              format: "mock",
              position: 1000 + gi,
              minutes: 1,
              body,
              translation: g.passage.translation_vi,
              // format "mock" keeps the passage out of the reading/listening lists.
              status,
              report,
            });
          }
          const rows = g.questions.map((q, qi) => {
            const key = `mock:${test.slug}:${s.key}:${gi + 1}:${qi + 1}`;
            keys.add(key);
            return questionRow(
              q,
              key,
              { jlpt_level: test.level, section: g.section, passage_id: passageId, meta: { ...(q.meta ?? {}), group: gi } as Json },
              position + qi,
              status,
            );
          });
          await upsertMany(db, "questions", rows, "key");
          const { data: saved, error: qErr } = await db
            .from("questions")
            .select("id, key")
            .in("key", rows.map((r) => r.key as string));
          if (qErr) throw qErr;
          const idByKey = new Map(saved.map((q) => [q.key, q.id]));
          rows.forEach((r, qi) => {
            const id = idByKey.get(r.key as string);
            if (id) items.push({ mock_test_id: mt.id, section_key: s.key, position: position + qi, question_id: id });
          });
          position += rows.length;
        }
      }
      await db.from("mock_test_items").delete().eq("mock_test_id", mt.id);
      await upsertMany(db, "mock_test_items", items, "mock_test_id,section_key,position");
      await pruneQuestions(db, `mock:${test.slug}:`, keys);
      console.log(`  ${test.slug}: ${items.length} câu`);
    }
  }
}

// ── Main ────────────────────────────────────────────────────────────────────────────────────

async function main() {
  loadEnv();
  const db = dryRun ? null : adminClient();
  if (only.has("kanji")) await loadKanji(db);
  if (only.has("words")) await loadWords(db);
  if (only.has("grammar")) await loadGrammar(db);
  if (only.has("reading") || only.has("listening")) await loadPassages(db);
  if (only.has("mock")) await loadMockTests(db);
  console.log(
    `\nXong${dryRun ? " (chạy thử, không ghi DB)" : ""}: ${stats.published} đạt, ${stats.flagged} bị gắn cờ, ${stats.warnings} cảnh báo.`,
  );
  if (stats.flagged > 0) process.exitCode = 2;
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
