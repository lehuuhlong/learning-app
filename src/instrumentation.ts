import type { Instrumentation } from "next";

import { sentryDsn, sentryOptions } from "@/lib/observability/sentry";

/** Server and edge error monitoring. Without a DSN the Sentry SDK is never loaded. */
export async function register(): Promise<void> {
  if (!sentryDsn) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.init(sentryOptions);
}

/** Errors in Server Components, Route Handlers, Server Actions and the proxy. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (!sentryDsn) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(error, request, context);
};
