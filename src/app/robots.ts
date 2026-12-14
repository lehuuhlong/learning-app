import type { MetadataRoute } from "next";

import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Personal and admin pages: nothing to index, and they redirect anonymous crawlers anyway.
      disallow: ["/admin", "/today", "/review", "/profile", "/settings", "/onboarding", "/mock-test/result", "/api/", "/auth/"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
