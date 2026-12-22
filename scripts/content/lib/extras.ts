/**
 * Content written later for items that are already published: example sentences and topics for
 * words, mnemonics for kanji. The AI pipeline writes them next to the line files they belong to
 * (content/sources/vocab/N3.examples-ai-01.json, content/sources/kanji/N3.mnemonics-ai-01.json),
 * and `npm run content:lists -- build` / `kanji` merge them into content/words and content/kanji.
 * Keeping them apart means rebuilding a level from its line files never loses them.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { TOPIC_LABELS } from "../../../src/lib/content/labels";
import { checkKanjiMnemonic, checkWordExtra } from "../../../src/lib/content/qa";
import { kanjiMnemonicSchema, wordExtraSchema, type WordContent, type WordExtra } from "../../../src/lib/content/schema";

import type { Level } from "./open-data";

export const VOCAB_SRC_DIR = path.join(process.cwd(), "content/sources/vocab");
export const KANJI_SRC_DIR = path.join(process.cwd(), "content/sources/kanji");

function extraFiles(dir: string, level: Level, kind: "examples" | "mnemonics"): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.startsWith(`${level}.${kind}`) && f.endsWith(".json"))
    .sort()
    .map((f) => path.join(dir, f));
}

function readArray(file: string): unknown[] {
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(raw)) throw new Error(`${path.relative(process.cwd(), file)}: phải là một mảng JSON`);
  return raw;
}

export const wordKey = (w: { headword: string; reading: string }) => `${w.headword}|${w.reading}`;

export type UsableExtra = { examples: WordContent["examples"]; topics: string[]; dropped: string[] };

/** The examples of one word that pass QA on their own, and the topics the site knows. */
export function usableExtra(extra: WordExtra): UsableExtra {
  const dropped: string[] = [];
  const examples = extra.examples.filter((ex) => {
    const { errors } = checkWordExtra({ ...extra, examples: [ex], topics: [] });
    if (errors.length) dropped.push(errors.join("; ").replace(/ví dụ 1/g, "ví dụ"));
    return errors.length === 0;
  });
  const topics = [...new Set(extra.topics)].filter((t) => t in TOPIC_LABELS);
  return { examples, topics, dropped };
}

/** Example sentences of a level by "headword|reading". A later file replaces an earlier one's entry. */
export function readWordExtras(level: Level): Map<string, UsableExtra> {
  const out = new Map<string, UsableExtra>();
  for (const file of extraFiles(VOCAB_SRC_DIR, level, "examples")) {
    readArray(file).forEach((raw, i) => {
      const parsed = wordExtraSchema.safeParse(raw);
      if (!parsed.success) throw new Error(`${path.basename(file)}[${i}]: ${parsed.error.message}`);
      const usable = usableExtra(parsed.data);
      // An entry whose every sentence failed does not hide an earlier good one.
      if (usable.examples.length || !out.has(wordKey(parsed.data))) out.set(wordKey(parsed.data), usable);
    });
  }
  return out;
}

/** Mnemonics of a level's kanji that pass QA. A later file replaces an earlier one's entry. */
export function readKanjiMnemonics(level: Level): Map<string, string> {
  const out = new Map<string, string>();
  for (const file of extraFiles(KANJI_SRC_DIR, level, "mnemonics")) {
    readArray(file).forEach((raw, i) => {
      const parsed = kanjiMnemonicSchema.safeParse(raw);
      if (!parsed.success) throw new Error(`${path.basename(file)}[${i}]: ${parsed.error.message}`);
      if (checkKanjiMnemonic(parsed.data).errors.length === 0) out.set(parsed.data.character, parsed.data.mnemonic_vi.trim());
    });
  }
  return out;
}

/**
 * Hand-checked topics of a level (content/sources/vocab/N3.topics.txt) by "headword|reading".
 * Lines are `headword|reading ;; topic,topic`; lines starting with # are comments.
 */
export function readWordTopics(level: Level, dir = VOCAB_SRC_DIR): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const file = path.join(dir, `${level}.topics.txt`);
  if (!existsSync(file)) return out;
  for (const [i, line] of readFileSync(file, "utf8").split("\n").entries()) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [key = "", list = ""] = line.split(";;").map((p) => p.trim());
    const topics = list.split(",").map((t) => t.trim());
    const unknown = topics.filter((t) => !(t in TOPIC_LABELS));
    if (!key.includes("|") || unknown.length) {
      throw new Error(`${level}.topics.txt:${i + 1}: ${unknown.length ? `chủ đề lạ "${unknown.join(", ")}"` : "thiếu headword|reading"}`);
    }
    out.set(key, topics);
  }
  return out;
}
