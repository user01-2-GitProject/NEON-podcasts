import { sql } from "@/lib/db";
import type { Show } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };
type FeedEpisode = {
  id: string;
  title: string;
  show_notes: string;
  audio_url: string;
  byte_size: number;
  content_type: string;
  duration_seconds: number | null;
  published_at: string;
};

const xml = (value: string) => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET(req: Request, { params }: Params) {
  const { token } = await params;
  const shows = (await sql`
    select s.*, m.content_type as cover_content_type
    from shows s left join media m on m.id = s.cover_media_id
    where s.rss_token = ${token} limit 1
  `) as (Show & { cover_content_type: string | null })[];
  const show = shows[0];
  if (!show) return new Response("Not found", { status: 404 });
  // Apple Podcasts and Spotify only accept JPEG/PNG artwork, so GIF/WebP covers
  // (shown in the app) fall back to the network cover in the feed.
  const feedCover = show.cover_content_type === "image/png" || show.cover_content_type === "image/jpeg"
    ? `/api/media/${show.cover_media_id}`
    : "/podcast-cover.png";

  const episodes = (await sql`
    select e.id, e.title, e.show_notes, e.audio_url, e.byte_size,
           e.audio_content_type as content_type, e.duration_seconds, e.published_at
    from episodes e
    where e.show_id = ${show.id} and e.status = 'published'
      and e.audio_url is not null and e.byte_size > 0 and e.published_at is not null
    order by e.published_at desc, e.created_at desc
  `) as FeedEpisode[];

  const origin = new URL(req.url).origin;
  const feedUrl = new URL(`/feed/${token}`, origin).href;
  const items = episodes.map((episode) => {
    const audio = new URL(episode.audio_url, origin);
    if (audio.origin === origin && /^\/api\/episodes\/[^/]+\/audio$/.test(audio.pathname)) {
      audio.searchParams.set("feed", token);
    }
    return `<item>
      <title>${xml(episode.title)}</title>
      <description>${xml(episode.show_notes)}</description>
      <pubDate>${new Date(episode.published_at).toUTCString()}</pubDate>
      <guid isPermaLink="false">${xml(episode.id)}</guid>
      <enclosure url="${xml(audio.href)}" length="${episode.byte_size}" type="${xml(episode.content_type || "audio/mpeg")}" />
      ${episode.duration_seconds == null ? "" : `<itunes:duration>${episode.duration_seconds}</itunes:duration>`}
    </item>`;
  }).join("\n");

  const description = show.description || show.title;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(show.title)}</title>
    <link>${xml(feedUrl)}</link>
    <description>${xml(description)}</description>
    <language>en-us</language>
    <itunes:author>${xml(show.title)}</itunes:author>
    <itunes:image href="${xml(new URL(feedCover, origin).href)}" />
    <itunes:category text="Technology" />
    <itunes:explicit>false</itunes:explicit>
    <itunes:summary>${xml(description)}</itunes:summary>
    <atom:link href="${xml(feedUrl)}" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
