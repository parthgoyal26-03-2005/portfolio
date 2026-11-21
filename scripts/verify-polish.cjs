const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");
const base = process.argv[2] || "http://localhost:3101";

async function main() {
  const output = path.resolve("artifacts/typography-polish");
  await fs.mkdir(output, { recursive: true });
  for (let i = 0; i < 30; i++) { try { if ((await fetch(base)).ok) break; } catch { /* Preview startup. */ } await new Promise(resolve => setTimeout(resolve, 1000)); }
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, ignoreDefaultArgs: ["--hide-scrollbars"] });
  const report = { responsive: [], calendars: [], checks: [], errors: [] };
  try {
    const page = await browser.newPage();
    page.on("pageerror", error => report.errors.push(error.message));
    for (const [width, height] of [[1440, 900], [1920, 1080], [390, 844], [320, 740]]) {
      console.log(`Polish ${width}x${height}`);
      await page.setViewportSize({ width, height });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.locator(".story-enhanced").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1400);
      assert.equal(await page.locator("svg.lucide-arrow-up-right, .hero-depth-line").count(), 0);
      assert.equal(await page.locator(".desktop-links [aria-current]").count(), 0);
      const font = await page.locator("h1").evaluate(el => ({ family: getComputedStyle(el).fontFamily, weight: getComputedStyle(el).fontWeight, style: getComputedStyle(el).fontStyle, loaded: document.fonts.check(`900 ${getComputedStyle(el).fontSize} ${getComputedStyle(el).fontFamily.split(",")[0]}`, "PARTH GOYAL") }));
      assert.ok(font.loaded);
      const satoshiFamily = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--font-satoshi").split(",")[0].trim().replaceAll('"', ""));
      assert.ok(satoshiFamily && font.family.includes(satoshiFamily));
      assert.equal(font.weight, "900");
      assert.equal(font.style, "normal");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
      await page.screenshot({ path: path.join(output, `hero-${width}.png`) });
      if (width >= 900) {
        const link = page.locator('.desktop-links a[href="/#work"]');
        await link.hover(); await page.waitForTimeout(300);
        assert.equal(await link.evaluate(el => getComputedStyle(el, "::after").transform), "matrix(1, 0, 0, 1, 0, 0)");
        await link.click();
      } else await page.locator('.hero-actions a[href="#work"]').click();
      await page.waitForTimeout(1500);
      await page.waitForFunction(() => Number(document.querySelector(".cinematic-sequence").dataset.progress) > 0.42);
      assert.equal(await page.locator("#work").getAttribute("data-active-project"), "kuru");
      await page.screenshot({ path: path.join(output, `kuru-${width}.png`) });
      const galleryBounds = await page.locator(".gallery-navigation").boundingBox();
      assert.ok(galleryBounds.y >= 0 && galleryBounds.y + galleryBounds.height <= height - 20, `Clipped controls at ${width}: ${JSON.stringify(galleryBounds)}`);
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(600);
      assert.equal(await page.locator(".desktop-links [aria-current]").count(), 0);
      await page.locator(".activity-disclosure").scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelectorAll(".activity-calendar").length === 2, undefined, { timeout: 25000 });
      assert.equal(await page.locator('.activity-year-control input[type="range"]').count(), 2);
      assert.equal(await page.locator(".difficulty-bars meter").count(), 3);
      await page.locator(".activity-disclosure").screenshot({ path: path.join(output, `activity-${width}.png`) });
      report.responsive.push({ width, height, font, galleryBounds });
    }
    report.checks.push("Upright Satoshi Black loaded; no diagonal arrows or decorative square", "Animated nav underline, Work selection and clearing selection at the top", "Real-scrollbar desktop/mobile overflow and unclipped project controls", "Both live calendars, numbered year sliders and difficulty meters render");
    for (const source of ["github", "leetcode"]) {
      const response = await page.request.get(`${base}/api/${source}-stats?year=2025`);
      assert.equal(response.status(), 200);
      const data = await response.json();
      assert.equal(data.calendar.year, 2025);
      assert.equal(data.calendar.days.length, 365);
      report.calendars.push({ source, year: 2025, days: data.calendar.days.length, total: data.calendar.days.reduce((sum, day) => sum + day.count, 0) });
    }
    for (const source of ["GitHub", "LeetCode"]) {
      await page.getByRole("slider", { name: `${source} activity year` }).focus();
      await page.keyboard.press("ArrowLeft");
      await page.waitForFunction(source => [...document.querySelectorAll(".activity-graph")].some(el => el.classList.contains(source === "GitHub" ? "activity-github" : "activity-leetcode") && el.querySelector(".activity-graph-heading")?.textContent.includes("2025") && el.querySelector(".activity-calendar")), source, { timeout: 20000 });
    }
    report.checks.push("Year sliders load actual 2025 calendars from both APIs");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(base); await page.waitForTimeout(2200);
    const sprite = page.locator(".neko-companion .neko-sprite");
    await sprite.waitFor();
    await sprite.evaluate(el => { el.dataset.qaInstance = "persistent"; });
    const states = new Set();
    const deadline = Date.now() + 34000;
    while (Date.now() < deadline) {
      states.add(await sprite.getAttribute("data-activity"));
      assert.equal(await sprite.evaluate(el => getComputedStyle(el).opacity), "1", "Roaming Neko must not disappear near content");
      assert.equal(await sprite.getAttribute("data-qa-instance"), "persistent");
      if (states.has("sleep") && states.has("yawn") && states.has("walk")) break;
      await page.waitForTimeout(150);
    }
    assert.ok(states.has("sleep") && states.has("yawn") && states.has("walk"), `Missing nap cycle: ${[...states]}`);
    await page.getByRole("button", { name: "Neko controls", exact: true }).click();
    await page.locator(".neko-companion").getByRole("button", { name: "Rest", exact: true }).click(); await page.waitForTimeout(150);
    assert.equal(await sprite.getAttribute("data-activity"), "sleep");
    await page.screenshot({ path: path.join(output, "neko-sleep.png") });
    await page.getByRole("button", { name: "Hide White Neko" }).click();
    await page.getByRole("button", { name: "Show White Neko" }).click();
    await page.locator(".neko-companion .neko-sprite").waitFor();
    report.checks.push(`Visible, persistent Neko auto-nap cycle: ${[...states].join(", ")}; manual Rest and hide/show`);
    await page.goto(`${base}/work/kuru`);
    assert.match(await page.locator('meta[property="og:image"]').getAttribute("content"), /\/work\/covers\/kuru-og\.png$/);
    assert.equal(await page.locator("svg.lucide-arrow-up-right").count(), 0);
    assert.deepEqual(report.errors, []);
    await fs.writeFile(path.join(output, "results.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
