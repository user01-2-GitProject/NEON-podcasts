import { useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ErrorBanner, ListMessage } from "../../components";
import { absoluteUrl, api, showByToken } from "../../lib/api";
import { displayFont } from "../../lib/fonts";
import { LinearGradient } from "expo-linear-gradient";
import { ProfileCircle } from "../../components/AppChrome";
import { buildHome, GENRES, groundFor, type GenreId, type HomeEpisode, type HomeSection, type HomeShow } from "../../lib/home";
import { loadHome } from "../../lib/home-api";
import { usePlayer } from "../../lib/player";
import { themes, type ThemeColors } from "../../lib/theme";
import { useTheme } from "../../lib/theme-context";
import { useApi } from "../../lib/useApi";

// The slate band behind the word card: BRAND.md slate with cream type.
const SLATE: ThemeColors = { ...themes.dark, bg: themes.light.accent, muted: themes.light.bg };

const art = (url: string) => ({ uri: absoluteUrl(url) });

export default function Home() {
  const { data, setData, error, refreshing, refresh, token } = useApi(loadHome);
  const { play } = usePlayer();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const feed = useRef<ScrollViewInstance>(null);
  const [genre, setGenre] = useState<GenreId>("all");
  const home = useMemo(() => (data ? buildHome(data.rails, genre) : null), [data, genre]);

  const ground = (section: HomeSection): ThemeColors => {
    const name = groundFor(section, theme);
    return name === "slate" ? SLATE : themes[name];
  };

  function pickGenre(id: GenreId) {
    if (id === "live") {
      router.push("/live");
      return;
    }
    setGenre(id);
    feed.current?.scrollTo({ y: 0, animated: false });
  }

  const browseShow = (id: string) => data?.shows.find((s) => s.id === id);

  function openShow(id: string) {
    const show = browseShow(id);
    if (show) router.push({ pathname: "/show/[token]", params: { token: show.rss_token, title: show.title } });
  }

  // The home feed carries no audio links, so fetch the episode's show on tap.
  async function playEpisode(episode: HomeEpisode) {
    const show = browseShow(episode.show_id);
    if (!token || !show) return;
    try {
      const detail = await showByToken(token, show.rss_token);
      const found = detail.episodes.find((e) => e.id === episode.id);
      if (found?.audio_url) play(found);
      else Alert.alert("No audio yet", "This episode can't be played yet.");
    } catch (e) {
      Alert.alert("Couldn't play", e instanceof Error ? e.message : "Try again.");
    }
  }

  async function toggleFollow(id: string) {
    const show = browseShow(id);
    if (!token || !data || !show) return;
    const next = !show.following;
    setData({ ...data, shows: data.shows.map((s) => (s.id === id ? { ...s, following: next } : s)) });
    try {
      if (next) await api.follow(token, id);
      else await api.unfollow(token, id);
    } catch {
      setData(data); // roll back the optimistic update
    }
  }

  const top = ground("carousel");
  const live = genre === "all" ? data?.live : null;
  const feature = home?.feature ?? null;

  return (
    <View style={{ flex: 1, backgroundColor: top.bg, paddingTop: insets.top }}>
      <View style={[styles.carousel, styles.topBar, { borderBottomColor: top.border }]}>
        <ProfileCircle />
        <ScrollView style={{ flex: 1 }} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {GENRES.map((g) => {
            const active = genre === g.id;
            // LIVE: a solid red square with white letters. All: the normal chip
            // with gold trim and gold lettering. The rest fill gold when picked.
            const isLive = g.id === "live";
            const isAll = g.id === "all";
            const chipStyle = isLive
              ? [styles.chip, styles.liveChip, { backgroundColor: top.live, borderColor: top.live }]
              : isAll
                ? [styles.chip, { backgroundColor: top.card, borderColor: top.hairline, borderWidth: active ? 2 : 1 }]
                : [styles.chip, { backgroundColor: active ? top.hairline : top.card, borderColor: active ? top.hairline : top.border }];
            const textColor = isLive ? "#FFFFFF" : isAll ? top.hairline : active ? themes.light.bg : top.text;
            return (
              <Pressable
                key={g.id}
                onPress={() => pickGenre(g.id)}
                style={chipStyle}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, { color: textColor }]}>{g.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        ref={feed}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={top.hairline} />}
      >
        {/* Network name under the carousel; scrolls away with the feed (not sticky). */}
        <View style={[styles.network, { backgroundColor: top.bg, borderBottomColor: top.border }]} accessibilityRole="header">
          <Text style={[styles.networkText, { color: top.hairline }]}>needlessly engineered</Text>
          <Text style={[styles.networkText, styles.networkIndent, { color: top.hairline }]}>online network</Text>
        </View>

        {error && data ? <ErrorBanner message="Couldn't refresh. Showing the last load." onRetry={() => void refresh()} /> : null}

        {live ? (
          <Feature
            image={feature?.image_url ?? null}
            title={live.title}
            subtitle="Live now · NEON Live"
            live
            onPress={() => router.push({ pathname: "/live/[id]", params: { id: live.id } })}
          />
        ) : feature ? (
          <Feature
            image={feature.image_url}
            title={feature.title}
            subtitle={feature.show_title}
            onPress={() => void playEpisode(feature)}
          />
        ) : null}

        {/* The brand file is shown as shipped: never redrawn or recolored (BRAND.md). */}
        <View style={[styles.brand, { backgroundColor: top.bg }]}>
          <Image
            source={require("../../assets/brand/NEONspelledout.png")}
            style={styles.wordmark}
            resizeMode="contain"
            accessibilityLabel="Needlessly Engineered Online Network"
          />
        </View>

        {!home || home.empty ? (
          <View style={{ backgroundColor: ground("grid").bg, paddingBottom: 48 }}>
            <ListMessage
              message={!home ? (error ? "Couldn't load Home." : "Loading Home…") : genre === "all" ? "Nothing to play yet." : "Nothing here files under that genre yet."}
              detail={!home ? (error ?? undefined) : genre === "all" ? undefined : "Try another one in the slider."}
              onRetry={!home && error ? () => void refresh() : undefined}
            />
          </View>
        ) : null}

        {home && home.grid.length > 0 ? (
          <View style={[styles.grid, { backgroundColor: ground("grid").bg }]}>
            {home.grid.map((show) => (
              <ShowTile key={show.id} show={show} colors={ground("grid")} onPress={() => openShow(show.id)} />
            ))}
          </View>
        ) : null}

        <View style={[styles.section, { backgroundColor: ground("hero").bg }]}>
          <View style={styles.heroHead}>
            <Text style={[styles.heading, { color: ground("hero").heading, fontFamily: displayFont }]}>Featured</Text>
          </View>
          {home?.hero ? <HeroCard show={home.hero} colors={ground("hero")} onOpen={openShow} /> : null}
          {home?.heroRows.map((episode) => (
            <EpisodeRow key={episode.id} episode={episode} colors={ground("hero")} onPlay={() => void playEpisode(episode)} />
          ))}
        </View>

        {home && home.thumbs.length > 0 ? (
          <View style={[styles.thumbs, { backgroundColor: ground("thumbs").bg }]}>
            {home.thumbs.map((show) => (
              <Pressable key={show.id} onPress={() => openShow(show.id)} style={styles.thumb} accessibilityRole="button" accessibilityLabel={show.title}>
                <Image source={art(show.image_url)} style={styles.thumbArt} />
                <Text style={[styles.tileSub, { color: ground("thumbs").text }]} numberOfLines={1}>{show.title}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {home?.word ? <WordCard word={home.word} onPlay={(episode) => void playEpisode(episode)} /> : null}

        {home && home.fresh.length > 0 ? (
          <View style={[styles.section, { backgroundColor: ground("fresh").bg }]}>
            <Text style={[styles.heading, { color: ground("fresh").heading, fontFamily: displayFont }]}>New episodes</Text>
            {home.fresh.map(({ episode, show }) => {
              const c = ground("fresh");
              const following = browseShow(episode.show_id)?.following;
              return (
                <View key={episode.id} style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
                  <View style={styles.cardTop}>
                    <Image source={art(episode.image_url)} style={styles.cardArt} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: c.text }]} numberOfLines={2}>{episode.title}</Text>
                      <Text style={[styles.tileSub, { color: c.muted }]} numberOfLines={1}>{episode.show_title}</Text>
                    </View>
                  </View>
                  {show?.description ? <Text style={[styles.cardDesc, { color: c.muted }]} numberOfLines={3}>{show.description}</Text> : null}
                  <View style={styles.cardActions}>
                    <Pressable
                      onPress={() => void toggleFollow(episode.show_id)}
                      style={[styles.follow, { borderColor: c.hairline }]}
                      accessibilityRole="button"
                      accessibilityLabel={following ? `Unfollow ${episode.show_title}` : `Follow ${episode.show_title}`}
                    >
                      <Text style={[styles.followText, { color: c.text }]}>{following ? "Following" : "Follow +"}</Text>
                    </Pressable>
                    <PlayCircle colors={c} label={`Play ${episode.title}`} onPress={() => void playEpisode(episode)} />
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {home && home.latest.length > 0 ? (
          <View style={[styles.section, { backgroundColor: ground("latest").bg }]}>
            {/* The mockup says "Jump back in"; the app keeps no listening history yet. */}
            <Text style={[styles.heading, { color: ground("latest").heading, fontFamily: displayFont }]}>Latest episodes</Text>
            {home.latest.map((episode, i) => (
              <EpisodeRow key={episode.id} number={i + 1} episode={episode} colors={ground("latest")} onPlay={() => void playEpisode(episode)} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

// The 16:9 lead: small square icon bottom-left, title along the bottom.
function Feature({ image, title, subtitle, live, onPress }: {
  image: string | null;
  title: string;
  subtitle: string;
  live?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.feature} accessibilityRole="button" accessibilityLabel={`${live ? "Live: " : ""}${title}`}>
      {image ? <Image source={art(image)} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      {live ? (
        <View style={[styles.badge, { backgroundColor: themes.dark.live }]}>
          <Text style={styles.badgeText}>LIVE</Text>
        </View>
      ) : null}
      {/* As in the mockup: no box, the title sits on the art over a soft navy fade. */}
      <LinearGradient
        colors={["rgba(24,51,65,0)", "rgba(24,51,65,0.55)", "rgba(24,51,65,0.92)"]}
        locations={[0, 0.45, 1]}
        style={styles.featureFoot}
      >
        {image ? <Image source={art(image)} style={styles.featureIcon} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={styles.featureTitle} numberOfLines={1}>{title}</Text>
          <Text style={styles.featureSub} numberOfLines={1}>{subtitle}</Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function ShowTile({ show, colors: c, onPress }: { show: HomeShow; colors: ThemeColors; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.tile} accessibilityRole="button" accessibilityLabel={show.title}>
      <Image source={art(show.image_url)} style={styles.tileArt} />
      <Text style={[styles.tileTitle, { color: c.text }]} numberOfLines={1}>{show.title}</Text>
      {show.description ? <Text style={[styles.tileSub, { color: c.muted }]} numberOfLines={2}>{show.description}</Text> : null}
    </Pressable>
  );
}

function HeroCard({ show, colors: c, onOpen }: { show: HomeShow; colors: ThemeColors; onOpen: (id: string) => void }) {
  return (
    <Pressable onPress={() => onOpen(show.id)} accessibilityRole="button" accessibilityLabel={show.title}>
      <Image source={art(show.image_url)} style={styles.heroArt} />
      <Text style={[styles.tileTitle, { color: c.text }]}>{show.title}</Text>
    </Pressable>
  );
}

function WordCard({ word, onPlay }: {
  word: { word: string; show: HomeShow; episode: HomeEpisode };
  onPlay: (episode: HomeEpisode) => void;
}) {
  return (
    <Pressable
      onPress={() => onPlay(word.episode)}
      style={[styles.section, { backgroundColor: SLATE.bg }]}
      accessibilityRole="button"
      accessibilityLabel={`Play ${word.episode.title}`}
    >
      <Text style={[styles.word, { color: SLATE.text, fontFamily: displayFont }]} numberOfLines={1} adjustsFontSizeToFit>
        {word.word}
      </Text>
      <View style={[styles.rule, { backgroundColor: SLATE.hairline }]} />
      <Text style={{ color: SLATE.text }}>{word.show.description ?? word.episode.title}</Text>
    </Pressable>
  );
}

function PlayCircle({ colors: c, label, onPress }: { colors: ThemeColors; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.playCircle, { backgroundColor: c.hairline }]} accessibilityRole="button" accessibilityLabel={label}>
      <View style={styles.triangle} />
    </Pressable>
  );
}

function EpisodeRow({ episode, number, colors: c, onPlay }: { episode: HomeEpisode; number?: number; colors: ThemeColors; onPlay: () => void }) {
  return (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      {number ? (
        <Text style={[styles.number, { color: c.hairline, fontFamily: displayFont }]}>{number}</Text>
      ) : (
        <Image source={art(episode.image_url)} style={styles.rowArt} />
      )}
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: c.text }]} numberOfLines={1}>{episode.title}</Text>
        <Text style={[styles.tileSub, { color: c.muted }]} numberOfLines={1}>{episode.show_title}</Text>
      </View>
      <PlayCircle colors={c} label={`Play ${episode.title}`} onPress={onPlay} />
    </View>
  );
}

const styles = StyleSheet.create({
  carousel: { borderBottomWidth: StyleSheet.hairlineWidth },
  chips: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: "700" },
  network: { paddingHorizontal: 16, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  networkText: { fontSize: 11, fontWeight: "700", letterSpacing: 1.5, lineHeight: 14 },
  networkIndent: { paddingLeft: 48 },
  liveChip: { borderRadius: 0, borderWidth: 2 },
  topBar: { flexDirection: "row", alignItems: "center", paddingLeft: 12 },
  feature: { width: "100%", aspectRatio: 16 / 9, backgroundColor: themes.dark.card, justifyContent: "flex-end" },
  featureFoot: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingHorizontal: 12, paddingBottom: 10, paddingTop: 56 },
  featureIcon: { width: 34, height: 34, borderRadius: 6 },
  featureTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", textShadowColor: "rgba(0,0,0,0.5)", textShadowRadius: 4 },
  featureSub: { color: "#FFFFFF", fontSize: 11 },
  badge: { position: "absolute", top: 10, left: 10, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  badgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  brand: { paddingHorizontal: 14, paddingVertical: 6 },
  wordmark: { width: "100%", height: undefined, aspectRatio: 2774 / 821, maxHeight: 76 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: 12, paddingBottom: 6, rowGap: 6 },
  tile: { width: "49%" },
  tileArt: { width: "100%", aspectRatio: 1, borderRadius: 8 },
  tileTitle: { fontSize: 13, fontWeight: "700", marginTop: 6 },
  tileSub: { fontSize: 12, marginTop: 2 },
  section: { paddingHorizontal: 14, paddingVertical: 16, gap: 10 },
  heroHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { fontSize: 21, fontWeight: "700" },
  heroArt: { width: "100%", aspectRatio: 16 / 10, borderRadius: 10 },
  thumbs: { flexDirection: "row", gap: 8, padding: 12 },
  thumb: { flex: 1 },
  thumbArt: { width: "100%", aspectRatio: 4 / 3, borderRadius: 8 },
  word: { fontSize: 44, fontWeight: "700", letterSpacing: 2 },
  rule: { height: 1 },
  card: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  cardTop: { flexDirection: "row", gap: 12 },
  cardArt: { width: 72, height: 72, borderRadius: 8 },
  cardDesc: { fontSize: 13, lineHeight: 18 },
  cardActions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  follow: { minHeight: 36, justifyContent: "center", paddingHorizontal: 14, borderRadius: 999, borderWidth: 1 },
  followText: { fontSize: 12, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  rowArt: { width: 44, height: 44, borderRadius: 6 },
  rowTitle: { fontSize: 14, fontWeight: "700" },
  number: { width: 22, fontSize: 17, fontWeight: "700" },
  playCircle: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  triangle: { width: 0, height: 0, borderTopWidth: 7, borderBottomWidth: 7, borderLeftWidth: 11, borderTopColor: "transparent", borderBottomColor: "transparent", borderLeftColor: "#FFFFFF", marginLeft: 3 },
});
