import Image from "next/image";
import Link from "next/link";
import { cadenceLabel } from "@/lib/cadence";
import OfficialBadge from "@/components/OfficialBadge";
import ShowRail, { episodeCards, showCards } from "@/components/ShowRail";
import ShowSpecForm from "@/components/ShowSpecForm";
import SignOutButton from "@/components/SignOutButton";
import UsageMeter from "@/components/UsageMeter";
import GenreBar from "@/components/GenreBar";
import { auth } from "@/auth";
import ThemeToggle from "@/components/ThemeToggle";
import { sql } from "@/lib/db";
import { getHomeRails } from "@/lib/home-rails";
import { genreBySlug, matchesGenre } from "@/lib/genres";
import { subscriberEmail } from "@/lib/subscriptions";

import "./home-rails.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ genre?: string }>;
}) {
  const session = await auth();
  const owner = (session?.user as { role?: string } | undefined)?.role === "owner";
  const email = subscriberEmail(session);
  const params = (await searchParams) ?? {};
  const genre = genreBySlug(params.genre);
  let rails = {
    your_shows: [],
    official: [],
    fresh_episodes: [],
    everything: [],
  } as Awaited<ReturnType<typeof getHomeRails>>;
  let dbError: string | null = null;
  try {
    rails = await getHomeRails(sql, email);
  } catch (err) {
    dbError = err instanceof Error ? err.message : String(err);
  }

  const featured = rails.everything[0];
  const filteredShows = genre
    ? rails.everything.filter((show) => matchesGenre(show.title, show.description, genre))
    : [];
  const filteredEpisodes = genre
    ? rails.fresh_episodes.filter((ep) =>
        matchesGenre(ep.show_title, ep.title, genre),
      )
    : [];

  const today = new Date();
  const editionDay = today.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
  const dateline = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <header className="genre-header">
        <Link href="/" className="genre-brand" aria-label="NEON Podcasts home">
          <span className="brand">NEON</span>
        </Link>
        <GenreBar active={genre ? genre.slug : null} />
        <div className="genre-utils">
          <ThemeToggle />
          {session ? (
            <SignOutButton />
          ) : (
            <Link href="/login" className="btn secondary">Sign in</Link>
          )}
        </div>
      </header>

      <main>
        {/* The Blue Pages: cream for about the first screen — masthead and
            the lead story — then navy for the rest of the feed. */}
        <div className="cream-zone">
          <div className="container home-container">
            <UsageMeter />
            {dbError ? (
              <div className="panel">
                <h2>Database not reachable</h2>
                <p className="muted">Set <code>DATABASE_URL</code> and run the migration (<code>npm run db:migrate</code>).</p>
                <p className="error">{dbError}</p>
              </div>
            ) : null}

            <div className="masthead">
              <p className="masthead-dateline">
                <span>{editionDay} Edition</span>
                <span>{dateline}</span>
                <span>Price: Free</span>
              </p>
              <h1 className="masthead-name">NEON</h1>
              <p className="masthead-motto">All the shows that are fit to hear.</p>
            </div>

            {featured ? (
              <section className="featured-show" aria-labelledby="featured-heading">
                <p className="lead-kicker">The Lead</p>
                <h2 id="featured-heading" className="lead-headline">
                  <OfficialBadge size={30} label={featured.is_official ? "NEON official" : "Featured podcast"} />
                  {featured.title}
                </h2>
                <div className="lead-row">
                  <Image className="featured-art" src={featured.image_url} alt={`${featured.title} cover art`} width={360} height={360} unoptimized priority />
                  <div className="featured-copy">
                    {featured.description ? (
                      <p className="lead-body">{featured.description}</p>
                    ) : null}
                    <p className="muted">{cadenceLabel(featured.cadence, featured.air_days)} · ~{featured.target_minutes} min · {featured.episode_count} episode{featured.episode_count === 1 ? "" : "s"}</p>
                    <Link href={`/shows/${featured.id}`} className="btn primary">Open show</Link>
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        </div>

        <div className="page-two-break">Page Two — The Feed</div>

        <div className="navy-zone">
          <div className="container home-container">
            {genre ? (
              <>
                <ShowRail
                  id={`genre-${genre.slug}`}
                  title={genre.label}
                  href="/browse"
                  cards={showCards(filteredShows)}
                  empty={`No shows in ${genre.label} yet.`}
                  variant="flat"
                />
                <ShowRail
                  id={`genre-${genre.slug}-episodes`}
                  title={`${genre.label} episodes`}
                  href="/browse"
                  cards={episodeCards(filteredEpisodes)}
                  empty={`No episodes in ${genre.label} yet.`}
                  variant="flat"
                />
              </>
            ) : (
              <>
                <ShowRail
                  id="your-shows"
                  title="Your shows"
                  href="/subscriptions"
                  cards={showCards(rails.your_shows)}
                  empty={email ? "Follow a show and it will show up here." : "Sign in to see the shows you follow."}
                  variant="tile"
                />
                <ShowRail
                  id="official"
                  title="NEON Official"
                  href="/browse"
                  cards={showCards(rails.official)}
                  empty="No official shows have published episodes yet."
                  variant="tile"
                />
                <ShowRail
                  id="fresh"
                  title="Fresh episodes"
                  href="/browse"
                  cards={episodeCards(rails.fresh_episodes)}
                  empty="No episodes published yet."
                  variant="flat"
                />
                <ShowRail
                  id="everything"
                  title="Browse everything"
                  href="/browse"
                  cards={showCards(rails.everything)}
                  empty="No shows yet. Create your first show to get started."
                  variant="flat"
                />
              </>
            )}

            {owner ? (
              <section className="panel home-owner-tools">
                <h2>Start a new show</h2>
                <p className="muted">A few questions, one at a time, with "Skip" on everything but the name.</p>
                <p><Link href="/shows/new" className="btn primary">Start the wizard</Link></p>
                <details style={{ marginTop: 12 }}>
                  <summary className="muted">Rather fill it all in at once? Use the long form.</summary>
                  <ShowSpecForm />
                </details>
              </section>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}
