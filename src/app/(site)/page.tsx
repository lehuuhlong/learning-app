import {
  BookOpenText,
  Brain,
  FileCheck2,
  Headphones,
  Layers,
  PenLine,
  Sparkles,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GoldfishDemo } from "@/components/games/goldfish-demo";
import { Lantern } from "@/components/games/lantern";
import { Stall } from "@/components/games/stall";
import { AccountDeletedNotice } from "@/components/profile/account-deleted-notice";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { GAMES, playHref, THEMES } from "@/lib/games/catalog";
import { LEVELS, LEVEL_INFO } from "@/lib/levels";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: Học tiếng Nhật qua trò chơi, luyện thi JLPT miễn phí` },
};

const FEATURES = [
  {
    icon: Brain,
    title: "Ôn tập ngắt quãng (FSRS)",
    body: "Thuật toán tính đúng lúc bạn sắp quên để nhắc lại từ vựng và kanji. Mỗi ngày chỉ cần 15 phút.",
  },
  {
    icon: PenLine,
    title: "Kanji có Hán Việt và nét viết",
    body: "Mỗi chữ có âm Hán Việt, âm On/Kun, mẹo ghi nhớ bằng tiếng Việt và hoạt ảnh thứ tự nét.",
  },
  {
    icon: Layers,
    title: "Ngữ pháp N5 đến N1",
    body: "Giải thích bằng tiếng Việt dễ hiểu, phân biệt các mẫu dễ nhầm, kèm bài tập như đề thi thật.",
  },
  {
    icon: BookOpenText,
    title: "Đọc hiểu có furigana",
    body: "Bật tắt furigana, chạm vào từ để tra nghĩa ngay và thêm vào thẻ ôn tập chỉ với một lần bấm.",
  },
  {
    icon: Headphones,
    title: "Nghe hiểu theo dạng đề",
    body: "Hội thoại theo từng dạng bài nghe của JLPT, chỉnh tốc độ, xem lời thoại và bản dịch.",
  },
  {
    icon: FileCheck2,
    title: "Thi thử JLPT tính giờ",
    body: "Đề thi thử theo cấu trúc mới, chấm điểm theo từng phần và điểm liệt, xem lại lời giải chi tiết.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <AccountDeletedNotice />
      </Suspense>
      <section className="dark festival-sky overflow-x-clip">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1fr_30rem] lg:items-center lg:gap-16 lg:pt-14">
          <div className="grid gap-6 text-paper">
            <div aria-hidden className="flex w-fit gap-1 border-t-2 border-paper/40">
              {THEMES.slice(1, 6).map((theme, i) => (
                <Lantern key={theme.key} theme={theme} stars={[18, 9, 14, 0, 6][i]!} />
              ))}
            </div>
            <h1 className="text-4xl leading-[1.2] text-balance sm:text-5xl" style={{ fontFamily: "var(--font-festival)" }}>
              Học tiếng Nhật như đi chơi hội đêm
            </h1>
            <p className="max-w-prose text-lg text-paper/90 text-pretty">
              Sáu trò chơi giúp bạn nhớ từ vựng theo chủ đề, từ N5 đến N1. {site.name} nhắc bạn ôn đúng lúc sắp
              quên, kèm ngữ pháp, đọc, nghe và đề thi thử. Miễn phí hoàn toàn, không quảng cáo.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/games"
                className="inline-flex h-12 items-center rounded-md bg-glow px-6 font-semibold text-ink outline-none hover:bg-[#ffd27a] focus-visible:ring-4 focus-visible:ring-paper"
              >
                Vào phố trò chơi
              </Link>
              <Link
                href="/register"
                className="inline-flex h-12 items-center rounded-md border-2 border-paper/70 px-6 font-semibold outline-none hover:bg-paper/10 focus-visible:ring-4 focus-visible:ring-glow"
              >
                Tạo tài khoản miễn phí
              </Link>
            </div>
          </div>
          <div role="region" aria-label="Chơi thử trò vớt cá vàng">
            <GoldfishDemo />
          </div>
        </div>
      </section>

      <section aria-labelledby="stalls" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="stalls" className="text-2xl font-semibold tracking-tight">
          Mỗi gian hàng, một cách nhớ
        </h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Gặp lại một từ bằng mắt, bằng tai, bằng âm Hán Việt rồi tự tay ghép cách đọc thì khó mà quên. Từ nào bạn
          trả lời sai, ván sau sẽ hỏi lại.
        </p>
        <ul className="mt-8 grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((game) => (
            <li key={game.key}>
              <Stall game={game} href={playHref(game.key)} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="levels" className="border-y bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="levels" className="text-2xl font-semibold tracking-tight">
            Lộ trình 5 cấp độ JLPT
          </h2>
          <p className="mt-2 text-muted-foreground">
            Chọn cấp độ mục tiêu, {site.name} sắp xếp bài học và thẻ ôn tập phù hợp.
          </p>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {LEVELS.map((level) => (
              <li key={level} className="rounded-2xl border bg-background p-4">
                <span
                  className={`inline-grid size-10 place-items-center rounded-xl text-sm font-bold text-on-fill ${LEVEL_INFO[level].color}`}
                >
                  {level}
                </span>
                <p className="mt-3 text-sm text-muted-foreground">{LEVEL_INFO[level].summary}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="features" className="text-2xl font-semibold tracking-tight">
          Chơi xong, học tiếp cho kỳ thi
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-2xl border bg-card p-5">
              <Icon className="size-6 text-primary" aria-hidden />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-shu/30 bg-shu/5 p-5">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-shu" aria-hidden />
          <p className="text-sm">
            <span className="font-semibold">Hỏi AI khi chưa hiểu.</span> Đang học một mẫu ngữ pháp
            hay đọc một đoạn văn mà còn thắc mắc? Hỏi trợ lý AI ngay tại bài học, câu trả lời bằng
            tiếng Việt và bám sát nội dung bạn đang xem.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="grid gap-4 rounded-3xl bg-primary px-6 py-10 text-primary-foreground sm:px-10 md:flex md:items-center md:justify-between">
          <div>
            <p lang="ja" className="jp text-sm opacity-80">
              千里の道も一歩から
            </p>
            <h2 className="mt-1 text-2xl font-semibold">Hành trình ngàn dặm bắt đầu từ một bước chân.</h2>
          </div>
          <Button asChild size="xl" variant="secondary">
            <Link href="/register">
              {t.common.startFree}
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
