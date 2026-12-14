import { ArrowRight, Flag } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { AdminFrame } from "@/components/admin/admin-frame";
import { PageHeader } from "@/components/content/page-header";
import { ADMIN_TYPE_KEYS, ADMIN_TYPES, REPORT_TYPE_TO_ADMIN, adminPath, type ContentStatus } from "@/lib/admin/content-types";
import {
  countOpenReports,
  getAiUsage,
  getContentCounts,
  getReports,
  PENDING_STATUSES,
  type StatusCounts,
  type StatusFilter,
} from "@/lib/dal/admin";
import { getCurrentUser, hasRole } from "@/lib/dal/auth";

export const metadata: Metadata = { title: "Quản trị", robots: { index: false } };

const number = new Intl.NumberFormat("vi-VN");
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

function sum(counts: StatusCounts, statuses?: ContentStatus[]) {
  return Object.entries(counts).reduce(
    (total, [s, n]) => (statuses && !statuses.includes(s as ContentStatus) ? total : total + (n ?? 0)),
    0,
  );
}

function CountLink({ type, status, value }: { type: string; status?: StatusFilter; value: number }) {
  if (value === 0) return <span className="text-muted-foreground">0</span>;
  const href = `/admin/content/${type}${status ? `?status=${status}` : ""}` as Route;
  return (
    <Link href={href} className="font-medium tabular-nums underline-offset-4 hover:underline">
      {number.format(value)}
    </Link>
  );
}

async function ContentTable() {
  const counts = await getContentCounts();
  return (
    <section aria-labelledby="content-title" className="grid gap-3">
      <h2 id="content-title" className="text-lg font-semibold">
        Nội dung
      </h2>
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">
                Loại
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Tổng
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Đã đăng
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Bị gắn cờ
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Chờ duyệt
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Lưu trữ
              </th>
            </tr>
          </thead>
          <tbody>
            {ADMIN_TYPE_KEYS.map((t) => {
              const c = counts[t] ?? {};
              return (
                <tr key={t} className="border-t">
                  <th scope="row" className="px-4 py-2 text-left font-medium">
                    <Link href={`/admin/content/${t}` as Route} className="underline-offset-4 hover:underline">
                      {ADMIN_TYPES[t].label}
                    </Link>
                  </th>
                  <td className="px-4 py-2 text-right">
                    <CountLink type={t} value={sum(c)} />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <CountLink type={t} status="published" value={c.published ?? 0} />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <CountLink type={t} status="flagged" value={c.flagged ?? 0} />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <CountLink type={t} status="pending" value={sum(c, PENDING_STATUSES)} />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <CountLink type={t} status="archived" value={c.archived ?? 0} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        “Chờ duyệt” gồm nháp, AI vừa soạn và đã duyệt nhưng chưa đăng. Bấm vào số để xem danh sách.
      </p>
    </section>
  );
}

async function Reports() {
  const [open, { reports }] = await Promise.all([countOpenReports(), getReports("open", 1)]);
  return (
    <section aria-labelledby="reports-title" className="grid content-start gap-3 self-start rounded-2xl border p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 id="reports-title" className="flex items-center gap-2 text-lg font-semibold">
          <Flag className="size-5 text-muted-foreground" aria-hidden /> Báo lỗi chưa xử lý
        </h2>
        <span className="text-2xl font-bold tabular-nums">{number.format(open)}</span>
      </div>
      {reports.length === 0 ? (
        <p className="text-sm text-muted-foreground">Không có báo lỗi nào đang chờ.</p>
      ) : (
        <ul className="grid gap-2 text-sm">
          {reports.slice(0, 5).map((r) => {
            const type = REPORT_TYPE_TO_ADMIN[r.item_type];
            return (
              <li key={r.id} className="grid gap-0.5">
                {type ? (
                  <Link href={adminPath(type, r.item_key) as Route} className="font-medium underline-offset-4 hover:underline">
                    {ADMIN_TYPES[type].label}: {r.item_key}
                  </Link>
                ) : (
                  <span className="font-medium">{r.item_key}</span>
                )}
                <span className="line-clamp-2 text-muted-foreground">{r.message}</span>
              </li>
            );
          })}
        </ul>
      )}
      <Link
        href="/admin/reports"
        className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        Xem tất cả báo lỗi <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="grid gap-1 rounded-xl border bg-card p-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-bold tabular-nums">{value}</span>
      {note && <span className="text-xs text-muted-foreground">{note}</span>}
    </div>
  );
}

async function AiUsage() {
  const user = await getCurrentUser();
  if (!hasRole(user, "admin")) return null;
  const days = await getAiUsage(30);
  const today = days.at(-1);
  const total = days.reduce(
    (acc, d) => ({ requests: acc.requests + d.requests, tokens: acc.tokens + d.tokens, cost: acc.cost + d.costUsd }),
    { requests: 0, tokens: 0, cost: 0 },
  );
  const peakUsers = Math.max(0, ...days.map((d) => d.users));
  return (
    <section aria-labelledby="ai-title" className="grid gap-3">
      <h2 id="ai-title" className="text-lg font-semibold">
        Hỏi AI trong 30 ngày
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Lượt hỏi" value={number.format(total.requests)} note={today ? `Ngày gần nhất: ${number.format(today.requests)}` : undefined} />
        <Stat label="Người dùng nhiều nhất trong ngày" value={number.format(peakUsers)} />
        <Stat label="Token" value={number.format(total.tokens)} />
        <Stat label="Chi phí ước tính" value={usd.format(total.cost)} note="Theo bảng giá trong cấu hình" />
      </div>
    </section>
  );
}

export default function AdminPage() {
  return (
    <AdminFrame>
      <PageHeader title="Quản trị nội dung" description="Sửa nội dung, duyệt bài AI soạn và xử lý báo lỗi của người học." />
      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <ContentTable />
        <Reports />
      </div>
      <AiUsage />
    </AdminFrame>
  );
}
