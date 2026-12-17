import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { getCurrentUser, hasRole } from "@/lib/dal/auth";

import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

async function UserArea() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="lg" className="hidden sm:inline-flex">
          <Link href="/login">{t.common.signIn}</Link>
        </Button>
        <Button asChild size="lg" className="h-10 px-4 sm:h-9 sm:px-3">
          <Link href="/register">{t.common.signUp}</Link>
        </Button>
      </div>
    );
  }
  return (
    <UserMenu
      name={user.profile.display_name ?? user.email?.split("@")[0] ?? "Bạn"}
      email={user.email}
      avatarUrl={user.profile.avatar_url}
      canAdmin={hasRole(user, "editor")}
    />
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Logo />
        <NavLinks />
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Suspense fallback={<div className="h-10 w-20 rounded-lg bg-muted sm:h-9" aria-hidden />}>
            <UserArea />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
