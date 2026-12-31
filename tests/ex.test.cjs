const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)][0][1];
const data = {};
vm.runInNewContext(script.slice(0, script.indexOf("var N = Q.length")), data);
const elementary = data.Q.filter(q => q.g >= 1 && q.g <= 6);
const ex = data.Q.filter(q => q.g === 7);

test("elementary grade counts and EX are distinct", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(g => elementary.filter(q => q.g === g).length),
    [80, 160, 200, 202, 193, 191]);
  const base = new Set(elementary.map(q => q.t));
  assert.equal(base.size, 1026);
  assert.equal(ex.length, 94);
  assert.equal(new Set(ex.map(q => q.t)).size, ex.length);
  assert.ok(ex.every(q => !base.has(q.t)));
});

test("EX questions have a target, answer and kana reading", () => {
  for (const q of ex) {
    assert.equal(q.t.length, 1);
    assert.ok(q.a.includes(q.t), q.t);
    assert.match(q.rd, /^[ぁ-ゖー]+$/, q.t);
  }
});

test("old default settings do not automatically include EX", () => {
  const code = script.slice(script.indexOf("function loadOpts()"), script.indexOf("function curOpts()"));
  const store = new Map([["opts", JSON.stringify({ grades: [5], mode: "seq", limit: 10 })]]);
  const elements = {};
  const context = {
    GRADES: [1, 2, 3, 4, 5, 6, 7], WHO: "local", B_OPT: "opts",
    $: id => elements[id] || (elements[id] = { checked: false, value: "" }),
    nk: key => key, lsGet: key => store.get(key) || null,
    lsSet: (key, value) => store.set(key, value),
    renderGradeBoxes: grades => { context.grades = Array.from(grades); },
    setKind: () => {}
  };
  vm.runInNewContext(code, context);
  context.loadOpts();
  assert.deepEqual(context.grades, [1, 2, 3, 4, 5, 6]);
  assert.equal(elements["m-rnd"].checked, true);
  assert.equal(JSON.parse(store.get("opts")).mode, "rnd");
});
