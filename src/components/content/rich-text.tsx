import { Fragment, type ReactNode } from "react";

import { type Inline, parseMarkdown } from "@/lib/markdown";
import { cn } from "@/lib/utils";

const JP_RUN = /([々-〇぀-ヿ㐀-鿿！-～〜～・「」『』（）。、]+)/;

/** Wraps runs of Japanese in lang="ja" so screen readers and fonts switch language. */
function text(value: string, key: string | number): ReactNode {
  const parts = value.split(JP_RUN);
  if (parts.length === 1) return <Fragment key={key}>{value}</Fragment>;
  return (
    <Fragment key={key}>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <span key={i} lang="ja" className="jp">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </Fragment>
  );
}

function inlines(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        return text(n.text, i);
      case "ruby":
        return (
          <ruby key={i} lang="ja" className="jp">
            {n.base}
            <rt>{n.ruby}</rt>
          </ruby>
        );
      case "strong":
        return (
          <strong key={i} className="font-semibold text-foreground">
            {inlines(n.children)}
          </strong>
        );
      case "em":
        return <em key={i}>{inlines(n.children)}</em>;
      case "break":
        return <br key={i} />;
    }
  });
}

/** Renders authored explanations (see `parseMarkdown` for the supported subset). */
export function RichText({ source, className }: { source: string; className?: string }) {
  const blocks = parseMarkdown(source);
  return (
    <div className={cn("grid gap-3 leading-relaxed", className)}>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "heading":
            return (
              <h3 key={i} className="mt-2 font-semibold text-foreground">
                {inlines(b.children)}
              </h3>
            );
          case "paragraph":
            return <p key={i}>{inlines(b.children)}</p>;
          case "list": {
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag
                key={i}
                start={b.ordered && b.start !== 1 ? b.start : undefined}
                className={cn("grid gap-1.5 pl-5", b.ordered ? "list-decimal" : "list-disc")}
              >
                {b.items.map((item, j) => (
                  <li key={j}>{inlines(item)}</li>
                ))}
              </Tag>
            );
          }
          case "table":
            return (
              <div key={i} className="overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/60">
                    <tr>
                      {b.head.map((cell, j) => (
                        <th key={j} scope="col" className="px-3 py-2 font-medium">
                          {inlines(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-t">
                        {row.map((cell, j) => (
                          <td key={j} className="px-3 py-2 align-top">
                            {inlines(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
