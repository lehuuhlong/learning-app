"use client";

import { ErrorView } from "@/components/layout/error-view";

/** Unexpected errors inside a page: keeps the site header and navigation around the message. */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} />;
}
