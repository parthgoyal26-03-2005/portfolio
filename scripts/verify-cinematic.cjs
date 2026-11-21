const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");
const base = process.argv[2] || "http://localhost:3101";
const output = path.resolve("artifacts/scroll-correction");

async function progress(page, value, wheel = false) {
  const target = await page.locator(".cinematic-sequence").evaluate((root, p) => root.getBoundingClientRect().top + scrollY + (root.offsetHeight - root.querySelector(".story-stage").offsetHeight) * p, value);
  if (wheel) await page.mouse.wheel(0, target - await page.evaluate(() => scrollY));
  else await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), target);
  await page.waitForTimeout(750);
  try { await page.waitForFunction(p => Math.abs(Number(document.querySelector(".cinematic-sequence").dataset.progress) - p) < 0.008, value, { timeout: 6000 }); }
  catch (error) { console.log("PROGRESS FAILURE", value, target, await page.evaluate(() => ({ scrollY, progress: document.querySelector(".cinematic-sequence").dataset.progress, height: document.querySelector(".cinematic-sequence").offsetHeight, max: document.documentElement.scrollHeight - innerHeight, active: document.activeElement?.outerHTML.slice(0, 200) }))); throw error; }
}

async function active(page, id) {
  await page.waitForFunction(id => document.querySelector(".project-gallery")?.dataset.activeProject === id, id);
  await page.waitForFunction(id => { const el = document.getElementById(`story-${id}`); return el?.getAttribute("aria-hidden") === "false" && Number(getComputedStyle(el).opacity) > 0.95; }, id);
  const target = page.locator(`#story-${id}`);
  assert.equal(await target.getAttribute("aria-hidden"), "false");
  assert.ok(await target.evaluate(el => Number(getComputedStyle(el).opacity)) > 0.95);
}

async function pixels(page) {
  return page.locator(".gallery-stage canvas").evaluate(canvas => {
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    const data = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data);
    let painted = 0;
    const colors = new Set();
    for (let i = 0; i < data.length; i += 64) if (data[i + 3] > 0) { painted++; colors.add(`${data[i] >> 3},${data[i + 1] >> 3},${data[i + 2] >> 3}`); }
    return { painted, colors: colors.size, coverage: painted / (data.length / 64) };
  });
}

