"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { ADMIN_TYPE_KEYS, ADMIN_TYPES } from "@/lib/admin/content-types";
import { cn } from "@/lib/utils";

const ITEMS: { href: string; label: string; exact?: boolean }[] = [
  { href: "/admin", label: "Tổng quan", exact: true },
  ...ADMIN_TYPE_KEYS.map((t) => ({ href: `/admin/content/${t}`, label: ADMIN_TYPES[t].label })),
  { href: "/admin/reports", label: "Báo lỗi" },
];

function Links({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex gap-1 overflow-x-auto pb-1">
      {ITEMS.map((item) => {
        const active =
          pathname !== null && (item.exact ? pathname === item.href : pathname.startsWith(item.href));
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href as Route}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                active && "bg-accent text-foreground",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveLinks() {
  return <Links pathname={usePathname()} />;
}

export function AdminNav() {
  return (
    <nav aria-label="Quản trị" className="border-b">
      <Suspense fallback={<Links pathname={null} />}>
        <ActiveLinks />
      </Suspense>
    </nav>
  );
}
