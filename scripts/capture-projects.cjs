const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package",
);
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

async function main() {
  const output = path.resolve("artifacts/project-captures");
  await fs.mkdir(output, { recursive: true });
  await fs.mkdir(path.resolve("public/work"), { recursive: true });
  const browser = await chromium.launch({
    executablePath:
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
  });
  const sources = [
    ["recoverai", "https://recoverai-revenue-agent.vercel.app"],
    ["newora-jewels", "https://www.neworajewels.com/"],
    ["kuru", "https://kuru-website.vercel.app"],
  ];
  try {
    for (const [id, url] of sources) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 960 },
        deviceScaleFactor: 1,
      });
      try {
        const response = await page.goto(url, {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        await page.waitForTimeout(4500);
        console.log(
          JSON.stringify({
            id,
            status: response?.status(),
            url: page.url(),
            title: await page.title(),
            text: (await page.locator("body").innerText()).slice(0, 3500),
          }),
        );
        await page.screenshot({
          path: path.join(output, `${id}.png`),
          animations: "disabled",
        });
        await sharp(path.join(output, `${id}.png`))
          .webp({ quality: 88 })
          .toFile(path.resolve("public/work", `${id}.webp`));
        if (id === "newora-jewels") {
          await page.setViewportSize({ width: 390, height: 844 });
          await page.waitForTimeout(1000);
          await page.screenshot({
            path: path.join(output, `${id}-mobile.png`),
            animations: "disabled",
          });
          await sharp(path.join(output, `${id}-mobile.png`))
            .webp({ quality: 88 })
            .toFile(path.resolve("public/work", `${id}-mobile.webp`));
        }
      } catch (error) {
        console.log(JSON.stringify({ id, error: error.message }));
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
