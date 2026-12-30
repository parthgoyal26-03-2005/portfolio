const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const base = process.env.PORTFOLIO_URL || "http://127.0.0.1:3181";
const output = path.resolve(process.env.PORTFOLIO_EVIDENCE || "artifacts/enquiry");
const mockStatus = process.argv.includes("--mock-status");

async function verify(browser, mobile) {
  const label = mobile ? "mobile" : "desktop";
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference",
  });
  const requests = [], errors = [];
  const firstStatus = mobile ? 502 : 429;
  try {
    // Intercept all contact POSTs. The repeatable suite cannot send real mail.
    await context.route("**/api/contact", async route => {
      const request = route.request();
      if (request.method() === "GET") {
        if (mockStatus) await route.fulfill({ json: { available: true } });
        else await route.continue();
        return;
      }
      if (request.method() !== "POST") return route.abort();
      requests.push({ body: request.postDataJSON(), key: request.headers()["idempotency-key"] });
      await new Promise(resolve => setTimeout(resolve, 850));
      if (requests.length === 1) {
        await route.fulfill({ status: firstStatus, body: "Simulated upstream failure", contentType: "text/plain" });
      } else {
        await route.fulfill({ json: { success: true } });
      }
    });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      window.enquiryAnimations = [];
      document.addEventListener("animationstart", event => {
        if (event.target.closest?.("dialog:has(#project-title)")) window.enquiryAnimations.push(event.animationName.split("_").at(-1));
      });
    });
    await page.goto(base, { waitUntil: "load", timeout: 60000 });
    const open = page.getByRole("button", { name: "Open project enquiry" });
    const availability = page.waitForResponse(r => r.url().endsWith("/api/contact") && r.request().method() === "GET");
    if (mobile) await open.tap();
    else await open.click();
    assert.deepEqual(await (await availability).json(), { available: true });
    const dialog = page.locator("dialog:has(#project-title)");
    await dialog.waitFor();
    const submit = dialog.getByRole("button", { name: "Send enquiry", exact: true });
    await submit.click();
    const invalid = dialog.locator("input:invalid");
    assert.ok(await invalid.count() > 0);
    assert.equal(requests.length, 0);
    await dialog.getByLabel("Full name").fill("ParthSpace form QA");
    const email = dialog.getByLabel("Email address");
    await email.fill("invalid-email");
    await dialog.getByLabel("Project category").selectOption("Website development");
    await dialog.getByLabel("Project description").fill("Repeatable browser QA. This message must not be sent.");
    await submit.click();
    assert.equal(await email.evaluate(el => el.validity.typeMismatch), true);
    assert.equal(requests.length, 0);
    await email.fill("qa@example.com");
    await submit.click();
    await dialog.locator('form[aria-busy="true"] fieldset[disabled]').waitFor();
    const spinner = dialog.locator("form button[disabled] svg");
    await page.waitForFunction(() => window.enquiryAnimations.includes("spin"));
    assert.match(await spinner.evaluate(el => getComputedStyle(el).animationName), /(^|_)spin$/);
    const alert = dialog.getByRole("alert");
    await alert.waitFor();
    await page.waitForFunction(() => window.enquiryAnimations.includes("reply"));
    assert.match(await alert.innerText(), firstStatus===429 ? /wait a minute/i : /couldn't confirm receipt/i);
    await dialog.screenshot({ path: path.join(output, label+"-error.jpg"), animations: "disabled" });
    await dialog.getByRole("button", { name: "Retry", exact: true }).click();
    await dialog.getByRole("heading", { name: "Enquiry accepted" }).waitFor();
    await page.waitForFunction(() => window.enquiryAnimations.includes("message"));
    assert.equal(requests.length, 2);
    assert.match(requests[0].key, /^[a-f0-9-]{36}$/i);
    assert.deepEqual(requests[1], requests[0], "Retry reuses the same payload and idempotency key");
    await dialog.locator('a[href^="mailto:"]').waitFor();
    await dialog.screenshot({ path: path.join(output, label+"-success.jpg"), animations: "disabled" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await dialog.getByRole("status").filter({ hasText: "Enquiry accepted" }).evaluate(el => getComputedStyle(el).animationName), "none");
    await dialog.getByRole("button", { name: "Done", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    const result = { label, firstStatus, validationBlocked: true, sameRetryKey: true, animations: ["spin","reply","message"], reducedMotion: true, sent: 0 };
    await fs.writeFile(path.join(output,label+".json"), JSON.stringify(result,null,2));
    console.log(result);
  } finally {
    await context.close();
  }
}

async function main() {
  await fs.mkdir(output,{recursive:true});
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXE, args: ["--enable-unsafe-swiftshader","--mute-audio"] });
  try {
    await verify(browser,false);
    await verify(browser,true);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
