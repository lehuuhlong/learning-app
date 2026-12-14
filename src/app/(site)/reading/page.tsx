import type { Metadata } from "next";
import { Suspense } from "react";

import { Container, PageHeader } from "@/components/content/page-header";
import { PassageList } from "@/components/passages/passage-list";
import { parseLevel } from "@/lib/levels";

export const metadata: Metadata = {
  title: "Luyện đọc hiểu JLPT có furigana và dịch tiếng Việt",
  description: "Bài đọc JLPT N5 đến N1 theo đúng dạng đề, có furigana, tra nghĩa từ bằng một chạm, câu hỏi kèm giải thích và bản dịch tiếng Việt.",
};

async function List({ searchParams }: { searchParams: PageProps<"/reading">["searchParams"] }) {
  const sp = await searchParams;
  return <PassageList kind="reading" level={parseLevel(sp.level) ?? "N5"} />;
}

export default function ReadingPage({ searchParams }: PageProps<"/reading">) {
  return (
    <Container className="grid gap-8">
      <PageHeader
        title="Đọc hiểu"
        description="Bài đọc theo dạng đề JLPT. Chạm vào từ để tra nghĩa, làm câu hỏi rồi xem giải thích và bản dịch."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
