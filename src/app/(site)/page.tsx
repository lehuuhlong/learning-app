import {
  ArrowRight,
  BookOpenText,
  Brain,
  FileCheck2,
  Headphones,
  Layers,
  PenLine,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GoldfishDemo } from "@/components/games/goldfish-demo";
import { Lantern } from "@/components/games/lantern";
import { Stall } from "@/components/games/stall";
import { HeroCard } from "@/components/home/hero-card";
import { BandAction, GuestBandAction, GuestHeroActions, HeroActions } from "@/components/home/start-actions";
import { AccountDeletedNotice } from "@/components/profile/account-deleted-notice";
import { getLevelCounts, type LevelCounts } from "@/lib/content/queries";
import { GAMES, playHref, THEMES } from "@/lib/games/catalog";
import { LEVELS, LEVEL_INFO } from "@/lib/levels";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: Học tiếng Nhật qua trò chơi, luyện thi JLPT miễn phí` },
};

const FEATURES: { icon: LucideIcon; title: string; body: string; href: Route }[] = [
  {
    icon: Brain,
    title: "Ôn tập ngắt quãng (FSRS)",
    body: "Thuật toán tính đúng lúc bạn sắp quên để nhắc lại từ vựng và kanji. Mỗi ngày chỉ cần 15 phút.",
    href: "/review",
  },
  {
    icon: PenLine,
    title: "Kanji có Hán Việt và nét viết",
    body: "Mỗi chữ có âm Hán Việt, âm On/Kun, mẹo ghi nhớ bằng tiếng Việt và hoạt ảnh thứ tự nét.",
    href: "/kanji",
  },
  {
    icon: Layers,
    title: "Ngữ pháp N5 đến N1",
    body: "Giải thích bằng tiếng Việt dễ hiểu, phân biệt các mẫu dễ nhầm, kèm bài tập như đề thi thật.",
    href: "/grammar",
  },
  {
    icon: BookOpenText,
    title: "Đọc hiểu có furigana",
    body: "Bật tắt furigana, chạm vào từ để tra nghĩa ngay và thêm vào thẻ ôn tập chỉ với một lần bấm.",
    href: "/reading",
  },
  {
    icon: Headphones,
    title: "Nghe hiểu theo dạng đề",
    body: "Hội thoại theo từng dạng bài nghe của JLPT, chỉnh tốc độ, xem lời thoại và bản dịch.",
    href: "/listening",
  },
  {
    icon: FileCheck2,
    title: "Thi thử JLPT tính giờ",
    body: "Đề thi thử theo cấu trúc mới, chấm điểm theo từng phần và điểm liệt, xem lại lời giải chi tiết.",
    href: "/mock-test",
  },
];

const STEPS = [
  {
    title: "Chọn cấp độ mục tiêu",
    body: "Cho biết bạn đang hướng tới N5 hay N1, và muốn học 5, 10 hay 20 thẻ mới mỗi ngày.",
  },
  {
    title: "Ôn những thẻ đến hạn",
    body: "FSRS đưa ra đúng những từ và kanji bạn sắp quên. Bạn chấm Quên, Khó, Nhớ hay Dễ, lịch ôn tự sắp lại.",
  },
  {
    title: "Học thêm một chút mới",
    body: "Vài từ mới, một mẫu ngữ pháp hay một bài đọc ngắn. Học đều mỗi ngày quan trọng hơn học nhiều một lúc.",
  },
] as const;

const number = new Intl.NumberFormat("vi-VN");

/** Published content, counted from the database: real figures, not marketing claims. */
function ContentStats({ counts }: { counts: LevelCounts }) {
  const total = { words: 0, kanji: 0, grammar: 0 };
  for (const level of LEVELS) {
    total.words += counts[level].words;
    total.kanji += counts[level].kanji;
    total.grammar += counts[level].grammar;
  }
  const items = [
    { value: total.words, label: "từ vựng" },
    { value: total.kanji, label: "kanji" },
    { value: total.grammar, label: "mẫu ngữ pháp" },
  ];
  if (items.every((i) => i.value === 0)) return null;
  return (
    <dl className="grid max-w-md grid-cols-3 gap-4 border-t border-paper/30 pt-6">
      {items.map(({ value, label }) => (
        <div key={label} className="flex flex-col-reverse gap-0.5">
          <dt className="text-sm text-paper/85">{label}</dt>
          <dd className="text-2xl font-bold tracking-tight tabular-nums">{number.format(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function levelCountItems({ words, kanji, grammar }: LevelCounts[keyof LevelCounts]) {
  if (words + kanji + grammar === 0) return [];
  return [
    { value: words, label: "từ" },
    { value: kanji, label: "kanji" },
    { value: grammar, label: "ngữ pháp" },
  ];
}

export default async function HomePage() {
  const counts = await getLevelCounts();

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
            <p className="max-w-prose text-lg text-pretty text-paper/90">
              Sáu trò chơi giúp bạn nhớ từ vựng theo chủ đề, từ N5 đến N1. {site.name} nhắc bạn ôn đúng lúc sắp
              quên, kèm ngữ pháp, đọc, nghe và đề thi thử. Miễn phí hoàn toàn, không quảng cáo.
            </p>
            <Suspense fallback={<GuestHeroActions />}>
              <HeroActions />
            </Suspense>
            <ContentStats counts={counts} />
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

      <section aria-labelledby="daily" className="overflow-x-clip border-y bg-card/50">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:grid-cols-2">
          <div>
            <h2 id="daily" className="text-2xl font-semibold tracking-tight">
              Mỗi ngày 15 phút, nhớ thật lâu
            </h2>
            <p className="mt-2 max-w-prose text-muted-foreground">
              Không cần ngồi học hàng giờ. {site.name} chia việc học thành một nhịp nhỏ, đều đặn mỗi ngày.
            </p>
            <ol className="mt-8 grid gap-6">
              {STEPS.map(({ title, body }, i) => (
                <li key={title} className="flex gap-4">
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground tabular-nums"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <HeroCard />
        </div>
      </section>

      <section aria-labelledby="levels" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="levels" className="text-2xl font-semibold tracking-tight">
          Lộ trình 5 cấp độ JLPT
        </h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Chọn cấp độ mục tiêu, {site.name} sắp xếp bài học và thẻ ôn tập phù hợp. Bấm vào một cấp để
          xem từ vựng.
        </p>
        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {LEVELS.map((level) => {
            const items = levelCountItems(counts[level]);
            return (
              <li key={level}>
                <Link
                  href={`/vocab?level=${level}` as Route}
                  className="group flex h-full items-center gap-4 rounded-2xl border bg-card p-4 transition-colors outline-none hover:border-primary/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-col sm:items-start sm:gap-3"
                >
                  <span
                    className={`inline-grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold text-on-fill ${LEVEL_INFO[level].color}`}
                  >
                    {level}
                  </span>
                  <span className="grid min-w-0 flex-1 content-start gap-3">
                    <span className="text-sm text-muted-foreground">{LEVEL_INFO[level].summary}</span>
                    {/* What Longtime already has for the level, as opposed to the JLPT estimate above. */}
                    {items.length > 0 && (
                      <span className="flex justify-between gap-2 border-t pt-3 sm:gap-3">
                        {items.map(({ value, label }) => (
                          <span key={label} className="grid">
                            <span className="text-sm font-semibold tabular-nums">{number.format(value)}</span>
                            <span className="text-xs whitespace-nowrap text-muted-foreground">{label}</span>
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:text-primary motion-safe:group-hover:translate-x-0.5 sm:hidden"
                    aria-hidden
                  />
                  <span className="mt-auto hidden items-center gap-1 text-sm font-medium text-primary sm:inline-flex">
                    Xem từ vựng
                    <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="features" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h2 id="features" className="text-2xl font-semibold tracking-tight">
          Chơi xong, học tiếp cho kỳ thi
        </h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body, href }) => (
            <li key={title}>
              <Link
                href={href}
                className="group flex h-full gap-4 rounded-2xl border bg-card p-5 transition-colors outline-none hover:border-primary/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-col sm:gap-3"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="grid gap-1">
                  <h3 className="flex items-center gap-1.5 font-semibold">
                    {title}
                    <ArrowRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:text-primary motion-safe:group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </h3>
                  <p className="text-sm text-muted-foreground">{body}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-shu/30 bg-shu/5 p-5">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-shu" aria-hidden />
          <p className="max-w-3xl text-sm">
            <span className="font-semibold">Hỏi AI khi chưa hiểu.</span> Đang học một mẫu ngữ pháp
            hay đọc một đoạn văn mà còn thắc mắc? Hỏi trợ lý AI ngay tại bài học, câu trả lời bằng
            tiếng Việt và bám sát nội dung bạn đang xem.
          </p>
        </div>
      </section>

      <section aria-labelledby="journey" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="grid gap-6 rounded-3xl bg-primary px-6 py-10 text-primary-foreground sm:px-10 md:flex md:items-center md:justify-between dark:border dark:bg-secondary dark:text-secondary-foreground">
          <div>
            <p lang="ja" className="jp text-xl font-medium sm:text-2xl">
              千里の道も一歩から
            </p>
            <h2 id="journey" className="mt-2 text-lg font-semibold text-balance sm:text-2xl">
              Hành trình ngàn dặm bắt đầu từ một bước chân.
            </h2>
          </div>
          <Suspense fallback={<GuestBandAction className="w-full sm:w-auto" />}>
            <BandAction className="w-full sm:w-auto" />
          </Suspense>
        </div>
      </section>
    </>
  );
}
