"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";

import { requireRole } from "@/lib/dal/auth";
import { kanjiIn } from "@/lib/japanese/chars";
import { createClient } from "@/lib/supabase/server";

import { ADMIN_TYPES, CONTENT_STATUSES, editableFields, isAdminType, parseField } from "./content-types";
import { checkEditedRow } from "./qa";

export type SaveContentState = {
  error?: string;
  success?: string;
  errors?: string[];
  warnings?: string[];
  /** The row's new updated_at, so the next save is checked against it. */
  version?: string;
};

/** The content tables differ per type; the CMS works on them through an untyped view of the client. */
async function contentDb(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

/**
 * Saves one item edited in the CMS. Runs as the editor (RLS checks the role again), refuses to
 * publish an item with QA errors, and marks it as hand-edited so the content loader keeps it.
 */
export async function saveContent(
  type: string,
  key: string,
  _prev: SaveContentState,
  formData: FormData,
): Promise<SaveContentState> {
  const user = await requireRole("editor");
  if (!isAdminType(type)) return { error: "Loại nội dung không hợp lệ." };
  const cfg = ADMIN_TYPES[type];
  const db = await contentDb();

  const { data: row, error: loadError } = await db.from(cfg.table).select("*").eq(cfg.keyColumn, key).maybeSingle();
  if (loadError || !row) return { error: "Không tìm thấy nội dung này. Có thể nó vừa bị xóa." };
  const current = row as Record<string, unknown>;

  const expected = String(formData.get("version") ?? "");
  if (expected !== String(current.updated_at)) {
    return { error: "Nội dung vừa được sửa ở nơi khác. Hãy tải lại trang rồi sửa lại để không ghi đè." };
  }

  const status = z.enum(CONTENT_STATUSES).safeParse(formData.get("status"));
  if (!status.success) return { error: "Trạng thái không hợp lệ." };

  const updates: Record<string, unknown> = {};
  const fieldErrors: string[] = [];
  for (const field of editableFields(type, current)) {
    const raw = formData.get(field.name);
    if (typeof raw !== "string") continue;
    try {
      updates[field.name] = parseField(field, raw);
    } catch (e) {
      fieldErrors.push(e instanceof Error ? e.message : `${field.label}: không hợp lệ.`);
    }
  }
  if (fieldErrors.length) return { error: fieldErrors[0], errors: fieldErrors };

  const qa = checkEditedRow(type, { ...current, ...updates });
  if (qa.errors.length && status.data === "published") {
    return {
      error: "Nội dung còn lỗi nên chưa thể đăng. Hãy sửa các lỗi dưới đây, hoặc lưu ở trạng thái khác.",
      errors: qa.errors,
      warnings: qa.warnings,
    };
  }

  const now = new Date().toISOString();
  const aiMeta = (current.ai_meta && typeof current.ai_meta === "object" ? current.ai_meta : {}) as Record<string, unknown>;
  const { data: saved, error } = await db
    .from(cfg.table)
    .update({
      ...updates,
      status: status.data,
      published_at: status.data === "published" ? (current.published_at ?? now) : current.published_at,
      ai_meta: { ...aiMeta, edited: { by: user.id, at: now }, qa: { errors: qa.errors, warnings: qa.warnings, at: now } },
    })
    .eq(cfg.keyColumn, key)
    .eq("updated_at", String(current.updated_at))
    .select("updated_at")
    .maybeSingle();
  if (error) return { error: "Không lưu được. Kiểm tra lại dữ liệu rồi thử lại." };
  if (!saved) return { error: "Nội dung vừa được sửa ở nơi khác. Hãy tải lại trang rồi sửa lại để không ghi đè." };

  if (type === "words" && updates.headword !== current.headword) {
    await relinkWordKanji(db, Number(current.id), String(updates.headword));
  }

  updateTag("content");
  return {
    success: qa.errors.length ? "Đã lưu, nhưng nội dung vẫn còn lỗi cần sửa." : "Đã lưu.",
    errors: qa.errors,
    warnings: qa.warnings,
    version: String((saved as { updated_at: string }).updated_at),
  };
}

/** Keeps the word ↔ kanji links (used on kanji pages) in step with an edited headword. */
async function relinkWordKanji(db: SupabaseClient, wordId: number, headword: string) {
  const chars = [...new Set(kanjiIn(headword))];
  await db.from("word_kanji").delete().eq("word_id", wordId);
  if (chars.length === 0) return;
  const { data: known } = await db.from("kanji").select("character").in("character", chars);
  const links = (known ?? []).map((k: { character: string }) => ({ word_id: wordId, character: k.character }));
  if (links.length) await db.from("word_kanji").insert(links);
}

const reportSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(["open", "resolved", "dismissed"]),
});

/** Resolves, dismisses or reopens a learner's report. */
export async function setReportStatus(formData: FormData): Promise<void> {
  const user = await requireRole("editor", "/admin/reports");
  const parsed = reportSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const open = parsed.data.status === "open";
  const supabase = await createClient();
  await supabase
    .from("content_reports")
    .update({
      status: parsed.data.status,
      resolved_at: open ? null : new Date().toISOString(),
      resolved_by: open ? null : user.id,
    })
    .eq("id", parsed.data.id);
  refresh();
}
