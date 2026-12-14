import {
  ArrowRight,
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

import { AccountDeletedNotice } from "@/components/profile/account-deleted-notice";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { LEVELS, LEVEL_INFO } from "@/lib/levels";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: Học tiếng Nhật và luyện thi JLPT miễn phí` },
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

function HeroCard() {
  return (
    <div className="relative mx-auto w-full max-w-sm" aria-hidden>
      <div className="absolute -inset-2 -z-10 rotate-3 rounded-3xl bg-shu/10 sm:-inset-4" />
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
        <p lang="ja" className="jp rounded-xl bg-muted px-4 py-3 text-sm">
          <ruby>
            継続<rt>けいぞく</rt>
          </ruby>
          は
          <ruby>
            力<rt>ちから</rt>
          </ruby>
          なり。
          <span lang="vi" className="mt-1 block font-sans text-muted-foreground">
            Kiên trì là sức mạnh.
          </span>
        </p>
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

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <AccountDeletedNotice />
      </Suspense>
      <section className="mx-auto grid max-w-6xl items-center gap-12 overflow-x-clip px-4 pt-12 pb-16 sm:px-6 md:grid-cols-2 md:pt-20">
        <div className="grid gap-6">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-shu" aria-hidden />
            Miễn phí hoàn toàn, không quảng cáo
          </p>
          <h1 className="text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
            Học tiếng Nhật <span className="text-shu">bền bỉ</span>, từ N5 đến N1
          </h1>
          <p className="max-w-prose text-lg text-muted-foreground text-pretty">
            Từ vựng, kanji, ngữ pháp, đọc hiểu, nghe hiểu và đề thi thử JLPT, giải thích bằng tiếng
            Việt. Mỗi ngày một ít, {site.name} nhắc bạn ôn đúng lúc để nhớ thật lâu.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="xl">
              <Link href="/register">
                {t.common.startFree} <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline">
              <Link href="/vocab">Xem thử từ vựng</Link>
            </Button>
          </div>
        </div>
        <HeroCard />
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
          Mọi thứ bạn cần để đỗ JLPT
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
              {t.common.startFree} <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
