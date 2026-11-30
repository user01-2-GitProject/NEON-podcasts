import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { api, type FeedEpisode, type RadioStream } from "../lib/api";
import { usePlayer } from "../lib/player";
import { colors } from "../lib/theme";

const RADIO_EPISODE_ID = "radio-stream-slot";

function radioEpisode(radio: RadioStream): FeedEpisode | null {
  if (!radio.url) return null;
  return {
    id: RADIO_EPISODE_ID,
    title: radio.label?.trim() || "Radio",
    published_at: null,
    show_id: "radio",
    show_title: "Live stream",
    rss_token: "",
    audio_url: radio.url,
    show_image_url: null,
  };
}

export function RadioCard() {
  const [radio, setRadio] = useState<RadioStream | null>(null);
  const { play, current, playing, toggle } = usePlayer();

  useEffect(() => {
    let active = true;
    api.radio().then((value) => {
      if (active) setRadio(value);
    });
    return () => {
      active = false;
    };
  }, []);

  const episode = radio ? radioEpisode(radio) : null;
  if (!episode) return null;
  const active = current?.id === RADIO_EPISODE_ID;

  return (
    <View style={[styles.card, active && styles.active]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.kicker}>RADIO</Text>
        <Text style={styles.title}>{episode.title}</Text>
        <Text style={styles.sub}>Live stream slot</Text>
      </View>
      <Pressable
        onPress={() => (active ? toggle() : play(episode))}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={active && playing ? `Pause ${episode.title}` : `Play ${episode.title}`}
      >
        <Text style={styles.buttonText}>{active && playing ? "Pause" : "Play"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
    marginBottom: 8,
  },
  active: { borderColor: colors.accent },
  kicker: { color: colors.accent, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  title: { color: colors.text, fontWeight: "600", fontSize: 16, marginTop: 2 },
  sub: { color: colors.muted, marginTop: 4 },
  button: { backgroundColor: colors.accent, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  buttonText: { color: "#0B151A", fontWeight: "700" },
});
