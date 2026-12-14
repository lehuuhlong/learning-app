import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { ADMIN_TYPES, type AdminType, type ContentStatus } from "@/lib/admin/content-types";
import { addDays, DEFAULT_TIMEZONE, localDay } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Reads for the admin CMS. All go through the signed-in editor's client, so RLS decides what is
 * visible; the pages also check the role before calling these.
 */

export type ContentReport = Database["public"]["Tables"]["content_reports"]["Row"];
export type ReportStatus = "open" | "resolved" | "dismissed";

export const ADMIN_PAGE_SIZE = 50;

async function untyped(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

export type StatusCounts = Partial<Record<ContentStatus, number>>;

export async function getContentCounts(): Promise<Record<string, StatusCounts>> {
  const supabase = await createClient();
  const { data } = await supabase.from("admin_content_counts").select("content_type, status, total");
  const counts: Record<string, StatusCounts> = {};
  for (const row of data ?? []) {
    if (!row.content_type || !row.status) continue;
    (counts[row.content_type] ??= {})[row.status] = row.total ?? 0;
  }
  return counts;
}

export type AiUsageDay = { day: string; users: number; requests: number; costUsd: number; tokens: number };

/** Daily AI usage for the last `days` days, oldest first. Only admins can read other people's usage. */
export async function getAiUsage(days = 30): Promise<AiUsageDay[]> {
  const sinceDay = addDays(localDay(DEFAULT_TIMEZONE), 1 - days);
  const supabase = await createClient();
  const { data } = await supabase
    .from("admin_ai_usage_daily")
    .select("day, users, requests, input_tokens, output_tokens, cost_usd")
    .gte("day", sinceDay)
    .order("day");
  return (data ?? []).map((r) => ({
    day: r.day,
    users: r.users ?? 0,
    requests: r.requests ?? 0,
    tokens: (r.input_tokens ?? 0) + (r.output_tokens ?? 0),
    costUsd: Number(r.cost_usd ?? 0),
  }));
}

export type ContentListItem = {
  key: string;
  title: string;
  subtitle: string;
  status: ContentStatus;
  level: string | null;
  updatedAt: string;
  edited: boolean;
};

/** "pending" groups what still needs a decision: drafts, fresh AI output, and reviewed-but-unpublished. */
export const PENDING_STATUSES: ContentStatus[] = ["draft", "ai_generated", "reviewed"];

export type StatusFilter = ContentStatus | "pending";
export type ContentFilters = { q?: string; status?: StatusFilter; level?: string; page: number };

/** Strips what would break a PostgREST filter value; the rest is quoted. */
function filterValue(q: string): string {
  return q.replace(/["\\*%]/g, "").trim();
}

export async function listContent(
  type: AdminType,
  filters: ContentFilters,
): Promise<{ items: ContentListItem[]; total: number }> {
  const cfg = ADMIN_TYPES[type];
  const db = await untyped();
  const columns = [...new Set([cfg.keyColumn, cfg.titleColumn, cfg.subtitleColumn])];
  let query = db
    .from(cfg.table)
    .select(`${columns.join(", ")}, status, jlpt_level, updated_at, edited:ai_meta->edited`, { count: "exact" });

  const q = filterValue(filters.q ?? "");
  if (q) query = query.or(cfg.searchColumns.map((c) => `${c}.ilike."*${q}*"`).join(","));
  if (filters.status === "pending") query = query.in("status", PENDING_STATUSES);
  else if (filters.status) query = query.eq("status", filters.status);
  if (filters.level) query = query.eq("jlpt_level", filters.level);

  const from = (filters.page - 1) * ADMIN_PAGE_SIZE;
  const { data, count } = await query.order(cfg.keyColumn).range(from, from + ADMIN_PAGE_SIZE - 1);
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  return {
    total: count ?? 0,
    items: rows.map((r) => ({
      key: String(r[cfg.keyColumn] ?? ""),
      title: String(r[cfg.titleColumn] ?? ""),
      subtitle: String(r[cfg.subtitleColumn] ?? ""),
      status: r.status as ContentStatus,
      level: (r.jlpt_level as string | null) ?? null,
      updatedAt: String(r.updated_at),
      edited: r.edited !== null && r.edited !== undefined,
    })),
  };
}

export async function getContentItem(type: AdminType, key: string): Promise<Record<string, unknown> | null> {
  const cfg = ADMIN_TYPES[type];
  const db = await untyped();
  const { data } = await db.from(cfg.table).select("*").eq(cfg.keyColumn, key).maybeSingle();
  return (data as Record<string, unknown> | null) ?? null;
}

export async function getReports(
  status: ReportStatus,
  page: number,
): Promise<{ reports: ContentReport[]; total: number }> {
  const supabase = await createClient();
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const { data, count } = await supabase
    .from("content_reports")
    .select("*", { count: "exact" })
    .eq("status", status)
    // Open reports oldest first (a queue); handled ones newest first.
    .order("created_at", { ascending: status === "open" })
    .range(from, from + ADMIN_PAGE_SIZE - 1);
  return { reports: data ?? [], total: count ?? 0 };
}

export async function countOpenReports(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("content_reports")
    .select("id", { count: "exact", head: true })
    .eq("status", "open");
  return count ?? 0;
}

/** Reports filed against one item, newest first. */
export async function getReportsFor(itemType: string, itemKey: string): Promise<ContentReport[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("content_reports")
    .select("*")
    .eq("item_type", itemType)
    .eq("item_key", itemKey)
    .order("created_at", { ascending: false })
    .limit(20);
  return data ?? [];
}
