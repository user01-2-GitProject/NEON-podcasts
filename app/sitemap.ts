import { MetadataRoute } from "next";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://needlesslyengineeredonlinenetwork.com";

  // Static public routes (always present)
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${base}/browse`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/privacy`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ];

  // Try to fetch active shows; if DB unavailable, return static routes only
  let showRoutes: MetadataRoute.Sitemap = [];
  try {
    const shows = (await sql`
      select id, rss_token, updated_at from shows where is_active
    `) as { id: string; rss_token: string; updated_at: string }[];

    showRoutes = shows.flatMap((show) => [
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
  } catch {
    // DB not available (e.g., build time without DATABASE_URL) — static routes only
  }

  return [...staticRoutes, ...showRoutes];
}