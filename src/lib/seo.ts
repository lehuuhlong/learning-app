import type { Metadata } from "next";

import { site } from "@/lib/site";

/**
 * Open Graph for a page that sets its own title. A page's `openGraph` replaces the layout's
 * whole object, image and site name included, so repeat them here (the image is the site-wide
 * one from app/opengraph-image.tsx).
 */
export function pageOpenGraph(title: string, description: string, path: string): NonNullable<Metadata["openGraph"]> {
  return {
    type: "article",
    siteName: site.name,
    locale: site.locale,
    url: path,
    title,
    description,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name}: ${site.tagline}` }],
  };
}
