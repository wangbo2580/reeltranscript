import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { STATIC_ROUTES } from "@/lib/seo-pages";
import { LONGTAIL_PAGES } from "@/lib/longtail-pages";
import { TOOL_ROUTES } from "@/lib/funnel-tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticEntries = STATIC_ROUTES.map((route) => ({
    url: `${SITE.url}${route === "/" ? "" : route}`,
    lastModified: now,
    changeFrequency: (route === "/" ? "weekly" : "monthly") as "weekly" | "monthly",
    priority:
      route === "/"
        ? 1
        : route.startsWith("/tiktok")
          ? 0.85
          : route.startsWith("/instagram") || route.startsWith("/facebook") || route.startsWith("/reel")
            ? 0.75
            : 0.5,
  }));

  const longtailEntries = LONGTAIL_PAGES.map((p) => ({
    url: `${SITE.url}/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const toolEntries = [
    { url: `${SITE.url}/tools`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 },
    ...TOOL_ROUTES.map((route) => ({
      url: `${SITE.url}${route}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];

  return [...staticEntries, ...longtailEntries, ...toolEntries];
}
