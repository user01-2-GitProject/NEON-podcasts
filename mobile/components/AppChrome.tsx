// The app's chrome shared by every signed-in page: the footer (mini-player +
// five-button nav) and the profile circle that sits top-left.
import { usePathname, useRouter, useSegments } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { displayFont } from "../lib/fonts";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MiniPlayer } from "../components";
import { useTheme } from "../lib/theme-context";
import { useAuth } from "../lib/auth";
import { themes } from "../lib/theme";
import { NavIcon, type NavIconName } from "./NavIcon";

// LIVE is the big circle in the middle, Create sits at the far right.
const NAV: { href: "/" | "/browse" | "/live" | "/downloads" | "/create"; label: string; icon: NavIconName | null }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/browse", label: "Search", icon: "search" },
  { href: "/live", label: "LIVE", icon: null },
  { href: "/downloads", label: "Library", icon: "library" },
  { href: "/create", label: "Create", icon: "create" },
];

// Go to a tab. From a page stacked on top of the tabs (a show, Profile…),
// close the stack first: expo-router's navigate() pushes a new screen instead
// of returning to the tabs, which made Home look dead.
function useGoTo() {
  const router = useRouter();
  const segments = useSegments();
  return (href: (typeof NAV)[number]["href"]) => {
    if (segments[0] !== "(tabs)" && router.canDismiss()) router.dismissAll();
    router.navigate(href);
  };
}

export function Footer() {
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const goTo = useGoTo();

  return (
    <View style={{ backgroundColor: c.bg }}>
      <MiniPlayer />
      <View style={[styles.nav, { borderTopColor: c.hairline, paddingBottom: Math.max(insets.bottom, 8) }]}>
        {NAV.map((item) => {
          const active = path === item.href;
          const tint = active ? c.hairline : c.muted;
          return (
            <Pressable
              key={item.href}
              onPress={() => {
                if (!active) goTo(item.href);
              }}
              style={styles.item}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: active }}
            >
              {item.icon ? (
                <>
                  <NavIcon name={item.icon} color={tint} />
                  <Text style={[styles.label, { color: tint }]}>{item.label}</Text>
                </>
              ) : (
                <View style={[styles.live, { backgroundColor: c.live, borderColor: active ? c.hairline : "transparent" }]}>
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// The profile circle. Opens the Profile page (where Settings lives).
export function ProfileCircle({ size = 36 }: { size?: number }) {
  const { colors: c } = useTheme();
  const router = useRouter();
  const path = usePathname();
  return (
    <Pressable
      onPress={() => {
        if (path !== "/profile") router.push("/profile");
      }}
      hitSlop={6}
      style={[styles.profile, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.hairline }]}
      accessibilityRole="button"
      accessibilityLabel="Profile"
    >
      <Text style={styles.profileText}>N</Text>
    </Pressable>
  );
}

// The sticky header on every page: the NEON emblem and name on the left (tap
// for Home), the profile circle on the right. Settings lives inside Profile.
// A back chevron leads when there is somewhere to go back to.
export function AppHeader({ canGoBack }: { canGoBack?: boolean }) {
  const { colors: c } = useTheme();
  const router = useRouter();
  const goTo = useGoTo();
  const insets = useSafeAreaInsets();
  const { preview } = useAuth();
  return (
    <View style={[styles.header, { backgroundColor: c.bg, paddingTop: insets.top + 6 }]}>
      {canGoBack ? (
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={[styles.backText, { color: c.text }]}>‹</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={() => goTo("/")} style={styles.brand} accessibilityRole="header" accessibilityLabel="NEON, home">
        <Image source={require("../assets/brand/neon-logo-orbit-still.png")} style={styles.mark} resizeMode="contain" />
        <Text style={[styles.eon, { color: c.heading, fontFamily: displayFont }]}>NEON</Text>
      </Pressable>
      <View style={{ flex: 1 }} />
      {preview ? (
        <View style={[styles.previewPill, { borderColor: c.hairline }]} accessibilityLabel="Preview mode, sample data">
          <Text style={[styles.previewText, { color: c.hairline }]}>PREVIEW</Text>
        </View>
      ) : null}
      <ProfileCircle />
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: "row", alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  item: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", gap: 3 },
  label: { fontSize: 10, fontWeight: "700" },
  live: { width: 52, height: 52, borderRadius: 26, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  liveText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 },
  profile: { alignItems: "center", justifyContent: "center" },
  profileText: { color: '#FFFFFF', fontWeight: "800" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingBottom: 6 },
  brand: { flexDirection: "row", alignItems: "center" },
  mark: { width: 38, height: 38 },
  eon: { fontSize: 24, fontWeight: "800", letterSpacing: 2, marginLeft: 8 },
  previewPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  previewText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  backText: { fontSize: 28, lineHeight: 30 },
});
