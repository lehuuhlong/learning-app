import { Pencil } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminFrame } from "@/components/admin/admin-frame";
import { StatusBadge } from "@/components/admin/status-badge";
import { PageHeader } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ADMIN_TYPES, CONTENT_STATUSES, STATUS_LABELS, adminPath, isAdminType, type AdminType } from "@/lib/admin/content-types";
import { ADMIN_PAGE_SIZE, listContent, type StatusFilter } from "@/lib/dal/admin";
import { stripFurigana } from "@/lib/japanese/furigana";
import { LEVELS, parseLevel } from "@/lib/levels";

export const metadata: Metadata = { title: "Quản trị nội dung", robots: { index: false } };

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseStatus(value: string | undefined): StatusFilter | undefined {
  if (value === "pending") return "pending";
  return CONTENT_STATUSES.find((s) => s === value);
}

function pageHref(type: AdminType, sp: { q?: string; status?: string; level?: string }, page: number): Route {
  const params = new URLSearchParams();
  if (sp.q) params.set("q", sp.q);
  if (sp.status) params.set("status", sp.status);
  if (sp.level) params.set("level", sp.level);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/admin/content/${type}${query ? `?${query}` : ""}` as Route;
}

async function ContentList({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { type } = await params;
  if (!isAdminType(type)) notFound();
  const cfg = ADMIN_TYPES[type];
  const sp = await searchParams;
  const q = one(sp.q)?.trim().slice(0, 100) ?? "";
  const status = parseStatus(one(sp.status));
  const level = parseLevel(one(sp.level));
  const page = Math.max(1, Math.floor(Number(one(sp.page)) || 1));
  const { items, total } = await listContent(type, { q, status, level, page });
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const filters = { q, status, level };

  return (
    <>
      <PageHeader title={cfg.label} description={`${total.toLocaleString("vi-VN")} mục`} />

      <form method="get" className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-[1fr_12rem_8rem_auto] sm:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="q">Tìm</Label>
          <Input id="q" name="q" type="search" defaultValue={q} placeholder="Khóa, tiêu đề hoặc nghĩa" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="status">Trạng thái</Label>
          <select id="status" name="status" defaultValue={status ?? ""} className={selectClass}>
            <option value="">Tất cả</option>
            <option value="pending">Chờ duyệt</option>
            {CONTENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="level">Cấp độ</Label>
          <select id="level" name="level" defaultValue={level ?? ""} className={selectClass}>
            <option value="">Tất cả</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="secondary">
          Lọc
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Không có mục nào khớp bộ lọc.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Nội dung
                </th>
                <th scope="col" className="hidden px-4 py-2 font-medium md:table-cell">
                  Khóa
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Cấp
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Trạng thái
                </th>
                <th scope="col" className="hidden px-4 py-2 font-medium lg:table-cell">
                  Cập nhật
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.key} className="border-t align-top">
                  <td className="max-w-md px-4 py-2">
                    <Link
                      href={adminPath(type, item.key) as Route}
                      className="font-medium underline-offset-4 hover:underline"
                      lang="ja"
                    >
                      <span className="line-clamp-2">{stripFurigana(item.title) || item.key}</span>
                    </Link>
                    <span className="line-clamp-1 text-muted-foreground">{stripFurigana(item.subtitle)}</span>
                  </td>
                  <td className="hidden px-4 py-2 font-mono text-xs break-all text-muted-foreground md:table-cell">
                    {item.key}
                  </td>
                  <td className="px-4 py-2">{item.level ?? "—"}</td>
                  <td className="px-4 py-2">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={item.status} />
                      {item.edited && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Pencil className="size-3" aria-hidden /> sửa tay
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="hidden px-4 py-2 whitespace-nowrap text-muted-foreground lg:table-cell">
                    {dateFormat.format(new Date(item.updatedAt))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-between gap-4 text-sm">
          {page > 1 ? (
            <Link href={pageHref(type, filters, page - 1)} className="font-medium text-primary underline-offset-4 hover:underline">
              ← Trang trước
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">
            Trang {page}/{pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(type, filters, page + 1)} className="font-medium text-primary underline-offset-4 hover:underline">
              Trang sau →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}

export default function AdminContentListPage({ params, searchParams }: PageProps<"/admin/content/[type]">) {
  return (
    <AdminFrame>
      <ContentList params={params} searchParams={searchParams} />
    </AdminFrame>
  );
}
