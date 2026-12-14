import { STATUS_LABELS, type ContentStatus } from "@/lib/admin/content-types";
import { cn } from "@/lib/utils";

const TONE: Record<ContentStatus, string> = {
  published: "border-success/30 bg-success/10 text-success",
  flagged: "border-destructive/30 bg-destructive/10 text-destructive",
  draft: "border-border bg-muted text-muted-foreground",
  ai_generated: "border-warning/40 bg-warning/10 text-foreground",
  reviewed: "border-primary/30 bg-primary/10 text-primary",
  archived: "border-border bg-muted text-muted-foreground",
};

export function StatusBadge({ status, className }: { status: ContentStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-full border px-2 text-xs font-medium whitespace-nowrap",
        TONE[status],
        className,
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
