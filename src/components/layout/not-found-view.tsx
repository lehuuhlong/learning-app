import Link from "next/link";

import { Button } from "@/components/ui/button";

/** The 404 body: what happened and where to go next. */
export function NotFoundView() {
  return (
    <div className="mx-auto grid max-w-xl justify-items-center gap-4 px-4 py-20 text-center">
      <p lang="ja" className="jp text-6xl font-bold text-shu" aria-hidden>
        迷子
      </p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Không tìm thấy trang này</h1>
      <p className="text-muted-foreground">
        Đường dẫn có thể đã sai, hoặc nội dung đã được đổi tên hay gỡ xuống. Bạn thử tìm lại từ các mục dưới đây nhé.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href="/">Về trang chủ</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/vocab">Từ vựng</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/kanji">Kanji</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/grammar">Ngữ pháp</Link>
        </Button>
      </div>
    </div>
  );
}
