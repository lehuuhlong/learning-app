/**
 * What the admin CMS can edit, per content type. Shared by the server pages, the save action
 * and the edit form (field definitions only; no functions reach the browser).
 */
export const CONTENT_STATUSES = ["published", "flagged", "draft", "ai_generated", "reviewed", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const STATUS_LABELS: Record<ContentStatus, string> = {
  published: "Đã đăng",
  flagged: "Bị gắn cờ",
  draft: "Nháp",
  ai_generated: "AI vừa soạn",
  reviewed: "Đã duyệt",
  archived: "Lưu trữ",
};

export type FieldKind = "text" | "textarea" | "number" | "lines" | "json";
export type FieldDef = { name: string; label: string; kind: FieldKind; help?: string };

export const ADMIN_TYPES = {
  words: {
    table: "words",
    label: "Từ vựng",
    idColumn: "id",
    keyColumn: "slug",
    titleColumn: "headword",
    subtitleColumn: "meaning_vi",
    searchColumns: ["slug", "headword", "reading", "meaning_vi"],
    hasLevel: true,
    fields: [
      { name: "headword", label: "Cách viết", kind: "text" },
      { name: "reading", label: "Cách đọc (kana)", kind: "text" },
      { name: "meaning_vi", label: "Nghĩa tiếng Việt", kind: "text" },
      { name: "han_viet", label: "Âm Hán Việt (viết HOA)", kind: "text" },
      { name: "pos", label: "Từ loại", kind: "lines", help: "Mỗi dòng một từ loại: noun, verb-1, i-adj…" },
      { name: "topics", label: "Chủ đề", kind: "lines" },
      { name: "senses", label: "Các nghĩa", kind: "json", help: '[{"vi": "…", "note": "…"}]' },
      { name: "examples", label: "Ví dụ", kind: "json", help: '[{"ja": "{漢字|かんじ}…", "vi": "…"}]' },
    ],
  },
  kanji: {
    table: "kanji",
    label: "Kanji",
    idColumn: "character",
    keyColumn: "character",
    titleColumn: "character",
    subtitleColumn: "meaning_vi",
    searchColumns: ["character", "meaning_vi"],
    hasLevel: true,
    fields: [
      { name: "han_viet", label: "Âm Hán Việt", kind: "lines", help: "Mỗi dòng một âm, viết HOA, âm phổ biến trước." },
      { name: "meaning_vi", label: "Nghĩa tiếng Việt", kind: "text" },
      { name: "mnemonic_vi", label: "Mẹo nhớ", kind: "textarea" },
    ],
  },
  grammar: {
    table: "grammar_points",
    label: "Ngữ pháp",
    idColumn: "id",
    keyColumn: "slug",
    titleColumn: "pattern",
    subtitleColumn: "meaning_vi",
    searchColumns: ["slug", "pattern", "meaning_vi"],
    hasLevel: true,
    fields: [
      { name: "pattern", label: "Mẫu", kind: "text" },
      { name: "meaning_vi", label: "Nghĩa", kind: "text" },
      { name: "formation", label: "Cách dùng", kind: "text" },
      { name: "explanation_md", label: "Giải thích (Markdown)", kind: "textarea" },
      { name: "nuance_md", label: "Lưu ý (Markdown)", kind: "textarea" },
      { name: "examples", label: "Ví dụ", kind: "json", help: '[{"ja": "…", "vi": "…"}]' },
      { name: "confusables", label: "Dễ nhầm với", kind: "json", help: '[{"slug": "…", "pattern": "…", "note_vi": "…"}]' },
    ],
  },
  passages: {
    table: "passages",
    label: "Bài đọc & nghe",
    idColumn: "id",
    keyColumn: "slug",
    titleColumn: "title",
    subtitleColumn: "format",
    searchColumns: ["slug", "title"],
    hasLevel: true,
    fields: [
      { name: "title", label: "Tiêu đề", kind: "text" },
      { name: "topic", label: "Chủ đề", kind: "text" },
      { name: "estimated_minutes", label: "Số phút", kind: "number" },
      { name: "translation_vi", label: "Bản dịch tiếng Việt (Markdown)", kind: "textarea" },
      {
        name: "body",
        label: "Lời thoại (chỉ bài nghe)",
        kind: "json",
        help: '[{"speaker": "女", "voice": "female", "text": "…"}]. Nội dung bài đọc được tách từ tự động: sửa trong content/ rồi nạp lại.',
      },
    ],
  },
  questions: {
    table: "questions",
    label: "Câu hỏi",
    idColumn: "id",
    keyColumn: "key",
    titleColumn: "stem",
    subtitleColumn: "mondai_type",
    searchColumns: ["key", "stem"],
    hasLevel: true,
    fields: [
      { name: "stem", label: "Đề bài", kind: "textarea" },
      { name: "options", label: "Các lựa chọn", kind: "json", help: '["…", "…", "…", "…"]' },
      { name: "answer", label: "Đáp án đúng (bắt đầu từ 0)", kind: "number" },
      { name: "explanation_vi", label: "Giải thích", kind: "textarea" },
      { name: "audio_script", label: "Lời thoại của câu", kind: "json", help: "null hoặc danh sách lời thoại" },
      { name: "meta", label: "Dữ liệu thêm", kind: "json", help: 'Câu sắp xếp: {"order": [2, 0, 3, 1]}' },
    ],
  },
  "mock-tests": {
    table: "mock_tests",
    label: "Đề thi thử",
    idColumn: "id",
    keyColumn: "slug",
    titleColumn: "title",
    subtitleColumn: "description",
    searchColumns: ["slug", "title"],
    hasLevel: true,
    fields: [
      { name: "title", label: "Tên đề", kind: "text" },
      { name: "description", label: "Mô tả", kind: "textarea" },
    ],
  },
} as const satisfies Record<
  string,
  {
    table: string;
    label: string;
    idColumn: string;
    keyColumn: string;
    titleColumn: string;
    subtitleColumn: string;
    searchColumns: readonly string[];
    hasLevel: boolean;
    fields: readonly FieldDef[];
  }
>;

export type AdminType = keyof typeof ADMIN_TYPES;
export const ADMIN_TYPE_KEYS = Object.keys(ADMIN_TYPES) as AdminType[];

export function isAdminType(value: string): value is AdminType {
  return value in ADMIN_TYPES;
}

/** The fields the CMS edits for one row: a reading passage's body is tokenized by the loader, so it stays out. */
export function editableFields(type: AdminType, row: Record<string, unknown>): readonly FieldDef[] {
  const fields: readonly FieldDef[] = ADMIN_TYPES[type].fields;
  if (type === "passages" && row.kind !== "listening") return fields.filter((f) => f.name !== "body");
  return fields;
}

/** Maps a learner's report (content_reports.item_type) to the CMS type. */
export const REPORT_TYPE_TO_ADMIN: Record<string, AdminType> = {
  word: "words",
  kanji: "kanji",
  grammar: "grammar",
  passage: "passages",
  question: "questions",
};

/** CMS URL of one item, keyed by its stable key. */
export function adminPath(type: AdminType, key: string): string {
  return `/admin/content/${type}/${encodeURIComponent(key)}`;
}

/** Where an item is shown to learners, when it has a public page. */
export function publicPath(type: AdminType, row: Record<string, unknown>): string | null {
  const key = String(row[ADMIN_TYPES[type].keyColumn] ?? "");
  switch (type) {
    case "words":
      return `/vocab/${key}`;
    case "kanji":
      return `/kanji/${encodeURIComponent(key)}`;
    case "grammar":
      return `/grammar/${key}`;
    case "passages":
      return row.format === "mock" ? null : `/${String(row.kind)}/${key}`;
    case "mock-tests":
      return `/mock-test/${key}`;
    default:
      return null;
  }
}

/** Shows a value in a form field. */
export function fieldValue(kind: FieldKind, value: unknown): string {
  if (value === null || value === undefined) return kind === "json" ? "null" : "";
  if (kind === "lines") return Array.isArray(value) ? value.join("\n") : String(value);
  if (kind === "json") return JSON.stringify(value, null, 2);
  return String(value);
}

/** Reads a submitted form field back. Throws a Vietnamese message on bad input. */
export function parseField(field: FieldDef, raw: string): unknown {
  switch (field.kind) {
    case "text":
      return raw.trim();
    case "textarea":
      return raw.replace(/\r\n/g, "\n").trim();
    case "number": {
      const n = Number(raw);
      if (!Number.isInteger(n)) throw new Error(`${field.label}: phải là số nguyên.`);
      return n;
    }
    case "lines":
      return raw
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    case "json":
      try {
        return JSON.parse(raw);
      } catch {
        throw new Error(`${field.label}: JSON không hợp lệ.`);
      }
  }
}
