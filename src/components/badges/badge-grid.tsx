import { BadgeIcon } from "@/components/badges/badge-icon";
import type { BadgeView } from "@/lib/dal/badges";
import { cn } from "@/lib/utils";

const earnedOn = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

/** Every badge: earned ones in colour with the date, the rest muted with progress toward them. */
export function BadgeGrid({ badges }: { badges: BadgeView[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {badges.map((b) => {
        const pct = Math.round((b.value / b.goal) * 100);
        return (
          <li
            key={b.key}
            className={cn("grid content-start gap-2 rounded-2xl border p-4", b.earned ? "bg-card" : "bg-muted/40 text-muted-foreground")}
          >
            <div
              className={cn(
                "grid size-11 place-items-center rounded-xl",
                b.earned ? "bg-shu text-on-fill" : "border border-dashed bg-background text-muted-foreground",
              )}
            >
              <BadgeIcon icon={b.icon} className="size-5 text-lg" />
            </div>
            <div className="grid gap-0.5">
              <span className={cn("text-sm font-semibold", b.earned && "text-foreground")}>{b.name}</span>
              <span className="text-xs">{b.description}</span>
            </div>
            {b.earned ? (
              <span className="text-xs text-muted-foreground">
                {b.earnedAt ? `Đạt ngày ${earnedOn.format(new Date(b.earnedAt))}` : "Đã đạt"}
              </span>
            ) : (
              <div className="grid gap-1">
                <div
                  role="progressbar"
                  aria-label={`Tiến độ huy hiệu ${b.name}`}
                  aria-valuemin={0}
                  aria-valuemax={b.goal}
                  aria-valuenow={b.value}
                  className="h-1.5 overflow-hidden rounded-full bg-border"
                >
                  <div className="h-full rounded-full bg-seq-3" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs tabular-nums">
                  {b.value.toLocaleString("vi-VN")}/{b.goal.toLocaleString("vi-VN")}
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
