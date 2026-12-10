// The app's chrome shared by every signed-in page: the footer (mini-player +
// five-button nav) and the profile circle that sits top-left.
import { usePathname, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { displayFont } from "../lib/fonts";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MiniPlayer } from "../components";
import { useTheme } from "../lib/theme-context";
import { themes } from "../lib/theme";
import { NavIcon, type NavIconName } from "./NavIcon";
import { useUserProfile } from "../lib/user-profile";

// LIVE is the big circle in the middle, Create sits at the far right.
const NAV: { href: "/" | "/browse" | "/live" | "/downloads" | "/create"; label: string; icon: NavIconName | null }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/browse", label: "Browse", icon: "browse" },
  { href: "/live", label: "LIVE", icon: null },
  { href: "/downloads", label: "Library", icon: "library" },
  { href: "/create", label: "Create", icon: "create" },
];

export function Footer() {
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const path = usePathname();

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
                if (!active) router.navigate(item.href);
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
  const { user, avatarUri } = useUserProfile();
  const router = useRouter();
  const path = usePathname();
  const initial = (user?.display_name ?? user?.email ?? "N").charAt(0).toUpperCase();
  return (
    <Pressable
      onPress={() => {
        if (path !== "/profile") router.push("/profile");
      }}
      hitSlop={6}
      style={[styles.profile, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.hairline, overflow: "hidden" }]}
      accessibilityRole="button"
      accessibilityLabel="Profile"
    >
      {avatarUri ? (
        <Image source={{ uri: avatarUri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <Text style={styles.profileText}>{initial}</Text>
      )}
    </Pressable>
  );
}

// The sticky header on every page (Jimmy's sketch, 11-30): NEON on the left
// (the brand N mark as shipped + "EON"), profile and settings circles on the
// right. A back chevron leads when there is somewhere to go back to.
export function AppHeader({ canGoBack }: { canGoBack?: boolean }) {
  const { colors: c } = useTheme();
  const router = useRouter();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { backgroundColor: c.bg, paddingTop: insets.top + 6 }]}>
      {canGoBack ? (
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={[styles.backText, { color: c.text }]}>‹</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={() => router.navigate("/")} style={styles.brand} accessibilityRole="header" accessibilityLabel="NEON, home">
        <Image source={require("../assets/brand/n-removebg-preview.png")} style={styles.mark} resizeMode="contain" />
        <Text style={[styles.eon, { color: c.heading, fontFamily: displayFont }]}>EON</Text>
      </Pressable>
      <View style={{ flex: 1 }} />
      <ProfileCircle />
      <Pressable
        onPress={() => {
          if (path !== "/settings") router.push("/settings");
        }}
        hitSlop={6}
        style={[styles.circle, { borderColor: c.hairline }]}
        accessibilityRole="button"
        accessibilityLabel="Settings"
      >
        <Text style={[styles.gear, { color: c.hairline }]}>⚙</Text>
      </Pressable>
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
  profileText: { color: themes.light.bg, fontWeight: "800" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingBottom: 6 },
  brand: { flexDirection: "row", alignItems: "center" },
  mark: { width: 30, height: 34 },
  eon: { fontSize: 28, fontWeight: "800", letterSpacing: 2, marginLeft: 1 },
  circle: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  gear: { fontSize: 18, lineHeight: 20 },
  backText: { fontSize: 28, lineHeight: 30 },
});
