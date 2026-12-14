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

export default nextConfig;
