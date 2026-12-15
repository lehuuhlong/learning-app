"use client";

import { useEffect } from "react";

import { errorDigest } from "@/components/layout/error-view";
import { t } from "@/i18n";
import { reportClientError } from "@/lib/observability/client";
import { site } from "@/lib/site";

/**
 * Errors in the root layout itself. This replaces the whole document, without global styles or
 * theme, so it carries its own minimal styling and follows the system colour scheme.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);
  const digest = errorDigest(error);

  return (
    <html lang="vi" style={{ colorScheme: "light dark" }}>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "1rem",
        }}
      >
        <title>{`${t.errors.errorTitle} · ${site.name}`}</title>
        <main role="alert" style={{ maxWidth: "32rem", display: "grid", gap: "1rem" }}>
          <h1 style={{ fontSize: "1.5rem", margin: 0 }}>{t.errors.errorTitle}</h1>
          <p style={{ margin: 0 }}>{t.errors.errorBody}</p>
          {digest ? (
            <p style={{ margin: 0, fontSize: "0.75rem", opacity: 0.7 }}>
              {t.errors.errorCode}: <code>{digest}</code>
            </p>
          ) : null}
          <p style={{ margin: 0, display: "flex", gap: "0.75rem", justifyContent: "center" }}>
            <button type="button" onClick={retry} style={{ padding: "0.5rem 1rem", font: "inherit", cursor: "pointer" }}>
              {t.errors.retry}
            </button>
            {/* A plain link on purpose: the router may be what broke. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ padding: "0.5rem 1rem", color: "inherit" }}>
              {t.errors.goHome}
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
