import type { Route } from "next";
import Link from "next/link";

import type { Game } from "@/lib/games/catalog";
import { cn } from "@/lib/utils";

import { GameArt, STALL_COLOR } from "./art";
import { Stars } from "./stars";

/** A stall on the street. Without an href it is shut, and says why. */
export function Stall({ game, href, stars, shut }: { game: Game; href?: Route; stars?: number; shut?: string }) {
  const body = (
    <>
      <span
        aria-hidden
        className={cn("awning block h-12 w-full", !href && "grayscale")}
        style={{ "--stall": STALL_COLOR[game.key] } as React.CSSProperties}
      />
      <span
        className={cn(
          "-mt-4 grid flex-1 content-start gap-3 border-x-6 border-b-6 border-wood px-4 pt-8 pb-4 text-ink",
          href ? "bg-paper" : "bg-[#d8d0bf]",
        )}
      >
        <span className="flex items-start justify-between gap-3">
          <span className="grid gap-0.5">
            <span lang="ja" aria-hidden className="jp text-sm font-semibold text-ink/80">
              {game.sign}
            </span>
            <span className="text-xl leading-tight" style={{ fontFamily: "var(--font-festival)" }}>
              {game.name}
            </span>
          </span>
          <GameArt game={game.key} className={cn("shrink-0", !href && "opacity-40 grayscale")} />
        </span>
        <span className="text-sm">{shut ?? game.skill}</span>
        {href && stars !== undefined && <Stars value={stars} paper />}
      </span>
    </>
  );
  const shell = "flex h-full flex-col";
  if (!href) return <div className={shell}>{body}</div>;
  return (
    <Link
      href={href}
      className={cn(
        shell,
        "rounded-sm transition-transform outline-none hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-glow motion-reduce:transition-none",
      )}
    >
      {body}
    </Link>
  );
}
