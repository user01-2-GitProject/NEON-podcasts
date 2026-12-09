import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = "https://needlesslyengineeredonlinenetwork.com";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/browse", "/shows/", "/listen/", "/privacy", "/terms"],
      disallow: [
        "/api/",
        "/login",
        "/settings",
        "/profile",
        "/subscriptions",
        "/live",
        "/art",
        "/episodes/",
        "/shows/*/edit",
        "/shows/new",
        "/mobile-connect",
        "/feed/", // RSS feeds are for podcast clients, not search crawlers
      ],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}