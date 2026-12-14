import type { Metadata } from "next";
import { Suspense } from "react";

import { Container, PageHeader } from "@/components/content/page-header";
import { PassageList } from "@/components/passages/passage-list";
import { parseLevel } from "@/lib/levels";

export const metadata: Metadata = {
  title: "Luyện nghe JLPT có lời thoại và giải thích tiếng Việt",
  description: "Bài nghe JLPT N5 đến N1 theo đúng dạng đề: nghe hội thoại, chỉnh tốc độ, xem lời thoại có furigana, câu hỏi kèm giải thích tiếng Việt.",
};

async function List({ searchParams }: { searchParams: PageProps<"/listening">["searchParams"] }) {
  const sp = await searchParams;
  return <PassageList kind="listening" level={parseLevel(sp.level) ?? "N5"} />;
}

export default function ListeningPage({ searchParams }: PageProps<"/listening">) {
  return (
    <Container className="grid gap-8">
      <PageHeader
        title="Nghe hiểu"
        description="Hội thoại theo dạng đề JLPT. Nghe trước, trả lời câu hỏi, rồi mở lời thoại và bản dịch để kiểm tra."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
