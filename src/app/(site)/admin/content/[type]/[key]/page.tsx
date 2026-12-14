import { ArrowLeft, ExternalLink, Flag } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminFrame } from "@/components/admin/admin-frame";
import { ContentForm, type FormField } from "@/components/admin/content-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { saveContent } from "@/lib/admin/actions";
import {
  ADMIN_TYPES,
  REPORT_TYPE_TO_ADMIN,
  editableFields,
  fieldValue,
  isAdminType,
  publicPath,
  type ContentStatus,
} from "@/lib/admin/content-types";
import { checkEditedRow } from "@/lib/admin/qa";
import { getContentItem, getReportsFor } from "@/lib/dal/admin";
import { stripFurigana } from "@/lib/japanese/furigana";

export const metadata: Metadata = { title: "Sửa nội dung", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

function decode(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function formatAt(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : dateFormat.format(d);
}

function History({ row }: { row: Record<string, unknown> }) {
  const meta = (row.ai_meta && typeof row.ai_meta === "object" ? row.ai_meta : {}) as Record<string, unknown>;
  const edited = (meta.edited && typeof meta.edited === "object" ? meta.edited : null) as Record<string, unknown> | null;
  const items: [string, string][] = [];
  if (typeof row.source === "string") items.push(["Nguồn", `${row.source}${typeof row.license === "string" ? ` (${row.license})` : ""}`]);
  if (meta.author === "ai") items.push(["Người soạn", typeof meta.model === "string" ? `AI (${meta.model})` : "AI"]);
  const generated = formatAt(meta.generated_at);
  if (generated) items.push(["AI soạn lúc", generated]);
  const qa = (meta.qa && typeof meta.qa === "object" ? meta.qa : null) as Record<string, unknown> | null;
  const checked = formatAt(qa?.at);
  if (checked) items.push(["Kiểm tra tự động lúc", checked]);
  const editedAt = formatAt(edited?.at);
  if (editedAt) items.push(["Sửa tay lần cuối", editedAt]);
  const updated = formatAt(row.updated_at);
  if (updated) items.push(["Cập nhật", updated]);
  if (items.length === 0) return null;
  return (
    <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Reports({ itemType, itemKey }: { itemType: string | undefined; itemKey: string }) {
  if (!itemType) return null;
  const reports = await getReportsFor(itemType, itemKey);
  const open = reports.filter((r) => r.status === "open");
  if (open.length === 0) return null;
  return (
    <section aria-labelledby="item-reports" className="grid gap-2 rounded-2xl border border-warning/40 bg-warning/5 p-4">
      <h2 id="item-reports" className="flex items-center gap-2 text-sm font-semibold">
        <Flag className="size-4" aria-hidden /> {open.length} báo lỗi chưa xử lý
      </h2>
      <ul className="grid gap-2 text-sm">
        {open.map((r) => (
          <li key={r.id}>
            <p>{r.message}</p>
            <p className="text-xs text-muted-foreground">{dateFormat.format(new Date(r.created_at))}</p>
          </li>
        ))}
      </ul>
      <Link href="/admin/reports" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
        Đánh dấu đã xử lý ở trang Báo lỗi
      </Link>
    </section>
  );
}

async function Editor({ params }: { params: Promise<{ type: string; key: string }> }) {
  const raw = await params;
  if (!isAdminType(raw.type)) notFound();
  const type = raw.type;
  const key = decode(raw.key);
  const row = await getContentItem(type, key);
  if (!row) notFound();
  const cfg = ADMIN_TYPES[type];

  const fields: FormField[] = editableFields(type, row).map((f) => ({
    name: f.name,
    label: f.label,
    kind: f.kind,
    help: f.help,
    value: fieldValue(f.kind, row[f.name]),
  }));
  const publicHref = row.status === "published" ? publicPath(type, row) : null;
  const reportType = Object.entries(REPORT_TYPE_TO_ADMIN).find(([, t]) => t === type)?.[0];
  const title = stripFurigana(String(row[cfg.titleColumn] ?? key));

  return (
    <>
      <div className="grid gap-3">
        <Link
          href={`/admin/content/${type}` as Route}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> {cfg.label}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-2">
            <h1 className="line-clamp-3 text-2xl font-bold tracking-tight" lang="ja">
              {title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <StatusBadge status={row.status as ContentStatus} />
              {typeof row.jlpt_level === "string" && <span>{row.jlpt_level}</span>}
              <span className="font-mono text-xs break-all">{key}</span>
            </div>
          </div>
          {publicHref && (
            <Link
              href={publicHref as Route}
              target="_blank"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Xem trang công khai <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only">(mở thẻ mới)</span>
            </Link>
          )}
        </div>
        <History row={row} />
      </div>

      <Reports itemType={reportType} itemKey={key} />

      {type === "passages" && row.kind !== "listening" && (
        <p className="rounded-xl border bg-muted/30 p-3 text-sm text-muted-foreground">
          Nội dung bài đọc được tách từ tự động để tra nghĩa khi chạm. Muốn sửa câu chữ, hãy sửa tệp trong thư mục
          content/ rồi chạy lại lệnh nạp nội dung với --force.
        </p>
      )}
      {type === "mock-tests" && (
        <p className="rounded-xl border bg-muted/30 p-3 text-sm text-muted-foreground">
          Câu hỏi của đề nằm ở mục Câu hỏi (khóa bắt đầu bằng mock:). Cấu trúc phần thi và thang điểm sửa trong tệp đề ở
          content/mock-tests/.
        </p>
      )}

      <ContentForm
        action={saveContent.bind(null, type, key)}
        fields={fields}
        status={row.status as ContentStatus}
        version={String(row.updated_at)}
        qa={checkEditedRow(type, row)}
      />
    </>
  );
}

export default function AdminEditPage({ params }: PageProps<"/admin/content/[type]/[key]">) {
  return (
    <AdminFrame>
      <Editor params={params} />
    </AdminFrame>
  );
}
