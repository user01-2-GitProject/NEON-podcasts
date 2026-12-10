import { useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { ErrorBanner, ListMessage } from "../../components";
import { LiveHero } from "../../components/LiveHero";
import { absoluteUrl, api, showByToken } from "../../lib/api";
import { displayFont } from "../../lib/fonts";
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
    <View style={{ flex: 1, backgroundColor: top.bg }}>
      <View style={[styles.carousel, { borderBottomColor: top.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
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

        {error && data ? <ErrorBanner message="Couldn't refresh. Showing the last load." onRetry={() => void refresh()} /> : null}

        <LiveHero onPress={() => router.push("/live")} />

        {!live && feature ? (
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

        {/* Clips: tall 9:16 tiles (vertical-video size), only ever in this sideways row. */}
        {home && home.grid.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={CLIP_W + 8}
            decelerationRate="fast"
            style={{ backgroundColor: ground("grid").bg }}
            contentContainerStyle={styles.clips}
          >
            {home.grid.map((show) => (
              <Pressable key={show.id} onPress={() => openShow(show.id)} style={styles.clip} accessibilityRole="button" accessibilityLabel={show.title}>
                <Image source={art(show.image_url)} style={styles.fill} resizeMode="cover" />
              </Pressable>
            ))}
          </ScrollView>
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
    <Pressable onPress={onPress} style={styles.feature} accessibilityRole="button" accessibilityLabel={`${live ? "Live: " : ""}${title}, ${subtitle}`}>
      {image ? <Image source={art(image)} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
