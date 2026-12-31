const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)][0][1];
const ctx = {};
vm.runInNewContext(script.slice(0, script.indexOf("var N = Q.length")), ctx);
test("print has ten sets of twenty separately identified questions", () => {
  const rows = ctx.Q.filter(q => q.print);
  assert.equal(rows.length, 200);
  assert.equal(new Set(rows.map(q => q.id)).size, 200);
  for (let set = 1; set <= 10; set++) {
    const group = rows.filter(q => q.set === set);
    assert.equal(group.length, 20);
    assert.ok(group.every(q => q.a[0] === q.t && /^[ぁ-ゖー]+$/.test(q.rd)));
  }
});
test("EX excludes characters used in print answers without shifting saved indices", () => {
  const ex = ctx.Q.filter(q => q.g === 7);
  assert.equal(ex.length, 94);
  assert.deepEqual(Array.from(ex.filter(q => !ctx.isActive(q)), q => q.t).sort(), ["介", "歓"].sort());
  assert.equal(ex.filter(ctx.isActive).length, 92);
  const printChars = new Set(ctx.Q.filter(q => q.print).flatMap(q => Array.from(q.a)));
  assert.ok(ex.filter(ctx.isActive).every(q => !printChars.has(q.t)));
});
