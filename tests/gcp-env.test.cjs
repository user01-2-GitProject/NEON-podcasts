const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const script = path.join(__dirname, "..", "scripts", "gcp-env.sh");

function render(dotenv) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gcp-env-"));
  const file = path.join(dir, ".env.production");
  fs.writeFileSync(file, dotenv);
  try {
    return execFileSync("bash", [script, file], { encoding: "utf8" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("gcp-env pins the outbound fetch timeout when the dotenv omits it", () => {
  const out = render('AUTH_SECRET="x"\n');
  assert.match(out, /^OUTBOUND_FETCH_TIMEOUT_MS: "180000"$/m);
});

test("gcp-env keeps a timeout set in the dotenv and does not add a second one", () => {
  const out = render('OUTBOUND_FETCH_TIMEOUT_MS="240000"\n');
  assert.match(out, /^OUTBOUND_FETCH_TIMEOUT_MS: "240000"$/m);
  assert.equal(out.match(/^OUTBOUND_FETCH_TIMEOUT_MS:/gm).length, 1);
});
