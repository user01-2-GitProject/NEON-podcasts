import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { api, fetchAuthImage, type Me } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useTheme } from "../lib/theme-context";

export default function Profile() {
  const { colors: c } = useTheme();
  const { token, signOut } = useAuth();
  const router = useRouter();

  const [user, setUser] = useState<Me | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!token) return;
    try {
      const me = await api.me(token);
      setUser(me);
      if (me.avatar_url) {
        const uri = await fetchAuthImage(token, me.avatar_url);
        setAvatarUri(uri);
      }
    } catch {
      // Profile is non-critical; the page still works with the fallback.
    }
  }, [token]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  const initial = (user?.display_name ?? user?.email ?? "N").charAt(0).toUpperCase();

  return (
    <View style={[styles.wrap, { backgroundColor: c.bg }]}>
      <View style={styles.head}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, { backgroundColor: c.hairline }]}>
            <Text style={[styles.avatarText, { color: c.bg }]}>{initial}</Text>
          </View>
        )}
        <Text style={[styles.name, { color: c.text }]}>
          {user?.display_name ?? user?.email ?? "Your NEON profile"}
        </Text>
        {user?.username ? (
          <Text style={[styles.username, { color: c.muted }]}>@{user.username}</Text>
        ) : null}
      </View>

      <View style={{ flex: 1 }} />

      <Pressable onPress={() => router.push("/settings")} style={[styles.row, { borderTopColor: c.border }]} accessibilityRole="button" accessibilityLabel="Settings">
        <Text style={[styles.rowText, { color: c.muted }]}>Settings</Text>
        <Text style={[styles.rowText, { color: c.muted }]}>›</Text>
      </Pressable>
      <Pressable onPress={signOut} style={[styles.row, { borderTopColor: c.border }]} accessibilityRole="button">
        <Text style={[styles.rowText, { color: c.danger }]}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  head: { alignItems: "center", gap: 8, paddingTop: 24 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 36, fontWeight: "800" },
  name: { fontSize: 18, fontWeight: "700" },
  username: { fontSize: 14 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  rowText: { fontSize: 14, fontWeight: "600" },
});
