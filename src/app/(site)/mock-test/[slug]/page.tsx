import { ArrowLeft, CheckCircle2, Headphones, PlayCircle, Save, Timer, XCircle } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LevelBadge } from "@/components/content/level-badge";
import { Container } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { getMockTest, type MockTestMeta } from "@/lib/content/mock-tests";
import { getCurrentUser } from "@/lib/dal/auth";
import { getAttempts } from "@/lib/dal/mock-tests";
import { startMockTest } from "@/lib/mock-tests/actions";
import { SCORING_LABELS, sectionMinimum } from "@/lib/mock-tests/shared";
import { pageOpenGraph } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/mock-test/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getMockTest(slug);
  if (!t) return { title: "Không tìm thấy đề thi" };
  const description = `${t.title}: ${t.questionCount} câu, ${t.minutes} phút, chấm điểm theo thang JLPT và giải thích tiếng Việt cho từng câu.`;
  return { title: t.title, description, alternates: { canonical: `/mock-test/${t.slug}` }, openGraph: pageOpenGraph(t.title, description, `/mock-test/${t.slug}`) };
}

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

async function StartArea({ test }: { test: MockTestMeta }) {
  const user = await getCurrentUser();
  const path = `/mock-test/${test.slug}`;
  if (!user) {
    return (
      <div className="grid gap-3 rounded-2xl border bg-card p-5">
        <p>Đăng nhập để làm bài: bài làm được lưu liên tục và bạn xem lại được kết quả bất cứ lúc nào.</p>
        <Button asChild size="xl" className="w-fit">
          <Link href={`/login?next=${encodeURIComponent(path)}` as Route}>Đăng nhập để làm bài</Link>
        </Button>
      </div>
    );
  }
  const attempts = await getAttempts(user.id, test.id);
  const open = attempts.find((a) => a.status === "in_progress");
  const done = attempts.filter((a) => a.status === "submitted" && a.result);

  return (
    <div className="grid gap-6">
      <form action={startMockTest.bind(null, test.slug)} className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="xl">
          <PlayCircle aria-hidden /> {open ? "Tiếp tục làm bài" : done.length ? "Làm lại đề này" : "Bắt đầu làm bài"}
        </Button>
        {open && (
          <span className="text-sm text-muted-foreground">
            Bạn đang làm dở từ {dateFormat.format(new Date(open.started_at))}. Đồng hồ vẫn chạy trong lúc bạn rời đi.
          </span>
        )}
      </form>

      {done.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-lg font-semibold">Các lần đã làm</h2>
          <ul className="grid gap-2">
            {done.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/mock-test/result/${a.id}` as Route}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-card px-4 py-3 hover:border-primary/40"
                >
                  {a.result!.passed ? (
                    <CheckCircle2 className="size-5 text-success" aria-label="Đỗ" />
                  ) : (
                    <XCircle className="size-5 text-destructive" aria-label="Chưa đỗ" />
                  )}
                  <span className="font-semibold tabular-nums">
                    {a.result!.total}/{a.result!.max} điểm
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {a.submitted_at ? dateFormat.format(new Date(a.submitted_at)) : ""}
                  </span>
                  <span className="ml-auto text-sm text-primary">Xem kết quả</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

async function TestIntro({ params }: { params: PageProps<"/mock-test/[slug]">["params"] }) {
  const { slug } = await params;
  const test = await getMockTest(slug);
  if (!test) notFound();
  const scoring = Object.entries(test.scoring.sections);

  return (
    <article className="grid gap-8">
      <header className="grid gap-3 rounded-3xl border bg-card p-6 sm:p-8">
        <LevelBadge level={test.jlpt_level} />
        <h1 className="text-3xl font-semibold">{test.title}</h1>
        <p className="text-muted-foreground">{test.description}</p>
      </header>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Cấu trúc đề</h2>
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Phần thi</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Số câu</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {test.sections.map((s, i) => (
                <tr key={s.key} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <span className="text-muted-foreground">{i + 1}. </span>
                    <span lang="ja" className="jp">{s.title}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{s.groups.reduce((n, g) => n + g.count, 0)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{s.minutes} phút</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t font-semibold">
                <td className="px-4 py-3">Tổng</td>
                <td className="px-4 py-3 text-right tabular-nums">{test.questionCount}</td>
                <td className="px-4 py-3 text-right tabular-nums">{test.minutes} phút</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Cách tính điểm</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {scoring.map(([key, max]) => (
            <li key={key} className="grid gap-1 rounded-2xl border bg-card p-4">
              <span className="font-medium">{SCORING_LABELS[key] ?? key}</span>
              <span className="text-sm text-muted-foreground">
                0–{max} điểm · điểm liệt dưới {sectionMinimum(test.scoring, key)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Đỗ khi tổng điểm từ {test.scoring.pass_total}/{scoring.reduce((n, [, m]) => n + m, 0)} trở lên và không phần nào dưới điểm liệt.
          Điểm từng phần được quy đổi theo tỉ lệ câu đúng, nên chỉ mang tính tham khảo so với cách quy đổi của kỳ thi thật.
        </p>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Trước khi bắt đầu</h2>
        <ul className="grid gap-3 text-sm">
          <li className="flex gap-3">
            <Timer className="size-5 shrink-0 text-primary" aria-hidden />
            Mỗi phần có đồng hồ riêng. Hết giờ, bài tự chuyển sang phần sau; phần đã nộp không mở lại được.
          </li>
          <li className="flex gap-3">
            <Headphones className="size-5 shrink-0 text-primary" aria-hidden />
            Phần nghe dùng giọng đọc tiếng Nhật của trình duyệt. Hãy bật loa hoặc đeo tai nghe; Chrome, Edge và Safari cho chất lượng tốt nhất.
          </li>
          <li className="flex gap-3">
            <Save className="size-5 shrink-0 text-primary" aria-hidden />
            Câu trả lời được lưu ngay khi bạn chọn. Nếu lỡ đóng trang, bạn có thể làm tiếp, nhưng đồng hồ vẫn chạy.
          </li>
        </ul>
      </section>

      <Suspense fallback={<div className="h-14 w-56 animate-pulse rounded-xl bg-muted" />}>
        <StartArea test={test} />
      </Suspense>
    </article>
  );
}

export default function MockTestIntroPage({ params }: PageProps<"/mock-test/[slug]">) {
  return (
    <Container className="grid max-w-3xl gap-6">
      <Link href="/mock-test" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Thi thử
      </Link>
      <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-3xl bg-muted" />}>
        <TestIntro params={params} />
      </Suspense>
    </Container>
  );
}
