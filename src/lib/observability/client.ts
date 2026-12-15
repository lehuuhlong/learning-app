import { sentryDsn, sentryOptions } from "./sentry";

type SentryModule = typeof import("@sentry/nextjs");

let loading: Promise<SentryModule> | undefined;

/**
 * Starts the browser SDK once. It is fetched as a separate chunk and only when a DSN is configured,
 * so a site without Sentry ships none of it.
 */
export function startClientSentry(): Promise<SentryModule> | undefined {
  if (!sentryDsn) return undefined;
  loading ??= import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({
      ...sentryOptions,
      // Session tracking pings Sentry on every page load and asks it to record the visitor's IP
      // address. Error reports are all we want.
      integrations: (defaults) => defaults.filter((integration) => integration.name !== "BrowserSession"),
    });
    return Sentry;
  });
  return loading;
}

/** Sends an error caught by an error boundary (React does not rethrow those to window.onerror). */
export function reportClientError(error: unknown): void {
  startClientSentry()
    ?.then((Sentry) => Sentry.captureException(error))
    .catch(() => {
      // Blocked by an ad blocker or offline: nothing to do.
    });
}
