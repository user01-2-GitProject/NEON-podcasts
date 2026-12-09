const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");

const load = () => import("../mobile/lib/home.ts");
const show = (id, title, over = {}) => ({
  id, title, description: `${title} description`, is_official: true, image_url: `/art/${id}`, ...over,
});
const episode = (id, s, title = `Episode ${id}`) => ({
  id, title, show_id: s.id, show_title: s.title, is_official: s.is_official, image_url: s.image_url, published_at: null,
});

const dose = show("a", "District Daily Dose");
const hands = show("b", "5:01 Diamond Hands");
const history = show("c", "Rarely Make History");
const parents = show("d", "4 Season Parenting");
const community = show("e", "Somebody's Show", { is_official: false });
const paused = show("f", "The Going Rate");
const rails = {
  your_shows: [community, dose],
  official: [dose, hands, history, parents, paused],
  everything: [dose, hands, history, parents, community, paused],
  fresh_episodes: [
    episode("1", dose, "Fifteen Unanswered"), episode("2", hands), episode("3", history),
    episode("4", community), episode("5", paused),
  ],
};

test("the genre carousel opens All, News, LIVE, Sports, Comedy and carries the mockup's shelves in order", async () => {
  const { GENRES } = await load();
  assert.deepEqual(GENRES.map((g) => g.label), [
    "All", "News", "LIVE", "Sports", "Comedy", "Tech", "Entertainment", "True Crime",
    "Global", "H&G", "History", "Business", "Culture", "Opinion",
  ]);
});

test("All lists official shows first, once each, and never a paused show", async () => {
  const { buildHome } = await load();
  const home = buildHome(rails, "all");
  assert.deepEqual(home.grid.map((s) => s.id), ["a", "b", "c", "d", "e"]);
  assert.equal(home.hero.id, "e");
  assert.equal(home.feature.id, "1");
  assert.deepEqual(home.heroRows.map((e) => e.id), ["2", "3", "4"]);
  assert.deepEqual(home.latest.map((e) => e.id), ["1", "2", "3", "4"]);
  assert.equal(home.thumbs.length, 2);
  assert.equal(home.word.word, "FIFTEEN");
  assert.equal(home.empty, false);
});

test("a genre filters shows and episodes; community shows cannot borrow an official genre", async () => {
  const { buildHome, genresFor } = await load();
  const sports = buildHome(rails, "sports");
  assert.deepEqual(sports.grid.map((s) => s.id), ["a"]);
  assert.deepEqual(sports.latest.map((e) => e.id), ["1"]);
  assert.equal(sports.hero.id, "a");
  assert.deepEqual(genresFor({ title: "District Daily Dose", is_official: false }), []);
  assert.equal(buildHome(rails, "opinion").empty, true);
});

test("no data builds an empty home", async () => {
  const { buildHome } = await load();
  const home = buildHome({ your_shows: [], official: [], everything: [], fresh_episodes: [] }, "all");
  assert.equal(home.empty, true);
  assert.equal(home.feature, null);
  assert.equal(home.hero, null);
  assert.equal(home.word, null);
});

test("sections alternate grounds, and the cream-led home is the navy-led one flipped", async () => {
  const { groundFor } = await load();
  const order = ["carousel", "grid", "hero", "thumbs", "word", "fresh", "latest"];
  assert.deepEqual(order.map((s) => groundFor(s, "dark")), ["dark", "light", "dark", "light", "slate", "dark", "light"]);
  assert.deepEqual(order.map((s) => groundFor(s, "light")), ["light", "dark", "light", "dark", "slate", "light", "dark"]);
});

test("the waveform is stable per episode and tracks progress", async () => {
  const { waveform, playedBars } = await load();
  const bars = waveform("abc", 40);
  assert.equal(bars.length, 40);
  assert.deepEqual(bars, waveform("abc", 40));
  assert.ok(bars.every((h) => h >= 0.3 && h <= 1));
  assert.equal(playedBars(30, 60, 40), 20);
  assert.equal(playedBars(5, 0, 40), 0);
  assert.equal(playedBars(90, 60, 40), 40);
});

test("the app shell matches the mockup", () => {
  const read = (p) => readFileSync(p, "utf8");
  const tabs = read("mobile/components/AppChrome.tsx");
  const labels = [...tabs.matchAll(/\{ href: "[a-z/]+", label: "([A-Za-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(labels, ["Home", "Browse", "LIVE", "Library", "Create"]);
  assert.match(tabs, /<MiniPlayer \/>[\s\S]*styles\.nav/);
  // Footer + profile circle on every page; Settings only reachable via Profile.
  assert.match(read("mobile/app/(tabs)/_layout.tsx"), /tabBar=\{\(\) => <Footer \/>\}/);
  const root = read("mobile/app/_layout.tsx");
  assert.match(root, /<Footer \/>/);
  assert.match(root, /<AppHeader/);
  assert.match(read("mobile/app/(tabs)/_layout.tsx"), /header: \(\) => <AppHeader \/>/);
  assert.ok(!existsSync("mobile/app/(tabs)/settings.tsx"));
  assert.match(tabs, /accessibilityLabel="Settings"/);
  assert.ok(existsSync("mobile/app/(tabs)/create.tsx"));
  const home = read("mobile/app/(tabs)/index.tsx");
  assert.match(home, /NEONspelledout\.png/);
  assert.doesNotMatch(home, /setPreference/);
  const bar = read("mobile/components.tsx");
  assert.match(bar, /accessibilityLabel="Pause"/);
  assert.match(bar, /accessibilityLabel="Play"/);
  assert.equal(JSON.parse(read("mobile/app.json")).expo.userInterfaceStyle, "automatic");
});
