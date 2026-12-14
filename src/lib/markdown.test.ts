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
    expect(blocks[0]).toEqual({
      type: "paragraph",
      children: [{ type: "text", text: "Mở đầu" }, { type: "break" }, { type: "text", text: "tiếp." }],
    });
    const table = blocks[3];
    expect(table?.type === "table" && table.rows.length).toBe(1);
  });

  it("does not treat HTML as markup", () => {
    expect(parseMarkdown("<script>x</script>")).toEqual([
      { type: "paragraph", children: [{ type: "text", text: "<script>x</script>" }] },
    ]);
  });
});

describe("parseMarkdown: AI answer shapes", () => {
  it("keeps an indented translation inside its list item", () => {
    const blocks = parseMarkdown("- {窓|まど}を{開|あ}けてください。\n  Làm ơn mở cửa sổ.\n- ここです。\n  Ở đây.");
    expect(blocks).toHaveLength(1);
    const list = blocks[0]!;
    expect(list.type).toBe("list");
    if (list.type !== "list") return;
    expect(list.items).toHaveLength(2);
    expect(list.items[0]!.some((n) => n.type === "break")).toBe(true);
  });

  it("does not restart numbering across blank lines", () => {
    const blocks = parseMarkdown("1. Một\n\n2. Hai\n\n3. Ba");
    expect(blocks).toHaveLength(1);
    const list = blocks[0]!;
    if (list.type !== "list") throw new Error("expected a list");
    expect(list.items).toHaveLength(3);
    expect(list.start).toBe(1);
  });

  it("keeps line breaks inside a paragraph", () => {
    const [p] = parseMarkdown("{毎日|まいにち}{勉強|べんきょう}します。\nNgày nào tôi cũng học.");
    expect(p!.type).toBe("paragraph");
    if (p!.type !== "paragraph") return;
    expect(p!.children.filter((n) => n.type === "break")).toHaveLength(1);
  });

  it("still separates a list from a following paragraph", () => {
    expect(parseMarkdown("- a\n- b\n\nKết luận.").map((b) => b.type)).toEqual(["list", "paragraph"]);
  });
});
