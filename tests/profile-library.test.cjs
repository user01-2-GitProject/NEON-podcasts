const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const path = require("node:path");

const page = fs.readFileSync(path.join(__dirname, "../app/subscriptions/page.tsx"), "utf8");

test("Library shows favorites and the signed-in user's shows", () => {
  assert.match(page, /<h2[^>]*>Library<\/h2>/);
  assert.match(page, /<h3>Favorites<\/h3>/);
  assert.match(page, /<h3 style=\{\{ marginTop: 28 \}\}>My Shows<\/h3>/);
  assert.match(page, /where user_id = \(select id from users where email = \$\{email\}/);
  assert.match(page, /href=\{`\/shows\/\$\{show\.id\}`\}/);
});
