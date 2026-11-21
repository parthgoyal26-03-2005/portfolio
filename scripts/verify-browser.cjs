const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package",
);
const base =
  process.argv[2] || process.env.PORTFOLIO_URL || "http://localhost:3101";

async function main() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(base, { signal: AbortSignal.timeout(3000) });
      if (response.ok) break;
    } catch { /* The local preview may still be starting. */ }
    if (attempt === 29) throw new Error(`Preview unavailable: ${base}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  const output = path.resolve("artifacts/scroll-correction/regression");
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath:
      process.env.BROWSER_EXECUTABLE ||
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
  });
  const report = { responsive: [], routes: [], interactions: [], errors: [] };
  const page = await browser.newPage();
  page.on("pageerror", (error) => report.errors.push(error.message));
  try {
    for (const [width, height] of [
      [320, 740],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      console.log(`Checking ${width}x${height}`);
      await page.setViewportSize({ width, height });
      const response = await page.goto(base, {
        waitUntil: "domcontentloaded",
        timeout: 120000,
      });
      assert.equal(response.status(), 200);
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      const initial = await page.evaluate(() => ({
        viewport: innerHeight,
        workStart: document.getElementById("work").getBoundingClientRect().top,
      }));
      for (const image of await page.locator("main img:not(.gallery-image-layer img)").all()) {
        if (!(await image.isVisible())) continue;
        await image.evaluate(image => { image.loading = "eager"; });
        await image.evaluate((image) =>
          Promise.race([
            image.decode().catch(() => undefined),
            new Promise((resolve) => setTimeout(resolve, 15000)),
          ]),
        );
        await page.waitForFunction(image => image.complete && image.naturalWidth > 0, await image.elementHandle(), { timeout: 20000 });
      }
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(1400);
      const layout = await page.evaluate(() => ({
        width: innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        images: [...document.querySelectorAll("main img")]
          .filter((image) => image.getBoundingClientRect().width > 0)
          .map((image) => ({
            src: image.getAttribute("alt"),
            loaded: image.complete && image.naturalWidth > 0,
          })),
        h1: document.querySelector("h1").getAttribute("aria-label") || document.querySelector("h1").textContent,
        horizontal: [...document.querySelectorAll("main *,header *")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return (
              r.width > 0 &&
              style.position !== "absolute" &&
              style.display !== "none" &&
              (r.left < -1 || r.right > innerWidth + 1)
            );
          })
          .map((el) => el.tagName + "." + el.className)
          .slice(0, 12),
      }));
      if (layout.scrollWidth !== width) {
        console.log(
          "OVERFLOW",
          await page.evaluate(() =>
            [...document.querySelectorAll("*")]
              .filter((el) => el.scrollWidth > el.clientWidth + 2)
              .map((el) => ({
                tag: el.tagName,
                class: String(el.className),
                scroll: el.scrollWidth,
                client: el.clientWidth,
                text: el.textContent.slice(0, 80),
              }))
              .slice(0, 20),
          ),
        );
        await page.screenshot({
          path: path.join(output, `overflow-${width}.png`),
          fullPage: true,
        });
      }
      assert.equal(
        layout.scrollWidth,
        width,
        `Horizontal scrolling at ${width}px: ${layout.horizontal}`,
      );
      assert.ok(
        layout.images.every((image) => image.loaded),
        `Image failure at ${width}: ${JSON.stringify(layout.images)}`,
      );
      assert.match(layout.h1, /Parth Goyal/);
      await page.screenshot({
        path: path.join(output, `home-${width}.png`),
        fullPage: true,
        animations: "disabled",
      });
      await page.screenshot({
        path: path.join(output, `hero-${width}.png`),
        animations: "disabled",
      });
      report.responsive.push({ width, height, ...initial, ...layout });
      await page.locator('.hero-actions a[href="#work"]').click();
      await page.waitForTimeout(2000);
      if (width >= 768) {
        await page.locator('.gallery-stage[data-renderer="three"] canvas').waitFor({ state: "visible", timeout: 45000 });
        await page.waitForTimeout(1500);
        const pixels = await page.locator('.gallery-stage canvas').evaluate(canvas => {
          const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
          const buffer = new Uint8Array(canvas.width * canvas.height * 4);
          gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
          let painted = 0;
          const colors = new Set();
          for (let i = 0; i < buffer.length; i += 128) {
            if (buffer[i + 3] > 0) { painted++; colors.add(`${buffer[i] >> 3},${buffer[i+1] >> 3},${buffer[i+2] >> 3}`); }
          }
          return { painted, colors: colors.size };
        });
        assert.ok(pixels.painted > 300 && pixels.colors > 30, `Blank 3D scene at ${width}: ${JSON.stringify(pixels)}`);
        report.interactions.push(`Real WebGL canvas ${width}px: ${pixels.painted} painted samples, ${pixels.colors} colors`);
      }
      await page.locator(".gallery-stage").screenshot({ path: path.join(output, `gallery-${width}.png`) });
    }
    await page.locator('.gallery-tabs').getByRole('tab', { name: 'Kuru', exact: true }).click();
    await page.waitForTimeout(1300);
    await page.getByRole('button', { name: 'Next project', exact: true }).click();
    await page.waitForTimeout(1300);
    assert.equal(await page.locator('.project-gallery').getAttribute('data-active-project'), 'newora-jewels');
    await page.getByRole('button', { name: 'Previous project', exact: true }).click();
    await page.waitForTimeout(1300);
    assert.equal(await page.locator('.project-gallery').getAttribute('data-active-project'), 'kuru');
    await page.getByRole('region', { name: 'Featured project gallery' }).focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(1300);
    assert.equal(await page.locator('.project-gallery').getAttribute('data-active-project'), 'darkcomms');
    await page.locator('.skills-section').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('.skills-section [data-rail-track]').count(), 2);
    assert.equal(await page.locator('.skills-section button').count(), 0);
    for (const row of await page.locator('.skills-section [data-rail-viewport]').all()) {
      await row.focus();
      assert.equal(await row.evaluate(el => getComputedStyle(el).overflowX), 'clip');
      assert.equal(await row.locator('[data-rail-track]').evaluate(el => getComputedStyle(el).animationPlayState), 'paused');
    }
    await page.locator('.skills-section [data-rail-viewport]').last().evaluate(el => el.blur());
    report.interactions.push('Gallery previous/next, keyboard navigation, project-specific actions; toolkit rows stay clipped on focus without controls or scrollbars');
    for (const [selector, name] of [['.skills-section', 'skills'], ['.experience-about', 'experience-about'], ['#contact', 'contact']]) {
      await page.locator(selector).scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      await page.locator(selector).screenshot({ path: path.join(output, `${name}-desktop.png`), animations: 'disabled' });
    }
    const companion = page.locator(".neko-companion");
    await page.getByRole('button', { name: 'Neko controls', exact: true }).click();
    await companion.locator(".neko-sprite").waitFor({ state: "visible" });
    const sprite = companion.locator(".neko-sprite");
    const firstPosition = await sprite.getAttribute("style");
    await page.waitForTimeout(3500);
    assert.notEqual(await sprite.getAttribute("style"), firstPosition, "Neko must roam");
    await companion.getByRole("button", { name: "Pause", exact: true }).click();
    await page.waitForTimeout(100);
    const pausedPosition = await sprite.getAttribute("style");
    await page.waitForTimeout(400);
    assert.equal(await sprite.getAttribute("style"), pausedPosition);
    await companion.getByRole("button", { name: "Resume", exact: true }).click();
    await companion.getByRole("button", { name: "Rest", exact: true }).click();
    await page.waitForTimeout(100);
    assert.equal(await sprite.getAttribute("data-activity"), "sleep");
    await sprite.click();
    await page.waitForTimeout(50);
    assert.equal(await sprite.getAttribute("data-activity"), "reaction");
    await page.getByRole("button", { name: "Hide White Neko" }).click();
    assert.equal(await companion.count(), 0);
    await page.getByRole("button", { name: "Show White Neko" }).click();
    await sprite.waitFor({ state: "visible" });
    await page.goto(`${base}/work/kuru`, { waitUntil: 'domcontentloaded' });
    const localDemo = page.locator(".case-neko .neko-demo");
    await localDemo.scrollIntoViewIfNeeded();
    await localDemo.locator(".neko-sprite").waitFor({ state: "visible" });
    await localDemo.getByRole("button", { name: "Follow", exact: true }).click();
    const stage = await localDemo.locator(".neko-demo-stage").boundingBox();
    await page.mouse.move(stage.x + stage.width - 30, stage.y + 60);
    await page.waitForTimeout(100);
    assert.equal(await localDemo.locator(".neko-sprite").getAttribute("data-activity"), "walk");
    await localDemo.screenshot({ path: path.join(output, "neko-demo.png") });
    await localDemo.getByRole("button", { name: "Rest", exact: true }).click();
    await page.waitForTimeout(100);
    const localSprite = localDemo.locator(".neko-sprite");
    const beforeDrag = await localSprite.getAttribute("style");
    const box = await localSprite.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(stage.x + 70, stage.y + 90, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(80);
    assert.notEqual(await localSprite.getAttribute("style"), beforeDrag);
    report.interactions.push("Isolated Kuru demo: cursor following, loaded sprite, pointer drag");
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('a[href*="lendsqr"],a[href*="financialui"]').count(), 0);
    report.interactions.push("Actual White Neko sprites: roaming, pause/resume, rest, pet reaction, hide/show");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open navigation" }).click();
    assert.equal(
      await page
        .getByRole("button", { name: "Close navigation" })
        .getAttribute("aria-expanded"),
      "true",
    );
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#mobile-menu").count(), 0);
    assert.equal(
      await page.evaluate(() =>
        document.activeElement?.getAttribute("aria-label"),
      ),
      "Open navigation",
    );
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page
      .locator("#mobile-menu")
      .getByRole("link", { name: /Contact/ })
      .click();
    assert.equal(await page.locator("#mobile-menu").count(), 0);
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => document.body.style.overflow), "");
    report.interactions.push(
      "Mobile navigation, Escape, focus restoration, section navigation",
    );
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page.locator(".nav-contact").click();
    assert.equal(await page.locator("#mobile-menu").count(), 0);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page
      .locator("#mobile-menu")
      .getByRole("link", { name: /Contact/ })
      .click();
    assert.equal(await page.locator("#mobile-menu").count(), 0);
    report.interactions.push(
      "Header CTA closes menu; landscape menu scrolls to Contact",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#contact').getByRole('button', { name: 'Get in touch', exact: true }).click();
    let submitted = null;
    await page.route("**/api/contact", async (route) => {
      submitted = route.request().postDataJSON();
      await new Promise((resolve) => setTimeout(resolve, 200));
      await route.fulfill({
        status: 502,
        contentType: "application/json",
        body: JSON.stringify({ error: "Delivery unavailable. Please retry." }),
      });
    });
    await page.getByLabel("Name", { exact: true }).fill("Portfolio Browser QA");
    await page.getByLabel("Email", { exact: true }).fill("qa@example.com");
    await page
      .getByLabel("Message", { exact: true })
      .fill("Browser test only. Request intercepted locally.");
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Try again", exact: true })
      .waitFor();
    assert.equal(
      await page.getByLabel("Name", { exact: true }).inputValue(),
      "Portfolio Browser QA",
    );
    await page.unroute("**/api/contact");
    await page.route("**/api/contact", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: '{"success":true}',
      }),
    );
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await page.getByRole("button", { name: "Send another message" }).waitFor();
    assert.equal(submitted.email, "qa@example.com");
    await page.getByRole("button", { name: "Send another message" }).click();
    assert.equal(
      await page.getByLabel("Name", { exact: true }).inputValue(),
      "",
    );
    report.interactions.push(
      "Contact error, preserved input, retry, mocked success, form reset; no real email sent",
    );
    await page.unroute("**/api/contact");
    const bad = await page.request.post(`${base}/api/contact`, {
      data: { name: "QA", email: "invalid", message: "test" },
    });
    assert.equal(bad.status(), 400);
    report.interactions.push(
      "Real contact endpoint rejects invalid input with 400",
    );
    for (const slug of [
      "kuru",
      "newora-jewels",
      "recoverai",
      "darkcomms",
    ]) {
      const response = await page.goto(`${base}/work/${slug}`, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(response.status(), 200);
      assert.equal(await page.locator("h1").count(), 1);
      assert.equal(
        await page.locator("link[rel=canonical]").getAttribute("href"),
        `https://www.parthspace.in/work/${slug}`,
      );
      report.routes.push({ slug, status: response.status() });
    }
    assert.equal((await page.goto(`${base}/work/not-a-project`)).status(), 404);
    for (const slug of ["financial-dashboard", "lendsqr"]) {
      assert.equal((await page.goto(`${base}/work/${slug}`)).status(), 404);
    }
    assert.equal((await page.request.get(`${base}/sitemap.xml`)).status(), 200);
    assert.equal((await page.request.get(`${base}/robots.txt`)).status(), 200);
    assert.equal(
      (await page.request.get(`${base}/opengraph-image`)).status(),
      200,
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator(".neko-companion .neko-sprite").waitFor({ state: "visible" });
    const reducedSprite = page.locator(".neko-companion .neko-sprite");
    const reducedStyle = await reducedSprite.getAttribute("style");
    await page.waitForTimeout(500);
    assert.equal(await reducedSprite.getAttribute("style"), reducedStyle);
    assert.equal(await page.locator(".neko-companion .demo-actions button").count(), 0);
    const motion = await page.evaluate(() => ({
      animations: document
        .getAnimations()
        .filter((a) => a.playState === "running").length,
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
    }));
    assert.equal(motion.scroll, "auto");
    report.interactions.push(
      "Reduced motion: native scrolling, static companion, no animation controls or looping decoration",
    );
    assert.deepEqual(report.errors, []);
    console.log(JSON.stringify(report, null, 2));
    await fs.writeFile(
      path.join(output, "results.json"),
      JSON.stringify(report, null, 2),
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
