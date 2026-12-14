/**
 * Shapes of the authored content files in `content/`. The AI pipeline asks for these shapes as
 * structured output, the loader validates them before writing to the database, and the admin
 * CMS reuses them for editing.
 */
import { z } from "zod";

export const levelSchema = z.enum(["N5", "N4", "N3", "N2", "N1"]);

/** Japanese text with furigana markup `{漢字|かんじ}`. */
const ja = z.string().min(1);
const vi = z.string().min(1);

export const exampleSchema = z.object({
  ja: ja.describe("Câu tiếng Nhật, mọi chữ kanji có furigana dạng {漢字|かんじ}"),
  vi: vi.describe("Bản dịch tiếng Việt tự nhiên"),
});

/** Vietnamese layer for a kanji. Open data (readings, strokes, English) comes from KANJIDIC2/KanjiVG. */
export const kanjiViSchema = z.object({
  character: z.string().length(1),
  han_viet: z.array(z.string().min(1)).min(1).describe("Âm Hán Việt viết HOA, phổ biến nhất trước"),
  meaning_vi: vi.describe("Nghĩa tiếng Việt ngắn gọn"),
  mnemonic_vi: z.string().default("").describe("Mẹo nhớ bằng tiếng Việt, 1 câu"),
});

export const wordSchema = z.object({
  headword: z.string().min(1).describe("Cách viết thông dụng"),
  reading: z.string().min(1).describe("Cách đọc bằng hiragana/katakana"),
  pos: z.array(z.string()).default([]).describe("Từ loại: noun, verb-1, verb-2, verb-3, i-adj, na-adj, adverb, particle, expression, counter, pronoun…"),
  meaning_vi: vi.describe("Nghĩa ngắn gọn dùng trên thẻ"),
  han_viet: z.string().default("").describe("Âm Hán Việt của phần kanji, viết HOA, để trống nếu không có kanji"),
  senses: z
    .array(z.object({ vi: vi, note: z.string().optional() }))
    .default([])
    .describe("Các nghĩa chi tiết nếu từ có nhiều nghĩa"),
  examples: z.array(exampleSchema).default([]),
  topics: z.array(z.string()).default([]),
});

/** Example sentences and topics written later for a word that is already published. */
export const wordExtraSchema = z.object({
  headword: z.string().min(1).describe("Chép lại đúng cách viết ở đầu vào"),
  reading: z.string().min(1).describe("Chép lại đúng cách đọc ở đầu vào"),
  examples: z.array(exampleSchema).min(1).max(3),
  topics: z.array(z.string()).max(3).default([]),
});

/** A mnemonic written later for a kanji that already has its Vietnamese layer. */
export const kanjiMnemonicSchema = z.object({
  character: z.string().length(1).describe("Chép lại đúng chữ kanji ở đầu vào"),
  mnemonic_vi: z.string().min(1).describe("Mẹo nhớ bằng tiếng Việt, 1 câu"),
});

export const choiceQuestionSchema = z.object({
  mondai_type: z.string().min(1),
  stem: ja.describe("Đề bài, có furigana, chỗ trống là （　）, ô sao là ★"),
  options: z.array(z.string().min(1)).min(2).max(4),
  answer: z.number().int().min(0).max(3),
  explanation_vi: vi,
  audio_script: z
    .array(z.object({ speaker: z.string(), voice: z.enum(["male", "female", "narrator"]), text: ja }))
    .optional(),
  meta: z
    .object({
      order: z
        .array(z.number().int().min(0))
        .optional()
        .describe("Chỉ với sentence_order: chỉ số các mảnh theo thứ tự đúng trong câu"),
    })
    .optional(),
});

export const grammarSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  pattern: z.string().min(1).describe("Mẫu ngữ pháp, ví dụ 〜てもいい"),
  reading: z.string().optional(),
  meaning_vi: vi,
  formation: z.string().default("").describe("Cách kết hợp, ví dụ: Vて + もいい"),
  explanation_md: z.string().min(1).describe("Giải thích bằng tiếng Việt (Markdown)"),
  nuance_md: z.string().default("").describe("Sắc thái, lưu ý, lỗi hay gặp"),
  examples: z.array(exampleSchema).min(2),
  confusables: z
    .array(z.object({ slug: z.string(), pattern: z.string(), note_vi: z.string() }))
    .default([]),
  exercises: z.array(choiceQuestionSchema).default([]),
});

