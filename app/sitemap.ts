import type { MetadataRoute } from "next";
import { SELECTED_WORK } from "@/app/lib/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://www.parthspace.in",
      changeFrequency: "monthly",
      priority: 1,
    },
    ...SELECTED_WORK.map((work) => ({
      url: `https://www.parthspace.in/work/${work.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
