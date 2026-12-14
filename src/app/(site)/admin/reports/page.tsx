import { Check, RotateCcw, X } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { AdminFrame } from "@/components/admin/admin-frame";
import { PageHeader } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { setReportStatus } from "@/lib/admin/actions";
import { ADMIN_TYPES, REPORT_TYPE_TO_ADMIN, adminPath } from "@/lib/admin/content-types";
import { ADMIN_PAGE_SIZE, getReports, type ReportStatus } from "@/lib/dal/admin";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Báo lỗi nội dung", robots: { index: false } };

const TABS: { status: ReportStatus; label: string }[] = [
  { status: "open", label: "Chưa xử lý" },
  { status: "resolved", label: "Đã sửa" },
  { status: "dismissed", label: "Bỏ qua" },
];
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

function href(status: ReportStatus, page = 1): Route {
  const params = new URLSearchParams();
  if (status !== "open") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const q = params.toString();
  return `/admin/reports${q ? `?${q}` : ""}` as Route;
}

function StatusButton({ id, status, label, icon }: { id: number; status: ReportStatus; label: string; icon: React.ReactNode }) {
  return (
    <form action={setReportStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <Button type="submit" size="sm" variant={status === "resolved" ? "default" : "outline"}>
        {icon} {label}
      </Button>
    </form>
  );
}

async function ReportList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const status = TABS.find((t) => t.status === sp.status)?.status ?? "open";
  const page = Math.max(1, Math.floor(Number(sp.page) || 1));
  const { reports, total } = await getReports(status, page);
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));

  return (
    <>
      <PageHeader title="Báo lỗi nội dung" description="Người học báo lỗi từ trang từ vựng, kanji, ngữ pháp và bài đọc, bài nghe." />
      <nav aria-label="Lọc theo trạng thái">
        <ul className="flex gap-2">
          {TABS.map((t) => (
            <li key={t.status}>
              <Link
                href={href(t.status)}
                aria-current={t.status === status ? "page" : undefined}
                className={cn(
                  "inline-flex rounded-full border px-3 py-1 text-sm",
                  t.status === status ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {reports.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Không có báo lỗi nào.</p>
      ) : (
        <ul className="grid gap-3">
          {reports.map((r) => {
            const type = REPORT_TYPE_TO_ADMIN[r.item_type];
            return (
              <li key={r.id} className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-[1fr_auto] sm:items-start">
                <div className="grid gap-1">
                  <p className="text-sm">
                    {type ? (
                      <Link href={adminPath(type, r.item_key) as Route} className="font-medium text-primary underline-offset-4 hover:underline">
                        {ADMIN_TYPES[type].label}: {r.item_key}
                      </Link>
                    ) : (
                      <span className="font-medium">{r.item_key}</span>
                    )}
                  </p>
                  <p className="whitespace-pre-line">{r.message}</p>
                  <p className="text-xs text-muted-foreground">
                    Gửi lúc {dateFormat.format(new Date(r.created_at))}
                    {r.resolved_at && ` · Xử lý lúc ${dateFormat.format(new Date(r.resolved_at))}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.status === "open" ? (
                    <>
                      <StatusButton id={r.id} status="resolved" label="Đã sửa" icon={<Check aria-hidden />} />
                      <StatusButton id={r.id} status="dismissed" label="Bỏ qua" icon={<X aria-hidden />} />
                    </>
                  ) : (
                    <StatusButton id={r.id} status="open" label="Mở lại" icon={<RotateCcw aria-hidden />} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href(status, page - 1)}>← Trang trước</Link> : <span />}
          <span className="text-muted-foreground">
            Trang {page}/{pages}
          </span>
          {page < pages ? <Link href={href(status, page + 1)}>Trang sau →</Link> : <span />}
        </nav>
      )}
    </>
  );
}

export default function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <AdminFrame>
      <ReportList searchParams={searchParams} />
    </AdminFrame>
  );
}
