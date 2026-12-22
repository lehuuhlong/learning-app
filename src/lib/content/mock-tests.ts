import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { JlptLevel } from "@/lib/levels";
import type {
  AnswerPaper,
  MockPassage,
  MockScoring,
  MockSectionMeta,
  TestPaper,
} from "@/lib/mock-tests/shared";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";

import { asLines, asParagraphs } from "./passages";
import { QUESTION_COLUMNS, type QuestionRow, toPracticeQuestion, toQuestionView } from "./questions";

export type MockTestMeta = {
  id: number;
  slug: string;
  jlpt_level: JlptLevel;
  title: string;
  description: string;
  sections: MockSectionMeta[];
  scoring: MockScoring;
  questionCount: number;
  minutes: number;
};

function asSections(value: Json): MockSectionMeta[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((s) => {
    if (typeof s !== "object" || s === null || Array.isArray(s)) return [];
    const groups = Array.isArray(s.groups) ? s.groups : [];
    return [
      {
        key: String(s.key ?? ""),
        title: String(s.title ?? ""),
        minutes: Number(s.minutes ?? 0),
        scoring_section: String(s.scoring_section ?? ""),
        groups: groups.flatMap((g) =>
          typeof g === "object" && g !== null && !Array.isArray(g)
            ? [{ title: String(g.title ?? ""), instructions_vi: String(g.instructions_vi ?? ""), count: Number(g.count ?? 0) }]
            : [],
        ),
      },
    ];
  });
}

function asScoring(value: Json): MockScoring {
  const v = (typeof value === "object" && value !== null && !Array.isArray(value) ? value : {}) as Partial<MockScoring>;
  return {
    sections: v.sections ?? {},
    pass_total: Number(v.pass_total ?? 0),
    pass_section: Number(v.pass_section ?? 0),
    pass_section_by: v.pass_section_by,
  };
}

type MockRow = { id: number; slug: string; jlpt_level: JlptLevel; title: string; description: string; sections: Json; scoring: Json };

function toMeta(row: MockRow): MockTestMeta {
  const sections = asSections(row.sections);
  return {
    id: row.id,
    slug: row.slug,
    jlpt_level: row.jlpt_level,
    title: row.title,
    description: row.description,
    sections,
    scoring: asScoring(row.scoring),
    questionCount: sections.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.count, 0), 0),
    minutes: sections.reduce((n, s) => n + s.minutes, 0),
  };
}

const META_COLUMNS = "id, slug, jlpt_level, title, description, sections, scoring";

export async function listMockTests(level: JlptLevel): Promise<MockTestMeta[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag("content", "mock-tests");
  const { data, error } = await createPublicClient()
    .from("mock_tests")
    .select(META_COLUMNS)
    .eq("status", "published")
    .eq("jlpt_level", level)
    .order("slug");
  if (error) throw error;
  return data.map(toMeta);
}

export async function getMockTest(slug: string): Promise<MockTestMeta | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "mock-tests", `mock-test:${slug}`);
  const { data, error } = await createPublicClient()
    .from("mock_tests")
    .select(META_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  return data ? toMeta(data) : null;
}

export async function getMockTestById(id: number): Promise<MockTestMeta | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "mock-tests");
  const { data, error } = await createPublicClient().from("mock_tests").select(META_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toMeta(data) : null;
}

/**
 * Every question of a test, with answers. Mock questions are hidden from the public API, so this
 * reads them with the service role: never send its result to the browser while a test runs
 * (use `toTestPaper`).
 */
export async function getAnswerPaper(test: MockTestMeta): Promise<AnswerPaper> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "mock-tests", `mock-test:${test.slug}`);
  const db = createAdminClient();
  const { data: items, error } = await db
    .from("mock_test_items")
    .select(`section_key, position, question:questions!inner(${QUESTION_COLUMNS}, passage_id, status)`)
    .eq("mock_test_id", test.id)
    .order("position");
  if (error) throw error;

  const passageIds = [...new Set(items.flatMap((i) => (i.question.passage_id ? [i.question.passage_id] : [])))];
  const passages = new Map<number, MockPassage & { translation_vi: string }>();
  if (passageIds.length) {
    const { data, error: pErr } = await db
      .from("passages")
      .select("id, kind, title, body, translation_vi")
      .in("id", passageIds);
    if (pErr) throw pErr;
    for (const p of data) {
      passages.set(p.id, {
        id: p.id,
        kind: p.kind,
        title: p.title,
        paragraphs: p.kind === "reading" ? asParagraphs(p.body) : [],
        lines: p.kind === "listening" ? asLines(p.body) : [],
        translation_vi: p.translation_vi,
      });
    }
  }

  const translations: Record<number, string> = {};
  const sections = test.sections.map((s) => {
    const rows = items.filter((i) => i.section_key === s.key && i.question.status === "published");
    let offset = 0;
    const groups = s.groups.map((g) => {
      const slice = rows.slice(offset, offset + g.count);
      offset += g.count;
      const passageId = slice.find((r) => r.question.passage_id)?.question.passage_id ?? null;
      const found = passageId ? passages.get(passageId) : undefined;
      let passage: MockPassage | null = null;
      if (found) {
        const { translation_vi, ...rest } = found;
        passage = rest;
        if (translation_vi) translations[found.id] = translation_vi;
      }
      return {
        title: g.title,
        instructions_vi: g.instructions_vi,
        passage,
        questions: slice.map((r) => toPracticeQuestion(r.question as QuestionRow)),
      };
    });
    return { key: s.key, title: s.title, minutes: s.minutes, scoring_section: s.scoring_section, groups };
  });
  return { sections, translations };
}

/** The paper without answers, explanations, solved orders or translations. */
export function toTestPaper(paper: AnswerPaper): TestPaper {
  return {
    sections: paper.sections.map((s) => ({
      ...s,
      groups: s.groups.map((g) => ({ ...g, questions: g.questions.map(toQuestionView) })),
    })),
  };
}
