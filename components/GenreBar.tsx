import Link from "next/link";
import { GENRES } from "@/lib/genres";

// Horizontal-scrolling strip of small genre pills. Each genre has its own
// color; LIVE is bold with a red dot and links to /live instead of filtering.
// "All" clears the filter. Used as the app's header.
export default function GenreBar({ active }: { active: string | null }) {
  return (
    <nav className="genre-bar" aria-label="Genres">
      <Link
        href="/"
        className={`genre-pill${active === null ? " genre-pill-active" : ""}`}
        aria-current={active === null ? "true" : undefined}
      >
        ALL
      </Link>
      {GENRES.map((genre) => {
        if (genre.live) {
          return (
            <Link
              key={genre.slug}
              href="/live"
              className="genre-pill genre-pill-live"
              style={{ backgroundColor: genre.bg, color: genre.fg }}
            >
              <span className="genre-live-dot" aria-hidden="true" style={{ backgroundColor: genre.fg }} />
              {genre.label}
            </Link>
          );
        }
        const isActive = active === genre.slug;
        return (
          <Link
            key={genre.slug}
            href={`/?genre=${genre.slug}`}
            className={`genre-pill${isActive ? " genre-pill-active" : ""}`}
            style={{ backgroundColor: genre.bg, color: genre.fg }}
            aria-current={isActive ? "true" : undefined}
          >
            {genre.label}
          </Link>
        );
      })}
    </nav>
  );
}