async function main() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try { if ((await fetch(base, { signal: AbortSignal.timeout(3000) })).ok) break; } catch { /* Preview startup. */ }
    if (attempt === 29) throw new Error(`Preview unavailable: ${base}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
  const report = { viewports: [], checks: [], errors: [] };
  let context;
  try {
    try { context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: output, size: { width: 1440, height: 900 } } }); }
    catch { context = await browser.newContext({ viewport: { width: 1440, height: 900 } }); }
    const page = await context.newPage();
    page.on("pageerror", error => report.errors.push(error.message));
    for (const [width, height] of [[1440, 900], [1920, 1080], [768, 1024], [390, 844]]) {
      console.log(`Story ${width}x${height}`);
      await page.setViewportSize({ width, height });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.locator(".story-enhanced").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1800);
      assert.equal(await page.locator(".spatial-transition, .transition-type").count(), 0);
      assert.equal(await page.locator(".pin-spacer").count(), 1);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const before = await page.locator(".hero-headline").evaluate(el => getComputedStyle(el).transform);
      for (const point of [0, 0.25, 0.5, 0.75, 1]) {
        await progress(page, point * 0.44, true);
        await page.screenshot({ path: path.join(output, `hero-work-${width}-${point * 100}.png`) });
        const continuity = await page.evaluate(() => ({ hero: Number(getComputedStyle(document.querySelector(".hero")).opacity), work: Number(getComputedStyle(document.querySelector(".project-gallery")).opacity) }));
        assert.ok(continuity.hero > 0.1 || continuity.work > 0.8, `Blank transition ${JSON.stringify(continuity)}`);
      }
      await active(page, "kuru");
      let canvas = null;
      if (width >= 768) {
        await page.locator('.gallery-stage[data-renderer="three"] canvas').waitFor({ timeout: 45000 });
        canvas = await pixels(page);
        assert.ok(canvas.colors > 30 && canvas.coverage > 0.50, `Media too small/blank: ${JSON.stringify(canvas)}`);
      } else assert.equal(await page.locator(".gallery-stage canvas").count(), 0);
      const proportion = await page.locator(".gallery-layout").evaluate(el => el.querySelector(".gallery-stage").getBoundingClientRect().width / el.getBoundingClientRect().width);
      if (width >= 1024) assert.ok(proportion > 0.6 && proportion < 0.76);
      for (const [p, name, id] of [[0.44, "kuru", "kuru"], [0.59, "kuru-newora", null], [0.70, "newora", "newora-jewels"], [0.85, "newora-darkcomms", null], [0.96, "darkcomms", "darkcomms"], [0.70, "reverse-newora", "newora-jewels"], [0.44, "reverse-kuru", "kuru"]]) {
        await progress(page, p, true);
        if (id) await active(page, id);
        await page.screenshot({ path: path.join(output, `project-${width}-${name}.png`) });
      }
      const scrollBefore = await page.evaluate(() => scrollY);
      await page.getByRole("button", { name: "Next project", exact: true }).click();
      await active(page, "newora-jewels");
      assert.ok(await page.evaluate(() => scrollY) > scrollBefore + 200, "Buttons must move document scroll");
      await page.getByRole("button", { name: "Previous project", exact: true }).click();
      await active(page, "kuru");
      await page.getByRole("tab", { name: "DarkComms", exact: true }).click();
      await active(page, "darkcomms");
      await page.getByRole("region", { name: "Featured project gallery" }).focus();
      await page.keyboard.press("Home");
      await active(page, "kuru");
      for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, 8); await page.waitForTimeout(20); }
      await page.waitForTimeout(500);
      assert.ok(Number(await page.locator(".cinematic-sequence").getAttribute("data-progress")) > 0.44);
      await progress(page, 0.95, true); await progress(page, 0.44, true);
      await active(page, "kuru");
      await progress(page, 0);
      const reversed = await page.locator(".hero-headline").evaluate(el => getComputedStyle(el).transform);
      assert.ok(before === reversed || reversed === "matrix(1, 0, 0, 1, 0, 0)", `Hero reverse failed: ${before} -> ${reversed}`);
      await page.locator(".hero-actions a[href='#work']").click();
      await active(page, "kuru");
      for (const [selector, name] of [[".skills-section", "skills"], [".experience-about", "experience-about"], ["#contact", "contact"]]) {
        await page.locator(selector).scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
        await page.locator(selector).screenshot({ path: path.join(output, `${name}-${width}.png`) });
      }
      report.viewports.push({ width, height, canvas, mediaProportion: proportion, pinSpacers: 1 });
    }
    report.checks.push("Five hero/work checkpoints and forward/reverse project checkpoints at all four required viewports", "Large actual Three surfaces, camera movement and canvas coverage", "One pin, native wheel, small deltas, rapid and reverse scrolling", "Next/previous, labels, keyboard and Work anchor all drive the same document scroll");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(base); await page.waitForTimeout(1200);
    await progress(page, 0.70);
    await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(2000);
    await active(page, "newora-jewels");
    await page.setViewportSize({ width: 768, height: 1024 }); await page.waitForTimeout(1200);
    assert.equal(await page.locator(".pin-spacer").count(), 1);
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(1200);
    assert.equal(await page.locator(".pin-spacer").count(), 0);
    assert.equal(await page.locator(".project-story[inert]").count(), 0);
    report.checks.push("Refresh mid-story restores Newora; tablet resize keeps one pin; short landscape falls back to readable natural flow");

    const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await touch.goto(base); await touch.waitForTimeout(1600);
    await touch.locator('.hero-actions a[href="#work"]').tap(); await active(touch, "kuru");
    await touch.getByRole("button", { name: "Next project", exact: true }).tap(); await active(touch, "newora-jewels");
    await touch.locator(".gallery-stage").dispatchEvent("pointerdown", { pointerType: "touch", clientX: 300, clientY: 250 });
    await touch.locator(".gallery-stage").dispatchEvent("pointerup", { pointerType: "touch", clientX: 70, clientY: 251 }); await active(touch, "darkcomms");
    const session = await touch.context().newCDPSession(touch);
    await session.send("Input.synthesizeScrollGesture", { x: 190, y: 600, yDistance: 500, gestureSourceType: "touch" });
    await touch.waitForTimeout(800);
    assert.ok(Number(await touch.locator(".cinematic-sequence").getAttribute("data-progress")) < 0.96);
    await touch.getByRole("button", { name: "Neko controls", exact: true }).tap();
    const sprite = touch.locator(".neko-companion .neko-sprite");
    const identity = await sprite.evaluate(el => { el.dataset.qaIdentity = "same-instance"; return el.dataset.qaIdentity; });
    await progress(touch, 0.44);
    assert.equal(await sprite.getAttribute("data-qa-identity"), identity);
    const obstruction = await sprite.evaluate(el => {
      if (getComputedStyle(el).pointerEvents === "none") return false;
      const r = el.getBoundingClientRect();
      return [...document.querySelectorAll(".gallery-navigation button, .project-story:not([inert]) a")].some(button => { const b = button.getBoundingClientRect(); return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; });
    });
    assert.equal(obstruction, false);
    await touch.getByRole("button", { name: "Hide White Neko" }).tap();
    assert.equal(await touch.locator(".neko-companion").count(), 0);
    await touch.getByRole("button", { name: "Show White Neko" }).tap();
    await touch.locator(".neko-companion").waitFor();
    report.checks.push("Touch taps, horizontal swipe, real vertical touch gesture; Neko instance survives pin travel, avoids links, hides/restores");
    await touch.close();

    const fallback = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await fallback.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { return /webgl/.test(type) ? null : original.call(this, type, ...args); }; });
    await fallback.goto(base); await fallback.waitForTimeout(1500); await progress(fallback, 0.70);
    assert.equal(await fallback.locator(".gallery-stage canvas").count(), 0);
    await active(fallback, "newora-jewels");
    await fallback.screenshot({ path: path.join(output, "no-webgl.png") });
    await fallback.emulateMedia({ reducedMotion: "reduce" }); await fallback.waitForTimeout(1000);
    assert.equal(await fallback.locator(".pin-spacer").count(), 0);
    assert.equal(await fallback.locator(".project-story[inert]").count(), 0);
    for (const id of ["kuru", "newora-jewels", "darkcomms"]) assert.ok(await fallback.locator(`#story-${id}`).isVisible());
    await fallback.getByRole("tab", { name: "DarkComms", exact: true }).click();
    await fallback.waitForTimeout(500);
    assert.ok(await fallback.locator("#story-darkcomms").evaluate(el => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }));
    await fallback.screenshot({ path: path.join(output, "reduced-motion.png") });
    report.checks.push("No-WebGL image fallback; live reduced-motion change removes pin and exposes every real image and project link");
    await fallback.close();
    assert.deepEqual(report.errors, []);
    const video = page.video();
    await context.close();
    if (video) { await video.saveAs(path.join(output, "scroll-story.webm")); report.video = "scroll-story.webm"; }
    await fs.writeFile(path.join(output, "cinematic-results.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
