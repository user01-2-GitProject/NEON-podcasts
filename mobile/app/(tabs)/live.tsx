import { Link } from "expo-router";
import { useCallback } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { ErrorBanner, ListMessage } from "../../components";
import { api, type LiveSession } from "../../lib/api";
import { useTheme } from "../../lib/theme-context";
import { useApi } from "../../lib/useApi";

type SessionRow = LiveSession & { participant_count: number | null };

function statusLabel(status: LiveSession["status"]): string {
  if (status === "live") return "LIVE";
  if (status === "scheduled") return "Scheduled";
  return "Ended";
}

export default function LiveSessions() {
  const load = useCallback(async (token: string): Promise<SessionRow[]> => {
    const sessions = await api.listLiveSessions(token);
    return Promise.all(
      sessions.map(async (session) => {
        try {
          const detail = await api.getLiveSession(token, session.id);
          return { ...session, participant_count: detail.participants.length };
        } catch {
          return { ...session, participant_count: null };
        }
      }),
    );
  }, []);
  const { data, error, refreshing, refresh, token } = useApi(load);
  const { colors } = useTheme();

  if (!token) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg }]}>
        <ListMessage message="Sign in to see live sessions." />
      </View>
    );
  }

  return (
    <FlatList<SessionRow>
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      data={data ?? []}
      keyExtractor={(session) => session.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[styles.intro, { color: colors.muted }]}>Scheduled and live podcasts. Open one to join the room.</Text>
          {error && data && data.length > 0 ? (
            <ErrorBanner message="Couldn\u2019t refresh. Showing the last load." onRetry={() => void refresh()} />
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <ListMessage
          message={error ? "Couldn\u2019t load live sessions." : data ? "No live sessions right now." : "Loading sessions\u2026"}
          detail={error ?? (data ? "Check back soon." : undefined)}
          onRetry={error ? () => void refresh() : undefined}
        />
      }
      renderItem={({ item: session }) => (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Link
            href={{ pathname: "/live/[id]", params: { id: session.id, title: session.title } }}
            asChild
          >
            <Pressable style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={`Open ${session.title}`}>
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>{session.title}</Text>
              <View style={styles.metaRow}>
                <Text style={[styles.tag, { color: colors.muted }, session.status === "live" && { color: colors.accent }]}>
                  {statusLabel(session.status)}
                </Text>
                <Text style={[styles.meta, { color: colors.muted }]}>{participantLabel(session.participant_count)}</Text>
                <Text style={[styles.meta, { color: colors.muted }]}>\u00b7 max {session.max_participants}</Text>
              </View>
            </Pressable>
          </Link>
        </View>
      )}
    />
  );
}

function participantLabel(count: number | null): string {
  if (count === null) return "participants \u2014";
  return `${count} participant${count === 1 ? "" : "s"}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { gap: 6, marginBottom: 4 },
  intro: {},
  card: { padding: 14, borderRadius: 10 },
  title: { fontWeight: "600", fontSize: 16 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" },
  tag: { fontSize: 12, fontWeight: "700" },
  meta: { fontSize: 12 },
});
