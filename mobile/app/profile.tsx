import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../lib/auth";
import { themes } from "../lib/theme";
import { useTheme } from "../lib/theme-context";

// Profile: the page behind the circle. Settings is tucked away at the bottom.
export default function Profile() {
  const { colors: c } = useTheme();
  const { signOut, preview } = useAuth();
  const router = useRouter();

  return (
    <View style={[styles.wrap, { backgroundColor: c.bg }]}>
      <View style={styles.head}>
        <View style={[styles.avatar, { backgroundColor: c.hairline }]}>
          <Text style={styles.avatarText}>N</Text>
        </View>
        <Text style={[styles.name, { color: c.text }]}>{preview ? "Preview mode" : "Your NEON profile"}</Text>
        {preview ? (
          <Text style={[styles.note, { color: c.muted }]}>
            You're looking at sample shows and a pretend live room. Nothing here is saved to a real account.
          </Text>
        ) : null}
      </View>

      <View style={{ flex: 1 }} />

      <Pressable onPress={() => router.push("/plus")} style={[styles.row, { borderTopColor: c.border }]} accessibilityRole="button" accessibilityLabel="NEON Plus">
        <Text style={[styles.rowText, { color: c.text }]}>★  NEON Plus</Text>
        <Text style={[styles.rowText, { color: c.muted }]}>›</Text>
      </Pressable>
      <Pressable onPress={() => router.push("/settings")} style={[styles.row, { borderTopColor: c.border }]} accessibilityRole="button" accessibilityLabel="Settings">
        <Text style={[styles.rowText, { color: c.text }]}>⚙  Settings</Text>
        <Text style={[styles.rowText, { color: c.muted }]}>›</Text>
      </Pressable>
      <Pressable onPress={signOut} style={[styles.row, { borderTopColor: c.border }]} accessibilityRole="button">
        <Text style={[styles.rowText, { color: c.danger }]}>{preview ? "Exit preview" : "Sign out"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  head: { alignItems: "center", gap: 12, paddingTop: 24 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center" },
  avatarText: { color: '#FFFFFF', fontSize: 36, fontWeight: "800" },
  name: { fontSize: 18, fontWeight: "700" },
  note: { textAlign: "center", paddingHorizontal: 24 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  rowText: { fontSize: 14, fontWeight: "600" },
});
