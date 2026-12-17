/** Landing preview of the review card. Read out as one image; the grades only show what a card looks like. */
export function HeroCard() {
  return (
    <div
      role="img"
      aria-label="Ví dụ thẻ ôn tập: 継続 (けいぞく), Hán Việt KẾ TỤC, nghĩa là sự tiếp tục, duy trì liên tục."
      className="relative mx-auto w-full max-w-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-700"
    >
      <div className="absolute -inset-1 -z-10 rotate-2 rounded-3xl bg-shu/10 sm:-inset-4 sm:rotate-3" />
      <div className="rounded-3xl border bg-card p-6 shadow-lg">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="rounded-full bg-level-n2/15 px-2 py-0.5 font-medium text-level-n2">N2</span>
          <span>Ôn lại sau 9 ngày</span>
        </div>
        <div className="py-8 text-center">
          <p lang="ja" className="jp text-5xl font-medium">
            <ruby>
              継続<rt>けいぞく</rt>
            </ruby>
          </p>
          <p className="mt-4 text-sm font-semibold tracking-wide text-shu">KẾ TỤC</p>
          <p className="mt-1 text-lg">sự tiếp tục, duy trì liên tục</p>
        </div>
        <div className="rounded-xl bg-muted px-4 py-3">
          <p lang="ja" className="jp text-base leading-loose">
            <ruby>
              継続<rt>けいぞく</rt>
            </ruby>
            は
            <ruby>
              力<rt>ちから</rt>
            </ruby>
            なり。
          </p>
          <p className="text-sm text-muted-foreground">Kiên trì là sức mạnh.</p>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
          {[
            ["Quên", "bg-destructive/10 text-destructive"],
            ["Khó", "bg-warning/15 text-warning-ink"],
            ["Nhớ", "bg-success/15 text-success"],
            ["Dễ", "bg-primary/10 text-primary"],
          ].map(([label, cls]) => (
            <span key={label} className={`rounded-lg py-2 font-medium ${cls}`}>
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
