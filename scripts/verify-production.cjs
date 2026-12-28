// Run against next start or the public domain. The browser package and artifacts stay outside the app.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.PORTFOLIO_URL || "http://127.0.0.1:3181";
const evidence = path.resolve(process.env.PORTFOLIO_EVIDENCE || "artifacts/final");
const engine = process.env.PLAYWRIGHT_ENGINE || "chromium";
const sizes = [[320,690],[375,812],[390,844],[430,932],[768,1024],[1024,768],[1280,800],[1440,900],[1918,936],[1920,1080]];
const projectNames = ["Kuru","Newora Jewels","DarkComms","RecoverAI","Planora","Melody"];
const errors = [];

async function run() {
  await fs.mkdir(evidence,{recursive:true});
  const browser = await pw[engine].launch({
    executablePath: process.env.PLAYWRIGHT_EXE,
    ...(engine==="chromium" && {args:["--enable-unsafe-swiftshader","--mute-audio"]}),
  });
  try {
    const results = [];
    for (const [width,height] of sizes.filter(([width])=>!process.argv[2] || Number(process.argv[2])===width)) {
      const mobile = width<760;
      const page = await browser.newPage({ viewport:{width,height},hasTouch:mobile,...(engine!=="firefox"&&{isMobile:mobile}) });
      page.on("pageerror",error=>errors.push(`${width}: ${error.message}`));
      page.on("response",r=>{
        if(r.status()>=400&&r.url().startsWith(base+"/")&&!r.url().endsWith("/api/contact"))
          errors.push(`${width}: ${r.status()} ${r.url()}`);
      });
      await page.addInitScript(()=>{
        window.pressMetrics={cls:0,lcp:0};
        try {
          new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.pressMetrics.cls+=e.value})).observe({type:"layout-shift",buffered:true});
          new PerformanceObserver(l=>l.getEntries().forEach(e=>{window.pressMetrics.lcp=e.startTime})).observe({type:"largest-contentful-paint",buffered:true});
        } catch { /* Engine support varies. */ }
      });
      await page.goto(base,{waitUntil:"load",timeout:60000});
      await page.locator("#press-startup").waitFor({state:"hidden",timeout:24000});
      await page.locator("main[data-still]").waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const still=await page.locator("main").getAttribute("data-still");
      if (still==="false" && engine==="chromium" && !mobile) {
        await page.locator('[data-track="pad"][data-loaded]').waitFor({timeout:35000});
      }
      await page.waitForTimeout(450);
      assert.equal(await page.getByRole("heading",{level:1}).count(),1);
      assert.ok(await page.getByRole("heading",{name:/Parth Goyal/}).isVisible());
      if ([390,1440,1918].includes(width)) await page.screenshot({path:path.join(evidence,`${engine}-${width}-hero.jpg`)});
      const initial=await page.evaluate(()=>({
        ...window.pressMetrics,
        width:document.documentElement.scrollWidth,
        js:performance.getEntriesByType("resource").filter(r=>r.name.includes(".js")).reduce((n,r)=>n+r.transferSize,0),
      }));
      assert.ok(initial.width<=width+1,`${width}px viewport overflows: ${initial.width}`);
      await page.getByRole("link",{name:"Explore work"}).click();
      const work=page.getByRole("region",{name:"Selected work"});
      await work.getByRole("button",{name:"Kuru",exact:true}).waitFor({state:"visible"});
      await page.waitForTimeout(550);
      for (const name of projectNames) {
        const button=work.getByRole("button",{name,exact:true});
        await button.click();
        assert.equal(await button.getAttribute("aria-pressed"),"true");
        assert.ok(await work.getByRole("heading",{name,exact:true}).isVisible());
      }
      if ([390,1440].includes(width)) {
        await work.getByRole("button",{name:"Try player"}).click();
        let dialog=page.getByRole("dialog");
        await dialog.getByRole("button",{name:"Play preview"}).click();
        await dialog.getByRole("button",{name:"Pause preview"}).waitFor();
        await dialog.getByRole("button",{name:"Close",exact:true}).click();
        await work.getByRole("button",{name:"DarkComms",exact:true}).click();
        await work.getByRole("button",{name:"Test room"}).click();
        dialog=page.getByRole("dialog");
        await dialog.getByRole("textbox",{name:"Client A message"}).fill("Portfolio QA");
        await dialog.getByRole("button",{name:"Send",exact:true}).click();
        await dialog.getByText("Client B received: Portfolio QA").waitFor();
        await page.keyboard.press("Escape");
        await dialog.waitFor({state:"hidden"});
        await work.getByRole("button",{name:"Planora",exact:true}).click();
        await work.getByRole("button",{name:"Move task between columns"}).click();
        await work.locator("[data-step='1']").waitFor();
        await work.getByRole("button",{name:"Kuru",exact:true}).click();
        await work.getByRole("button",{name:"Watch demo"}).click();
        await page.locator("dialog[open] video").evaluate(video=>new Promise((resolve,reject)=>{
          if(video.readyState>=1)return resolve();
          video.addEventListener("loadedmetadata",resolve,{once:true});
          video.addEventListener("error",()=>reject(Error("Video failed")),{once:true});
        }));
        await page.keyboard.press("Escape");
        const toolkit=page.locator("#toolkit");
        await toolkit.getByText("Technology index",{exact:true}).click();
        await toolkit.locator("details").getByRole("button",{name:"MongoDB",exact:true}).click();
        assert.match(await toolkit.locator("output").innerText(),/MongoDB/);
        await toolkit.getByText("Technology index",{exact:true}).click();
        await page.getByRole("button",{name:/PayMe India/}).click();
        await page.getByRole("img",{name:/Viranchi AI homepage/}).waitFor();
        await page.getByRole("button",{name:/AI integrations/}).click();
        await page.getByText(/recommendations with human review/).last().waitFor();
        await page.getByRole("button",{name:"Open project enquiry"}).click();
        dialog=page.getByRole("dialog");
        await dialog.getByRole("heading",{name:/build something great/}).waitFor();
        await page.screenshot({path:path.join(evidence,`${engine}-${width}-form.jpg`)});
        if(process.env.PORTFOLIO_TEST_INBOX==="1") {
          await dialog.getByLabel("Full name").fill("Local Test");
          await dialog.getByLabel("Email address").fill("tester@example.com");
          await dialog.getByLabel("Project category").selectOption("Website development");
          await dialog.getByLabel(/Estimated budget/).fill("Sample");
          await dialog.getByLabel(/Expected timeline/).fill("Sample");
          await dialog.getByLabel("Project description").fill("Local portfolio release verification.");
          await dialog.getByRole("button",{name:"Send enquiry"}).click();
          await dialog.getByText("Local test received").waitFor();
          await page.screenshot({path:path.join(evidence,`${engine}-${width}-local-receipt.jpg`)});
        }
        await dialog.getByRole("button",{name:"Close enquiry"}).click();
      }
      const footer=page.getByRole("navigation",{name:"Footer"});
      await footer.scrollIntoViewIfNeeded();
      const resume=footer.getByRole("link",{name:"Resume"});
      assert.equal(await resume.getAttribute("href"),"/resume.pdf");
      await page.getByRole("link",{name:"Back to top"}).click();
      await page.waitForFunction(()=>scrollY<80);
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.locator("main[data-still='true']").waitFor();
      if ([390,1440].includes(width)) {
        await page.evaluate(async()=>{
          for (const img of document.images) if (img.loading==="lazy") img.loading="eager";
          await Promise.allSettled(Array.from(document.images,img=>img.decode()));
        });
        await page.screenshot({fullPage:true,path:path.join(evidence,`${engine}-${width}-full.jpg`)});
      }
      results.push({width,height,still,initial});
      await page.close();
      console.log(`${engine} ${width} passed`);
    }
    await fs.writeFile(path.join(evidence,`${engine}-${process.argv[2]||"matrix"}.json`),JSON.stringify({base,results,errors},null,2));
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
