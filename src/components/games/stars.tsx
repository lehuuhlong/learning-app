import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

/** Stars won out of three. `paper` is for the light stall counter, otherwise for the night sky. */
export function Stars({ value, paper = false, className }: { value: number; paper?: boolean; className?: string }) {
  return (
    <span role="img" aria-label={`${value} trên 3 sao`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          aria-hidden
          strokeWidth={1.75}
          className={cn(
            "size-5",
            n <= value
              ? paper
                ? "fill-[#f0a500] text-[#8a5a00]"
                : "fill-glow text-glow"
              : paper
                ? "text-ink/40"
                : "text-paper/40",
          )}
        />
      ))}
    </span>
  );
}
