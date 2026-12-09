import { MetadataRoute } from "next";
import { sql } from "@/lib/db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://needlesslyengineeredonlinenetwork.com";

  // Static public routes
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${base}/browse`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/privacy`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ];

  // Active shows -> show pages + listen pages
  const shows = (await sql`
    select id, rss_token, updated_at from shows where is_active
  `) as { id: string; rss_token: string; updated_at: string }[];

  const showRoutes: MetadataRoute.Sitemap = shows.flatMap((show) => [
    {
      url: `${base}/shows/${show.id}`,
      lastModified: new Date(show.updated_at),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/listen/${show.rss_token}`,
      lastModified: new Date(show.updated_at),
      changeFrequency: "daily",
      priority: 0.8,
    },
  ]);

  return [...staticRoutes, ...showRoutes];
}