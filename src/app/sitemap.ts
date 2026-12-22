import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

import { GAMES } from "@/lib/games/catalog";
import { site } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

const PAGE = 1000;

type Row = { path: string; updated_at: string };

/** Every published row of a table, past PostgREST's page limit. */
async function all(
  table: "words" | "kanji" | "grammar_points" | "passages" | "mock_tests",
  columns: string,
  toPath: (row: Record<string, string>) => string | null,
): Promise<Row[]> {
  const db = createPublicClient();
  const out: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from(table)
      .select(`${columns}, updated_at`)
      .order("updated_at")
      .range(from, from + PAGE - 1);
    // Throw rather than cache a sitemap with the content missing.
    if (error) throw new Error(`sitemap: ${table}: ${error.message}`);
    const rows = data as unknown as Record<string, string>[];
    for (const r of rows) {
      const path = toPath(r);
      if (path) out.push({ path, updated_at: r.updated_at! });
    }
    if (rows.length < PAGE) return out;
  }
}

/** Built on first request, not at build time (the build does not reach the database), then cached. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return entries();
}

/** Public pages and every published item. Rebuilt when content changes (tag "content") or daily. */
async function entries(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("days");
  cacheTag("content");

  const [words, kanji, grammar, passages, tests] = await Promise.all([
    all("words", "slug", (r) => `/vocab/${r.slug}`),
    all("kanji", "character", (r) => `/kanji/${encodeURIComponent(r.character!)}`),
    all("grammar_points", "slug", (r) => `/grammar/${r.slug}`),
    // Mock-test passages only appear inside a test.
    all("passages", "slug, kind, format", (r) => (r.format === "mock" ? null : `/${r.kind}/${r.slug}`)),
    all("mock_tests", "slug", (r) => `/mock-test/${r.slug}`),
  ]);

  const sections = ["", "/games", ...GAMES.map((g) => `/games/${g.key}`), "/vocab", "/kanji", "/grammar", "/reading", "/listening", "/mock-test"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  const legal = ["/sources", "/privacy", "/terms"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "yearly" as const,
    priority: 0.2,
  }));
  const items = [...grammar, ...passages, ...tests, ...words, ...kanji].map((r) => ({
    url: `${site.url}${r.path}`,
    lastModified: r.updated_at,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [...sections, ...items, ...legal];
}
