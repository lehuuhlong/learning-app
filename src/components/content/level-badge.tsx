import type { JlptLevel } from "@/lib/levels";
import { cn } from "@/lib/utils";

const STYLES: Record<JlptLevel, string> = {
  N5: "bg-level-n5/15 text-level-n5",
  N4: "bg-level-n4/15 text-level-n4",
  N3: "bg-level-n3/15 text-level-n3",
  N2: "bg-level-n2/15 text-level-n2",
  N1: "bg-level-n1/15 text-level-n1",
};

export function LevelBadge({ level, className }: { level: JlptLevel | null; className?: string }) {
  if (!level) return null;
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", STYLES[level], className)}>
      {level}
    </span>
  );
}
