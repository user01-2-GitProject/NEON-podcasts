import type { ImageSourcePropType } from "react-native";
import { absoluteUrl } from "./api";

const cleanCovers = new Map<string, number>([
  ["5w global news", require("../assets/covers/5w-global-news.jpg")],
  ["rarely make history", require("../assets/covers/rarely-make-history.jpg")],
  ["never hurt a fly", require("../assets/covers/never-hurt-a-fly.jpg")],
]);

export function coverArt(title: string, official?: boolean, url?: string | null): ImageSourcePropType | undefined {
  const clean = official ? cleanCovers.get(title.trim().toLowerCase()) : undefined;
  return clean ?? (url ? { uri: absoluteUrl(url) } : undefined);
}
