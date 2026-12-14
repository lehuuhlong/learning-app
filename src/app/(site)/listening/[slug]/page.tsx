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

export async function generateMetadata({ params }: PageProps<"/listening/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPassage("listening", slug);
  if (!p) return { title: "Không tìm thấy bài nghe" };
  const title = `${stripFurigana(p.title)} (Nghe hiểu ${p.jlpt_level})`;
  const description = `Bài nghe JLPT ${p.jlpt_level} dạng ${formatLabel("listening", p.format).toLowerCase()}: nghe hội thoại, xem lời thoại có furigana, câu hỏi kèm giải thích và bản dịch tiếng Việt.`;
  return { title, description, alternates: { canonical: `/listening/${p.slug}` }, openGraph: pageOpenGraph(title, description, `/listening/${p.slug}`) };
}

async function View({ params }: { params: PageProps<"/listening/[slug]">["params"] }) {
  const { slug } = await params;
  const [p, user] = await Promise.all([getPassage("listening", slug), getCurrentUser()]);
  if (!p) notFound();
  return <PassageDetail passage={p} speechRate={user?.profile.speech_rate ?? 1} />;
}

export default function ListeningDetailPage({ params }: PageProps<"/listening/[slug]">) {
  return (
    <Container className="grid max-w-3xl gap-6">
      <Link href="/listening" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Nghe hiểu
      </Link>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-muted" />}>
        <View params={params} />
      </Suspense>
    </Container>
  );
}
