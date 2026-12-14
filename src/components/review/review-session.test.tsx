import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/srs/actions", () => ({ submitReview: vi.fn() }));
vi.mock("@/components/badges/celebrate", () => ({ celebrateBadges: vi.fn() }));

const { ReviewSession } = await import("./review-session");

describe("ReviewSession finished screen", () => {
  it("links to learning new words after a due-card session", () => {
    const html = renderToStaticMarkup(<ReviewSession initialCards={[]} />);
    expect(html).toContain('href="/review?learn=words"');
  });

  // Inside the learn flow the page is already /review?learn=words, so a link to that URL keeps the
  // finished session on screen: the "learn more" action has to reset the session in place.
  it("renders a reset button instead of a same-URL link inside the learn flow", () => {
    const html = renderToStaticMarkup(
      <ReviewSession initialCards={[]} learnMore={{ label: "Học thêm kanji mới", onClick: () => {} }} />,
    );
    expect(html).not.toContain('href="/review?learn=words"');
    expect(html).toMatch(/<button[^>]*>Học thêm kanji mới<\/button>/);
  });
});
