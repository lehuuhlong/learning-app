import { describe, expect, it } from "vitest";

import { likePattern, normalizeSearch } from "./search";

describe("normalizeSearch", () => {
  it("strips Vietnamese accents and đ", () => {
    expect(normalizeSearch("Đường ĐI học")).toBe("duong di hoc");
  });
  it("keeps kana with dakuten intact", () => {
    expect(normalizeSearch("がっこう")).toBe("がっこう");
    expect(normalizeSearch("ブドウ")).toBe("ブドウ");
  });
});

describe("likePattern", () => {
  it("escapes wildcards", () => {
    expect(likePattern("50%_off")).toBe("%50\\%\\_off%");
  });
});
