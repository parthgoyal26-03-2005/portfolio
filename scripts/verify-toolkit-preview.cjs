const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");
const base = process.argv[2] || "http://localhost:3101";

async function main() {
  const output = path.resolve("artifacts/toolkit-review");
  await fs.mkdir(output, { recursive: true });
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch(base)).ok) break; } catch { /* Preview startup. */ }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, ignoreDefaultArgs: ["--hide-scrollbars"] });
  const report = { layouts: [], checks: [], errors: [] };
  try {
    const page = await browser.newPage();
    page.on("pageerror", error => report.errors.push(error.message));
    for (const [width, height] of [[1440, 900], [390, 844], [320, 740]]) {
      console.log(`Toolkit review ${width}x${height}`);
      await page.setViewportSize({ width, height });
      await page.goto(`${base}/design/toolkit`, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      for (const [id, name] of [["rails", "Kinetic Rails"], ["library", "Stack Library"], ["shelves", "Category Slider"]]) {
        await page.getByRole("tab", { name: new RegExp(name) }).click();
        await page.waitForFunction(id => document.querySelector("[data-direction]")?.dataset.direction === id, id);
        await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0), undefined, { timeout: 20000 });
        assert.ok(await page.locator("img").evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0)));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
        if (id === "rails") {
          const track = page.locator('[data-rail-track]').first();
          await page.mouse.move(0, 0);
          const before = await track.evaluate(el => getComputedStyle(el).transform);
          await page.waitForTimeout(300);
          assert.notEqual(await track.evaluate(el => getComputedStyle(el).transform), before);
          await page.getByRole("region", { name: "Technology logos, row 1" }).focus();
          assert.equal(await track.evaluate(el => getComputedStyle(el).animationPlayState), "paused");
          assert.equal(await page.getByRole("region", { name: "Technology logos, row 1" }).evaluate(el => getComputedStyle(el).overflowX), "clip");
          await page.getByRole("region", { name: "Technology logos, row 1" }).evaluate(el => el.blur());
        }
        if (id === "library") {
          assert.equal(await page.locator('[class*="libraryGrid"] button').count(), 30);
          await page.getByRole("group", { name: "Technology category" }).getByRole("button", { name: "Backend", exact: true }).click();
          assert.equal(await page.locator('[class*="libraryGrid"] button').count(), 7);
          await page.getByRole("searchbox").fill("Python");
          assert.equal(await page.locator('[class*="libraryGrid"] button').count(), 1);
          await page.getByRole("button", { name: "Python", exact: true }).click();
          assert.equal(await page.locator('footer[aria-live] strong').innerText(), "Python");
          await page.getByRole("searchbox").fill("not-a-technology");
          assert.ok(await page.getByRole("status").isVisible());
          await page.getByRole("searchbox").clear();
          await page.getByRole("group", { name: "Technology category" }).getByRole("button", { name: "All", exact: true }).click();
        }
        if (id === "shelves") {
          await page.getByRole("button", { name: "Next category", exact: true }).click();
          assert.ok(await page.getByRole("group", { name: "Technology category" }).getByRole("button", { name: /Backend/ }).getAttribute("aria-pressed") === "true");
          await page.getByRole("button", { name: "Show DevOps & tools", exact: true }).click();
          assert.ok(await page.getByRole("button", { name: "Next category", exact: true }).isDisabled());
          await page.getByRole("button", { name: "Show Frontend", exact: true }).click();
          await page.waitForTimeout(600);
        }
        await page.screenshot({ path: path.join(output, `${id}-${width}.png`), fullPage: true });
        report.layouts.push({ width, direction: id, logosLoaded: true, overflow: false });
      }
    }
    await page.getByRole("tab", { name: /Category Slider/ }).focus();
    await page.keyboard.press("Home");
    assert.equal(await page.getByRole("tabpanel").getAttribute("data-direction"), "rails");
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await page.locator('[data-rail-track]').first().evaluate(el => getComputedStyle(el).animationName), "none");
    await page.goto(`${base}/design/toolkit#library`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector('[data-direction]')?.dataset.direction === "library");
    assert.ok(await page.locator('meta[name="robots"]').getAttribute("content").then(value => value.includes("noindex")));
    report.checks.push("Animated rails move and pause; filters/search/empty state; category slider navigation", "Direction keyboard controls, direct preview links, local logos and reduced motion", "Review page is noindex; homepage uses the approved shared Kinetic Rails");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    assert.ok(await page.locator('.skills-section [data-kinetic-toolkit]').count());
    await page.locator('.hero-actions a[href="#work"]').click();
    await page.getByRole("tab", { name: "DarkComms", exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.project-gallery').dataset.activeProject === 'darkcomms');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(output, "darkcomms-new-mobile.png") });
    await page.getByRole("button", { name: "Enlarge DarkComms preview", exact: true }).click();
    const image = page.getByRole("dialog").locator("img");
    await image.evaluate(image => image.decode());
    assert.equal(await image.getAttribute("src"), "/work/darkcomms-home.webp");
    assert.equal(await image.evaluate(image => image.naturalWidth), 1897);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1500);
    await page.getByRole("tab", { name: "DarkComms", exact: true }).click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(output, "darkcomms-new-desktop.png") });
    assert.deepEqual(report.errors, []);
    report.checks.push("Exact supplied DarkComms homepage capture in gallery and original-resolution modal");
    await fs.writeFile(path.join(output, "results.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
