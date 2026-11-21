const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");
const base = process.argv[2] || "http://localhost:3101";

async function main() {
  const output = path.resolve("artifacts/toolkit-cleanup");
  await fs.mkdir(output, { recursive: true });
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch(base)).ok) break; } catch { /* Preview startup. */ }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, ignoreDefaultArgs: ["--hide-scrollbars"] });
  const report = { viewports: [], checks: [], errors: [] };
  try {
    const page = await browser.newPage();
    page.on("pageerror", error => report.errors.push(error.message));
    for (const [width, height] of [[1440, 900], [1920, 1080], [768, 1024], [390, 844], [320, 740]]) {
      console.log(`Kinetic Rails ${width}x${height}`);
      await page.setViewportSize({ width, height });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      const section = page.locator(".skills-section");
      await section.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('.skills-section [data-visible]')?.dataset.visible === "true");
      await page.evaluate(() => document.fonts.ready);
      await section.locator("img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
      assert.equal(await section.locator("[data-rail-track]").count(), 2);
      assert.equal(await section.locator("ul:not([aria-hidden]) [data-technology]").count(), 25);
      assert.equal(await section.locator("ul[aria-hidden=true]").count(), 2);
      assert.equal(await section.getByText("WebSockets", { exact: true }).count(), 2);
      assert.equal(await section.getByText("REST APIs", { exact: true }).count(), 0);
      assert.equal(await section.getByText("RAG pipelines", { exact: true }).count(), 0);
      assert.equal(await section.locator("footer,.skill-context,#additional-skills").count(), 0);
      assert.equal(await section.getByRole("button").count(), 0);
      assert.equal(await section.getByText("25 technologies", { exact: true }).count(), 0);
      assert.equal(await section.evaluate(el => getComputedStyle(el).backgroundColor), await page.locator(".work-section").evaluate(el => getComputedStyle(el).backgroundColor));
      assert.equal(await section.evaluate(el => el.style.backgroundColor), "", "Scroll animation must not override the shared section color");
      const socket = section.locator('ul:not([aria-hidden]) [data-technology="websockets"] img');
      assert.equal(await socket.getAttribute("src"), "/tech/websockets.svg");
      assert.equal(await socket.evaluate(el => getComputedStyle(el).filter), "invert(1)");
      assert.ok(await section.locator("[data-rail-track]").evaluateAll(tracks => tracks.every(track => Math.abs(track.getBoundingClientRect().width / 2 - track.children[0].getBoundingClientRect().width) < 1)));
      await page.mouse.move(0, 0);
      const track = section.locator("[data-rail-track]").first();
      const before = await track.evaluate(el => getComputedStyle(el).transform);
      await page.waitForTimeout(400);
      assert.notEqual(await track.evaluate(el => getComputedStyle(el).transform), before);
      const viewports = section.locator("[data-rail-viewport]");
      const rowHeights = await viewports.evaluateAll(rows => rows.map(row => row.offsetHeight));
      assert.equal(rowHeights[0], rowHeights[1]);
      for (const row of await viewports.all()) {
        await row.hover();
        assert.equal(await track.evaluate(el => getComputedStyle(el).animationPlayState), "paused");
        const visibleLogo = await row.locator("img").evaluateAll(images => images.findIndex(image => {
          const bounds = image.getBoundingClientRect();
          const viewport = image.closest("[data-rail-viewport]").getBoundingClientRect();
          return bounds.left > viewport.left + 25 && bounds.right < viewport.right - 25;
        }));
        assert.ok(visibleLogo >= 0);
        await row.locator("img").nth(visibleLogo).click();
        await row.focus();
        await page.keyboard.press("ArrowRight");
        const state = await row.evaluate(el => {
          el.scrollLeft = 200;
          return { overflow: getComputedStyle(el).overflowX, offset: el.offsetHeight, client: el.clientHeight, scroll: el.scrollLeft };
        });
        assert.equal(state.overflow, "clip");
        assert.equal(state.offset, state.client, "Focus/click must not add scrollbar height");
        assert.equal(state.scroll, 0, "Rows must not become native scroll containers");
        assert.deepEqual(await viewports.evaluateAll(rows => rows.map(row => row.offsetHeight)), rowHeights);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
      await section.screenshot({ path: path.join(output, `focused-${width}.png`) });
      await viewports.last().evaluate(el => el.blur());
      await page.mouse.move(0, 0);
      assert.equal(await track.evaluate(el => getComputedStyle(el).animationPlayState), "running");
      await section.screenshot({ path: path.join(output, `after-${width}.png`) });
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForFunction(() => document.querySelector('.skills-section [data-visible]')?.dataset.visible === "false");
      assert.equal(await track.evaluate(el => getComputedStyle(el).animationPlayState), "paused");
      report.viewports.push({ width, height, technologies: 25, webSocketsLogo: true, matchingBackground: true, controls: 0, rowHeights, clickFocusScrollbars: false, overflow: false });
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    const section = page.locator(".skills-section");
    await section.scrollIntoViewIfNeeded();
    assert.equal(await section.locator("[data-rail-track]").first().evaluate(el => getComputedStyle(el).animationName), "none");
    assert.equal(await section.getByRole("button").count(), 0);
    assert.equal(await section.locator("[data-technology]:visible").count(), 25);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    await section.screenshot({ path: path.join(output, "reduced-motion-320.png") });
    await page.goto(`${base}/design/toolkit#rails`, { waitUntil: "domcontentloaded" });
    const approvedPreview = page.locator('[data-direction="rails"]');
    assert.equal(await approvedPreview.locator('ul:not([aria-hidden]) [data-technology]').count(), 25);
    assert.equal(await approvedPreview.getByText("REST APIs", { exact: true }).count(), 0);
    assert.equal(await approvedPreview.locator("footer").count(), 0);
    assert.deepEqual(report.errors, []);
    report.checks.push("Matching work/toolkit backgrounds, no pause/count control cluster, all 25 logos retained", "Both rows: real logo clicks, keyboard focus/arrow, no scrollbar, no scroll offset or row-height shift", "Seamless equal-width copies, moving transforms, hover/focus pause and blur resume", "Offscreen pause, static reduced-motion grid with all 25 items, desktop/mobile overflow");
    await fs.writeFile(path.join(output, "results.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
