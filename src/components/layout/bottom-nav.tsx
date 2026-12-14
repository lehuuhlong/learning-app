"use client";

import { CalendarCheck, Languages, Layers, Menu, Repeat } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

import { LEARN_NAV, isActive } from "./nav-items";

const TABS = [
  { href: "/today", label: t.nav.today, icon: CalendarCheck },
  { href: "/review", label: t.nav.review, icon: Repeat },
  { href: "/vocab", label: t.nav.vocab, icon: Languages },
  { href: "/grammar", label: t.nav.grammar, icon: Layers },
] as const;

function Tabs({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <ul className="grid grid-cols-5">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = pathname ? isActive(pathname, href) : false;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground",
                active && "text-primary",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
      <li>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="flex w-full flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground">
            <Menu className="size-5" aria-hidden />
            {t.nav.more}
          </SheetTrigger>
          <SheetContent side="bottom" className="pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SheetHeader>
              <SheetTitle>{t.nav.learn}</SheetTitle>
            </SheetHeader>
            <ul className="grid grid-cols-3 gap-2 px-4">
              {LEARN_NAV.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className="flex flex-col items-center gap-1 rounded-lg border bg-card p-3 text-sm"
                  >
                    <Icon className="size-5 text-primary" aria-hidden />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </SheetContent>
        </Sheet>
      </li>
    </ul>
  );
}

function ActiveTabs() {
  return <Tabs pathname={usePathname()} />;
}

/** Mobile tab bar, fixed to the bottom of the viewport. */
export function BottomNav() {
  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <Suspense fallback={<Tabs pathname={null} />}>
        <ActiveTabs />
      </Suspense>
    </nav>
  );
}
