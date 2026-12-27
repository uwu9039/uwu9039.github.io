// Optional browser checks. Playwright is a development dependency only.
const { strict: assert } = require("node:assert");
const { basename, resolve } = require("node:path");
const pw = require("playwright");
const origin = "https://lab.test";
const files = new Set(["index.html", "cat.svg", "lab.css", "models.js", "lab.js",
  "pixels.js", "views.js", "projects.js", "pie.json"]);

async function check(engine) {
  const browser = await pw[engine].launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      const file = basename(url.pathname) || "index.html";
      if (url.origin !== origin || !files.has(file)) return route.abort();
      return route.fulfill({ path: resolve(__dirname, "..", file) });
    });
    async function expectValue(value) {
      await page.waitForFunction(expected => document.getElementById("value")?.textContent === expected, value);
    }

    await page.goto(origin + "/");
    await expectValue("6 / 9");
    const end = await page.evaluate(() => {
      // A history update for each input used to cause WebKit to drop later changes.
      const slider = document.getElementById("angle");
      for (let i = 0; i < 500; i++) {
        slider.value = i % 91;
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      }
      slider.dispatchEvent(new Event("change", { bubbles: true }));
      return location.hash;
    });
    assert.equal(end, "#leaflet?angle=44");
    await page.locator('#switch button[value="1"]').click();
    await expectValue("0 / 9");
    await page.locator("#language").click();
    await page.reload();
    await expectValue("0 / 9");
    assert.equal(await page.locator("#angle").inputValue(), "44");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");

    await page.locator("#tab-fabric").click();
    await expectValue("50 px");
    await page.locator("#align").selectOption("2");
    await expectValue("100 px");
    await page.locator("#height").check();
    await expectValue("0 px");
    const positions = await page.evaluate(() => ["native", "imported"].map(id => {
      const r = document.querySelector("#" + id + " rect").getBoundingClientRect();
      return r.left + r.width / 2;
    }));
    assert.ok(Math.abs(positions[0] - positions[1]) < .05);

    await page.locator("#tab-echarts").click();
    await expectValue("71.40×");
    await page.locator("#sample").press("Home");
    assert.equal(await page.locator("#sample-out").textContent(), "8");

    await page.locator("#tab-pygments").click();
    await expectValue("0 / 8");
    const shelf = new URL(await page.locator("#shelf").getAttribute("href"));
    assert.equal(shelf.searchParams.get("find"), "pygments/lexers/configs.py");
    assert.equal(shelf.searchParams.get("lang"), "en");
    assert.match(await page.locator("#evidence").textContent(), /#3817 merged/);
    await page.locator('#switch button[value="1"]').click();
    await expectValue("8 / 8");
    await page.locator("#doubled").check();
    await expectValue("0 / 0");
    await page.goBack();
    await page.waitForFunction(() => document.getElementById("sample-out")?.textContent === "8");
    await page.goForward();
    await expectValue("0 / 0");

    for (const width of [320, 390, 800, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
    console.log(engine, browser.version(), "passed");
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const name of ["chromium", "firefox", "webkit"]) await check(name);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
