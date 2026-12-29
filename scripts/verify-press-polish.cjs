const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const path=require("node:path");
const base=process.env.PORTFOLIO_URL||"http://127.0.0.1:3181";
const dir=path.resolve(process.env.PORTFOLIO_EVIDENCE||"artifacts/polish");
const mobile=process.argv.includes("--mobile");
const fallback=process.argv.includes("--fallback");
const throttle=process.argv.includes("--throttle");
const timing=process.argv.includes("--timing");
const interrupt=process.argv.includes("--interrupt");
const runName=fallback?"fallback":interrupt?"cancel-load":mobile?"mobile":throttle?"throttled":timing?"timing":"desktop";
const viewport=mobile?{width:390,height:844}:{width:1440,height:900};

async function main(){
 await fs.mkdir(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXE,args:["--enable-unsafe-swiftshader","--mute-audio"]});
 const context=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,
   ...(process.argv.includes("--record")&&{recordVideo:{dir:path.join(dir,"temporary"),size:viewport}})});
 const page=await context.newPage();
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 if(fallback)await page.addInitScript(()=>{
  const getContext=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type==="webgl2"?null:getContext.call(this,type,...args);
  };
 });
 const client=await context.newCDPSession(page);
 if(throttle){
  await client.send("Emulation.setCPUThrottlingRate",{rate:4});
  await client.send("Network.emulateNetworkConditions",{offline:false,latency:145,downloadThroughput:193750,uploadThroughput:93750});
 }
 let releaseCover=()=>{};
 const coverPermission=new Promise(resolve=>{releaseCover=resolve});
 if(!fallback&&!timing&&!throttle)await page.route("**/branding/resume-*.webp",async route=>{
  // Permit the texture after the test has inspected the real loading state.
  await coverPermission;await route.continue();
 });
 try{
  await page.goto(base,{waitUntil:"load",timeout:60000});
  await page.locator("#press-startup").waitFor({state:"hidden"});
  const open=mobile?page.getByRole("link",{name:"View resume"}):page.getByRole("link",{name:"Resume",exact:true}).first();
  await open.focus();
  await page.keyboard.press("Enter");
  const dialog=page.getByRole("dialog",{name:"Resume."});
  await dialog.waitFor();
  const stage=dialog.locator("[data-resume-state]");
  const result={base,runName};
  for(const label of ["View PDF","Download PDF"])assert.equal(await dialog.getByRole("link",{name:label}).getAttribute("href"),"/resume.pdf");
  if(fallback){
   await dialog.getByText("View or download the PDF above.").waitFor();
   await page.screenshot({path:path.join(dir,"fallback-resume.jpg")});
  }
  else{
   if(!timing&&!throttle){
    await dialog.getByText("Loading resume preview").waitFor();
    assert.equal(await stage.locator("canvas").evaluate(c=>getComputedStyle(c).opacity),"0");
    await page.screenshot({path:path.join(dir,runName+"-resume-loading.jpg")});
    if(interrupt){
     await page.keyboard.press("Escape");
     await dialog.waitFor({state:"hidden"});
     releaseCover();
     await page.waitForTimeout(700);
     assert.equal(await page.locator("dialog:has(#press-resume-title) canvas").getAttribute("data-first-frame-ms"),null);
     await open.focus();await page.keyboard.press("Enter");
    }
    releaseCover();
   }
   await stage.locator("canvas[data-first-frame-ms]").waitFor({timeout:12000});
   result.firstFrameMs=Number(await stage.locator("canvas").getAttribute("data-first-frame-ms"));
   await page.waitForTimeout(400);
   await page.screenshot({path:path.join(dir,runName+"-resume.jpg")});
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
  if(!fallback){
   await open.focus();await page.keyboard.press("Enter");
   await stage.locator("canvas[data-first-frame-ms]").waitFor();
   result.reopenedFrameMs=Number(await stage.locator("canvas").getAttribute("data-first-frame-ms"));
   await page.keyboard.press("Escape");
  }
  if(!fallback&&!throttle&&!timing&&!interrupt){
   await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
   const sprite=page.getByRole("button",{name:"Pet Neko"});
   await sprite.waitFor();
   const point=()=>sprite.evaluate(el=>{
    const r=el.getBoundingClientRect();return {x:r.x,y:r.y};
   });
   const position=await point();
   await page.waitForTimeout(1800);
   const current=await point();
   assert.notDeepEqual(current,position);
   const x=current.x+21,y=current.y+35;
   const dx=x<viewport.width*.62?111:-111,dy=y>viewport.height*.55?-104:104;
   if(mobile)await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
   else{await page.mouse.move(x,y);await page.mouse.down()}
   await page.waitForFunction(()=>document.querySelector('canvas[aria-label="Pet Neko"]').dataset.activity==="held");
   for(let i=1;i<=9;i++){
    const px=x+dx*i/9,py=y+dy*i/9;
    if(mobile)await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:px,y:py}]});
    else await page.mouse.move(px,py);
    await page.waitForTimeout(42);
   }
   await page.waitForTimeout(220);
   const held=await point();
   assert.ok(Math.abs(held.x-(current.x+dx))<12,[held,current]);
   if(mobile)await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   else await page.mouse.up();
   await page.waitForFunction(()=>document.querySelector('canvas[aria-label="Pet Neko"]').dataset.activity!=="held");
   await page.waitForTimeout(2350);
   const released=await point();
   assert.notDeepEqual(released,held);
   result.neko={position,current,held,released};
  }
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(dir,runName+".json"),JSON.stringify(result,null,2));
  console.log(result);
 }finally{
  releaseCover();
  const video=page.video();
  await context.close();
  if(video)await video.saveAs(path.join(dir,runName+".webm"));
  await browser.close();
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});
