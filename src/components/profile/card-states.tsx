import type { Bucket, BucketCounts, ItemType } from "@/lib/dal/progress";
import { cn } from "@/lib/utils";

const BUCKETS: { key: Bucket; label: string; hint: string; className: string }[] = [
  { key: "new", label: "Mới", hint: "chưa ôn lần nào", className: "bg-seq-1" },
  { key: "learning", label: "Đang học", hint: "đang trong các bước học đầu", className: "bg-seq-2" },
  { key: "young", label: "Đang nhớ", hint: "nhớ dưới 3 tuần", className: "bg-seq-3" },
  { key: "mature", label: "Thuộc lâu", hint: "nhớ ổn định từ 3 tuần", className: "bg-seq-4" },
];

const TYPE_LABEL: Record<ItemType, string> = { word: "Từ vựng", kanji: "Kanji", grammar: "Ngữ pháp" };

/** One thin segmented bar per item type (ordered states, one hue) plus the exact numbers. */
export function CardStates({ byType }: { byType: Record<ItemType, BucketCounts> }) {
  const types = (Object.keys(TYPE_LABEL) as ItemType[]).filter((t) => byType[t].total > 0);
  if (types.length === 0) {
    return <p className="text-sm text-muted-foreground">Bạn chưa có thẻ ôn tập nào. Hãy bắt đầu học từ mới hoặc kanji.</p>;
  }

  return (
    <div className="grid gap-5">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Chú thích">
        {BUCKETS.map((b) => (
          <li key={b.key} className="flex items-center gap-1.5" title={b.hint}>
            <span aria-hidden className={cn("size-2.5 rounded-full", b.className)} />
            {b.label}
          </li>
        ))}
      </ul>
      {types.map((type) => {
        const counts = byType[type];
        return (
          <div key={type} className="grid gap-2">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">{TYPE_LABEL[type]}</span>
              <span className="text-muted-foreground">{counts.total.toLocaleString("vi-VN")} thẻ</span>
            </div>
            <div
              role="img"
              aria-label={`${TYPE_LABEL[type]}: ${BUCKETS.map((b) => `${counts[b.key]} ${b.label.toLowerCase()}`).join(", ")}`}
              className="flex h-2 gap-0.5 overflow-hidden rounded-full"
            >
              {BUCKETS.filter((b) => counts[b.key] > 0).map((b) => (
                <div
                  key={b.key}
                  title={`${b.label}: ${counts[b.key]} thẻ (${Math.round((counts[b.key] / counts.total) * 100)}%)`}
                  className={cn("h-full first:rounded-l-full last:rounded-r-full", b.className)}
                  style={{ flexGrow: counts[b.key], flexBasis: 0 }}
                />
              ))}
            </div>
            <dl className="grid grid-cols-4 gap-2 text-xs">
              {BUCKETS.map((b) => (
                <div key={b.key} className="grid">
                  <dt className="text-muted-foreground">{b.label}</dt>
                  <dd className="font-medium tabular-nums">{counts[b.key].toLocaleString("vi-VN")}</dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
    </div>
  );
}
