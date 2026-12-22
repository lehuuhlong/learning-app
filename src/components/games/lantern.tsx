import { MAX_STARS_PER_THEME, type Theme } from "@/lib/games/catalog";
import { cn } from "@/lib/utils";

/** A paper lantern for a theme. It lights with the first star and glows more with every other one. */
export function Lantern({
  theme,
  stars,
  chosen = false,
  className,
}: {
  theme: Theme;
  stars: number;
  chosen?: boolean;
  className?: string;
}) {
  const lit = stars > 0;
  const warmth = Math.min(1, stars / MAX_STARS_PER_THEME);
  return (
    <span
      aria-hidden
      className={cn("game-motion inline-grid origin-top justify-items-center", className)}
      style={chosen ? { animation: "lantern-sway 2.4s ease-in-out infinite alternate" } : undefined}
    >
      <span className="h-2.5 w-px bg-paper/50" />
      <span className="h-1.5 w-6 rounded-t-sm bg-[#07091f]" />
      <span
        className={cn(
          "jp lantern-ribs before:content-[attr(data-kanji)] grid h-14 w-12 place-items-center rounded-[45%/38%] text-2xl leading-none font-bold",
          lit ? "text-white" : "text-[#d5d9f2]",
        )}
        style={{
          backgroundColor: lit ? "var(--color-lantern)" : "#3b4170",
          boxShadow: lit ? `0 0 ${12 + warmth * 34}px ${2 + warmth * 10}px rgb(255 150 60 / ${0.35 + warmth * 0.45})` : undefined,
        }}
        lang="ja"
        // Drawn by CSS: it decorates the name below and is not part of a link's label.
        data-kanji={theme.kanji}
      />
      <span className="h-1.5 w-6 rounded-b-sm bg-[#07091f]" />
      <span className={cn("h-2.5 w-1", lit ? "bg-glow" : "bg-paper/30")} />
    </span>
  );
}
