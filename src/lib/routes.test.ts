import { describe, expect, it } from "vitest";

import { isAuthPage, isProtectedPath, safeNextPath } from "./routes";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/vocab/taberu?tab=kanji")).toBe("/vocab/taberu?tab=kanji");
    expect(safeNextPath("/review")).toBe("/review");
  });

  it("rejects open redirects", () => {
    expect(safeNextPath("//evil.example")).toBe("/today");
    expect(safeNextPath("https://evil.example")).toBe("/today");
    expect(safeNextPath("/\\evil.example")).toBe("/today");
    expect(safeNextPath("javascript:alert(1)")).toBe("/today");
    expect(safeNextPath(null)).toBe("/today");
    expect(safeNextPath("/a\nb")).toBe("/today");
  });
});

describe("route groups", () => {
  it("detects protected paths", () => {
    expect(isProtectedPath("/today")).toBe(true);
    expect(isProtectedPath("/admin/content/words")).toBe(true);
    expect(isProtectedPath("/todayx")).toBe(false);
    expect(isProtectedPath("/vocab")).toBe(false);
  });

  it("detects auth pages", () => {
    expect(isAuthPage("/login")).toBe(true);
    expect(isAuthPage("/login/x")).toBe(false);
  });
});
