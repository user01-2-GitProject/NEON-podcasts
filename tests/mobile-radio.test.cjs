const test = require("node:test");
const assert = require("node:assert/strict");

const load = () => import("../mobile/lib/radio.ts");

test("radio stream config becomes a playable episode", async () => {
  const { radioEpisode } = await load();
  const radio = radioEpisode("https://radio.example/live.mp3", "Night Signal");

  assert.equal(radio.audio_url, "https://radio.example/live.mp3");
  assert.equal(radio.title, "Night Signal");
  assert.equal(radio.show_title, "Live radio stream");
});

test("the radio slot stays hidden without a safe stream URL", async () => {
  const { radioEpisode } = await load();

  assert.equal(radioEpisode(undefined), null);
  assert.equal(radioEpisode("file:///tmp/radio.mp3"), null);
  assert.equal(radioEpisode("not a URL"), null);
});
