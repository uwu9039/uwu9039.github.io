// Run with two local CommonJS bundles of ECharts src/util/number.ts.
// The browser reads pie.json instead. This script never overwrites that data.
const { strict: assert } = require("node:assert");
const { performance } = require("node:perf_hooks");
const { resolve } = require("node:path");
const { timings } = require("./pie.json");

const args = process.argv.slice(2);
if (args.length !== 2) {
  console.error("Usage: node reproduce.cjs ./before.cjs ./after.cjs");
  process.exit(1);
}
const [old, next] = args.map(file => require(resolve(file)).getPercentSeats);
assert.equal(typeof old, "function");
assert.equal(typeof next, "function");

let seed = 270219;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2**32;
}

let checked = 0;
function check(values, precision) {
  const before = values.slice();
  const actual = next(values, precision);
  assert.deepEqual(values, before);
  assert.deepEqual(actual, old(values, precision));
  assert.deepEqual(values, before);
  checked++;
}

for (const list of [[1e308, 1e308], [0, 0, 0], [null, 0, NaN, undefined, "-"],
                    [1, 0, 1, NaN, 1], [1, 1, 1, 1, 1, 1]]) {
  for (let i = 0; i < 3; i++) check(list, i);
}
for (let j = 0; j < 20000; j++) {
  const length = Math.floor(random() * 120);
  const values = Array.from({ length }, (_, i) => {
    switch (j % 7) {
      case 0: return 1;
      case 1: return Math.floor(random() * 8);
      case 2: return (random() - 0.4) * 98765;
      case 3: return i % 4 === 1 ? NaN : i % 7 === 3 ? undefined : random() * 100;
      case 4: return random() < .6 ? 0 : random() * 123.45;
      case 5: return 1e-10 * (i + 1);
      default: return i % 5 ? 1 : 3;
    }
  });
  check(values, Math.floor(j / 7) % 7);
}

let checksum = 0;
function time(fn, values, count) {
  const t = performance.now();
  for (let i = 0; i < count; i++) checksum += fn(values, 2)[0];
  return (performance.now() - t) / count;
}

const results = [];
for (const { n, callsPerBatch } of timings) {
  const values = Array.from({ length: n }, (_, i) => i % 13 + 1);
  check(values, 2);
  const times = [[], []];
  for (let i = 0; i < 13; i++) {
    for (const j of [i % 2, 1 - (i % 2)]) {
      const duration = time(j ? next : old, values, callsPerBatch);
      if (i >= 4) times[j].push(duration);
    }
  }
  const [before, after] = times.map(values => values.sort((a, b) => a - b)[4]);
  results.push({ n, callsPerBatch, before, after, ratio: before / after });
}
console.log({ checked, checksum, node: process.version, platform: process.platform });
console.table(results);
