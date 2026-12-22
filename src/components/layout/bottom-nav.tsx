"use client";

import { CalendarCheck, Gamepad2, Languages, Menu, Repeat, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

import { LEARN_NAV, isActive } from "./nav-items";

const TABS = [
  { href: "/today", label: t.nav.today, icon: CalendarCheck },
  { href: "/games", label: t.nav.games, icon: Gamepad2 },
  { href: "/review", label: t.nav.review, icon: Repeat },
  { href: "/vocab", label: t.nav.vocab, icon: Languages },
] as const;

/** Sections that live in the "Thêm" sheet: that tab is current while one of them is open. */
const MORE = LEARN_NAV.filter((item) => !TABS.some((tab) => tab.href === item.href));

const tabClass =
  "group flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";

/** Icon in a pill that fills when the tab is current, so the state never rests on colour alone. */
function TabIcon({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) {
  return (
    <span
      className={cn(
        "grid h-7 w-12 place-items-center rounded-full transition-colors group-active:bg-muted",
        active && "bg-secondary text-primary group-active:bg-secondary",
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

function Tabs({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const moreActive = pathname ? MORE.some((item) => isActive(pathname, item.href)) : false;
  return (
    <ul className="grid grid-cols-5 gap-1 px-1">
      {TABS.map(({ href, label, icon }) => {
        const active = pathname ? isActive(pathname, href) : false;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(tabClass, active && "font-semibold text-primary")}
            >
              <TabIcon icon={icon} active={active} />
              {label}
            </Link>
          </li>
        );
      })}
      <li>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={cn(tabClass, moreActive && "font-semibold text-primary")}>
            <TabIcon icon={Menu} active={moreActive} />
            {t.nav.more}
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-3xl pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SheetHeader>
              <SheetTitle>{t.nav.learn}</SheetTitle>
            </SheetHeader>
            <ul className="grid grid-cols-3 gap-2 px-4">
              {LEARN_NAV.map(({ href, label, icon: Icon }) => {
                const active = pathname ? isActive(pathname, href) : false;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border bg-card p-3 text-sm font-medium outline-none transition-colors active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                        active && "border-primary/40 bg-secondary text-secondary-foreground",
                      )}
                    >
                      <Icon className="size-5 text-primary" aria-hidden />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </SheetContent>
        </Sheet>
      </li>
    </ul>
  );
}

/** Pages that need the whole screen and no way out by a stray tap: a timed mock test. */
function isFocusPage(pathname: string) {
  return /^\/mock-test\/[^/]+\/take$/.test(pathname);
}

function Bar({ pathname }: { pathname: string | null }) {
  if (pathname && isFocusPage(pathname)) return null;
  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
    >
      <Tabs pathname={pathname} />
    </nav>
  );
}

function ActiveBar() {
  return <Bar pathname={usePathname()} />;
}

/** Mobile tab bar, fixed to the bottom of the viewport. */
export function BottomNav() {
  return (
    <Suspense fallback={<Bar pathname={null} />}>
      <ActiveBar />
    </Suspense>
  );
}
