"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

import { GAMES_NAV, LEARN_NAV, TODAY_NAV, isActive, type NavItem } from "./nav-items";

const ITEMS: NavItem[] = [TODAY_NAV, GAMES_NAV, ...LEARN_NAV];

function Links({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-1">
      {ITEMS.map((item) => {
        const active = pathname ? isActive(pathname, item.href) : false;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-md px-2.5 py-2 text-sm whitespace-nowrap font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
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

/** Desktop navigation. The static fallback keeps the links in the prerendered shell. */
export function NavLinks() {
  return (
    <nav aria-label="Điều hướng chính" className="hidden lg:block">
      <Suspense fallback={<Links pathname={null} />}>
        <ActiveLinks />
      </Suspense>
    </nav>
  );
}
