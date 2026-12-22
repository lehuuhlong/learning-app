import type { Metadata, Route } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Lantern } from "@/components/games/lantern";
import { Stall } from "@/components/games/stall";
import { getCurrentUser } from "@/lib/dal/auth";
import { getGameRecords, getMyGameWords } from "@/lib/dal/games";
import {
  GAMES,
  getTheme,
  MAX_STARS_PER_THEME,
  MIN_ROUND,
  MIN_THEME_WORDS,
  playHref,
  starsByTheme,
  THEMES,
  type GameKey,
  type ThemeKey,
} from "@/lib/games/catalog";
import { playable } from "@/lib/games/round";
import { getThemeCounts } from "@/lib/games/words";
import { LEVELS, parseLevel, type JlptLevel } from "@/lib/levels";
import { pageOpenGraph } from "@/lib/seo";
import { cn, firstParam } from "@/lib/utils";

const TITLE = "Phố trò chơi: học từ vựng tiếng Nhật qua 6 trò chơi";
const DESCRIPTION =
  "Vớt cá vàng, trống taiko, bắn bia, lật bài, đập daruma, pháo hoa: chơi để nhớ từ vựng JLPT N5 đến N1 theo chủ đề. Miễn phí, không cần tài khoản.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/games" },
  openGraph: pageOpenGraph(TITLE, DESCRIPTION, "/games"),
};

const streetHref = (level: JlptLevel, theme: ThemeKey): Route => `/games?level=${level}&theme=${theme}`;

async function Street({ searchParams }: { searchParams: PageProps<"/games">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const level = parseLevel(sp.level) ?? user?.profile.target_level ?? "N5";
  const [counts, records, mine] = await Promise.all([
    getThemeCounts(level),
    user ? getGameRecords(user.id) : [],
    user ? getMyGameWords(user.id, level) : [],
  ]);

  const usable = (theme: ThemeKey, game: GameKey) =>
    theme === "mine"
      ? mine.filter((w) => playable(game, w)).length >= MIN_ROUND
      : (counts[theme]?.[game] ?? 0) >= MIN_THEME_WORDS;
  // A theme with no open stall at this level has no lantern; the learner's own deck needs an account.
  const themes = THEMES.filter((t) => (t.key === "mine" ? user : GAMES.some((g) => usable(t.key, g.key))));
  const wanted = getTheme(firstParam(sp.theme));
  const theme = themes.find((t) => t === wanted) ?? themes[0] ?? THEMES[0]!;

  const here = records.filter((r) => r.jlpt_level === level);
  const byTheme = starsByTheme(here);
  const total = here.reduce((sum, r) => sum + r.stars, 0);
  const starsAt = (game: GameKey) => here.find((r) => r.game === game && r.theme === theme.key)?.stars ?? 0;
  const themeStars = byTheme.get(theme.key) ?? 0;

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Chọn cấp độ" className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <Link
              key={l}
              href={streetHref(l, theme.key)}
              aria-current={l === level ? "page" : undefined}
              scroll={false}
              className={cn(
                "grid h-11 min-w-12 place-items-center rounded-md px-3 font-semibold outline-none focus-visible:ring-4 focus-visible:ring-glow",
                l === level ? "bg-glow text-ink" : "bg-paper/10 text-paper hover:bg-paper/20",
              )}
            >
              {l}
            </Link>
          ))}
        </nav>
        {user && (
          <p className="text-sm text-paper/90">
            Bạn có <span className="font-semibold text-glow">{total} sao</span> ở cấp {level}
          </p>
        )}
      </div>

      <nav aria-label="Chọn chủ đề">
        <ul className="grid grid-cols-5 gap-y-5 sm:grid-cols-8 lg:flex lg:justify-between">
          {themes.map((t) => {
            const stars = byTheme.get(t.key) ?? 0;
            const chosen = t.key === theme.key;
            return (
              <li key={t.key} className="relative border-t-2 border-paper/40 lg:flex-1">
                <Link
                  href={streetHref(level, t.key)}
                  aria-current={chosen ? "true" : undefined}
                  aria-label={user ? `${t.name}, ${stars} trên ${MAX_STARS_PER_THEME} sao` : t.name}
                  scroll={false}
                  className="grid justify-items-center gap-1.5 rounded-b-md pb-1 text-center outline-none hover:bg-paper/10 focus-visible:ring-4 focus-visible:ring-glow"
                >
                  <Lantern theme={t} stars={stars} chosen={chosen} />
                  <span
                    className={cn(
                      "px-0.5 text-xs leading-tight sm:text-[0.8rem]",
                      chosen ? "font-semibold text-glow underline decoration-2 underline-offset-4" : "text-paper",
                    )}
                  >
                    {t.name}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-labelledby="stalls" className="grid gap-6">
        <div className="text-paper">
          <h2 id="stalls" className="text-2xl" style={{ fontFamily: "var(--font-festival)" }}>
            {theme.name}, cấp {level}
          </h2>
          <p className="text-paper/90">
            {theme.about}.
            {user && themeStars < MAX_STARS_PER_THEME && ` Đèn này còn ${MAX_STARS_PER_THEME - themeStars} sao chưa thắp.`}
            {user && themeStars === MAX_STARS_PER_THEME && " Đèn này đã sáng hết cỡ."}
          </p>
        </div>
        <ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((game) => {
            const open = usable(theme.key, game.key);
            return (
              <li key={game.key}>
                <Stall
                  game={game}
                  href={open ? playHref(game.key, theme.key, level) : undefined}
                  stars={user ? starsAt(game.key) : undefined}
                  shut={
                    open
                      ? undefined
                      : theme.key === "mine"
                        ? `Gian này mở khi bộ thẻ của bạn có ít nhất ${MIN_ROUND} từ ${level} phù hợp.`
                        : "Chủ đề này chưa đủ từ cho gian hàng này."
                  }
                />
              </li>
            );
          })}
        </ul>
        {!user && (
          <p className="text-paper/90">
            Bạn chơi được ngay không cần tài khoản.{" "}
            <Link href={`/login?next=${encodeURIComponent(streetHref(level, theme.key))}`} className="font-semibold text-glow underline underline-offset-4">
              Đăng nhập
            </Link>{" "}
            để thắp đèn bằng sao, nhận XP và chơi với chính bộ thẻ của mình.
          </p>
        )}
      </section>
    </div>
  );
}

export default function GamesPage({ searchParams }: PageProps<"/games">) {
  return (
    <div className="dark festival-sky min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-10 pb-20 sm:px-6">
        <div className="grid gap-2 text-paper">
          <h1 className="text-4xl leading-tight sm:text-5xl" style={{ fontFamily: "var(--font-festival)" }}>
            Phố trò chơi
          </h1>
          <p className="max-w-prose text-lg text-paper/90">
            Chọn một chiếc đèn lồng để chọn chủ đề, rồi ghé gian hàng bạn thích. Mỗi gian luyện cùng những từ ấy theo một cách khác.
          </p>
        </div>
        <Suspense fallback={<div className="h-[48rem] animate-pulse rounded-md bg-paper/5" />}>
          <Street searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
