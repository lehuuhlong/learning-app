import type { Metadata } from "next";

import { NotFoundView } from "@/components/layout/not-found-view";

export const metadata: Metadata = { title: "Không tìm thấy", robots: { index: false } };

/** Items that do not exist (an unknown word, kanji, lesson…), inside the site chrome. */
export default function NotFound() {
  return <NotFoundView />;
}
