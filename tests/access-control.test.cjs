const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");

// Loads a route module from source with its imports swapped for test doubles,
// mirroring tests/show-image.test.cjs. Regression cover for the access-control
// fix: owner-private GET reads must not be readable by non-owner callers, since
// middleware only enforces owner on mutations (every GET reaches the handler).
function loadRoute(file, modules) {
  const source = readFileSync(file, "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  new Function("require", "exports", compiled)((name) => {
    if (!(name in modules)) throw new Error(`unexpected import ${name}`);
    return modules[name];
  }, exports);
  return exports;
}

const ID = "11111111-1111-4111-8111-111111111111";
const params = (id) => ({ params: Promise.resolve({ id }) });
const sqlReturning = (rows) => async () => rows;

function briefingsGET(isOwner) {
  return loadRoute("app/api/shows/[id]/briefings/route.ts", {
    "next/server": require("next/server"),
    "@/lib/db": { sql: sqlReturning([{ id: "b1", content_md: "SECRET SOURCE" }]) },
    "@/lib/documents": { extractDocumentText: async () => ({ text: "" }) },
    "@/lib/fetch-page": { fetchPageText: async () => ({ text: "" }) },
    "@/lib/token-owner": { isOwnerRequest: async () => isOwner },
  }).GET;
}

function scriptGET(isOwner) {
  return loadRoute("app/api/episodes/[id]/script/route.ts", {
    "@/lib/db": { sql: sqlReturning([{ title: "T", script: "DRAFT SCRIPT", show_notes: "" }]) },
    "@/lib/token-owner": { isOwnerRequest: async () => isOwner },
  }).GET;
}

function showGET(isOwner) {
  return loadRoute("app/api/shows/[id]/route.ts", {
    "next/server": require("next/server"),
    "@/lib/db": { sql: sqlReturning([{ id: ID, title: "Show", rss_token: "feed-secret-123" }]) },
    "@/lib/cadence": { firstSlot: () => null, isCadence: () => false },
    "@/lib/schedule": { scheduleError: () => null },
    "@/lib/show-image": { parseImageUrl: () => null },
    "@/lib/storage": { getStorage: () => ({}) },
    "@/lib/token-owner": { isOwnerRequest: async () => isOwner },
  }).GET;
}

const req = () => new Request(`https://app.test/api/shows/${ID}/x`);

test("briefings GET is forbidden for non-owner callers", async () => {
  const res = await briefingsGET(false)(req(), params(ID));
  assert.equal(res.status, 403);
});

test("briefings GET serves the owner", async () => {
  const res = await briefingsGET(true)(req(), params(ID));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.briefings[0].content_md, "SECRET SOURCE");
});

test("episode script GET is 404 for non-owner callers (no content leak)", async () => {
  const res = await scriptGET(false)(req(), params(ID));
  assert.equal(res.status, 404);
  assert.doesNotMatch(await res.text(), /DRAFT SCRIPT/);
});

test("episode script GET serves the owner", async () => {
  const res = await scriptGET(true)(req(), params(ID));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /DRAFT SCRIPT/);
});

test("show GET hides rss_token from non-owner callers", async () => {
  const res = await showGET(false)(req(), params(ID));
  const body = await res.json();
  assert.equal(body.show.title, "Show");
  assert.equal(body.show.rss_token, undefined);
});

test("show GET returns rss_token to the owner", async () => {
  const res = await showGET(true)(req(), params(ID));
  const body = await res.json();
  assert.equal(body.show.rss_token, "feed-secret-123");
});
