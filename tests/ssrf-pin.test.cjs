const { test } = require("node:test");
const assert = require("node:assert/strict");

// F6 hardening: the connect is pinned to the public IP(s) validated up front,
// so DNS can't rebind to a private address between the safety check and the
// socket connect.
test("pinnedLookup only ever yields the pre-validated public address", async () => {
  const { pinnedLookup } = await import("../lib/fetch-page.ts");

  // Mixed answer: the public IP is kept, the private one is dropped.
  const lookup = pinnedLookup(["93.184.216.34", "10.0.0.5"]);

  const single = await new Promise((resolve, reject) =>
    lookup("sneaky.test", undefined, (err, address, family) =>
      err ? reject(err) : resolve({ address, family })),
  );
  assert.equal(single.address, "93.184.216.34");
  assert.equal(single.family, 4);

  const all = await new Promise((resolve, reject) =>
    lookup("sneaky.test", { all: true }, (err, addrs) => (err ? reject(err) : resolve(addrs))),
  );
  assert.deepEqual(all, [{ address: "93.184.216.34", family: 4 }]);
});

test("pinnedLookup refuses to connect when nothing public remains (rebind to private)", async () => {
  const { pinnedLookup } = await import("../lib/fetch-page.ts");
  const lookup = pinnedLookup(["10.0.0.5", "169.254.169.254"]);
  await assert.rejects(
    () => new Promise((resolve, reject) =>
      lookup("rebind.test", undefined, (err, address) => (err ? reject(err) : resolve(address)))),
    /no public address/,
  );
});
