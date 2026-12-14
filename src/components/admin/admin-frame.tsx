import { Suspense, type ReactNode } from "react";

import { Container } from "@/components/content/page-header";
import { requireRole } from "@/lib/dal/auth";

import { AdminNav } from "./admin-nav";

async function Guard({ children }: { children: ReactNode }) {
  // Everything admin, the navigation included, renders only after the role check: anyone else gets a 404.
  await requireRole("editor");
  return (
    // grid-cols-1 lets wide children (the scrolling nav, tables) shrink instead of widening the page.
    <div className="grid grid-cols-1 gap-6">
      <AdminNav />
      {children}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-4" aria-busy="true">
      <div className="h-9 w-full animate-pulse rounded-lg bg-muted" />
      <div className="h-8 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="h-64 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}

/** Wraps an admin page: role check, admin navigation, and a neutral loading state. */
export function AdminFrame({ children }: { children: ReactNode }) {
  return (
    <Container>
      <Suspense fallback={<Skeleton />}>
        <Guard>{children}</Guard>
      </Suspense>
    </Container>
  );
}
