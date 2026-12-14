import type { MetadataRoute } from "next";

import { BRAND } from "@/lib/brand";
import { site } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name}: Học tiếng Nhật`,
    short_name: site.name,
    description: site.description,
    lang: "vi",
    dir: "ltr",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND.paper,
    theme_color: BRAND.paper,
    categories: ["education"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "Ôn tập", url: "/review" },
      { name: "Từ vựng", url: "/vocab" },
      { name: "Thi thử", url: "/mock-test" },
    ],
  };
}
