import Link from "next/link";

import { site } from "@/lib/site";

const LINKS = [
  { href: "/sources", label: "Nguồn dữ liệu & giấy phép" },
  { href: "/privacy", label: "Quyền riêng tư" },
  { href: "/terms", label: "Điều khoản" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t pb-24 lg:pb-0">
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 md:flex md:items-start md:justify-between">
        <div className="grid gap-1">
          <p className="font-medium text-foreground">{site.name}</p>
          <p>{site.tagline}. Miễn phí cho mọi người.</p>
          <p className="text-xs">
            Từ điển dựa trên JMdict và KANJIDIC2 của EDRDG (CC BY-SA 4.0), nét chữ từ KanjiVG (CC BY-SA
            3.0), cấp độ kanji và từ vựng theo danh sách JLPT của Jonathan Waller (CC BY).
          </p>
        </div>
        <nav aria-label="Liên kết cuối trang">
          <ul className="-my-1 flex flex-wrap gap-x-4">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-8 items-center hover:text-foreground hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
