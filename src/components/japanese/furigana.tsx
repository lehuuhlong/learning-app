import { Fragment } from "react";

import { alignReading, parseFurigana } from "@/lib/japanese/furigana";
import { cn } from "@/lib/utils";

/** Renders furigana markup `{漢字|かんじ}` as <ruby>. `__x__` is underlined (JLPT target word). */
export function Furigana({
  text,
  className,
  as: Tag = "span",
}: {
  text: string;
  className?: string;
  as?: "span" | "p" | "div";
}) {
  const pieces = text.split(/(__[^_]+__)/g).filter(Boolean);
  return (
    <Tag lang="ja" className={cn("jp", className)}>
      {pieces.map((piece, i) => {
        const underlined = piece.startsWith("__") && piece.endsWith("__");
        const inner = underlined ? piece.slice(2, -2) : piece;
        const content = parseFurigana(inner).map((seg, j) =>
          seg.ruby ? (
            <ruby key={j}>
              {seg.text}
              <rt>{seg.ruby}</rt>
            </ruby>
          ) : (
            <Fragment key={j}>{seg.text}</Fragment>
          ),
        );
        return underlined ? (
          <u key={i} className="decoration-2 underline-offset-4">
            {content}
          </u>
        ) : (
          <Fragment key={i}>{content}</Fragment>
        );
      })}
    </Tag>
  );
}

/**
 * A headword with its reading over the kanji only (食べる → 食 with た, then べる). Split ruby
 * would be read out as "食たべる", so assistive technology gets the word and its reading whole.
 */
export function WordRuby({ headword, reading, className }: { headword: string; reading: string; className?: string }) {
  const segments = alignReading(headword, reading);
  if (segments.every((seg) => !seg.ruby)) {
    return (
      <span lang="ja" className={cn("jp", className)}>
        {headword}
      </span>
    );
  }
  return (
    <span lang="ja" className={cn("jp", className)}>
      <span aria-hidden>
        {segments.map((seg, i) =>
          seg.ruby ? (
            <ruby key={i}>
              {seg.text}
              <rt>{seg.ruby}</rt>
            </ruby>
          ) : (
            <Fragment key={i}>{seg.text}</Fragment>
          ),
        )}
      </span>
      <span className="sr-only">
        {headword} {reading}
      </span>
    </span>
  );
}
