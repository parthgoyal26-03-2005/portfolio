const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");
const base = process.argv[2] || "http://localhost:3101";

async function main() {
  const output = path.resolve("artifacts/project-preview");
  await fs.mkdir(output, { recursive: true });
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch(base)).ok) break; } catch { /* Preview startup. */ }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, ignoreDefaultArgs: ["--hide-scrollbars"] });
  const report = { viewports: [], checks: [], errors: [] };
  try {
    const context = await browser.newContext({ deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.on("pageerror", error => report.errors.push(error.message));
    for (const [width, height] of [[1440, 900], [1920, 1080], [390, 844], [320, 740]]) {
      console.log(`Project previews ${width}x${height}`);
      await page.setViewportSize({ width, height });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.locator(".story-enhanced").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const resume = page.locator(".nav-contact");
      assert.equal(await resume.innerText(), "View Resume");
      assert.equal(new URL(await resume.getAttribute("href")).hostname, "drive.google.com");
      assert.equal(await resume.getAttribute("target"), "_blank");
      const bounds = await resume.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
      assert.deepEqual(await page.locator(".gallery-tabs button").allTextContents(), ["Kuru", "Newora Jewels", "DarkComms"]);
      assert.ok(await page.locator(".supporting-grid").getByRole("heading", { name: "RecoverAI", exact: true }).count());
      assert.equal(await page.locator(".supporting-grid").getByRole("heading", { name: "DarkComms", exact: true }).count(), 0);
      await page.screenshot({ path: path.join(output, `header-${width}.png`) });
      await page.locator('.hero-actions a[href="#work"]').click();
      await page.waitForTimeout(1400);
      for (const [name, id, sourceWidth] of [["Kuru", "kuru", 2880], ["Newora Jewels", "newora-jewels", 1440], ["DarkComms", "darkcomms", 1897]]) {
        await page.getByRole("tab", { name, exact: true }).click();
        await page.waitForFunction(id => document.querySelector(".project-gallery").dataset.activeProject === id, id);
        await page.waitForTimeout(1000);
        if (width >= 768) await page.locator('.gallery-stage[data-renderer="three"] canvas').waitFor({ timeout: 30000 });
        await page.screenshot({ path: path.join(output, `${id}-${width}.png`) });
        const scrollBefore = await page.evaluate(() => scrollY);
        const trigger = page.getByRole("button", { name: `Enlarge ${name} preview`, exact: true });
        await trigger.click();
        const dialog = page.getByRole("dialog");
        await dialog.waitFor();
        assert.equal(await dialog.getByRole("heading").innerText(), name);
        assert.equal(await page.evaluate(() => document.body.style.overflow), "hidden");
        const image = dialog.locator("img");
        await image.evaluate(image => image.decode());
        assert.equal(await image.evaluate(image => image.naturalWidth), sourceWidth);
        await dialog.getByRole("button", { name: "Zoom in", exact: true }).click();
        assert.equal(await dialog.locator("output").innerText(), "125%");
        assert.ok(await dialog.locator(".preview-viewport").evaluate(el => el.scrollWidth > el.clientWidth));
        await dialog.getByRole("button", { name: "Reset zoom", exact: true }).click();
        assert.equal(await dialog.locator("output").innerText(), "100%");
        await page.screenshot({ path: path.join(output, `${id}-expanded-${width}.png`) });
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "detached" });
        assert.equal(await page.evaluate(() => document.body.style.overflow), "");
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - scrollBefore) < 3);
        assert.ok(await trigger.evaluate(el => document.activeElement === el));
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
      report.viewports.push({ width, height, originalScreenshots: true, previewZoom: true, overflow: false });
    }
    const [resumePage] = await Promise.all([page.waitForEvent("popup"), page.locator(".nav-contact").click()]);
    await resumePage.waitForURL("https://drive.google.com/file/d/**", { waitUntil: "domcontentloaded" });
    await resumePage.waitForFunction(() => /\.pdf\b/i.test(document.title), undefined, { timeout: 45000 });
    const title = await resumePage.title();
    assert.ok(!/sign in|access denied|not found/i.test(title), `Resume not public: ${title}`);
    report.checks.push(`Resume opens in a new tab: ${title}`);
    await resumePage.close();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(1200);
    assert.equal(await page.locator(".pin-spacer").count(), 0);
    await page.getByRole("button", { name: "Enlarge DarkComms preview", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    await page.getByRole("button", { name: "Close project preview" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    assert.deepEqual(report.errors, []);
    report.checks.push("Featured order and RecoverAI in More projects", "Original full-resolution screenshots, enlargement, zoom/reset, Escape, focus and scroll restoration", "Reduced-motion static preview remains interactive");
    await fs.writeFile(path.join(output, "results.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
