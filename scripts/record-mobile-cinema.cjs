// Local review evidence only. This script never submits the contact form.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
const sharp=require("sharp");
const assert=require("node:assert/strict");
const base=process.env.PORTFOLIO_URL||"http://127.0.0.1:3182";
const dir=path.resolve(process.env.PORTFOLIO_EVIDENCE||"artifacts/mobile-cinema");
const viewport={width:390,height:844};

async function approach(page,to,duration=900){
 await page.evaluate(({to,duration})=>new Promise(resolve=>{
  const from=scrollY,start=performance.now();
  function frame(now){
   const t=Math.min(1,(now-start)/duration), eased=t*t*(3-2*t);
   scrollTo({top:from+(to-from)*eased,behavior:"instant"});
   if(t<1)requestAnimationFrame(frame);else resolve();
  }
  requestAnimationFrame(frame);
 }),{to,duration});
 await page.waitForTimeout(220);
}

async function record(browser,name,action){
 const ctx=await browser.newContext({viewport,hasTouch:true,isMobile:true,
  recordVideo:{dir:path.join(dir,"video"),size:viewport}});
 const page=await ctx.newPage();
 const video=page.video();
 try{await action(page)}finally{await ctx.close();await video.saveAs(path.join(dir,name+".webm"))}
}

async function chapter(page){
 return page.evaluate(()=>{
  const gallery=document.querySelector("[data-gallery]"),hero=document.querySelector("[data-person]");
  return {run:gallery.offsetTop-hero.offsetHeight,gallery:gallery.offsetTop};
 });
}

async function ready(page,showLoader=false,direction="story"){
 const url=new URL(base);url.searchParams.set("portrait",direction);url.searchParams.set("inspect","1");
 await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:60000});
 if(showLoader){
  await page.locator("#press-startup").waitFor({state:"visible"});
  await page.screenshot({path:path.join(dir,"mobile-loader.jpg")});
 }
 await page.locator("[data-track=pad][data-loaded=yes]").waitFor({timeout:18000});
 await page.locator("#press-startup").waitFor({state:"hidden"});
 assert.equal(await page.locator("html").getAttribute("data-press-startup"),"ready");
}

async function renderDirections(browser){
 const context=await browser.newContext({viewport,deviceScaleFactor:2,hasTouch:true,isMobile:true});
 const page=await context.newPage();
 const scenes={};
 try{
  for(const direction of ["macro","story","orange"]){
   await ready(page,false,direction);
   const track=await chapter(page),frames=[];
   for(const percent of [0,25,50,75,100]){
    await approach(page,Math.round(track.run*percent/100),300);
    const shot=await page.locator("[data-track=pad] canvas").evaluate(el=>JSON.parse(el.dataset.shot));
    if(percent===100)assert.equal(shot.covers,true);
    const file=path.join(dir,`${direction}-${percent}.png`);
    await page.screenshot({path:file});frames.push({percent,...shot});
   }
   await approach(page,track.gallery,700);
   await page.screenshot({path:path.join(dir,`${direction}-kuru.png`)});
   await approach(page,0,150);
   scenes[direction]=frames;
  }
 }finally{await context.close()}
 await fs.writeFile(path.join(dir,"camera-projection.json"),JSON.stringify(scenes,null,2));
 const w=265,h=574,gap=9;
 const panels=[];
 for(const [row,dirName] of ["macro","story","orange"].entries()){
  for(const [col,stage] of [0,50,75,100,"kuru"].entries()){
   const input=await sharp(path.join(dir,`${dirName}-${stage}.png`)).resize(w,h).toBuffer();
   panels.push({input,left:col*(w+gap),top:row*(h+gap)});
  }
 }
 await sharp({create:{width:w*5+gap*4,height:h*3+gap*2,channels:3,background:"#2e2722"}})
  .composite(panels).jpeg({quality:93}).toFile(path.join(dir,"three-directions.jpg"));
}

