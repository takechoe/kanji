const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)][0][1];
function setup() {
  const code = script.slice(script.indexOf("function stat(t)"), script.indexOf("function weakKey(i)"));
  const ctx = { ST: {}, Q: [{ t: "字" }], N: 1, UNL_MS: 30 * 86400000, keyOf: q => q.id || q.t, saveStats() {} };
  vm.runInNewContext(code, ctx);
  return ctx;
}
test("mistakes set the flag, manual changes persist until the next mistake", () => {
  const c = setup();
  assert.equal(c.isWeak(0), false);
  c.record(0, false);
  assert.equal(c.isWeak(0), true);
  c.setWeak(0, false);
  c.record(0, true);
  assert.equal(c.isWeak(0), false);
  c.record(0, false);
  assert.equal(c.isWeak(0), true);
  c.setWeak(0, true);
  c.record(0, true);
  assert.equal(c.isWeak(0), true);
});
test("undo restores the previous flag and manual-only flags are retained", () => {
  const c = setup();
  c.setWeak(0, true);
  const prev = c.record(0, false);
  c.unrecord(0, false, prev.u, prev.f);
  assert.equal(c.isWeak(0), true);
  c.setWeak(0, false);
  assert.equal(c.stat("字").f, -1);
});
