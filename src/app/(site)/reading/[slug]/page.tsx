import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/content/page-header";
import { PassageDetail } from "@/components/passages/passage-detail";
import { formatLabel, getPassage } from "@/lib/content/passages";
import { getCurrentUser } from "@/lib/dal/auth";
import { stripFurigana } from "@/lib/japanese/furigana";
import { pageOpenGraph } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/reading/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPassage("reading", slug);
  if (!p) return { title: "Không tìm thấy bài đọc" };
  const title = `${stripFurigana(p.title)} (Đọc hiểu ${p.jlpt_level})`;
  const description = `Bài đọc JLPT ${p.jlpt_level} dạng ${formatLabel("reading", p.format).toLowerCase()}: có furigana, tra nghĩa từng từ, câu hỏi kèm giải thích và bản dịch tiếng Việt.`;
  return { title, description, alternates: { canonical: `/reading/${p.slug}` }, openGraph: pageOpenGraph(title, description, `/reading/${p.slug}`) };
}

async function View({ params }: { params: PageProps<"/reading/[slug]">["params"] }) {
  const { slug } = await params;
  const [p, user] = await Promise.all([getPassage("reading", slug), getCurrentUser()]);
  if (!p) notFound();
  return <PassageDetail passage={p} speechRate={user?.profile.speech_rate ?? 1} />;
}

export default function ReadingDetailPage({ params }: PageProps<"/reading/[slug]">) {
  return (
    <Container className="grid max-w-3xl gap-6">
      <Link href="/reading" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Đọc hiểu
      </Link>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-muted" />}>
        <View params={params} />
      </Suspense>
    </Container>
  );
}
