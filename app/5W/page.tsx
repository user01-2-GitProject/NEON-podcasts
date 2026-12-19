import Link from "next/link";
import type { Metadata } from "next";
import { sql } from "@/lib/db";
import type { Show, Episode } from "@/lib/types";
import { artworkPath } from "@/lib/cover";
import AtlasOverlay from "./AtlasOverlay";
import "./5w.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "5W Global News — NEON",
  description:
    "World news answering who, what, when, where, why and how — with a 3D zoomable globe heat map and AI-voiced podcast editions.",
  openGraph: {
    title: "5W Global News — NEON",
    description: "World news answering who, what, when, where, why and how.",
    images: [{ url: "/brand/5w-cover-global.jpg", alt: "5W Global News" }],
  },
};

function publicAudioUrl(audioUrl: string | null, token: string): string | null {
  if (!audioUrl) return null;
  try {
    const url = new URL(audioUrl, "http://listen.local");
    if (!/^\/api\/episodes\/[^/]+\/audio$/.test(url.pathname)) return audioUrl;
    url.searchParams.set("feed", token);
    return `${url.pathname}${url.search}`;
  } catch {
    return audioUrl;
  }
}

function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDuration(seconds: number | null): string | null {
  if (seconds == null || seconds < 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export default async function FiveWPage() {
  const shows = (await sql`
    select id, title, description, cadence, air_days, rss_token, is_official,
           image_url, apple_podcasts_url, spotify_url
    from shows
    where title like '%5W%' and is_active
    order by title
  `) as Show[];

  const globalEdition = shows.find((s) => s.title.includes("Global"));
  const primaryShow = globalEdition || shows[0];

  let latestEpisode: Episode | null = null;
  let latestToken = "";
  const allEpisodes: (Episode & { _show_title: string; _token: string })[] = [];

  for (const show of shows) {
    const eps = (await sql`
      select * from episodes
      where show_id = ${show.id} and status = 'published'
      order by published_at desc nulls last, created_at desc
      limit 10
    `) as Episode[];

    for (const ep of eps) {
      allEpisodes.push({ ...ep, _show_title: show.title, _token: show.rss_token || "" });
    }

    if (!latestEpisode && eps.length > 0) {
      latestEpisode = eps[0];
      latestToken = show.rss_token || "";
    }
  }

  allEpisodes.sort((a, b) => {
    const da = a.published_at || a.created_at;
    const db = b.published_at || b.created_at;
    return new Date(db).getTime() - new Date(da).getTime();
  });

  const latestAudioSrc = latestEpisode
    ? publicAudioUrl(latestEpisode.audio_url, latestToken)
    : null;

  const coverSrc = primaryShow ? artworkPath(primaryShow) : "/brand/5w-cover-global.jpg";

  const headline = latestEpisode?.title || "5W Global News";
  const fiveWs = parseFiveWs(latestEpisode);

  return (
    <div className="fivew-page">
      {/* Top bar */}
      <header className="fivew-topbar">
        <Link href="/" aria-label="NEON home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/neon-logo-orbit-still.png" alt="NEON" height={32} />
        </Link>
        <Link href="/blog/one-shot-atlas">How we built the Atlas →</Link>
      </header>

      {/* Main content */}
      <div style={{ flex: 1, paddingBottom: 32 }}>

        {/* The single-card widget */}
        <div style={{ maxWidth: 720, width: "100%", margin: "0 auto", padding: "24px 16px" }}>
          <div className="fivew-card">
            {/* Top half: globe icon (left) + headline & 5Ws (right) */}
            <div className="fivew-card-top">
              <div className="fivew-globe-col">
                <AtlasOverlay>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverSrc} alt="5W Globe — tap to open the atlas" />
                </AtlasOverlay>
              </div>

              <div className="fivew-headline-col">
                <h1 className="fivew-headline">{headline}</h1>
                <ul className="fivew-answers">
                  <li><span className="fivew-label">w:</span> {fiveWs.who}</li>
                  <li><span className="fivew-label">w:</span> {fiveWs.what}</li>
                  <li><span className="fivew-label">w:</span> {fiveWs.when}</li>
                  <li><span className="fivew-label">w:</span> {fiveWs.where}</li>
                  <li><span className="fivew-label">w:</span> {fiveWs.why}</li>
                  <li><span className="fivew-label">h:</span> {fiveWs.how}</li>
                </ul>
              </div>
            </div>

            {/* Bottom: full-width player bar */}
            {latestEpisode && latestAudioSrc ? (
              <div className="fivew-player-bar">
                <audio
                  controls
                  preload="none"
                  src={`${latestAudioSrc}${latestAudioSrc.includes("?") ? "&" : "?"}src=web`}
                  style={{ width: "100%" }}
                />
              </div>
            ) : (
              <div className="fivew-player-empty">
                First broadcast coming soon — tap the globe to explore today's stories.
              </div>
            )}
          </div>
        </div>

        {/* Edition cards */}
        {shows.length > 1 ? (
          <section className="fivew-editions">
            <h2>Editions</h2>
            {shows.map((show) => {
              const showEps = allEpisodes.filter((e) => e.show_id === show.id).slice(0, 3);
              return (
                <div key={show.id} className="fivew-edition-card">
                  <h3>{show.title}</h3>
                  <p className="muted">{show.description || "5W News"}</p>
                  <p className="muted" style={{ fontSize: 12 }}>
                    {show.title.includes("USA")
                      ? "Monday – Friday"
                      : show.title.includes("Global")
                        ? "Weekends"
                        : show.cadence === "weekdays"
                          ? "Weekday mornings"
                          : show.cadence === "daily"
                            ? "Every morning"
                            : show.cadence || ""}
                  </p>

                  {(show.apple_podcasts_url || show.spotify_url) ? (
                    <div className="fivew-subscribe">
                      {show.apple_podcasts_url ? (
                        <a href={show.apple_podcasts_url} target="_blank" rel="noopener noreferrer">
                          🎧 Apple Podcasts
                        </a>
                      ) : null}
                      {show.spotify_url ? (
                        <a href={show.spotify_url} target="_blank" rel="noopener noreferrer">
                          🎵 Spotify
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  {showEps.length > 0 ? (
                    showEps.map((ep) => {
                      const src = publicAudioUrl(ep.audio_url, show.rss_token || "");
                      const dur = formatDuration(ep.duration_seconds);
                      return (
                        <div key={ep.id} style={{ marginTop: 14 }}>
                          <strong style={{ color: "#183341", fontSize: 14 }}>{ep.title}</strong>
                          <p className="muted" style={{ margin: "2px 0 6px" }}>
                            {formatDate(ep.published_at || ep.created_at)}
                            {dur ? ` · ${dur}` : ""}
                          </p>
                          {src ? (
                            <audio
                              controls
                              preload="none"
                              src={`${src}${src.includes("?") ? "&" : "?"}src=web`}
                              style={{ width: "100%" }}
                            />
                          ) : null}
                        </div>
                      );
                    })
                  ) : (
                    <p className="muted" style={{ marginTop: 10, fontStyle: "italic" }}>
                      No published episodes yet.
                    </p>
                  )}

                  {show.rss_token ? (
                    <p style={{ marginTop: 10 }}>
                      <Link
                        href={`/listen/${show.rss_token}`}
                        style={{ color: "#3D5A7E", fontSize: 13 }}
                      >
                        View all episodes →
                      </Link>
                    </p>
                  ) : null}
                </div>
              );
            })}
          </section>
        ) : null}

        {/* Blog link */}
        <div className="fivew-blog">
          <Link href="/blog/one-shot-atlas" className="fivew-blog-link">
            <strong>How we one-shot the 5W Atlas</strong>
            Built for the MongoDB Build Lab contest — a 3D globe heat map of world news,
            generated in a single prompt.
          </Link>
        </div>
      </div>
    </div>
  );
}

type FiveWs = { who: string; what: string; when: string; where: string; why: string; how: string };

function parseFiveWs(episode: Episode | null): FiveWs {
  const fallback: FiveWs = {
    who: "World leaders, lawmakers, and the people they affect",
    what: "Today's top stories, rated by severity",
    when: new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    where: "Every continent, mapped on a 3D globe",
    why: "Because the full story needs all five answers",
    how: "AI-voiced briefings — USA weekdays, Global weekends",
  };

  if (!episode?.show_notes) return fallback;

  const notes = episode.show_notes;
  const extract = (label: string): string | null => {
    const re = new RegExp(`(?:^|\\n)\\s*${label}\\s*[:：]\\s*(.+?)(?:\\n|$)`, "i");
    const m = notes.match(re);
    return m ? m[1].trim() : null;
  };

  return {
    who: extract("who") || fallback.who,
    what: extract("what") || fallback.what,
    when: extract("when") || fallback.when,
    where: extract("where") || fallback.where,
    why: extract("why") || fallback.why,
    how: extract("how") || fallback.how,
  };
}
