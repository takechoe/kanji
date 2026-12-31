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
