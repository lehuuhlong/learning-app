import { describe, expect, it } from "vitest";

import { parseInline, parseMarkdown } from "./markdown";

describe("parseInline", () => {
  it("parses bold, italic and furigana", () => {
    expect(parseInline("**{食|た}べ**ます *wa*")).toEqual([
      { type: "strong", children: [{ type: "ruby", base: "食", ruby: "た" }, { type: "text", text: "べ" }] },
      { type: "text", text: "ます " },
      { type: "em", children: [{ type: "text", text: "wa" }] },
    ]);
  });

  it("leaves stray markers as text", () => {
    expect(parseInline("a * b")).toEqual([{ type: "text", text: "a * b" }]);
  });
});

describe("parseMarkdown", () => {
  it("splits paragraphs, lists and tables", () => {
    const blocks = parseMarkdown(
      "Mở đầu\ntiếp.\n\n- một\n- hai\n\n1. a\n2. b\n\n| A | B |\n|---|---|\n| x | **y** |",
    );
    expect(blocks.map((b) => b.type)).toEqual(["paragraph", "list", "list", "table"]);
    expect(blocks[0]).toEqual({ type: "paragraph", children: [{ type: "text", text: "Mở đầu tiếp." }] });
    const table = blocks[3];
    expect(table?.type === "table" && table.rows.length).toBe(1);
  });

  it("does not treat HTML as markup", () => {
    expect(parseMarkdown("<script>x</script>")).toEqual([
      { type: "paragraph", children: [{ type: "text", text: "<script>x</script>" }] },
    ]);
  });
});