export const readingSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  topic: z.string().optional(),
  format: z.string().default("short"),
  estimated_minutes: z.number().int().min(1).max(30).default(3),
  paragraphs: z.array(ja).min(1).describe("Các đoạn văn, mọi kanji có furigana"),
  translation_vi: vi,
  questions: z.array(choiceQuestionSchema).min(1),
});

export const listeningSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  topic: z.string().optional(),
  format: z.string().default("task"),
  estimated_minutes: z.number().int().min(1).max(30).default(2),
  lines: z
    .array(z.object({ speaker: z.string(), voice: z.enum(["male", "female", "narrator"]), text: ja }))
    .min(1),
  translation_vi: vi,
  questions: z.array(choiceQuestionSchema).min(1),
});

export const mockSectionSchema = z.object({
  key: z.string().regex(/^[a-z0-9_]+$/),
  title: z.string().min(1),
  minutes: z.number().int().min(1),
  scoring_section: z.string().min(1),
  /** Question groups in order. Reading/listening groups reference a passage. */
  groups: z
    .array(
      z.object({
        title: z.string().min(1).describe("Ví dụ: 問題1 Cách đọc kanji"),
        instructions_vi: z.string().default(""),
        section: z.enum(["vocabulary", "grammar", "reading", "listening"]),
        passage: z
          .object({
            kind: z.enum(["reading", "listening"]),
            title: z.string(),
            paragraphs: z.array(ja).optional(),
            lines: listeningSchema.shape.lines.optional(),
            translation_vi: z.string().default(""),
          })
          .optional(),
        questions: z.array(choiceQuestionSchema).min(1),
      }),
    )
    .min(1),
});

/**
 * One mondai of a mock test as the AI pipeline asks for it: question groups, each with its passage
 * when the mondai has one. Titles, instructions and sections come from the level's blueprint.
 */
export const mockPartSchema = z.object({
  groups: z
    .array(
      z.object({
        passage: z
          .object({
            title: z.string().min(1).describe("Tiêu đề tiếng Nhật ngắn, có furigana"),
            paragraphs: z.array(ja).optional().describe("Bài đọc: các đoạn văn"),
            lines: listeningSchema.shape.lines.optional().describe("Bài nghe: lời thoại theo thứ tự"),
            translation_vi: vi.describe("Bản dịch trọn bài"),
          })
          .optional()
          .describe("Chỉ khi phần thi có bài đọc hoặc bài nghe"),
        questions: z.array(choiceQuestionSchema).min(1),
      }),
    )
    .min(1),
});

export const mockTestSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  level: levelSchema,
  title: z.string().min(1),
  description: z.string().default(""),
  scoring: z.object({
    sections: z.record(z.string(), z.number().int().positive()),
    pass_total: z.number().int().positive(),
    pass_section: z.number().int().nonnegative(),
    /** Minimum score per scoring section when it differs from pass_section (N5/N4: 38 and 19). */
    pass_section_by: z.record(z.string(), z.number().int().nonnegative()).optional(),
  }),
  sections: z.array(mockSectionSchema).min(1),
});

export type KanjiVi = z.infer<typeof kanjiViSchema>;
export type WordContent = z.infer<typeof wordSchema>;
export type WordExtra = z.infer<typeof wordExtraSchema>;
export type KanjiMnemonic = z.infer<typeof kanjiMnemonicSchema>;
export type GrammarContent = z.infer<typeof grammarSchema>;
export type ReadingContent = z.infer<typeof readingSchema>;
export type ListeningContent = z.infer<typeof listeningSchema>;
export type ChoiceQuestion = z.infer<typeof choiceQuestionSchema>;
export type MockTestContent = z.infer<typeof mockTestSchema>;
export type MockPart = z.infer<typeof mockPartSchema>;
