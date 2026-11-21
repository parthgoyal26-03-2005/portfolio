const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");
const base = process.argv[2] || "http://localhost:3101";
const phase = process.argv[3] || "after";

async function main() {
  assert.ok(["before", "after"].includes(phase));
  const output = path.resolve("artifacts/typography-refresh");
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
  const report = { phase, viewports: [], errors: [] };
  try {
    for (const [width, height] of [[1440, 900], [1920, 1080], [1024, 768], [768, 1024], [390, 844], [320, 740]]) {
      console.log(`${phase}: ${width}x${height}`);
      const page = await browser.newPage({ viewport: { width, height } });
      page.on("pageerror", error => report.errors.push(error.message));
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.locator(".story-enhanced").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.locator(".hero-portrait").evaluate(image => image.decode());
      await page.waitForTimeout(1600);
      const typography = await page.evaluate(() => {
        const read = selector => {
          const el = document.querySelector(selector);
          const style = getComputedStyle(el);
          return { family: style.fontFamily, weight: style.fontWeight, style: style.fontStyle, size: parseFloat(style.fontSize), lineHeight: parseFloat(style.lineHeight), tracking: style.letterSpacing };
        };
        const headline = document.querySelector(".hero-headline");
        const bounds = headline.getBoundingClientRect();
        const lines = [...headline.querySelectorAll(".headline-mask > span")].map(el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const rect = range.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
        });
        return {
          hero: read(".hero-headline"), body: read("body"), logo: read(".wordmark"),
          satoshiFamily: getComputedStyle(document.documentElement).getPropertyValue("--font-satoshi").split(",")[0].trim().replaceAll('"', ""),
          label: read(".hero-identity"), heading: read(".section-heading"), project: read(".project-story h3"),
          lines, bounds: { left: bounds.left, right: bounds.right },
          loadedFonts: [...document.fonts].filter(font => font.status === "loaded").map(font => ({ family: font.family, weight: font.weight })),
          fontRequests: performance.getEntriesByType("resource").filter(resource => /\.(woff2?|ttf)(\?|$)/.test(resource.name)).map(resource => resource.name),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          portrait: document.querySelector(".hero-portrait").getAttribute("src"),
        };
      });
      assert.equal(typography.overflow, false);
      if (phase === "after") {
        assert.ok(typography.satoshiFamily && typography.hero.family.includes(typography.satoshiFamily));
        assert.ok(typography.loadedFonts.some(font => font.family === typography.satoshiFamily && font.weight === "300 900"), "Original Satoshi variable face must be loaded, not just its fallback");
        assert.equal(typography.hero.weight, "900");
        assert.equal(typography.hero.style, "normal");
        assert.ok(Math.abs(typography.hero.lineHeight / typography.hero.size - 0.90) < 0.01);
        assert.ok(typography.hero.size >= 72 && typography.hero.size <= 140);
        assert.match(typography.body.family, /geist/i);
        assert.match(typography.label.family, /mono/i);
        for (const type of [typography.heading, typography.project]) {
          assert.ok(type.family.includes(typography.satoshiFamily));
          assert.equal(type.weight, "700");
        }
        assert.ok(typography.logo.family.includes(typography.satoshiFamily));
        assert.equal(typography.logo.weight, "900");
        assert.equal(typography.logo.style, "normal");
        assert.ok(typography.lines.every(line => line.left >= typography.bounds.left - 1 && line.right <= typography.bounds.right + 1), "Hero text must fit its existing column");
        assert.ok(typography.fontRequests.length > 0 && typography.fontRequests.every(url => url.startsWith(base + "/_next/static/media/") && /\.woff2/.test(url)), "Fonts must be locally served WOFF2");
      }
      await page.screenshot({ path: path.join(output, `${phase}-hero-${width}.png`) });
      if ([1440, 390].includes(width)) {
        await page.locator(".hero-actions a[href='#work']").click();
        await page.waitForFunction(() => document.querySelector(".project-gallery")?.dataset.activeProject === "kuru");
        await page.waitForTimeout(1200);
        await page.screenshot({ path: path.join(output, `${phase}-work-${width}.png`) });
        for (const [selector, name] of [[".skills-section", "skills"], [".experience-about", "experience"], ["#contact", "contact"]]) {
          await page.locator(selector).scrollIntoViewIfNeeded();
          await page.waitForTimeout(1000);
          await page.screenshot({ path: path.join(output, `${phase}-${name}-${width}.png`) });
        }
      }
      report.viewports.push({ width, height, ...typography });
      await page.close();
    }
    assert.deepEqual(report.errors, []);
    await fs.writeFile(path.join(output, `${phase}.json`), JSON.stringify(report, null, 2));
    console.log(`Saved ${phase} screenshots and font metrics. No runtime errors.`);
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
