// Run: node tests/handwriting.test.js
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../handwriting.js"), "utf8"), ctx);
const ref = [Array.from({length:24}, (_, i) => [i/23, 0.5])];
const ink = [Array.from({length:24}, (_, i) => [300*i/23, 150])];
assert.equal(ctx.compareInk([], ref).ok, false);
assert.equal(ctx.compareInk(ink, []).ok, false);
assert.equal(ctx.compareInk(ink, ref).ok, true);
assert.equal(ctx.compareInk([...ink, ...ink], ref).ok, false);
assert.equal(ctx.compareInk([[[0,0],[0,0]]], ref).ok, false);
console.log("handwriting tests passed");
