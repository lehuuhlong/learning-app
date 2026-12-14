/**
 * A deliberately small Markdown subset for authored explanations: paragraphs, "### " headings,
 * "- " and "1. " lists, pipe tables, **bold**, *italic* and furigana {漢字|かんじ}. It returns a
 * tree that React renders as elements, so authored text can never inject HTML.
 */

export type Inline =
  | { type: "text"; text: string }
  | { type: "ruby"; base: string; ruby: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] };

export type Block =
  | { type: "paragraph"; children: Inline[] }
  | { type: "heading"; children: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "table"; head: Inline[][]; rows: Inline[][][] };

const RUBY_RE = /\{([^|{}]+)\|([^{}]+)\}/g;

function parseRuby(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(RUBY_RE)) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    out.push({ type: "ruby", base: m[1]!, ruby: m[2]! });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  // **bold** first, then *italic*; markers must close on the same line.
  const re = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(...parseRuby(text.slice(last, m.index)));
    if (m[1] !== undefined) out.push({ type: "strong", children: parseRuby(m[1]) });
    else out.push({ type: "em", children: parseRuby(m[2]!) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(...parseRuby(text.slice(last)));
  return out;
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

const LIST_RE = /^(\s*)(-|\d+\.)\s+(.*)$/;

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (line.startsWith("### ") || line.startsWith("## ")) {
      blocks.push({ type: "heading", children: parseInline(line.replace(/^#+\s+/, "")) });
      i += 1;
      continue;
    }
    if (line.trim().startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i]!.trim().startsWith("|")) {
        rows.push(splitRow(lines[i]!));
        i += 1;
      }
      const isSeparator = (r: string[]) => r.every((c) => /^:?-{2,}:?$/.test(c));
      const [head = [], ...rest] = rows;
      blocks.push({
        type: "table",
        head: head.map(parseInline),
        rows: rest.filter((r) => !isSeparator(r)).map((r) => r.map(parseInline)),
      });
      continue;
    }
    const listMatch = LIST_RE.exec(line);
    if (listMatch) {
      const ordered = listMatch[2] !== "-";
      const items: Inline[][] = [];
      while (i < lines.length) {
        const m = LIST_RE.exec(lines[i]!);
        if (!m || (m[2] !== "-") === !ordered) break;
        items.push(parseInline(m[3]!));
        i += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !LIST_RE.test(lines[i]!) &&
      !lines[i]!.trim().startsWith("|") &&
      !lines[i]!.startsWith("#")
    ) {
      para.push(lines[i]!.trim());
      i += 1;
    }
    blocks.push({ type: "paragraph", children: parseInline(para.join(" ")) });
  }
  return blocks;
}
