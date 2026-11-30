import { Tabs } from "expo-router";
import { Footer, HeaderLeft } from "../../components/AppChrome";
import { useTheme } from "../../lib/theme-context";

// The footer and profile circle are shared with every other signed-in page
// (components/AppChrome). Settings lives inside Profile, not in the nav.
export default function TabsLayout() {
  const { colors: c } = useTheme();
  return (
    <Tabs
      tabBar={() => <Footer />}
      screenOptions={{
        headerStyle: { backgroundColor: c.bg, borderBottomColor: c.hairline },
        headerTintColor: c.text,
        headerLeft: () => <HeaderLeft />,
        tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.hairline },
        tabBarActiveTintColor: c.accent,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", headerShown: false }} />
      <Tabs.Screen name="browse" options={{ title: "Search" }} />
      <Tabs.Screen name="live" options={{ title: "Live" }} />
      <Tabs.Screen name="downloads" options={{ title: "Library" }} />
      <Tabs.Screen name="create" options={{ title: "Create" }} />
    </Tabs>
  );
}
