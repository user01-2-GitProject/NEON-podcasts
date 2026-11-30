import type { FeedEpisode } from "./api";

export function radioEpisode(streamUrl: string | undefined, title = "NEON Radio"): FeedEpisode | null {
  try {
    const url = new URL(streamUrl ?? "");
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return {
      id: "neon-radio-stream",
      title: title.trim() || "NEON Radio",
      published_at: null,
      show_id: "neon-radio",
      show_title: "Live radio stream",
      rss_token: "",
      audio_url: url.href,
      show_is_official: true,
    };
  } catch {
    return null;
  }
}
