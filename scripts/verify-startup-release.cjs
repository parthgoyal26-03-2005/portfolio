const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
const assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const base=process.env.PORTFOLIO_URL||"http://127.0.0.1:3181";
const out=path.resolve(process.env.PORTFOLIO_EVIDENCE||"artifacts/startup");
const mobile=process.argv.includes("--mobile");
const mode=["fallback","reduced","anchor","throttle","nojs"].find(name=>process.argv.includes("--"+name))||"normal";
const width=mobile?390:1440;
const viewport={width,height:mobile?844:900};
const label=`${width}-${mode}`;
const hash="134aebb48e7b69ff0311e5aa992c94b4dc4a69afeae3c7bc3576edbb48a5e234";

async function main(){
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXE,args:["--enable-unsafe-swiftshader","--mute-audio"]});
 const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,
  reducedMotion:mode==="reduced"?"reduce":"no-preference",javaScriptEnabled:mode!=="nojs",
  ...(process.argv.includes("--record")&&{recordVideo:{dir:path.join(out,"temporary"),size:viewport}})});
 const page=await context.newPage();
 const errors=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.addInitScript(mode=>{
  window.pressPhases=[];
  const observation=new MutationObserver(()=>{
   const value=document.documentElement?.dataset.pressStartup;
   if(value&&window.pressPhases.at(-1)!==value)window.pressPhases.push(value);
  });
  observation.observe(document,{subtree:true,attributeFilter:["data-press-startup"]});
  if(mode==="fallback"){
   const getContext=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    return type==="webgl2"?null:getContext.call(this,type,...args);
   };
  }else if(mode==="normal"&&typeof WebGL2RenderingContext!=="undefined"){
   const draw=WebGL2RenderingContext.prototype.drawElements;
   const sampled=new WeakSet();
   WebGL2RenderingContext.prototype.drawElements=function(...args){
    draw.apply(this,args);
    if(sampled.has(this)||this.canvas.closest?.("[data-track=pad]")==null)return;
    sampled.add(this);
    queueMicrotask(()=>{
     const data=new Uint8Array(4);
     let alpha=0;
     for(const x of [.18,.32,.47,.62,.76,.89])for(const y of [.35,.5,.63]){
      this.readPixels(Math.floor(this.drawingBufferWidth*x),Math.floor(this.drawingBufferHeight*y),1,1,this.RGBA,this.UNSIGNED_BYTE,data);
      alpha=Math.max(alpha,data[3]);
     }
     window.pressPixelAlpha=alpha;
    });
   };
  }
 },mode);
 if(mode==="throttle"){
  const cdp=await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
  await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:140,downloadThroughput:190000,uploadThroughput:90000});
 }
 const stats={base,label};
 try{
  await page.goto(base+(mode==="anchor"?"/#experience":"/"),{waitUntil:"domcontentloaded"});
  if(mode==="normal"||mode==="fallback"||mode==="throttle"){
   await page.waitForFunction(()=>["ready","fallback"].includes(document.documentElement.dataset.pressStartup),{},{timeout:25000});
   Object.assign(stats,await page.evaluate(()=>({
    phases:window.pressPhases,phase:document.documentElement.dataset.pressStartup,
    observedFrameMs:Math.round(performance.now()),
    firstFrameMs:Number(document.querySelector("[data-track=pad]").dataset.firstFrameMs??0),
    pixelAlpha:window.pressPixelAlpha??0,
    resources:performance.getEntriesByType("resource").length,
   })));
   assert.ok(stats.phases.includes("loading"));
   if(mode==="normal"){assert.equal(stats.phase,"ready");assert.ok(stats.firstFrameMs>0);assert.ok(stats.pixelAlpha>0);}
   if(mode==="fallback"){assert.equal(stats.phase,"fallback");assert.equal(stats.firstFrameMs,0);}
  }else{
   await page.waitForTimeout(550);
   assert.equal(await page.locator("html").getAttribute("data-press-startup"),null);
   if(mode==="anchor"){
    await page.waitForFunction(()=>Math.abs(document.querySelector("#experience").getBoundingClientRect().top)<180);
    assert.ok(await page.getByRole("heading",{name:"Experience."}).isVisible());
   }
  }
  await page.locator("#press-startup").waitFor({state:"hidden"});
  assert.notEqual(await page.locator("html").evaluate(e=>getComputedStyle(e).overflowY),"hidden");
  if(mode!=="anchor")assert.ok(await page.getByRole("heading",{level:1}).isVisible());
  await page.screenshot({path:path.join(out,label+".jpg")});
  if(mode==="normal"){
   await page.reload({waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>document.documentElement.dataset.pressStartup==="ready",{},{timeout:25000});
   stats.reloadFrameMs=Number(await page.locator("[data-track=pad]").getAttribute("data-first-frame-ms"));
   const button=page.getByRole("button",{name:/PayMe India/});
   await button.click();
   const image=page.getByRole("img",{name:/Viranchi AI homepage/});
   await image.evaluate(el=>el.decode());
   await page.locator("#experience").screenshot({path:path.join(out,label+"-experience.jpg")});
   const pdf=await page.request.get(base+"/resume.pdf");
   assert.equal(pdf.status(),200);
   assert.match(pdf.headers()["content-type"],/application\/pdf/);
   assert.match(pdf.headers()["cache-control"],/must-revalidate/);
   const sha256=createHash("sha256").update(await pdf.body()).digest("hex");
   assert.equal(sha256,hash);stats.resumeSHA256=sha256;
   if(process.argv.includes("--activity")){
    const response=page.waitForResponse(r=>r.url().endsWith("/api/github-stats"));
    await page.getByText("GitHub & LeetCode activity",{exact:true}).click();
    const api=await (await response).json();
    assert.ok(["github-public-profile","github-graphql"].includes(api.source));
    assert.ok(api.calendar?.days.length>=365);
    assert.equal(api.calendar.days.reduce((sum,day)=>sum+day.count,0),api.contributions);
    await page.getByRole("img",{name:/GitHub, .* contributions/}).waitFor();
    const refreshed=page.waitForResponse(r=>new URL(r.url()).pathname==="/api/github-stats"&&new URL(r.url()).searchParams.get("refresh")==="1");
    await page.getByRole("button",{name:"Refresh GitHub activity"}).click();
    assert.equal((await refreshed).status(),200);
    await page.getByRole("img",{name:/GitHub, .* contributions/}).waitFor();
    await page.locator("section[aria-labelledby='github-stats-heading']").screenshot({path:path.join(out,label+"-github.jpg")});
    stats.github={source:api.source,from:api.from,to:api.to,count:api.contributions};
   }
   await page.getByRole("link",{name:"View resume",exact:true}).click();
   const resume=page.getByRole("dialog",{name:"Resume."});
   assert.equal(await resume.getByRole("link",{name:"View PDF"}).getAttribute("href"),"/resume.pdf");
   const cover=await page.request.get(base+"/branding/resume-cover.webp");
   assert.ok(cover.url().endsWith("/branding/resume-"+hash.slice(0,8)+".webp"));
   assert.match(cover.headers()["content-type"],/image\/webp/);
   const download=resume.getByRole("link",{name:"Download PDF"});
   const file=page.waitForEvent("download");
   await download.click();
   assert.equal(createHash("sha256").update(await fs.readFile(await (await file).path())).digest("hex"),hash);
   await resume.locator("[data-resume-state=ready]").waitFor({timeout:9500});
   await resume.screenshot({path:path.join(out,label+"-resume.jpg")});
  }
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,label+".json"),JSON.stringify(stats,null,2));
  console.log(stats);
 }finally{
  const video=page.video();
  await context.close();
  if(video)await video.saveAs(path.join(out,label+".webm"));
  await browser.close();
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});
