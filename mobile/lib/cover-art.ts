import type { ImageSourcePropType } from "react-native";
import { absoluteUrl } from "./api";

const cleanCovers = new Map<string, number>([
  ["4 season parenting", require("../assets/covers/4-season-parenting.jpg")],
  ["5:01 diamond hands", require("../assets/covers/501-diamond-hands.jpg")],
  ["5w global news", require("../assets/covers/5w-global-news.jpg")],
  ["district daily dose", require("../assets/covers/district-daily-dose.jpg")],
  ["rarely make history", require("../assets/covers/rarely-make-history.jpg")],
  ["never hurt a fly", require("../assets/covers/never-hurt-a-fly.jpg")],
]);

export function coverArt(title: string, official?: boolean, url?: string | null): ImageSourcePropType | undefined {
  const clean = official ? cleanCovers.get(title.trim().toLowerCase()) : undefined;
  return clean ?? (url ? { uri: absoluteUrl(url) } : undefined);
}
