import type { Route } from "next";
import Link from "next/link";

import { LEVELS, type JlptLevel } from "@/lib/levels";
import { cn } from "@/lib/utils";

/** Level filter rendered as links, so it works without JavaScript and is crawlable. */
export function LevelTabs({
  current,
  hrefFor,
  includeAll = false,
}: {
  current: JlptLevel | undefined;
  hrefFor: (level: JlptLevel | undefined) => Route;
  includeAll?: boolean;
}) {
  const items: (JlptLevel | undefined)[] = includeAll ? [undefined, ...LEVELS] : [...LEVELS];
  return (
    <nav aria-label="Chọn cấp độ" className="flex flex-wrap gap-2">
      {items.map((level) => {
        const active = level === current;
        return (
          <Link
            key={level ?? "all"}
            href={hrefFor(level)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors hover:bg-accent",
              active && "border-primary bg-primary text-primary-foreground hover:bg-primary",
            )}
          >
            {level ?? "Tất cả"}
          </Link>
        );
      })}
    </nav>
  );
}
