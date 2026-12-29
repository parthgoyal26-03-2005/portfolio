const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const base = process.env.PORTFOLIO_URL || "http://127.0.0.1:3181";
const dir = path.resolve(process.env.PORTFOLIO_EVIDENCE || "artifacts/neko-follow");
const compact = process.argv.includes("--compact");
const label = compact ? "compact" : "desktop";
const viewport = compact ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const selector = 'canvas[aria-label="Pet Neko"]';
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function destination(x, y, dock) {
  const target = {
    x: Math.min(viewport.width - 64, Math.max(0, x - 32)),
    y: Math.min(viewport.height - 64, Math.max(0, y + 12)),
  };
  // On these viewports there is room to stop immediately left of the controls.
  if (target.x+72 > dock.left && target.y+72 > dock.top && target.x < dock.right+8 && target.y < dock.bottom+8)
    target.x = dock.left-72;
  return target;
}

async function main() {
  await fs.mkdir(dir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_EXE,
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  const context = await browser.newContext({
    viewport,
    ...(process.argv.includes("--record") && { recordVideo: { dir: path.join(dir, "video"), size: viewport } }),
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const sprite = page.locator(selector);
  const position = () => sprite.evaluate(el => {
    const { x, y } = el.getBoundingClientRect();
    return { x, y, activity: el.dataset.activity };
  });
  const result = { base, viewport, legs: [] };
  try {
    await page.goto(base, { waitUntil: "load", timeout: 60_000 });
    await page.locator("#press-startup").waitFor({ state: "hidden" });
    await sprite.waitFor();
    await page.getByRole("button", { name: "Neko controls" }).click();
    await page.getByRole("button", { name: "follow", exact: true }).click();
    await page.getByRole("button", { name: "Neko controls" }).click();
    const dock = await page.getByRole("button", { name: "Neko controls" }).evaluate(button => button.closest("aside").getBoundingClientRect().toJSON());
    await page.evaluate(selector => {
      const cat = document.querySelector(selector);
      // Chromium video does not include the hardware cursor. This marker is test-only.
      const marker = document.createElement("span");
      marker.style.cssText = "position:fixed;width:10px;height:10px;border:2px solid white;border-radius:50%;background:#f54630;pointer-events:none;z-index:2147483647";
      document.body.append(marker);
      window.addEventListener("pointermove", e => {
        marker.style.left = e.clientX - 5 + "px";
        marker.style.top = e.clientY - 5 + "px";
      });
      window.nekoSamples = [];
      window.nekoMoves = [];
      let lastTransform = cat.style.transform;
      const observer = new MutationObserver(() => {
        // Capture each committed position, regardless of the RAF callback order.
        if (cat.style.transform === lastTransform) return;
        lastTransform = cat.style.transform;
        const { x, y } = cat.getBoundingClientRect();
        window.nekoMoves.push({ t: performance.now(), x, y });
      });
      observer.observe(cat, { attributes: true, attributeFilter: ["style"] });
      let frame;
      function sample(t) {
        const r = cat.getBoundingClientRect();
        window.nekoSamples.push({ t, x: r.x, y: r.y, activity: cat.dataset.activity });
        frame = requestAnimationFrame(sample);
      }
      window.stopNekoSampling = () => { cancelAnimationFrame(frame); observer.disconnect(); };
      frame = requestAnimationFrame(sample);
    }, selector);
    async function settle(name, x, y, move = () => page.mouse.move(x, y)) {
      const target = destination(x, y, dock);
      const before = await position();
      const start = await page.evaluate(() => performance.now());
      await move();
      await page.waitForFunction(({ selector, target }) => {
        const el = document.querySelector(selector);
        const r = el.getBoundingClientRect();
        return el.dataset.activity === "idle" && Math.hypot(r.x - target.x, r.y - target.y) <= 8;
      }, { selector, target }, { timeout: 5000 });
      const settled = await page.evaluate(() => performance.now());
      const at = await position();
      await page.waitForTimeout(175);
      assert.deepEqual(await position(), at, name + ": remains still after reaching the pointer");
      const samples = await page.evaluate(start => window.nekoSamples.filter(f => f.t >= start), start);
      assert.ok(samples.every(f => f.x >= 0 && f.y >= 0 && f.x + 64 <= viewport.width && f.y + 64 <= viewport.height));
      const moves = await page.evaluate(start => window.nekoMoves.filter(f => f.t >= start), start);
      const maxStep = Math.max(0, ...moves.slice(1).map((frame, i) => gap(moves[i], frame)));
      assert.ok(maxStep <= 38, name + ": no teleportation (largest position update " + maxStep.toFixed(1) + "px)");
      const gait = [...new Set(samples.map(f => f.activity))];
      result.legs.push({ name, from: before, to: at, distancePx: Math.round(gap(before, at)), settleMs: Math.round(settled-start), maxStepPx: Math.round(maxStep), gait });
      return gait;
    }
    await settle("top left", 5, 10);
    const fast = await settle("fast diagonal to bottom right", viewport.width - 5, viewport.height - 5);
    assert.ok(fast.includes("run"));
    assert.ok((await position()).x+64 <= dock.left, "Neko stays visible beside the dock");
    await settle("bottom left", 8, viewport.height - 12);
    await settle("top right", viewport.width - 9, 6, () => page.mouse.move(viewport.width - 9, 6, { steps: 8 }));
    const x = viewport.width - 69, y = 29;
    const slow = await settle("slow pointer pass", x, y, async () => {
      for (let i = 1; i <= 15; i++) {
        await page.mouse.move(viewport.width - 9 - i * 4, 6 + i * 23 / 15);
        await page.waitForTimeout(25);
      }
    });
    assert.ok(slow.includes("walk") && !slow.includes("run"));
    // Move to content and scroll without generating a new pointer target.
    await settle("middle viewport", viewport.width * .58, viewport.height * .59);
    const beforeScroll = await position();
    await page.evaluate(() => window.scrollTo({ top: 740, behavior: "instant" }));
    await page.waitForTimeout(250);
    assert.equal(gap(await position(), beforeScroll), 0, "scroll does not move the fixed sprite");
    // Find an unobstructed spot for a real pointer-capture drag.
    let grabAt;
    for (const [x, y] of [[8, viewport.height*.8], [viewport.width*.47, viewport.height*.55], [viewport.width*.9, viewport.height*.72]]) {
      await settle("position for drag", x, y);
      const p = await position();
      if (await page.evaluate(({x,y,selector}) => document.elementFromPoint(x,y)?.matches(selector), {x:p.x+27,y:p.y+34,selector})) {
        grabAt = p;
        break;
      }
    }
    assert.ok(grabAt, "companion receives clicks away from page controls");
    await page.evaluate(() => window.stopNekoSampling());
    const from = { x: grabAt.x + 27, y: grabAt.y + 34 };
    const dx = from.x < viewport.width / 2 ? 101 : -101;
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.waitForFunction(s => document.querySelector(s).dataset.activity === "held", selector);
    for (let i = 1; i <= 12; i++) {
      await page.mouse.move(from.x + dx*i/12, from.y - 92*i/12);
      await page.waitForTimeout(24);
    }
    await page.waitForTimeout(180);
    const held = await position();
    assert.ok(gap(held, { x: grabAt.x + dx, y: grabAt.y - 92 }) < 8);
    await page.mouse.up();
    await page.waitForTimeout(350);
    assert.ok(gap(await position(), held) <= 1, "release preserves the rendered drag position");
    await page.mouse.move(viewport.width - 15, viewport.height - 20);
    const last = destination(viewport.width - 15, viewport.height - 20, dock);
    await page.waitForFunction(({ selector, last }) => {
      const el = document.querySelector(selector);
      const r = el.getBoundingClientRect();
      return el.dataset.activity === "idle" && Math.hypot(r.x - last.x, r.y - last.y) <= 8;
    }, { selector, last });
    result.drag = { from: grabAt, held, resumed: await position() };
    assert.deepEqual(errors, []);
    await page.screenshot({ path: path.join(dir, label + ".jpg") });
    await fs.writeFile(path.join(dir, label + ".json"), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result));
  } finally {
    const video = page.video();
    await context.close();
    if (video) await video.saveAs(path.join(dir, label + ".webm"));
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
