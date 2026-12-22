import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GameRoom } from "@/components/games/play/game-room";
import { getCurrentUser } from "@/lib/dal/auth";
import { getMyGameWords } from "@/lib/dal/games";
import { GAMES, getGame, getTheme, MIN_ROUND, MIN_THEME_WORDS } from "@/lib/games/catalog";
import { getThemeWords } from "@/lib/games/words";
import { parseLevel } from "@/lib/levels";
import { pageOpenGraph } from "@/lib/seo";
import { firstParam } from "@/lib/utils";

export function generateStaticParams() {
  return GAMES.map((g) => ({ game: g.key }));
}

export async function generateMetadata({ params }: PageProps<"/games/[game]">): Promise<Metadata> {
  const game = getGame((await params).game);
  if (!game) return { title: "Không tìm thấy trò chơi" };
  const title = `${game.name}: trò chơi từ vựng tiếng Nhật`;
  const description = `${game.skill}. ${game.how}`;
  const path = `/games/${game.key}`;
  return { title, description, alternates: { canonical: path }, openGraph: pageOpenGraph(title, description, path) };
}

async function Room({ params, searchParams }: PageProps<"/games/[game]">) {
  const [{ game: key }, sp] = await Promise.all([params, searchParams]);
  const game = getGame(key);
  if (!game) notFound();

  const user = await getCurrentUser();
  const level = parseLevel(sp.level) ?? user?.profile.target_level ?? "N5";
  const theme = getTheme(firstParam(sp.theme)) ?? getTheme("mix")!;
  const mine = theme.key === "mine";

  const words = mine
    ? user
      ? await getMyGameWords(user.id, level, game.key)
      : []
    : await getThemeWords(level, theme.key, game.key);
  const pool = mine ? [...words, ...(await getThemeWords(level, "mix", game.key))] : words;

  if (words.length < (mine ? MIN_ROUND : MIN_THEME_WORDS)) {
    return (
      <div className="mx-auto grid max-w-xl gap-4 rounded-md border-6 border-wood bg-paper p-8 text-center text-ink">
        <h1 className="text-2xl" style={{ fontFamily: "var(--font-festival)" }}>
          {game.name} chưa mở cho chủ đề này
        </h1>
        <p>
          {mine
            ? user
              ? `Bộ thẻ của bạn cần ít nhất ${MIN_ROUND} từ ${level} phù hợp với trò này. Thêm từ vào ôn tập rồi quay lại nhé.`
              : "Đăng nhập để chơi với các từ trong bộ thẻ của bạn."
            : `Cấp ${level} chưa có đủ từ về chủ đề ${theme.name.toLowerCase()}. Hãy chọn chủ đề khác.`}
        </p>
        <p>
          <Link href={`/games?level=${level}`} className="font-semibold text-[#a3231a] underline underline-offset-4">
            Về phố trò chơi
          </Link>
        </p>
      </div>
    );
  }

  return (
    <GameRoom
      key={`${game.key}-${theme.key}-${level}`}
      game={game}
      theme={theme}
      level={level}
      words={words}
      pool={pool}
      speechRate={user?.profile.speech_rate ?? 1}
    />
  );
}

export default function GamePage(props: PageProps<"/games/[game]">) {
  return (
    <div className="dark festival-sky min-h-[calc(100dvh-4rem)] px-4 pt-6 pb-16 sm:px-6">
      <Suspense fallback={<div className="mx-auto h-[36rem] max-w-2xl animate-pulse rounded-md bg-paper/5" />}>
        <Room {...props} />
      </Suspense>
    </div>
  );
}
