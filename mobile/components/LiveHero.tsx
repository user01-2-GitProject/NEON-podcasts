import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../lib/theme-context";

const BAR_COUNT = 24;
const BAR_HEIGHTS = [0.3, 0.6, 0.9, 0.5, 0.8, 0.4, 0.7, 1.0, 0.5, 0.3, 0.8, 0.6, 0.9, 0.4, 0.7, 0.5, 1.0, 0.3, 0.6, 0.8, 0.4, 0.7, 0.9, 0.5];

function WaveBar({ index, accent }: { index: number; accent: string }) {
  const anim = useRef(new Animated.Value(BAR_HEIGHTS[index % BAR_HEIGHTS.length])).current;

  useEffect(() => {
    const targets = [
      BAR_HEIGHTS[(index + 2) % BAR_HEIGHTS.length],
      BAR_HEIGHTS[(index + 5) % BAR_HEIGHTS.length],
      BAR_HEIGHTS[(index + 1) % BAR_HEIGHTS.length],
      BAR_HEIGHTS[index % BAR_HEIGHTS.length],
    ];
    const loop = Animated.loop(
      Animated.sequence(
        targets.map((to) =>
          Animated.timing(anim, {
            toValue: to,
            duration: 600 + (index % 5) * 120,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ),
      ),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, index]);

  const height = anim.interpolate({ inputRange: [0, 1], outputRange: ["10%", "100%"] });

  return (
    <Animated.View
      style={{
        width: 3,
        height,
        backgroundColor: accent,
        borderRadius: 1.5,
        opacity: 0.5 + (index % 3) * 0.15,
      }}
    />
  );
}

export function LiveHero({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.4, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Pressable onPress={onPress} style={[styles.hero, { backgroundColor: colors.card }]} accessibilityRole="button" accessibilityLabel="Go live">
      <View style={styles.waveWrap}>
        {Array.from({ length: BAR_COUNT }, (_, i) => (
          <WaveBar key={i} index={i} accent={colors.accent} />
        ))}
      </View>

      <View style={styles.overlay}>
        <View style={styles.badgeRow}>
          <Animated.View style={[styles.dot, { opacity: pulse }]} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Tap to go live</Text>
        <Text style={[styles.sub, { color: colors.muted }]}>Start or join a live session</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 0,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  waveWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-evenly",
    paddingHorizontal: 16,
    paddingBottom: 60,
  },
  overlay: {
    padding: 16,
    paddingBottom: 20,
    gap: 4,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#E53935",
  },
  liveText: {
    color: "#E53935",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  sub: {
    fontSize: 14,
  },
});
