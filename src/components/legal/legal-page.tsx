import type { ReactNode } from "react";

import { Container } from "@/components/content/page-header";

/** Long-form text pages (sources, privacy, terms) with readable typography. */
export function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <Container className="max-w-3xl">
      <article className="grid gap-6 [overflow-wrap:anywhere]">
        <header className="grid gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="text-sm text-muted-foreground">Cập nhật lần cuối: {updated}</p>
          {intro && <div className="text-lg text-muted-foreground">{intro}</div>}
        </header>
        <div className="grid gap-4 leading-relaxed [&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-2 [&_h3]:font-semibold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </div>
      </article>
    </Container>
  );
}
