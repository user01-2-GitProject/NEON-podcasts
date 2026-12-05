import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { FeedEpisode } from "../lib/api";
import { coverArt } from "../lib/cover-art";
import { displayFont } from "../lib/fonts";
import { usePlayer } from "../lib/player";
import { useTheme } from "../lib/theme-context";
import { ShowName } from "./OfficialBadge";

export function PlayerCard({ episode }: { episode: FeedEpisode }) {
  const { playing, toggle, seekBy } = usePlayer();
  const { colors: c } = useTheme();
  const artwork = coverArt(episode.show_title, episode.show_is_official, episode.show_image_url);

  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]} accessibilityLabel="Now playing">
      <Text style={[styles.eyebrow, { color: c.muted }]}>Now playing</Text>
      <View style={styles.body}>
        {artwork !== undefined ? (
          <Image source={artwork} style={styles.art} accessibilityLabel={`${episode.show_title} artwork`} />
        ) : (
          <View style={[styles.art, { backgroundColor: c.bg }]} />
        )}
        <View style={styles.copy}>
          <Text style={[styles.title, { color: c.heading, fontFamily: displayFont }]} numberOfLines={2}>{episode.title}</Text>
          <View style={[styles.hairline, { backgroundColor: c.hairline }]} />
          <ShowName official={episode.show_is_official} style={[styles.show, { color: c.muted }]}>
            {episode.show_title}
          </ShowName>
        </View>
      </View>
      <View style={styles.controls}>
        <Pressable onPress={() => seekBy(-15)} style={[styles.skip, { borderColor: c.hairline }]} accessibilityRole="button" accessibilityLabel="Back 15 seconds">
          <Text style={[styles.skipText, { color: c.text }]}>⟲15</Text>
        </Pressable>
        <Pressable onPress={toggle} style={[styles.play, { backgroundColor: c.accent }]} accessibilityRole="button" accessibilityLabel={playing ? "Pause" : "Play"}>
          <Text style={[styles.playText, { color: c.onAccent }]}>{playing ? "Pause" : "Play"}</Text>
        </Pressable>
        <Pressable onPress={() => seekBy(15)} style={[styles.skip, { borderColor: c.hairline }]} accessibilityRole="button" accessibilityLabel="Forward 15 seconds">
          <Text style={[styles.skipText, { color: c.text }]}>15⟳</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1.4, textTransform: "uppercase" },
  body: { flexDirection: "row", alignItems: "center", gap: 14 },
  art: { width: 96, height: 96, borderRadius: 8 },
  copy: { flex: 1, gap: 6 },
  title: { fontSize: 21, fontWeight: "600" },
  hairline: { height: 1, width: "100%" },
  show: { fontSize: 13 },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 2 },
  skip: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderRadius: 8 },
  skipText: { fontWeight: "600", fontSize: 13 },
  play: { paddingHorizontal: 22, paddingVertical: 9, borderRadius: 8 },
  playText: { fontWeight: "700" },
});
