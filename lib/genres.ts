// Genre strip for the home header. One distinct color per genre; LIVE is
// special (bold + gold with an ink dot, links to /live instead of
// filtering — BOARD 2026-11-29: LIVE is solid gold).
// Keywords match against a show's title + description for filtering.

export type Genre = {
  slug: string;
  label: string;
  bg: string;
  fg: string;
  keywords: string[];
  live?: boolean;
};

export const GENRES: Genre[] = [
  { slug: "news", label: "NEWS", bg: "#C0392B", fg: "#FFFFFF", keywords: ["news", "daily dose", "headlines", "5w", "briefing"] },
  { slug: "sports", label: "SPORTS", bg: "#1E8449", fg: "#FFFFFF", keywords: ["sport", "nfl", "football", "game", "athlet", "baseball", "basketball"] },
  { slug: "tech", label: "TECH", bg: "#2471A3", fg: "#FFFFFF", keywords: ["tech", "ai", "software", "computer", "app", "digital"] },
  { slug: "comedy", label: "COMEDY", bg: "#B7950B", fg: "#1F2937", keywords: ["comedy", "funny", "humor", "humour", "laugh"] },
  { slug: "entertainment", label: "ENTERTAINMENT", bg: "#8E44AD", fg: "#FFFFFF", keywords: ["entertainment", "celebrity", "movie", "hollywood", "showbiz"] },
  { slug: "live", label: "LIVE", bg: "#d9ae2e", fg: "#101216", keywords: [], live: true },
  { slug: "true-crime", label: "TRUE CRIME", bg: "#641E16", fg: "#FFFFFF", keywords: ["true crime", "crime", "murder", "killer", "fly", "unsuspected", "cold case"] },
  { slug: "global", label: "GLOBAL", bg: "#148F77", fg: "#FFFFFF", keywords: ["global", "world", "international"] },
  { slug: "home-garden", label: "H&G", bg: "#935116", fg: "#FFFFFF", keywords: ["home", "garden", "house", "diy", "decor"] },
  { slug: "history", label: "HISTORY", bg: "#7E5109", fg: "#FFFFFF", keywords: ["history", "historical", "rarely make history", "past", "vintage"] },
  { slug: "music", label: "MUSIC", bg: "#C2185B", fg: "#FFFFFF", keywords: ["music", "song", "band", "album", "concert"] },
  { slug: "business", label: "BUSINESS", bg: "#2C3E50", fg: "#FFFFFF", keywords: ["business", "money", "market", "stock", "finance", "diamond hands", "invest"] },
  { slug: "science", label: "SCIENCE", bg: "#00838F", fg: "#FFFFFF", keywords: ["science", "space", "nature", "research"] },
  { slug: "kids", label: "KIDS", bg: "#E67E22", fg: "#FFFFFF", keywords: ["kid", "child", "parent", "family", "season parenting"] },
  { slug: "society", label: "SOCIETY", bg: "#6C3483", fg: "#FFFFFF", keywords: ["society", "culture", "community"] },
  { slug: "education", label: "EDUCATION", bg: "#1A5276", fg: "#FFFFFF", keywords: ["education", "learn", "school", "teach"] },
];

export function genreBySlug(slug: string | null | undefined): Genre | null {
  if (!slug) return null;
  return GENRES.find((g) => g.slug === slug) ?? null;
}

// True when a show (title + description) belongs in this genre.
export function matchesGenre(title: string, description: string | null, genre: Genre): boolean {
  const haystack = `${title} ${description ?? ""}`.toLowerCase();
  return genre.keywords.some((kw) => haystack.includes(kw));
}
