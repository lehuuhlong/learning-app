import type { Route } from "next";
import {
  BookOpenText,
  CalendarCheck,
  FileCheck2,
  Gamepad2,
  Headphones,
  Languages,
  Layers,
  PenLine,
  type LucideIcon,
} from "lucide-react";

import { t } from "@/i18n";

export type NavItem = { href: Route; label: string; icon: LucideIcon };

export const LEARN_NAV: NavItem[] = [
  { href: "/vocab", label: t.nav.vocab, icon: Languages },
  { href: "/kanji", label: t.nav.kanji, icon: PenLine },
  { href: "/grammar", label: t.nav.grammar, icon: Layers },
  { href: "/reading", label: t.nav.reading, icon: BookOpenText },
  { href: "/listening", label: t.nav.listening, icon: Headphones },
  { href: "/mock-test", label: t.nav.mockTest, icon: FileCheck2 },
];

export const TODAY_NAV: NavItem = { href: "/today", label: t.nav.today, icon: CalendarCheck };

export const GAMES_NAV: NavItem = { href: "/games", label: t.nav.games, icon: Gamepad2 };

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
