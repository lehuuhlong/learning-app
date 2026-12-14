import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/srs/actions", () => ({ startNewCards: vi.fn(), submitReview: vi.fn() }));
vi.mock("@/components/badges/celebrate", () => ({ celebrateBadges: vi.fn() }));

const { LearnNew, sessionSize } = await import("./learn-new");

describe("sessionSize", () => {
  it("never promises more cards than are left today", () => {
    expect(sessionSize(20, 5)).toBe(5);
    expect(sessionSize(10, 15)).toBe(10);
    expect(sessionSize(5, 0)).toBe(0);
  });
});

describe("LearnNew start button", () => {
  it("names the number of cards the server will actually give", () => {
    const html = renderToStaticMarkup(<LearnNew type="word" initialLevel="N5" remaining={3} speechRate={1} />);
    expect(html).toContain("Bắt đầu học 3 từ");
  });

  it("says the daily limit is reached instead of offering a session", () => {
    const html = renderToStaticMarkup(<LearnNew type="kanji" initialLevel="N5" remaining={0} speechRate={1} />);
    expect(html).not.toMatch(/Bắt đầu học \d/);
    expect(html).toContain("Hôm nay bạn đã học đủ chữ kanji mới");
  });
});
