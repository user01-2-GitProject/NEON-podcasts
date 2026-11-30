import { Alert, Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { FeedEpisode } from "./lib/api";
import { coverArt } from "./lib/cover-art";
import { PRIVACY_URL, TERMS_URL } from "./lib/config";
import { useDownloads } from "./lib/downloads";
import { playedBars, waveform } from "./lib/home";
import { usePlayer } from "./lib/player";
import { themes } from "./lib/theme";
import { useTheme } from "./lib/theme-context";
import { ShowName } from "./components/OfficialBadge";

// Download toggle for an episode row: Download → 42% (in flight) → Saved.
export function DownloadButton({ episode }: { episode: FeedEpisode }) {
  const { status, download } = useDownloads();
  const { colors: c } = useTheme();
  const s = status(episode.id);
  if (!episode.audio_url && s.state === "none") return null;
  const label =
    s.state === "downloaded"
      ? "Saved"
      : s.state === "downloading"
        ? s.progress === null
          ? "…"
          : `${Math.round(s.progress * 100)}%`
        : "Download";
  return (
    <Pressable
      onPress={() => download(episode)}
      disabled={s.state !== "none"}
      style={[styles.dl, { borderColor: s.state === "downloaded" ? c.accent : c.muted }]}
      accessibilityRole="button"
      accessibilityLabel={s.state === "none" ? "Download episode" : s.state === "downloading" ? "Downloading" : "Downloaded"}
    >
      <Text style={[styles.dlText, { color: s.state === "downloaded" ? c.accent : c.text }]}>{label}</Text>
    </Pressable>
  );
}

// The mini-player above the bottom nav: artwork, separate pause and play, and a
// waveform you can tap to seek. It wears the opposite ground to the page (cream
// on the navy-led home, navy on the cream-led one). The full branded card lives
// in components/Player.tsx and appears on the show screen.
const BAR_COUNT = 40;

export function MiniPlayer() {
  const { current, playing, pause, resume, seekBy, currentTime, duration } = usePlayer();
  const { theme } = useTheme();
  if (!current) return null;
  const c = themes[theme === "dark" ? "light" : "dark"];
  const played = playedBars(currentTime, duration, BAR_COUNT);
  const artwork = coverArt(current.show_title, current.show_is_official, current.show_image_url);
  return (
    <View style={[styles.mini, { backgroundColor: c.bg }]}>
      <View style={styles.miniRow}>
        {artwork !== undefined ? (
          <Image source={artwork} style={styles.miniArt} />
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>{current.title}</Text>
          <ShowName official={current.show_is_official} style={[styles.sub, { color: c.muted }]}>{current.show_title}</ShowName>
        </View>
        <Pressable onPress={pause} style={[styles.miniBtn, { opacity: playing ? 1 : 0.4 }]} accessibilityRole="button" accessibilityLabel="Pause">
          <View style={styles.pauseIcon}>
            <View style={[styles.pauseBar, { backgroundColor: c.text }]} />
            <View style={[styles.pauseBar, { backgroundColor: c.text }]} />
          </View>
        </Pressable>
        <Pressable onPress={resume} style={[styles.miniBtn, { opacity: playing ? 0.4 : 1 }]} accessibilityRole="button" accessibilityLabel="Play">
          <View style={[styles.playIcon, { borderLeftColor: c.text }]} />
        </Pressable>
      </View>
      <View style={styles.wave}>
        {waveform(current.id, BAR_COUNT).map((height, i) => (
          <Pressable
            key={i}
            onPress={() => {
              if (duration > 0) seekBy(((i + 0.5) / BAR_COUNT) * duration - currentTime);
            }}
            style={styles.waveSlot}
            accessible={false}
          >
            <View style={[styles.waveBar, { height: height * 22, backgroundColor: i < played ? c.hairline : c.border }]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Legal links shared by Settings and About. https works in Expo Go (no native
// module or custom scheme needed).
export function LegalLinks() {
  const { colors: c } = useTheme();
  function open(url: string) {
    void Linking.openURL(url).catch(() => Alert.alert("Couldn't open link", "Open it in a browser instead."));
  }

  return (
    <View style={styles.legal}>
      <Pressable onPress={() => open(PRIVACY_URL)} style={styles.legalRow} accessibilityRole="link" accessibilityLabel="Privacy Policy">
        <Text style={[styles.legalText, { color: c.text }]}>Privacy Policy</Text>
      </Pressable>
      <Pressable onPress={() => open(TERMS_URL)} style={styles.legalRow} accessibilityRole="link" accessibilityLabel="Terms">
        <Text style={[styles.legalText, { color: c.text }]}>Terms</Text>
      </Pressable>
    </View>
  );
}

// Shown above a stale list when a refresh fails (the empty-state message is
// used when there is nothing to show at all).
export function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { colors: c } = useTheme();
  return (
    <View style={[styles.errorBanner, { backgroundColor: c.card }]}>
      <Text style={[styles.errorText, { color: c.danger }]}>{message}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel="Try again">
        <Text style={[styles.errorRetry, { color: c.accent }]}>Try again</Text>
      </Pressable>
    </View>
  );
}

// Friendly list placeholder for empty, loading and failed fetches.
export function ListMessage({
  message,
  detail,
  onRetry,
}: {
  message: string;
  detail?: string;
  onRetry?: () => void;
}) {
  const { colors: c } = useTheme();
  return (
    <View style={styles.message}>
      <Text style={[styles.messageTitle, { color: c.text }]}>{message}</Text>
      {detail ? <Text style={[styles.messageDetail, { color: c.muted }]}>{detail}</Text> : null}
      {onRetry ? (
        <Pressable onPress={onRetry} style={[styles.retry, { borderColor: c.accent }]} accessibilityRole="button" accessibilityLabel="Try again">
          <Text style={[styles.retryText, { color: c.accent }]}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  legal: { gap: 4 },
  legalRow: { paddingVertical: 8 },
  legalText: { fontWeight: "600" },
  errorBanner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, padding: 10, borderRadius: 8, marginBottom: 8 },
  errorText: { flexShrink: 1 },
  errorRetry: { fontWeight: "700" },
  message: { alignItems: "center", justifyContent: "center", paddingTop: 48, paddingHorizontal: 24, gap: 8 },
  messageTitle: { fontWeight: "600", textAlign: "center" },
  messageDetail: { textAlign: "center", fontSize: 13 },
  retry: { marginTop: 4, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  retryText: { fontWeight: "700" },
  mini: { marginHorizontal: 8, marginVertical: 6, borderRadius: 12, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6 },
  miniRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  miniArt: { width: 42, height: 42, borderRadius: 7 },
  miniBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pauseIcon: { flexDirection: "row", gap: 4 },
  pauseBar: { width: 4, height: 16, borderRadius: 1 },
  playIcon: { width: 0, height: 0, borderTopWidth: 9, borderBottomWidth: 9, borderLeftWidth: 15, borderTopColor: "transparent", borderBottomColor: "transparent", marginLeft: 3 },
  wave: { flexDirection: "row", alignItems: "center", height: 26, marginTop: 2 },
  waveSlot: { flex: 1, height: 26, alignItems: "center", justifyContent: "center" },
  waveBar: { width: 4, borderRadius: 2 },
  title: { fontWeight: "600" },
  sub: { fontSize: 12 },
  dl: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, minWidth: 84, alignItems: "center" },
  dlText: { fontWeight: "600", fontSize: 13 },
});
