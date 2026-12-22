import { Check, Flame, Sparkles } from "lucide-react";
import Link from "next/link";

import { GameArt, STALL_COLOR } from "@/components/games/art";
import type { Game, Theme } from "@/lib/games/catalog";
import { playHref } from "@/lib/games/catalog";
import type { PlayerLevel, Quest } from "@/lib/games/player";
import type { JlptLevel } from "@/lib/levels";
import { cn } from "@/lib/utils";

/** The learner as a player: level, streak and today's XP, on the festival sky. */
export function PlayerCard({
  greeting,
  name,
  player,
  streak,
  xpToday,
}: {
  greeting: string;
  name: string;
  player: PlayerLevel;
  streak: number;
  xpToday: number;
}) {
  const pct = Math.round((player.into / player.needed) * 100);
  return (
    <section className="dark festival-sky grid gap-6 rounded-3xl p-6 text-paper sm:p-8" aria-label="Người chơi">
      <div className="flex flex-wrap items-center gap-5">
        <div
          className="grid size-20 shrink-0 place-content-center justify-items-center rounded-[45%/38%] bg-lantern leading-none text-white lantern-ribs"
          style={{ fontFamily: "var(--font-festival)" }}
        >
          <span className="text-xs">Cấp</span>
          <span className="text-3xl">{player.level}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-paper/85">{greeting},</p>
          <h1 className="truncate text-3xl font-bold tracking-tight">{name}</h1>
          <p className="text-glow">{player.title}</p>
        </div>
        <dl className="flex gap-6">
          <div className="grid justify-items-start">
            <dt className="order-2 text-xs text-paper/85">ngày liên tiếp</dt>
            <dd className="flex items-center gap-1.5 text-2xl font-bold tabular-nums">
              <Flame className="size-5 text-[#ff8d74]" aria-hidden /> {streak}
            </dd>
          </div>
          <div className="grid justify-items-start">
            <dt className="order-2 text-xs text-paper/85">XP hôm nay</dt>
            <dd className="flex items-center gap-1.5 text-2xl font-bold tabular-nums">
              <Sparkles className="size-5 text-glow" aria-hidden /> {xpToday}
            </dd>
          </div>
        </dl>
      </div>
      <div className="grid gap-1.5">
        <div
          role="progressbar"
          aria-label={`Tiến độ lên cấp ${player.level + 1}`}
          aria-valuemin={0}
          aria-valuemax={player.needed}
          aria-valuenow={player.into}
          className="h-3 overflow-hidden rounded-full bg-paper/20"
        >
          <div className="h-full rounded-full bg-glow" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-sm text-paper/90">
          Còn {player.needed - player.into} XP nữa là lên cấp {player.level + 1}.
        </p>
      </div>
    </section>
  );
}

export function Quests({ quests }: { quests: Quest[] }) {
  const done = quests.filter((q) => q.done).length;
  return (
    <section aria-labelledby="quests" className="grid content-start gap-4 rounded-3xl border bg-card p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="quests" className="font-semibold">
          Nhiệm vụ hôm nay
        </h2>
        <p className="text-sm text-muted-foreground">
          {done === quests.length ? "Xong cả rồi!" : `${done}/${quests.length} đã xong`}
        </p>
      </div>
      <ul className="grid gap-1">
        {quests.map((q) => (
          <li key={q.key}>
            <Link href={q.href} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent">
              <span
                aria-hidden
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border-2",
                  q.done ? "border-success bg-success text-on-fill" : "border-input",
                )}
              >
                {q.done && <Check className="size-4" />}
              </span>
              <span className="flex-1 text-sm">{q.name}</span>
              <span className="text-sm tabular-nums text-muted-foreground">
                {q.value}/{q.goal}
                {q.done && <span className="sr-only">, đã xong</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Today's suggested stall and theme. */
export function StallOfTheDay({ game, theme, level }: { game: Game; theme: Theme; level: JlptLevel }) {
  return (
    <section aria-labelledby="stall-of-day" className="flex flex-col">
      <span aria-hidden className="awning block h-12" style={{ "--stall": STALL_COLOR[game.key] } as React.CSSProperties} />
      <div className="-mt-4 grid flex-1 content-between gap-4 border-x-6 border-b-6 border-wood bg-paper p-5 pt-8 text-ink">
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-1">
            <h2 id="stall-of-day" className="text-xl leading-tight" style={{ fontFamily: "var(--font-festival)" }}>
              {game.name}
            </h2>
            <p className="text-sm">
              Gợi ý hôm nay: chủ đề {theme.name.toLowerCase()}, cấp {level}.
            </p>
          </div>
          <GameArt game={game.key} className="shrink-0" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={playHref(game.key, theme.key, level)}
            className="inline-flex h-11 items-center rounded-md bg-lantern px-5 font-semibold text-white outline-none hover:bg-[#c02f19] focus-visible:ring-4 focus-visible:ring-glow"
          >
            Chơi ngay
          </Link>
          <Link
            href={`/games?level=${level}`}
            className="inline-flex h-11 items-center rounded-md border-2 border-wood px-5 font-semibold outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-glow"
          >
            Xem cả phố
          </Link>
        </div>
      </div>
    </section>
  );
}