async function compare(first,second,name){
 const a=await sharp(path.join(dir,first)).resize({height:780}).toBuffer({resolveWithObject:true});
 const b=await sharp(path.join(dir,second)).resize({height:780}).toBuffer({resolveWithObject:true});
 await sharp({create:{width:a.info.width+b.info.width+10,height:780,channels:3,background:"#302c28"}})
  .composite([{input:a.data,left:0,top:0},{input:b.data,left:a.info.width+10,top:0}])
  .jpeg({quality:91}).toFile(path.join(dir,name));
}

async function main(){
 await fs.mkdir(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXE,args:["--enable-unsafe-swiftshader","--mute-audio"]});
 try{
  if(!process.argv.includes("--videos-only"))await renderDirections(browser);
  if(process.argv.includes("--frames-only"))return;
  await record(browser,"mobile-hero-loading",async page=>{
   const cdp=await page.context().newCDPSession(page);
   await cdp.send("Emulation.setCPUThrottlingRate",{rate:Number(process.env.PORTFOLIO_CPU_THROTTLE)||4});
   await cdp.send("Network.enable");
   await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:130,downloadThroughput:200000,uploadThroughput:96000});
   await ready(page,true);
   await page.screenshot({path:path.join(dir,"mobile-cinematic-hero.jpg")});
   await page.waitForTimeout(1200);
  });
  await record(browser,"mobile-keypad-transition",async page=>{
   await ready(page);
   const track=await chapter(page);
   await approach(page,track.run*.59,1700);
   await page.screenshot({path:path.join(dir,"mobile-cinematic-expand.jpg")});
   await approach(page,track.run*.75,900);
   await page.screenshot({path:path.join(dir,"mobile-cinematic-zoom.jpg")});
   await approach(page,track.gallery+12,1700);
   await page.screenshot({path:path.join(dir,"mobile-cinematic-projects.jpg")});
   await page.waitForTimeout(850);
   await approach(page,0,2100);
   await page.waitForFunction(()=>Number(document.querySelector("[data-track=pad]").style.getPropertyValue("--p"))===0);
   await page.waitForTimeout(500);
  });
  await record(browser,"mobile-hero-to-footer",async page=>{
   await ready(page);
   const track=await chapter(page);
   await approach(page,track.gallery+20,3000);
   const projects=page.getByRole("region",{name:"Selected work"});
   for(const title of ["Newora Jewels","DarkComms","RecoverAI","Planora","Melody"]){
    await projects.getByRole("button",{name:title,exact:true}).tap();
    await page.waitForTimeout(580);
   }
   for(const id of ["toolkit","about","experience","services","contact","footer"]){
    const target=await page.locator("#"+id).evaluate(el=>Math.round(el.getBoundingClientRect().top+scrollY));
    if(id==="toolkit"){
     await approach(page,target,1200);
     await page.locator("[data-track=tools][data-loaded=yes]").waitFor();
     await page.screenshot({path:path.join(dir,"mobile-toolkit-exploded.jpg")});
     const travel=await page.locator("#toolkit").evaluate(el=>el.offsetHeight-el.firstElementChild.clientHeight);
     await approach(page,target+travel,1700);
     await page.screenshot({path:path.join(dir,"mobile-toolkit-seated.jpg")});
    }else{
     await approach(page,target,1200);
     if(id==="contact")await page.screenshot({path:path.join(dir,"mobile-enter.jpg")});
    }
    await page.waitForTimeout(500);
   }
   await approach(page,0,1200);
   await page.screenshot({path:path.join(dir,"mobile-full-page.jpg"),fullPage:true});
  });
  await compare("desktop-reference-0.jpg","mobile-cinematic-hero.jpg","desktop-mobile-hero.jpg");
  await compare("desktop-reference-0.65.jpg","mobile-cinematic-zoom.jpg","desktop-mobile-zoom.jpg");
  await compare("desktop-reference-0.82.jpg","mobile-cinematic-projects.jpg","desktop-mobile-projects.jpg");
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
