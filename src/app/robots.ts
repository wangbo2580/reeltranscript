import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Workspace and payment-return pages carry explicit noindex metadata.
      // Let crawlers read that directive; blocking them here can leave a URL-only
      // result because the crawler never sees the noindex tag.
      disallow: ["/api/", "/files/"],
    },
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
