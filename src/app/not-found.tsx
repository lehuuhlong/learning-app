import type { Metadata } from "next";

import { Logo } from "@/components/layout/logo";
import { NotFoundView } from "@/components/layout/not-found-view";

export const metadata: Metadata = { title: "Không tìm thấy", robots: { index: false } };

/** URLs that match no route at all. */
export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh content-center justify-items-center">
      <Logo />
      <NotFoundView />
    </main>
  );
}
