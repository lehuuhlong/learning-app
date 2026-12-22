import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { id: number; slug: string; headword: string; reading: string; meaning_vi: string; han_viet: string | null; topics: string[] };

const state = vi.hoisted(() => ({ rows: [] as unknown[], requests: 0 }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => ({
    from: () => {
      let topics: string[] | null = null;
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        overlaps: (_: string, t: string[]) => ((topics = t), query),
        range: async (from: number, to: number) => {
          state.requests++;
          const rows = (state.rows as Row[]).filter((r) => !topics || r.topics.some((t) => topics!.includes(t)));
          return { data: rows.slice(from, to + 1), error: null };
        },
      };
      return query;
    },
  }),
}));

import { getThemeCounts } from "./words";

const word = (id: number, topics: string[], headword = "食堂"): Row => ({
  id, slug: `w${id}`, headword, reading: "しょくどう", meaning_vi: `nghĩa ${id}`, han_viet: "THỰC ĐƯỜNG", topics,
});

describe("getThemeCounts", () => {
  beforeEach(() => {
    state.requests = 0;
  });

  it("asks the database once for a level that fits in one page", async () => {
    state.rows = [word(1, ["food"]), word(2, ["drinks", "food"]), word(3, ["family"]), word(4, [])];
    const counts = await getThemeCounts("N5");
    expect(state.requests).toBe(1);
    expect(counts.food?.taiko).toBe(2);
    expect(counts.people?.taiko).toBe(1);
    expect(counts.mix?.taiko).toBe(4);
  });

  it("reads every page of a big level", async () => {
    state.rows = Array.from({ length: 2300 }, (_, i) => word(i, i % 2 ? ["food"] : []));
    const counts = await getThemeCounts("N1");
    expect(state.requests).toBe(3);
    expect(counts.food?.taiko).toBe(1150);
    expect(counts.mix?.taiko).toBe(2300);
  });
});
