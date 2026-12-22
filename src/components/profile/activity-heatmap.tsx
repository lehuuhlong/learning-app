import { addDays } from "@/lib/dates";
import { cn } from "@/lib/utils";

const LEVEL_CLASS = ["bg-muted", "bg-seq-1", "bg-seq-2", "bg-seq-3", "bg-seq-4"] as const;
/** XP needed for each step; fixed so a colour means the same effort every week. */
const THRESHOLDS = [1, 20, 50, 100] as const;
const WEEKDAY_LABELS = ["T2", "", "T4", "", "T6", "", ""];

const dayFormat = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("vi-VN", { month: "short", timeZone: "UTC" });

function level(xp: number): number {
  let l = 0;
  for (const t of THRESHOLDS) if (xp >= t) l += 1;
  return l;
}

/** Monday-based weekday index (0 = Monday) of a YYYY-MM-DD day. */
function weekdayIndex(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function ActivityHeatmap({
  days,
  today,
  weeks = 20,
}: {
  days: { day: string; xp: number }[];
  today: string;
  weeks?: number;
}) {
  const xpByDay = new Map(days.map((d) => [d.day, d.xp]));
  const start = addDays(today, -weekdayIndex(today) - (weeks - 1) * 7);
  const columns = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(start, w * 7 + d);
      return { day, xp: xpByDay.get(day) ?? 0, future: day > today };
    }),
  );
  const inRange = columns.flat().filter((c) => !c.future);
  const activeDays = inRange.filter((c) => c.xp > 0);
  const totalXp = activeDays.reduce((s, c) => s + c.xp, 0);

  return (
    <figure className="grid gap-3">
      <div className="overflow-x-auto">
        <div className="inline-grid grid-flow-col gap-0.5" style={{ gridTemplateRows: "auto repeat(7, 0.875rem)" }}>
          <div aria-hidden />
          {WEEKDAY_LABELS.map((label, i) => (
            <div key={i} aria-hidden className="pr-1.5 text-[10px] leading-3.5 text-muted-foreground">
              {label}
            </div>
          ))}
          {columns.map((week, w) => {
            const first = week[0]!;
            const month = (i: number) => columns[i]?.[0]?.day.slice(5, 7);
            // The first label needs three columns of room before the next month's.
            const showMonth = w === 0 ? month(2) === month(0) : month(w) !== month(w - 1);
            return [
              <div key={`m-${first.day}`} aria-hidden className="h-4 w-3.5 overflow-visible whitespace-nowrap text-[10px] text-muted-foreground">
                {showMonth ? monthFormat.format(new Date(`${first.day}T00:00:00Z`)) : ""}
              </div>,
              ...week.map((cell) => (
                <div
                  key={cell.day}
                  title={cell.future ? undefined : `${dayFormat.format(new Date(`${cell.day}T00:00:00Z`))}: ${cell.xp} XP`}
                  className={cn("size-3.5 rounded-[3px]", cell.future ? "bg-transparent" : LEVEL_CLASS[level(cell.xp)])}
                />
              )),
            ];
          })}
        </div>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {activeDays.length} ngày học · {totalXp.toLocaleString("vi-VN")} XP trong {weeks} tuần qua
        </span>
        <span className="flex items-center gap-1" role="img" aria-label="Màu càng đậm, XP trong ngày càng nhiều">
          <span aria-hidden>Ít</span>
          {LEVEL_CLASS.map((c) => (
            <span key={c} aria-hidden className={cn("size-3 rounded-[3px]", c)} />
          ))}
          <span aria-hidden>Nhiều</span>
        </span>
      </figcaption>
      {activeDays.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-xs text-muted-foreground">Xem dạng bảng</summary>
          <table className="mt-2 w-full max-w-sm text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-1 font-medium">Ngày</th>
                <th className="py-1 text-right font-medium">XP</th>
              </tr>
            </thead>
            <tbody>
              {[...activeDays].reverse().map((c) => (
                <tr key={c.day} className="border-b last:border-0">
                  <td className="py-1">{dayFormat.format(new Date(`${c.day}T00:00:00Z`))}</td>
                  <td className="py-1 text-right tabular-nums">{c.xp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </figure>
  );
}
