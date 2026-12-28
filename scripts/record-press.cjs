// Browser recordings are intentionally kept outside the deployment.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const base=process.env.PORTFOLIO_URL||"http://127.0.0.1:3181";
const dir=path.resolve(process.env.PORTFOLIO_EVIDENCE||"artifacts/final");
const mobile=process.argv.includes("--mobile");
const neko=process.argv.includes("--neko");
const label=[mobile?"mobile":"desktop",neko?"neko":"walkthrough"].join("-");

async function record() {
 const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
 await fs.mkdir(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXE,args:["--enable-unsafe-swiftshader","--mute-audio"]});
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,recordVideo:{dir,size:viewport}});
 const page=await ctx.newPage();
 const video=page.video();
 const samples=[];
 try{
  await page.goto(base,{waitUntil:"domcontentloaded"});
  await page.locator("main[data-still]").waitFor();
  if(neko){
   const sprite=page.getByRole("button",{name:"Pet Neko"});
   await sprite.waitFor();
   for(let i=0;i<65;i++){
    samples.push(await sprite.evaluate(canvas=>{
     const pixel=canvas.getContext("2d").getImageData(0,0,64,64).data;
     return {t:performance.now(),activity:canvas.dataset.activity,position:canvas.style.transform,
       drawn:pixel.some((value,index)=>index%4===3 && value>0)};
    }));
    await page.waitForTimeout(550);
   }
   assert.ok(new Set(samples.map(sample=>sample.position)).size>8,"Neko did not roam");
   for(const action of ["walk","sleep","groom","yawn"])
    assert.ok(samples.some(sample=>sample.activity===action),`Missing activity: ${action}`);
   assert.ok(samples.slice(2).every(sample=>sample.drawn),"Neko disappeared");
   await page.getByRole("button",{name:"Neko controls"}).click();
   await page.getByRole("button",{name:"Pause",exact:true}).click();
   const before=await sprite.evaluate(canvas=>canvas.style.transform);
   await page.waitForTimeout(750);
   assert.equal(await sprite.evaluate(canvas=>canvas.style.transform),before);
   await page.getByRole("button",{name:"Hide Neko"}).click();
   await sprite.waitFor({state:"hidden"});
   await page.getByRole("button",{name:"Show Neko"}).click();
   await sprite.waitFor();
  }else{
   await page.waitForTimeout(2200);
   const cdp=mobile?await ctx.newCDPSession(page):null;
   async function input(direction){
    if(!cdp){await page.mouse.move(viewport.width-120,viewport.height*.68);await page.mouse.wheel(0,direction*115);return;}
    const x=viewport.width-40,y=viewport.height*(direction>0?.77:.38);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
    for(let i=1;i<=10;i++){
     await page.waitForTimeout(19);
     await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:y-direction*i*22}]});
    }
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   }
   for(let i=0;i<75;i++){
    if(await page.evaluate(()=>scrollY+innerHeight>=document.documentElement.scrollHeight-4))break;
    await input(i===11||i===12?-1:1);
    await page.waitForTimeout(i%7===0?550:200);
   }
   await page.getByRole("link",{name:"Back to top"}).scrollIntoViewIfNeeded();
   await page.waitForTimeout(900);
   await page.getByRole("link",{name:"Back to top"}).click();
   await page.waitForFunction(()=>scrollY<60);
   await page.waitForTimeout(900);
  }
 }finally{
  await ctx.close();
  await video.saveAs(path.join(dir,label+".webm"));
  if(samples.length)await fs.writeFile(path.join(dir,label+".json"),JSON.stringify(samples,null,2));
  await browser.close();
 }
}
record().catch(error=>{console.error(error);process.exitCode=1;});
