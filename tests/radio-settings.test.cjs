const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: "commonjs", moduleResolution: "node" });
process.env.APP_PASSWORD = process.env.APP_PASSWORD || "test-password";
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgres://test:test@localhost:5432/test";

const root = path.resolve(__dirname, "..");

function loadTs(rel) {
  const tsx = require(path.join(root, "node_modules/tsx/dist/cjs/api/index.cjs"));
  tsx.register();
  return require(path.join(root, rel));
}

async function loadFresh(rel) {
  const tsx = require(path.join(root, "node_modules/tsx/dist/cjs/api/index.cjs"));
  tsx.register();
  const abs = path.join(root, rel);
  try { delete require.cache[require.resolve(abs)]; } catch {}
  return require(abs);
}

test("radioConfigFrom normalizes http(s) urls and drops invalid values", () => {
  const { radioConfigFrom, SETTING_KEYS } = loadTs("lib/settings.ts");
  assert.deepEqual(radioConfigFrom({}), { url: null, label: null });
  assert.deepEqual(radioConfigFrom({ [SETTING_KEYS.radioStreamUrl]: "https://example.com/live.mp3", [SETTING_KEYS.radioStreamLabel]: "NEON Radio" }), { url: "https://example.com/live.mp3", label: "NEON Radio" });
  assert.deepEqual(radioConfigFrom({ [SETTING_KEYS.radioStreamUrl]: "javascript:alert(1)", [SETTING_KEYS.radioStreamLabel]: "Bad" }), { url: null, label: null });
  assert.deepEqual(radioConfigFrom({ [SETTING_KEYS.radioStreamUrl]: "ftp://example.com/stream" }), { url: null, label: null });
});

test("public radio endpoint returns configured slot", async () => {
  const { radioConfigFrom, SETTING_KEYS } = loadTs("lib/settings.ts");
  const dbPath = path.join(root, "lib/db.ts");
  const settingsPath = path.join(root, "lib/settings.ts");
  const routePath = path.join(root, "app/api/radio/route.ts");
  const origDb = fs.readFileSync(dbPath, "utf8");
  const rows = [{ key: SETTING_KEYS.radioStreamUrl, value: "https://radio.example/stream.mp3" }, { key: SETTING_KEYS.radioStreamLabel, value: "Test Radio" }];
  fs.writeFileSync(dbPath, `export const sql = async () => ${JSON.stringify(rows)};\nexport const getSql = () => sql;\n`);
  try {
    for (const p of [dbPath, settingsPath, routePath]) { try { delete require.cache[require.resolve(p)]; } catch {} }
    const mod = await loadFresh("app/api/radio/route.ts");
    const res = await mod.GET();
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.radio, { url: "https://radio.example/stream.mp3", label: "Test Radio" });
  } finally {
    fs.writeFileSync(dbPath, origDb);
    for (const p of [dbPath, settingsPath, routePath]) { try { delete require.cache[require.resolve(p)]; } catch {} }
  }
});

test("radio settings routes are owner-only and persist sanitized config", async () => {
  const { SETTING_KEYS } = loadTs("lib/settings.ts");
  const dbPath = path.join(root, "lib/db.ts");
  const ownerPath = path.join(root, "lib/token-owner.ts");
  const settingsPath = path.join(root, "lib/settings.ts");
  const routePath = path.join(root, "app/api/settings/radio/route.ts");
  const origDb = fs.readFileSync(dbPath, "utf8");
  const origOwner = fs.readFileSync(ownerPath, "utf8");
  const writes = [];
  const rows = [];
  fs.writeFileSync(ownerPath, `export const ownerId = async () => globalThis.__TEST_OWNER__ ? "owner-1" : null;\n`);
  fs.writeFileSync(dbPath, `
export const sql = async (strings, ...values) => {
  const q = String(strings?.join ? strings.join("?") : strings).toLowerCase();
  globalThis.__RADIO_WRITES__ = globalThis.__RADIO_WRITES__ || [];
  globalThis.__RADIO_WRITES__.push({ q, values });
  const rows = globalThis.__RADIO_ROWS__ || [];
  if (q.includes("select key, value from app_settings")) return rows;
  if (q.includes("delete from app_settings where key =")) {
    const key = values[0];
    globalThis.__RADIO_ROWS__ = rows.filter((r) => r.key !== key);
    return [];
  }
  if (q.includes("insert into app_settings")) {
    const [key, value] = values;
    const next = rows.filter((r) => r.key !== key);
    next.push({ key, value });
    globalThis.__RADIO_ROWS__ = next;
    return [];
  }
  return [];
};
export const getSql = () => sql;
`);
  globalThis.__RADIO_ROWS__ = rows;
  globalThis.__RADIO_WRITES__ = writes;
  try {
    for (const p of [dbPath, ownerPath, settingsPath, routePath]) { try { delete require.cache[require.resolve(p)]; } catch {} }
    let mod = await loadFresh("app/api/settings/radio/route.ts");
    globalThis.__TEST_OWNER__ = false;
    let res = await mod.GET();
    assert.equal(res.status, 403);
    res = await mod.POST(new Request("http://test/api/settings/radio", { method: "POST", body: JSON.stringify({ url: "https://example.com" }) }));
    assert.equal(res.status, 403);

    globalThis.__TEST_OWNER__ = true;
    for (const p of [dbPath, ownerPath, settingsPath, routePath]) { try { delete require.cache[require.resolve(p)]; } catch {} }
    mod = await loadFresh("app/api/settings/radio/route.ts");
    res = await mod.POST(new Request("http://test/api/settings/radio", { method: "POST", body: JSON.stringify({ url: "javascript:alert(1)" }) }));
    assert.equal(res.status, 400);

    res = await mod.POST(new Request("http://test/api/settings/radio", { method: "POST", body: JSON.stringify({ url: "https://stream.example/live", label: "My Radio" }) }));
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.radio, { url: "https://stream.example/live", label: "My Radio" });
    assert.ok(globalThis.__RADIO_WRITES__.some((w) => w.q.includes("insert into app_settings") && w.values.includes("radio_stream_url")));
  } finally {
    delete globalThis.__TEST_OWNER__;
    delete globalThis.__RADIO_ROWS__;
    delete globalThis.__RADIO_WRITES__;
    fs.writeFileSync(dbPath, origDb);
    fs.writeFileSync(ownerPath, origOwner);
    for (const p of [settingsPath, routePath, dbPath, ownerPath]) { try { delete require.cache[require.resolve(p)]; } catch {} }
  }
});
