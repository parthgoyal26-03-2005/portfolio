// Browser QA only: never submits an enquiry or touches a remote deployment.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const path=require("node:path");
const dir=path.resolve(process.env.PORTFOLIO_EVIDENCE||"artifacts/press-lifecycle");
const base=process.env.PORTFOLIO_URL||"http://127.0.0.1:3182";
const viewport={width:390,height:740};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const track=id=>`[data-track=${id}]`;
const selectors={pad:track("pad"),tools:track("tools"),enter:track("enter"),resume:"[data-resume-state]"};
const attribute=id=>id==="resume"?"data-resume-state":"data-scene";
const go=(page,id)=>page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:"instant"}),id);
const shot=(page,name)=>page.screenshot({path:path.join(dir,name+".png")});
async function ready(page,id){
 try{await page.locator(`${selectors[id]}[${attribute(id)}=ready]`).waitFor({state:"attached",timeout:22000})}
 catch(error){
  console.error("Scene did not become ready",id,await page.locator(selectors[id]).evaluate(el=>({
   data:{...el.dataset},top:el.getBoundingClientRect().top,view:innerHeight,scroll:scrollY,
   phase:document.documentElement.dataset.pressStartup,
  })));throw error;
 }
}
const held=(page,id)=>page.locator(selectors[id]).evaluate(el=>({
 phase:el.dataset.scene??el.dataset.resumeState,first:el.dataset.firstFrameMs??el.querySelector("canvas").dataset.firstFrameMs,
 progress:el.style.getPropertyValue("--p"),y:scrollY,
 context:el.querySelector("canvas").getContext("webgl2")?.isContextLost(),
}));
async function start(page,fragment=""){
 await page.goto(base+fragment,{waitUntil:"domcontentloaded",timeout:120000});
 await page.addStyleTag({content:"nextjs-portal{display:none}"});
 await page.locator("main[data-still]").waitFor({state:"attached",timeout:25000});
 await page.locator("#press-startup").waitFor({state:"hidden",timeout:25000});
}
async function resume(page){
 await go(page,"about");await page.getByRole("link",{name:"View resume",exact:true}).tap();
 await ready(page,"resume");
}
async function preload(page){
 await go(page,"work");
 // Stop above the toolkit, close enough for predictive preparation but not for visibility.
 await page.evaluate(()=>{
  const el=document.querySelector("#toolkit");
  scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight-360,behavior:"instant"});
 });
 await ready(page,"tools");
 const early=await page.locator("#toolkit").evaluate(el=>({ahead:Math.round(el.getBoundingClientRect().top-innerHeight),phase:el.dataset.scene,firstFrameMs:Number(el.dataset.firstFrameMs)}));
 assert.ok(early.ahead>0,"toolkit first frame was completed before entering");
 await go(page,"toolkit");await shot(page,"toolkit-first-frame");
 assert.equal((await held(page,"tools")).phase,"ready");
 return early;
}
async function loseRestore(page,id,record=false,withMenu=false){
 const target=page.locator(selectors[id]);
 const data=await held(page,id);
 await target.locator("canvas").evaluate(el=>{
  const extension=el.getContext("webgl2").getExtension("WEBGL_lose_context");
  if(!extension)throw Error("WEBGL_lose_context not available");
  el.qaExtension=extension;extension.loseContext();
 });
 await page.locator(`${selectors[id]}[${attribute(id)}=restoring]`).waitFor({state:"attached",timeout:3500});
 if(id!=="resume"){
  assert.equal(await target.getAttribute("data-loaded"),"yes","keep the poster disabled during recovery");
 }
 if(record)await shot(page,`${id}-recovering`);
 if(withMenu){
  await page.getByRole("button",{name:"Open section navigation"}).tap();
  const menu=page.getByRole("dialog",{name:"Mobile navigation"});
  await menu.waitFor();
  // Hold longer than the 6.5s recovery deadline while drawing is suspended.
  await wait(6900);
  assert.equal(await target.getAttribute(attribute(id)),"restoring");
  await target.locator("canvas").evaluate(el=>el.qaExtension.restoreContext());
  await menu.getByRole("button",{name:"Close navigation"}).tap();
  await menu.waitFor({state:"hidden"});
 }else{
  await page.waitForTimeout(650);
  await target.locator("canvas").evaluate(el=>el.qaExtension.restoreContext());
 }
 await ready(page,id);
 const next=await held(page,id);
 assert.equal(next.first,data.first,"a restored scene keeps its original first-frame timestamp");
 assert.equal(next.y,data.y);
 if(record)await shot(page,`${id}-recovered`);
}
async function simulate(page,hidden){
 return page.evaluate(hidden=>{
  // Install only when this browser runner cannot switch document visibility with tabs.
  Object.defineProperty(document,"hidden",{configurable:true,get:()=>hidden});
  document.dispatchEvent(new Event("visibilitychange"));
 },hidden);
}
async function continuity(page,cover,id,duration){
 const initial=await held(page,id);
 await cover.bringToFront();
 await wait(200);
 const native=await page.evaluate(()=>document.hidden);
 if(!native)await simulate(page,true);
 const started=Date.now();
 await wait(duration);
 const waiting=await held(page,id);
 assert.deepEqual(waiting,initial,"no readiness or camera reset while hidden");
 await page.bringToFront();
 if(!native)await simulate(page,false);
 await ready(page,id);
 const returned=await held(page,id);
 assert.deepEqual(returned,initial,"return must preserve readiness, scroll and progress");
 return {id,requestedMs:duration,elapsedMs:Date.now()-started,mode:native?"browser-tab":"visibility-event simulation",firstFrameMs:Number(returned.first)};
}
async function positions(browser,long){
 const tasks=[];
 for(const [id,seconds] of [["resume",300],["enter",120],["tools",30],["pad",5]]){
  if(!long&&seconds>5)continue;
  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true});
  try{
   const page=await context.newPage(),cover=await context.newPage();
   await page.bringToFront();await start(page,id==="pad"?"":id==="tools"?"#toolkit":id==="enter"?"#contact":"#about");
   if(id==="resume")await resume(page);else await ready(page,id);
   tasks.push(continuity(page,cover,id,seconds*1000).then(result=>{console.log(JSON.stringify(result));return result})
    .catch(error=>({id,error:error.message})).finally(()=>context.close()));
   await wait(350);
  }catch(error){await context.close();tasks.push(Promise.resolve({id,error:error.message}))}
 }
 return Promise.all(tasks);
}
async function desktop(browser){
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 try{
  const page=await context.newPage();
  await start(page);await ready(page,"pad");await shot(page,"desktop");
  const cold=await held(page,"pad");
  await page.reload({waitUntil:"domcontentloaded"});await ready(page,"pad");
  const warm=await held(page,"pad");
  await loseRestore(page,"pad");
  const cdp=await context.newCDPSession(page);
  let minimize;
  try{
   const {windowId}=await cdp.send("Browser.getWindowForTarget");
   const before=await held(page,"pad");
   await cdp.send("Browser.setWindowBounds",{windowId,bounds:{windowState:"minimized"}});
   await wait(5000);
   const hidden=await page.evaluate(()=>document.hidden);
   await cdp.send("Browser.setWindowBounds",{windowId,bounds:{windowState:"normal"}});
   await ready(page,"pad");
   assert.deepEqual(await held(page,"pad"),before);
   minimize={windowStateChanged:true,documentHidden:hidden};
  }catch(error){
   if(error instanceof assert.AssertionError)throw error;
   minimize={windowStateChanged:false,error:error.message};
  }
  await go(page,"contact");await ready(page,"enter");await loseRestore(page,"enter");
  return {cold,warm,minimize,contact:await held(page,"enter")};
 }finally{await context.close()}
}
async function run(){
 await fs.mkdir(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXE,
  args:["--enable-unsafe-swiftshader","--mute-audio"],ignoreDefaultArgs:["--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
 try{
  if(process.argv.includes("--desktop")){
   const report=await desktop(browser);
   await fs.writeFile(path.join(dir,"desktop-lifecycle.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report));return;
  }
  if(process.argv.includes("--long")){
   const report=await positions(browser,true);
   await fs.writeFile(path.join(dir,"tab-intervals.json"),JSON.stringify(report,null,2));
   assert.ok(report.every(result=>!result.error),JSON.stringify(report));
   return;
  }
  const report={errors:[],restored:[]};
  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,recordVideo:{dir:path.join(dir,"video"),size:viewport}});
  const page=await context.newPage();
  const recording=page.video();
  page.on("pageerror",e=>report.errors.push(e.message));
  try{
   await start(page);
   await ready(page,"pad");
   await shot(page,"after-mobile");
   report.hero=await held(page,"pad");
   await page.getByRole("button",{name:"Toggle navigation"}).tap();
   const menu=page.getByRole("dialog",{name:"Mobile navigation"});
   await menu.waitFor();
   await page.waitForTimeout(450);await shot(page,"after-menu");
   assert.deepEqual(await menu.getByRole("link").allTextContents().then(x=>x.slice(1).map(v=>v.replace(/\d+/g,"").trim())),["Work","Toolkit","About","Experience","Services","Contact","Resume"]);
   const navY=await page.evaluate(()=>scrollY);
   await page.mouse.wheel(0,360);await page.waitForTimeout(180);
   assert.equal(await page.evaluate(()=>scrollY),navY,"wheel input must not move the background behind the menu");
   await page.keyboard.press("Shift+Tab");
   assert.equal(await menu.evaluate(el=>el.contains(document.activeElement)),true);
   await page.keyboard.press("Escape");await menu.waitFor({state:"hidden"});
   assert.equal(await page.evaluate(()=>document.activeElement.getAttribute("aria-controls")),"press-mobile-nav");
   await page.getByRole("button",{name:"Toggle navigation"}).tap();
   await menu.getByRole("link",{name:/^Work/}).tap();await menu.waitFor({state:"hidden"});
   await page.waitForFunction(()=>location.hash==="#work"&&Math.abs(document.querySelector("#work").getBoundingClientRect().top)<3);
   report.toolkitPreload=await preload(page);await loseRestore(page,"tools",true,true);report.restored.push("tools");
   report.menuRecoveryHoldMs=6900;
   await page.getByRole("button",{name:"Open section navigation"}).tap();
   await menu.waitFor();assert.equal(await menu.getByRole("link",{name:/^Toolkit/}).getAttribute("aria-current"),"location");
   await page.waitForTimeout(450);await shot(page,"menu-active-toolkit");
   await menu.getByRole("button",{name:"Close navigation"}).tap();await menu.waitFor({state:"hidden"});
   await go(page,"home");await loseRestore(page,"pad",true);report.restored.push("pad");
   await go(page,"contact");await ready(page,"enter");await shot(page,"contact");
   report.contact=await held(page,"enter");await loseRestore(page,"enter");report.restored.push("enter");
   await resume(page);await shot(page,"resume");
   report.resume=await held(page,"resume");await loseRestore(page,"resume");report.restored.push("resume");
   await page.getByRole("button",{name:"Close resume"}).tap();
   await go(page,"footer");await shot(page,"footer");
   const extra=await context.newPage();
   report.tab=await continuity(page,extra,"pad",5000);
   await extra.close();
   await page.setViewportSize({width:740,height:390});await go(page,"home");
   await ready(page,"pad");await page.waitForTimeout(400);await shot(page,"mobile-landscape");
   await page.setViewportSize(viewport);await page.waitForTimeout(400);
   assert.equal((await held(page,"pad")).first,report.hero.first,"rotation keeps the initialized scene");
   report.heapMB=await page.evaluate(()=>performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null);
   assert.deepEqual(report.errors,[]);
  }finally{await context.close();await recording.saveAs(path.join(dir,"navigation-and-recovery.webm"))}
  await fs.writeFile(path.join(dir,"lifecycle.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
