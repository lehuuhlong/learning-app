"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { reportClientError } from "@/lib/observability/client";

export function errorDigest(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "digest" in error && error.digest) {
    return String(error.digest);
  }
  return undefined;
}

/** Body of an error boundary: reports the error, then offers to retry or go home. */
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);
  const digest = errorDigest(error);

  return (
    <div role="alert" className="mx-auto grid max-w-xl justify-items-center gap-4 px-4 py-20 text-center">
      <p lang="ja" className="jp text-6xl font-bold text-shu" aria-hidden>
        故障
      </p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.errors.errorTitle}</h1>
      <p className="text-muted-foreground">{t.errors.errorBody}</p>
      {digest ? (
        <p className="text-xs text-muted-foreground">
          {t.errors.errorCode}: <code>{digest}</code>
        </p>
      ) : null}
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={retry}>{t.errors.retry}</Button>
        <Button asChild variant="outline">
          <Link href="/">{t.errors.goHome}</Link>
        </Button>
      </div>
    </div>
  );
}
