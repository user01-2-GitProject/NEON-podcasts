import Link from "next/link";
import { auth } from "@/auth";
import OfficialBadge from "@/components/OfficialBadge";
import { sql } from "@/lib/db";
import { subscriberEmail } from "@/lib/subscriptions";
import ThemeToggle from "@/components/ThemeToggle";
import UserAvatar from "@/components/UserAvatar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type FollowedEpisode = {
  id: string;
  title: string;
  published_at: string | null;
  show_title: string;
  show_is_official: boolean;
  rss_token: string;
};

type MyShow = {
  id: string;
  title: string;
  description: string;
  created_at: string;
};

function formatDate(value: string | null): string {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function SubscriptionsPage() {
  const email = subscriberEmail(await auth());
  let episodes: FollowedEpisode[] = [];
  let shows: MyShow[] = [];
  let dbError: string | null = null;
  try {
    if (email) {
      episodes = (await sql`
        select e.id, e.title, e.published_at, s.title as show_title,
          coalesce(s.is_official, false) as show_is_official, s.rss_token
        from episodes e
        join shows s on s.id = e.show_id
        join subscriptions sub on sub.show_id = s.id
        where sub.subscriber_email = ${email} and e.status = 'published'
        order by e.published_at desc nulls last, e.created_at desc
        limit 100
      `) as FollowedEpisode[];
      shows = (await sql`
        select id, title, description, created_at
        from shows
        where user_id = (select id from users where email = ${email} limit 1)
        order by created_at desc
      `) as MyShow[];
    }
  } catch (err) {
    dbError = err instanceof Error ? err.message : String(err);
  }

  return (
    <>
      <header className="topbar">
        <h1>
          <Link href="/"><span className="brand">NEON</span> Podcasts</Link>
        </h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Link href="/browse" className="btn secondary">Browse</Link>
          <Link href="/subscriptions" className="btn secondary">Following</Link>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <ThemeToggle />
          <Link href="/profile"><UserAvatar size={32} className="site-circle-profile" /></Link>
        </div>
      </header>

      <div className="container">
        <div className="panel">
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <UserAvatar size={48} className="site-circle-profile" />
            <div>
              <h2 style={{ margin: 0 }}>Library</h2>
              {email ? <p className="muted" style={{ margin: 0 }}>{email}</p> : null}
            </div>
          </div>
          <h3>Favorites</h3>
          {dbError ? (
            <p className="error">{dbError}</p>
          ) : episodes.length === 0 ? (
            <>
              <p className="muted">You&apos;re not following any shows yet.</p>
              <Link href="/browse" className="btn">Browse shows</Link>
            </>
          ) : (
            episodes.map((episode) => (
              <div className="list-item" key={episode.id}>
                <div>
                  <Link href={`/listen/${episode.rss_token}`} style={{ fontWeight: 600 }}>
                    {episode.title}
                  </Link>
                  <div className="muted">
                    {episode.show_is_official ? <OfficialBadge size={18} /> : null}
                    {episode.show_title} · {formatDate(episode.published_at)}
                  </div>
                </div>
              </div>
            ))
          )}
          <h3 style={{ marginTop: 28 }}>My Shows</h3>
          {shows.length === 0 ? (
            <>
              <p className="muted">You haven&apos;t created a show yet.</p>
              <Link href="/shows/new" className="btn">Create a show</Link>
            </>
          ) : (
            shows.map((show) => (
              <div className="list-item" key={show.id}>
                <div>
                  <Link href={`/shows/${show.id}`} style={{ fontWeight: 600 }}>{show.title}</Link>
                  <div className="muted">{show.description || "No description."}</div>
                </div>
                <Link href={`/shows/${show.id}/edit`} className="btn secondary">Edit</Link>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
