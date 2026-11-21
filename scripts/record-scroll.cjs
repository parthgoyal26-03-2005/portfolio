const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");

async function main() {
  const output = path.resolve("artifacts/scroll-correction");
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: output, size: { width: 1440, height: 900 } } });
  try {
    const page = await context.newPage();
    await page.goto(process.argv[2] || "http://localhost:3101", { waitUntil: "networkidle" });
    await page.locator('.gallery-stage[data-renderer="three"]').waitFor({ state: "attached" });
    await page.waitForTimeout(1000);
    const range = await page.locator(".cinematic-sequence").evaluate(el => el.offsetHeight - innerHeight);
    for (let i = 0; i < 75; i++) { await page.mouse.wheel(0, range * 0.44 / 75); await page.waitForTimeout(45); }
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Next project", exact: true }).click();
    await page.waitForTimeout(1600);
    await page.getByRole("button", { name: "Next project", exact: true }).click();
    await page.waitForTimeout(1600);
    await page.getByRole("button", { name: "Previous project", exact: true }).click();
    await page.waitForTimeout(1400);
    const current = await page.evaluate(() => scrollY);
    await page.mouse.move(720, 440);
    for (let i = 0; i < 90; i++) { await page.mouse.wheel(0, -current / 90); await page.waitForTimeout(40); }
    await page.waitForTimeout(1000);
    const video = page.video();
    await context.close();
    await video.saveAs(path.join(output, "scroll-preview.webm"));
    console.log(path.join(output, "scroll-preview.webm"));
  } finally { await context.close().catch(() => {}); await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
