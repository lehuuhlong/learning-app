/**
 * Checks a row edited in the CMS with the same schemas and QA rules the content loader uses,
 * so a hand edit cannot publish something the pipeline would have flagged.
 */
import type { z } from "zod";

import {
  checkGrammar,
  checkJapanese,
  checkKanjiVi,
  checkQuestion,
  checkVietnamese,
  checkWord,
  type QaReport,
} from "@/lib/content/qa";
import {
  choiceQuestionSchema,
  grammarSchema,
  kanjiViSchema,
  listeningSchema,
  wordSchema,
} from "@/lib/content/schema";

import type { AdminType } from "./content-types";

type Row = Record<string, unknown>;

function schemaErrors(result: z.ZodSafeParseResult<unknown>): string[] {
  if (result.success) return [];
  return result.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "dữ liệu"}: ${i.message}`);
}

function parsed<T>(result: z.ZodSafeParseResult<T>, check: (value: T) => QaReport): QaReport {
  if (!result.success) return { errors: schemaErrors(result), warnings: [] };
  return check(result.data);
}

/** Runs the content checks for one edited row. Errors block publishing; warnings do not. */
export function checkEditedRow(type: AdminType, row: Row): QaReport {
  switch (type) {
    case "words":
      return parsed(
        wordSchema.safeParse({
          headword: row.headword,
          reading: row.reading,
          pos: row.pos,
          meaning_vi: row.meaning_vi,
          han_viet: row.han_viet ?? "",
          senses: row.senses,
          examples: row.examples,
          topics: row.topics,
        }),
        checkWord,
      );
    case "kanji":
      return parsed(
        kanjiViSchema.safeParse({
          character: row.character,
          han_viet: row.han_viet,
          meaning_vi: row.meaning_vi,
          mnemonic_vi: row.mnemonic_vi ?? "",
        }),
        checkKanjiVi,
      );
    case "grammar": {
      const report = parsed(
        grammarSchema.safeParse({
          slug: row.slug,
          pattern: row.pattern,
          meaning_vi: row.meaning_vi,
          formation: row.formation,
          explanation_md: row.explanation_md,
          nuance_md: row.nuance_md,
          examples: row.examples,
          confusables: row.confusables,
          exercises: [],
        }),
        checkGrammar,
      );
      // Exercises are separate question rows here; their count is not this form's concern.
      return { ...report, warnings: report.warnings.filter((w) => !w.includes("bài tập")) };
    }
    case "questions":
      return parsed(
        choiceQuestionSchema.safeParse({
          mondai_type: row.mondai_type,
          stem: row.stem,
          options: row.options,
          answer: row.answer,
          explanation_vi: row.explanation_vi,
          audio_script: row.audio_script ?? undefined,
          meta: row.meta ?? undefined,
        }),
        (q) => checkQuestion(q, `câu ${String(row.key ?? "")}`),
      );
    case "passages": {
      const r: QaReport = { errors: [], warnings: [] };
      if (!String(row.title ?? "").trim()) r.errors.push("Tiêu đề: trống");
      checkVietnamese(String(row.translation_vi ?? ""), "Bản dịch", r);
      if (row.kind === "listening") {
        const lines = listeningSchema.shape.lines.safeParse(row.body);
        if (!lines.success) r.errors.push(...schemaErrors(lines).map((e) => `Lời thoại ${e}`));
        else lines.data.forEach((l, i) => checkJapanese(l.text, `Lời thoại ${i + 1}`, r));
      }
      return r;
    }
    case "mock-tests": {
      const r: QaReport = { errors: [], warnings: [] };
      if (!String(row.title ?? "").trim()) r.errors.push("Tên đề: trống");
      return r;
    }
  }
}
