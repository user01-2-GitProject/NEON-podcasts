// What the home screen shows, in the mockup's order. Pure helpers only (no
// React Native imports) so they can be tested offline.
import type { ThemeName } from "./theme";

export const GENRES = [
  { id: "news", label: "News" },
  { id: "sports", label: "Sports" },
  { id: "live", label: "LIVE" },
  { id: "comedy", label: "Comedy" },
  { id: "all", label: "All" },
  { id: "tech", label: "Tech" },
  { id: "entertainment", label: "Entertainment" },
  { id: "crime", label: "True Crime" },
  { id: "global", label: "Global" },
  { id: "hg", label: "H&G" },
  { id: "history", label: "History" },
  { id: "business", label: "Business" },
  { id: "culture", label: "Culture" },
  { id: "opinion", label: "Opinion" },
] as const;

export type GenreId = (typeof GENRES)[number]["id"];

// The server doesn't store a genre per show yet, so only NEON's own shows are
// filed (as in the mockups). Everything else appears under All.
const OFFICIAL_GENRES: Record<string, GenreId[]> = {
  "District Daily Dose": ["news", "sports"],
  "5:01 Diamond Hands": ["business", "news"],
  "Never Hurt a Fly": ["crime"],
  "Rarely Make History": ["history"],
  "4 Season Parenting": ["hg", "comedy"],
};

// Paused shows (BRAND.md): never promoted on Home.
const PAUSED = new Set(["Unsuspected Killers", "The Going Rate"]);

export function genresFor(show: { title: string; is_official: boolean }): GenreId[] {
  return show.is_official ? (OFFICIAL_GENRES[show.title] ?? []) : [];
}

// The fields Home needs from /api/browse?rails=1 (lib/home-rails.ts on the server).
export type HomeShow = {
  id: string;
  title: string;
  description: string | null;
  is_official: boolean;
  image_url: string;
};

export type HomeEpisode = {
  id: string;
  title: string;
  show_id: string;
  show_title: string;
  is_official: boolean;
  image_url: string;
  published_at: string | null;
};

export type HomeRails = {
  your_shows: HomeShow[];
  official: HomeShow[];
  everything: HomeShow[];
  fresh_episodes: HomeEpisode[];
};

export type Home = {
  feature: HomeEpisode | null;
  grid: HomeShow[];
  hero: HomeShow | null;
  heroRows: HomeEpisode[];
  thumbs: HomeShow[];
  word: { word: string; show: HomeShow; episode: HomeEpisode } | null;
  fresh: { episode: HomeEpisode; show: HomeShow | null }[];
  latest: HomeEpisode[];
  empty: boolean;
};

export function buildHome(rails: HomeRails, genre: GenreId): Home {
  const keep = (title: string, official: boolean) =>
    !PAUSED.has(title) && (genre === "all" || genresFor({ title, is_official: official }).includes(genre));

  const byId = new Map<string, HomeShow>();
  for (const show of [...rails.official, ...rails.your_shows, ...rails.everything]) {
    if (!byId.has(show.id) && keep(show.title, show.is_official)) byId.set(show.id, show);
  }
  const shows = [...byId.values()];
  const episodes = rails.fresh_episodes.filter((e) => keep(e.show_title, e.is_official));

  const hero = shows[4] ?? shows[0] ?? null;
  const later = shows.slice(5, 7);
  const thumbs = later.length === 2 ? later : shows.slice(0, 2);

  let word: Home["word"] = null;
  for (const episode of episodes) {
    const first = episode.title.split(/\s+/)[0]?.replace(/[^\p{L}]/gu, "") ?? "";
    const show = byId.get(episode.show_id);
    if (show && first.length >= 4 && first.toLowerCase() !== "episode") {
      word = { word: first.toUpperCase(), show, episode };
      break;
    }
  }

  return {
    feature: episodes[0] ?? null,
    grid: shows.slice(0, 4),
    hero,
    heroRows: episodes.slice(1, 4),
    thumbs,
    word,
    fresh: episodes.slice(0, 6).map((episode) => ({ episode, show: byId.get(episode.show_id) ?? null })),
    latest: episodes.slice(0, 7),
    empty: shows.length === 0 && episodes.length === 0,
  };
}

export type HomeSection = "carousel" | "grid" | "hero" | "thumbs" | "word" | "fresh" | "latest";
export type Ground = ThemeName | "slate";

// The blend: navy and cream take turns down the feed. The dark theme is the
// navy-led home; the light theme is the same page with the two flipped.
const LEADS: Record<Exclude<HomeSection, "word">, boolean> = {
  carousel: true,
  grid: false,
  hero: true,
  thumbs: false,
  fresh: true,
  latest: false,
};

export function groundFor(section: HomeSection, theme: ThemeName): Ground {
  if (section === "word") return "slate";
  if (LEADS[section]) return theme;
  return theme === "dark" ? "light" : "dark";
}

// Decorative bar heights (0.3–1), stable for an episode. Not the real audio shape.
export function waveform(seed: string, count: number): number[] {
  let state = 2166136261;
  for (const ch of seed) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return Array.from({ length: count }, () => {
    state = Math.imul(state ^ (state >>> 13), 16777619);
    return 0.3 + (((state >>> 0) % 1000) / 999) * 0.7;
  });
}

export function playedBars(current: number, duration: number, count: number): number {
  if (!(duration > 0)) return 0;
  return Math.round(Math.min(1, Math.max(0, current / duration)) * count);
}
