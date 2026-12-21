import type { MetadataRoute } from "next";

import { getMainSiteUrl } from "@/lib/portals";

/**
 * Хувийн хуудсуудыг энд хаахгүй: робот нээж байж X-Robots-Tag: noindex-ийг
 * (next.config.ts) уншина. Хаавал холбоосоор нь индексэд орж болно.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: getMainSiteUrl("/sitemap.xml"),
  };
}
