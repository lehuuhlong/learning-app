import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  poweredByHeader: false,
  // `next dev` keeps the docs block in AGENTS.md current; do not let it add upgrade reminders.
  experimental: {
    agentUpgrade: false,
    // Detects lost connectivity, retries blocked navigations and Server Actions (a review answered
    // on a train keeps its grade), and powers the offline banner.
    useOffline: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

// Sentry's build step is always on (the server SDK needs it to load its runtime hooks) but does
// nothing visible without a DSN. With SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT, production
// builds also upload client source maps so stack traces are readable; maps never stay in the
// public output. A failed upload only warns: it must never block a deploy.
export default withSentryConfig(nextConfig, {
  telemetry: false,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: { upload: Boolean(process.env.SENTRY_AUTH_TOKEN), delete: true },
  errorHandler: (error) => {
    console.warn(`Sentry: source map upload failed (${error.message}); deploying without them.`);
  },
});
