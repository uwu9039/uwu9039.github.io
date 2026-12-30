import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { examples, ranges, decode, encode, svgView, stringView } from "../models.js";
import { projects, shelfURL } from "../projects.js";

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test("every bookshelf opens the exact file at a fixed revision", () => {
  for (const project of Object.values(projects)) {
    for (const lang of ["zh", "en"]) {
      const url = new URL(shelfURL(project, lang));
      assert.equal(url.origin + url.pathname, "https://uwu9039.github.io/repotown/");
      const params = url.searchParams;
      assert.equal(params.get("lang"), lang);
      assert.equal(params.get("open"), "1");
      assert.equal(params.get("library"), "1");
      assert.match(params.get("repo"), /^[^/]+\/[^/]+\/commit\/[0-9a-f]{40}$/);
      assert.equal("https://github.com/" + params.get("repo"), project.merged || project.diff);
      assert.equal(params.get("find"), project.file);
    }
  }
  assert.match(projects.pygments.merged, /^https:\/\/github.com\/pygments\/pygments\/commit\//);
});

test("project hashes round-trip in both languages", () => {
  assert.deepEqual(Object.keys(examples), Object.keys(projects));
  for (const [id, example] of Object.entries(examples)) {
    for (const lang of ["zh", "en"]) {
      for (const state of [example, ...[0, 1].map(k =>
        Object.fromEntries(Object.keys(example).map(name => [name, ranges[name][k]])))]) {
        assert.deepEqual(decode(encode({ id, state, lang })), { id, state, lang });
      }
    }
    assert.equal(encode({ id, state: example, lang: "zh" }), "#" + id);
    assert.match(projects[id].diff, /^https:\/\/github\.com\/uwu9039\/[^/]+\/commit\/[0-9a-f]{40}$/);
  }
});

test("only known settings are read and numbers stay in range", () => {
  assert.deepEqual(decode("#__proto__?angle=999&lang=it&other=1&patch=x"), {
    id: "pygments", lang: "zh", state: { ...examples.pygments },
  });
  assert.deepEqual(decode("#fabric?width=0&height=-1&align=1.4&patch=3").state,
    { width: 102, height: 100, align: 1, patch: 1 });
  assert.equal(decode("#echarts?sample=00").state.sample, 0);
  assert.deepEqual(decode("#%3Cscript%3E?angle=1e2&lang=en"), { id: "pygments", lang: "en", state: examples.pygments });
  assert.deepEqual(decode("#leaflet?angle=45&lang=en"), { id: "pygments", lang: "en", state: examples.pygments });
  assert.equal(decode("#pygments?blanks=2&spaces=2&width=200").state.width, undefined);
});

test("an unscaled centered SVG shifts by 50 viewport units", () => {
  assert.deepEqual(svgView(examples.fabric), { scale: 1, shift: 50, expected: 60, actual: 10, delta: 50 });
});

test("all alignment settings, including the 1 px height control", () => {
  for (let width = 102; width <= 300; width++) {
    for (const height of [100, 101]) for (const align of [0, 1, 2]) {
      const params = { width, height, align };
      const orig = svgView({ ...params, patch: 0 });
      const fixed = svgView({ ...params, patch: 1 });
      const x = height / 10 + [0, (width-height)/2, width-height][align];
      close(orig.expected, x);
      close(orig.delta, height === 101 ? 0 : x - 10);
      close(fixed.actual, x);
      close(fixed.delta, 0);
    }
  }
});

test("TOML continuation whitespace depends on the line-ending escape", () => {
  for (let spaces = 0; spaces <= 6; spaces++) for (let blanks = 0; blanks <= 3; blanks++) {
    for (const doubled of [0, 1]) {
      const params = { spaces, blanks, doubled };
      const old = stringView({ ...params, patch: 0 });
      const next = stringView({ ...params, patch: 1 });
      assert.equal(old.source, next.source);
      assert.equal(old.whitespace, (doubled || spaces) ? 0 : 1);
      assert.equal(next.whitespace, doubled ? 0 : spaces + blanks + 5);
      assert.equal(next.expected, next.whitespace);
      for (const v of [old, next]) {
        assert.equal(v.tokens.map(([ch]) => ch).join(""), v.source);
        assert.equal(v.tokens.filter(([, kind]) => kind === "space").length, v.whitespace);
      }
    }
  }
});

test("each timing has an input size and positive samples for both versions", () => {
  const data = JSON.parse(readFileSync(new URL("../pie.json", import.meta.url), "utf8"));
  assert.equal(data.checked, 20023);
  assert.equal(data.timings.length, ranges.sample[1] + 1);
  assert.deepEqual(data.timings.map(t => t.n), [8, 32, 100, 500, 2000, 5000, 10000, 20000]);
  for (const { n, callsPerBatch, before, after } of data.timings) {
    assert.equal(callsPerBatch, Math.ceil(30000 / n**1.3));
    assert.ok(before > 0 && after > 0);
  }
  assert.equal(projects.echarts.diff.split("/").at(-1), data.patch);
});
