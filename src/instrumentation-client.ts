import { startClientSentry } from "@/lib/observability/client";

// Browser error monitoring; a no-op unless NEXT_PUBLIC_SENTRY_DSN is set. A blocked or offline
// load is ignored: the page must work without it.
startClientSentry()?.catch(() => {});
