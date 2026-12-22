import { beforeEach, expect, it, vi } from "vitest";

/** The learner's deck, with the all-or-nothing insert of a unique index. */
const deck = new Set<number>();
let beforeInsert = () => {};

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/dal/auth", () => ({ getCurrentUser: async () => ({ id: "u1" }) }));
vi.mock("@/lib/dal/badges", () => ({ awardBadges: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          in: async (_: string, ids: number[]) => ({ data: ids.filter((id) => deck.has(id)).map((word_id) => ({ word_id })), error: null }),
        }),
      }),
      insert: async (rows: { word_id: number }[]) => {
        beforeInsert();
        if (rows.some((r) => deck.has(r.word_id))) return { error: { code: "23505" } };
        for (const r of rows) deck.add(r.word_id);
        return { error: null };
      },
    }),
  }),
}));

const { reviewMissedWords } = await import("./actions");

beforeEach(() => {
  deck.clear();
  beforeInsert = () => {};
});

it("adds only the words not in the deck yet", async () => {
  deck.add(1);
  expect(await reviewMissedWords([1, 2, 3])).toEqual({ ok: true, added: 2 });
});

it("still adds the rest when another tab adds one of them at the same moment", async () => {
  beforeInsert = () => {
    deck.add(1);
    beforeInsert = () => {};
  };
  expect(await reviewMissedWords([1, 2, 3])).toEqual({ ok: true, added: 2 });
  expect([...deck].sort()).toEqual([1, 2, 3]);
});
