import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { ListMessage } from "../../components";
import { ShowName } from "../../components/OfficialBadge";
import { useDownloads, type DownloadedEpisode } from "../../lib/downloads";
import { usePlayer } from "../../lib/player";
import { useTheme } from "../../lib/theme-context";

export default function Downloads() {
  const { downloads, remove } = useDownloads();
  const { play, current } = usePlayer();
  const { colors } = useTheme();

  return (
    <FlatList<DownloadedEpisode>
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      data={downloads}
      keyExtractor={(d) => d.episode.id}
      ListEmptyComponent={
        <ListMessage message="Nothing downloaded yet." detail="Download an episode to listen offline." />
      }
      renderItem={({ item: { episode } }) => (
        <View style={[styles.card, { backgroundColor: colors.card }, current?.id === episode.id && { borderColor: colors.accent }]}>
          <Pressable onPress={() => play(episode)} style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>{episode.title}</Text>
            <ShowName official={episode.show_is_official} style={[styles.sub, { color: colors.muted }]}>
              {episode.show_title}
              {episode.published_at ? ` \u00b7 ${new Date(episode.published_at).toLocaleDateString()}` : ""}
            </ShowName>
          </Pressable>
          <Pressable
            onPress={() => remove(episode.id)}
            style={[styles.btn, { borderColor: colors.danger }]}
            accessibilityRole="button"
            accessibilityLabel="Delete download"
          >
            <Text style={[styles.btnText, { color: colors.danger }]}>Delete</Text>
          </Pressable>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  title: { fontWeight: "600", fontSize: 16 },
  sub: { marginTop: 4 },
  btn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  btnText: { fontWeight: "700", fontSize: 13 },
});
