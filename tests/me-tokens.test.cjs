const { test } = require("node:test");
const assert = require("node:assert/strict");

function fakeSql(rows = []) {
  const calls = [];
  const fn = async (strings, ...values) => {
    calls.push({ text: strings.join("?"), values });
    return rows;
  };
  fn.calls = calls;
  return fn;
}

const USER = "11111111-1111-1111-1111-111111111111";
const TOKEN = "22222222-2222-2222-2222-222222222222";

test("listMyTokens is always scoped to the caller's id", async () => {
  const { listMyTokens } = await import("../lib/me-tokens.ts");
  const db = fakeSql([{ id: TOKEN, label: "mobile", scope: "read_write" }]);
  await listMyTokens(db, USER);
  assert.match(db.calls[0].text, /from api_tokens/);
  assert.match(db.calls[0].text, /where created_by =/);
  assert.deepEqual(db.calls[0].values, [USER]);
});

test("revokeMyToken sets revoked_at and is scoped to id + caller", async () => {
  const { revokeMyToken } = await import("../lib/me-tokens.ts");
  const hit = fakeSql([{ id: TOKEN }]);
  assert.equal(await revokeMyToken(hit, USER, TOKEN), true);
  assert.match(hit.calls[0].text, /update api_tokens set revoked_at = now\(\)/);
  assert.match(hit.calls[0].text, /created_by =/);
  assert.match(hit.calls[0].text, /revoked_at is null/);
  // id first, then caller id — both bound, so one user can never revoke another's token
  assert.deepEqual(hit.calls[0].values, [TOKEN, USER]);

  const miss = fakeSql([]); // not mine / already revoked
  assert.equal(await revokeMyToken(miss, USER, TOKEN), false);
});

test("revokeAllMyTokens revokes only the caller's active tokens and counts them", async () => {
  const { revokeAllMyTokens } = await import("../lib/me-tokens.ts");
  const db = fakeSql([{ id: "a" }, { id: "b" }]);
  assert.equal(await revokeAllMyTokens(db, USER), 2);
  assert.match(db.calls[0].text, /update api_tokens set revoked_at = now\(\)/);
  assert.match(db.calls[0].text, /created_by =/);
  assert.match(db.calls[0].text, /revoked_at is null/);
  assert.deepEqual(db.calls[0].values, [USER]);
});

test("browser sign-in only hands tokens to Expo Go or the NEON app scheme", async () => {
  const { allowedAppRedirect, withToken } = await import("../lib/me-tokens.ts");
  assert.equal(allowedAppRedirect("exp://192.168.1.5:8081/--/auth"), "exp://192.168.1.5:8081/--/auth");
  assert.equal(allowedAppRedirect("neonpodcasts://auth"), "neonpodcasts://auth");
  assert.equal(allowedAppRedirect("https://evil.example/steal"), null);
  assert.equal(allowedAppRedirect("javascript:alert(1)"), null);
  assert.equal(allowedAppRedirect(undefined), null);
  assert.equal(allowedAppRedirect("not a url"), null);
  assert.match(withToken("exp://h:8081/--/auth", "npt_abc"), /^exp:\/\/h:8081\/--\/auth\?token=npt_abc$/);
});

test("device token is minted for the caller as read_only", async () => {
  const { createMyDeviceToken } = await import("../lib/me-tokens.ts");
  const db = fakeSql();
  await createMyDeviceToken(db, USER, "a@x.com", "npt_x", "hash");
  assert.deepEqual(db.calls[0].values, ["hash", "mobile:a@x.com", "read_only", USER]);
});

test("agent token is caller-scoped, labeled, and stores the token hash", async () => {
  const { createAgentToken } = await import("../lib/me-tokens.ts");
  const { tokenHash } = await import("../lib/api-tokens.ts");
  // First call returns the count (below cap), second returns the insert result.
  let callIndex = 0;
  const responses = [[{ n: 0 }], [{ id: TOKEN, label: "agent:research", scope: "read_only" }]];
  const db = Object.assign(async (strings, ...values) => {
    db.calls.push({ text: strings.join("?"), values });
    return responses[callIndex++] || [];
  }, { calls: [] });
  const raw = "npt_" + "a".repeat(64);

  const created = await createAgentToken(db, USER, "research", "read_only", () => raw);

  assert.deepEqual(created, { id: TOKEN, label: "agent:research", scope: "read_only", token: raw });
  assert.deepEqual(db.calls[1].values, [await tokenHash(raw), "agent:research", "read_only", USER]);
});

test("agent token input rejects invalid labels and scopes", async () => {
  const { parseAgentTokenInput } = await import("../lib/me-tokens.ts");
  assert.deepEqual(parseAgentTokenInput({ label: " research ", scope: "read_only" }), {
    label: "research",
    scope: "read_only",
  });
  assert.equal(parseAgentTokenInput({ label: "", scope: "read_only" }), null);
  assert.equal(parseAgentTokenInput({ label: "a".repeat(41), scope: "read_only" }), null);
  assert.equal(parseAgentTokenInput({ label: "research", scope: "admin" }), null);
});
