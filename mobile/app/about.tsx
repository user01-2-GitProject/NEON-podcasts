import Constants from "expo-constants";
import { StyleSheet, Text, View } from "react-native";
import { LegalLinks } from "../components";
import { useTheme } from "../lib/theme-context";

export default function About() {
  const { colors } = useTheme();
  const name = Constants.expoConfig?.name ?? "NEON";
  const version = Constants.expoConfig?.version ?? "unknown";

  return (
    <View style={[styles.wrap, { backgroundColor: colors.bg }]}>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        <Text style={{ color: colors.text }}>Listen to NEON podcasts, follow shows, and join live rooms on the go.</Text>
        <Text style={[styles.version, { color: colors.muted }]}>Version {version}</Text>
      </View>
      <Text style={[styles.label, { color: colors.muted }]}>Legal</Text>
      <LegalLinks />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, gap: 12 },
  card: { padding: 16, borderRadius: 10, gap: 8 },
  name: { fontWeight: "700", fontSize: 22 },
  version: { fontSize: 13 },
  label: { fontSize: 12, textTransform: "uppercase" },
});
