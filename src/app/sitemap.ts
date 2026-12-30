import type { MetadataRoute } from "next";
import { TOOLS } from "@/lib/tools-registry";
import { SITE_URL } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    ...TOOLS.map((tool) => ({
      url: `${SITE_URL}/${tool.slug}`,
      lastModified: now,
      changeFrequency: (tool.popular ? "daily" : "weekly") as "daily" | "weekly",
      priority: tool.popular ? 0.95 : 0.85,
    })),
  ];
}
