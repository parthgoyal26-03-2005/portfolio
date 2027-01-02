const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const a = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const base = process.env.PORTFOLIO_URL || "http://127.0.0.1:3181";
const dir = path.resolve(process.env.PORTFOLIO_EVIDENCE || "artifacts/mobile-press");
const baseline = process.argv.includes("--before");
const fallback = process.argv.includes("--fallback");
const reduced = process.argv.includes("--reduced");
const engine = process.env.PLAYWRIGHT_ENGINE || "chromium";
const selected = process.argv.filter(arg => /^\d+$/.test(arg)).map(Number);
const short = process.argv.includes("--short");
const landscape = process.argv.includes("--landscape");
const composition = process.argv.includes("--composition");
const direction = new URL(base).searchParams.get("portrait") || "story";
const sizes = landscape ? [[568,320],[667,375],[740,390],[768,432]] : short ? [[320,568],[360,640],[390,740],[430,700],[768,650]] : [[320,690],[360,780],[375,812],[390,844],[393,852],[412,915],[430,932],[768,1024],[1440,900]];
const kind = baseline ? "before" : fallback ? "no-webgl" : reduced ? "reduced" : landscape?"landscape":composition?`composition-${direction}`:short?"short":"after";
const canvasFor = part => part === "resume" ? "[data-resume-state] canvas" : `[data-track=${part}] canvas`;

async function main() {
  await fs.mkdir(dir,{recursive:true});
  const browser = await pw[engine].launch({
    executablePath: process.env.PLAYWRIGHT_EXE,
    ...(engine==="chromium" && {args:["--enable-unsafe-swiftshader","--mute-audio"]}),
  });
  const results=[];
  try {
    for (const [width,height] of sizes.filter(([w])=>!selected.length||selected.includes(w))) {
      const mobile=width<=768, label=`${kind}-${engine}-${width}`;
      const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:mobile?3:1,
        hasTouch:mobile,isMobile:mobile,reducedMotion:reduced?"reduce":"no-preference",
        ...(process.argv.includes("--record")&&{recordVideo:{dir:path.join(dir,"video"),size:{width,height}}})});
      const page=await context.newPage();
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      const chromium=engine==="chromium"?await context.newCDPSession(page):null;
      if(chromium&&mobile)await chromium.send("Emulation.setHardwareConcurrencyOverride",{hardwareConcurrency:4});
      await page.addInitScript(fallback=>{
        const probe=window.pressQA={parts:{},motion:[],longTasks:[],lost:0};
        document.addEventListener("webglcontextlost",()=>probe.lost++,true);
        document.addEventListener("project",()=>probe.motion.push(performance.now()),true);
        if(window.PerformanceObserver?.supportedEntryTypes?.includes("longtask")){
          new PerformanceObserver(list=>probe.longTasks.push(...list.getEntries().map(({startTime,duration})=>({startTime,duration})))).observe({type:"longtask",buffered:true});
        }
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,options){
          if(type!=="webgl2")return original.call(this,type,options);
          // Keep the test buffer readable after the browser composites it.
          return fallback?null:original.call(this,type,{...options,preserveDrawingBuffer:true});
        };
        if(typeof WebGL2RenderingContext==="undefined")return;
        const queued=new WeakSet();
        for(const method of ["drawElements","drawArrays","drawElementsInstanced"]){
          const draw=WebGL2RenderingContext.prototype[method];
          WebGL2RenderingContext.prototype[method]=function(...args){
            draw.apply(this,args);
            const part=this.canvas.closest("[data-track]")?.dataset.track??(this.canvas.closest("[data-resume-state]")?"resume":null);
            if(!part||queued.has(this))return;
            queued.add(this);
            queueMicrotask(()=>{
              const s=probe.parts[part]??={frames:0,pixels:0,w:0,h:0};
              s.frames++;queued.delete(this);
              if(s.pixels)return;
              s.w=this.drawingBufferWidth;s.h=this.drawingBufferHeight;
              const pixel=new Uint8Array(4);
              for(let x=1;x<8;x++)for(let y=1;y<6;y++){
                this.readPixels(Math.floor(s.w*x/8),Math.floor(s.h*y/6),1,1,this.RGBA,this.UNSIGNED_BYTE,pixel);
                if(pixel[3]>4)s.pixels++;
              }
            });
          };
        }
      },fallback);
      const video=page.video();
      try {
        const url=new URL(base);url.searchParams.set("inspect","1");
        await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:60000});
        await page.locator("main[data-still]").waitFor({state:"attached"});
        await page.locator("#press-startup").waitFor({state:"hidden",timeout:15000});
        if(baseline)await page.waitForTimeout(900);
        const visible=async part=>{
          try {
            await page.waitForFunction(part=>window.pressQA.parts[part]?.pixels>0,part,{timeout:15000});
          } catch(error) {
            console.error(part,await page.evaluate(()=>({
              canvases:window.pressQA.parts,states:Array.from(document.querySelectorAll("[data-track]"),el=>({...el.dataset})),
            })));
            throw error;
          }
        };
        const tap=async locator=>{if(mobile)await locator.tap();else await locator.click()};
        const fit=async locator=>{
          await locator.scrollIntoViewIfNeeded();
          await page.waitForTimeout(130);
        };
        const dimensions=await page.evaluate(()=>({
          viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,
          still:document.querySelector("main").dataset.still,cinema:document.querySelector("main").dataset.cinema,phase:document.documentElement.dataset.pressStartup??null,
        }));
        a.ok(dimensions.scrollWidth<=width+1);
        if(!baseline&&!fallback&&!reduced)await visible("pad");
        await page.screenshot({path:path.join(dir,label+"-hero.jpg")});
        if(mobile&&!baseline&&!fallback&&!reduced){
          const underCopy=await page.evaluate(()=>{
            const canvas=document.querySelector("[data-track=pad] canvas");
            const copy=Array.from(document.querySelectorAll("[data-person] :is(h1 span,h1 b,section p)"),el=>{
              const range=document.createRange();range.selectNodeContents(el);return Array.from(range.getClientRects());
            }).flat();
            const view=canvas.getBoundingClientRect(),gl=canvas.getContext("webgl2"),rgba=new Uint8Array(4);
            const overlap=[];
            // Ignore the soft contact shadow; opaque hardware must not cross the copy.
            for(const box of copy)for(let x=box.left;x<box.right;x+=8)for(let y=box.top;y<box.bottom;y+=7){
              gl.readPixels(Math.round((x-view.left)*gl.drawingBufferWidth/view.width),
                gl.drawingBufferHeight-1-Math.round((y-view.top)*gl.drawingBufferHeight/view.height),
                1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
              if(rgba[3]>220)overlap.push([Math.round(x),Math.round(y)]);
            }
            return overlap;
          });
          a.deepEqual(underCopy,[],"opaque keypad pixels must clear the heading and introduction");
          const doesNotClip=await page.locator("[data-person]").evaluate(el=>{
            const action=el.querySelector("section a").getBoundingClientRect();
            const metadata=el.querySelector("section+div").getBoundingClientRect();
            return action.bottom<=metadata.top+1;
          });
          a.ok(doesNotClip,"hero action clears the metadata strip");
        }
        const hero=await page.locator("[data-track=pad]").getAttribute("data-first-frame-ms");
        if(fallback||reduced){
          a.equal(hero,null);
          if(reduced)a.equal(dimensions.still,"true");
          if(fallback)a.equal(dimensions.phase,"fallback");
          a.ok(await page.getByAltText("PG mechanical keypad").isVisible());
        }
        let toolkit=null,manualKey=false,resume=false,contact=false,scrollFrames=null,offscreen=null,cover=null;
        if(!baseline&&!fallback&&!reduced&&!composition){
          if(mobile){
            a.equal(dimensions.cinema,"true");
            if(chromium&&width===390){
              const x=width*.47,y=height*.67;
              await chromium.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
              for(let i=1;i<=7;i++){
                await chromium.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:y-i*20}]});
                await page.waitForTimeout(25);
              }
              await chromium.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
              await page.waitForFunction(()=>scrollY>30);
              await page.waitForTimeout(350);
              await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
            }
            // A short native scroll across the first chapter must render different frames.
            scrollFrames=await page.evaluate(async()=>{
              const stamps=[],start=performance.now();
              await new Promise(resolve=>{
                const step=t=>{
                  stamps.push(t);
                  scrollTo({top:Math.min(230,(t-start)*.4),behavior:"instant"});
                  if(t-start<580)requestAnimationFrame(step);else resolve();
                };
                requestAnimationFrame(step);
              });
              const gaps=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((x,y)=>x-y);
              return {frames:stamps.length,p95Ms:gaps[Math.floor((gaps.length-1)*.95)]};
            });
            await page.waitForFunction(()=>window.pressQA.parts.pad.frames>1);
            await page.evaluate(()=>{
              const track=document.querySelector("[data-track=pad]");
              const hero=track.querySelector("[data-person]");
              const gallery=track.querySelector("[data-gallery]");
              scrollTo({top:gallery.offsetTop-hero.offsetHeight,behavior:"instant"});
            });
            await page.waitForFunction(()=>{
              const {shot}=document.querySelector("[data-track=pad] canvas").dataset;
              return shot&&JSON.parse(shot).progress>=.998;
            });
            cover=await page.locator(canvasFor("pad")).evaluate(el=>JSON.parse(el.dataset.shot));
            a.equal(cover.covers,true,"the projected cap contains all four viewport corners");
            a.equal(cover.heightPx,height,"the canvas spans the visible visual viewport");
            const image=await page.screenshot();
            const {data,info}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true});
            for(const x of [.012,.5,.988])for(const y of [.012,.5,.988]){
              const offset=(Math.floor(info.width*x)+Math.floor(info.height*y)*info.width)*info.channels;
              const rgb=Array.from(data.subarray(offset,offset+3));
              a.ok(rgb.every((c,i)=>Math.abs(c-[255,89,27][i])<=5),`Rendered surface at ${x},${y} is ${rgb}`);
            }
            await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
            await page.waitForFunction(()=>Number(document.querySelector("[data-track=pad]").style.getPropertyValue("--p"))===0);
            const pad=page.locator(canvasFor("pad"));
            await fit(pad);
            // Hit a rendered key with an actual tap, not a dispatched custom event.
            const box=await pad.boundingBox();
            for(const y of [.53,.57,.49,.62,.45,.66,.70,.74]) {
              for(const x of [.49,.4,.58,.64]) {
                const count=await page.evaluate(()=>window.pressQA.motion.length);
                await page.touchscreen.tap(box.x+x*box.width,box.y+y*box.height);
                if(await page.evaluate(()=>window.pressQA.motion.length)>count){manualKey=true;break;}
              }
              if(manualKey)break;
            }
            a.ok(manualKey,"a touch hit the 3D keypad");
            await page.waitForTimeout(500);
          }
          const gallery=page.getByRole("region",{name:"Selected work"});
          await page.evaluate(()=>document.querySelector("#work").scrollIntoView({behavior:"instant"}));
          if(mobile&&width===390){
            for(const title of ["Kuru","Newora Jewels","DarkComms","RecoverAI","Planora","Melody"]){
              await tap(gallery.getByRole("button",{name:title,exact:true}));
              await gallery.getByRole("heading",{name:title,exact:true}).waitFor();
            }
          }
          await tap(gallery.getByRole("button",{name:"Newora Jewels",exact:true}));
          await gallery.getByRole("heading",{name:"Newora Jewels",exact:true}).waitFor();
          await page.screenshot({path:path.join(dir,label+"-work.jpg")});
          await fit(page.locator(canvasFor("tools")));
          await visible("tools");
          toolkit=await page.locator("[data-track=tools]").getAttribute("data-first-frame-ms");
          const tools=page.locator("#toolkit");
          await tap(tools.getByRole("button",{name:"Frontend",exact:false}).first());
          if(mobile){
            await tools.evaluate(el=>{
              const travel=el.offsetHeight-el.firstElementChild.clientHeight;
              scrollTo({top:scrollY+el.getBoundingClientRect().top+travel*.82,behavior:"instant"});
            });
            await page.waitForFunction(()=>{
              const el=document.querySelector("#toolkit");
              const canvas=el.querySelector("canvas").getBoundingClientRect();
              return Number(el.style.getPropertyValue("--p"))>.78&&Math.abs(el.firstElementChild.getBoundingClientRect().top)<2
                &&canvas.top>=0&&canvas.bottom<=innerHeight;
            });
          }
          await page.screenshot({path:path.join(dir,label+"-toolkit.jpg")});
          await tap(page.getByRole("link",{name:"View resume",exact:true}));
          await visible("resume");
          // Pixels can arrive before React commits the viewer's ready state.
          await page.locator("[data-resume-state=ready]").waitFor({state:"attached"});
          resume=true;
          await page.screenshot({path:path.join(dir,label+"-resume.jpg")});
          await tap(page.getByRole("button",{name:"Close resume"}));
          await fit(page.locator(canvasFor("enter")));
          await visible("enter");
          const padFrames=await page.evaluate(()=>window.pressQA.parts.pad.frames);
          await tap(page.getByRole("button",{name:"Open project enquiry"}));
          const form=page.getByRole("dialog",{name:/build something great/i});
          await form.waitFor();
          contact=await form.getByRole("button",{name:"Close enquiry"}).isVisible();
          a.ok(contact);
          await page.screenshot({path:path.join(dir,label+"-contact.jpg")});
          await tap(form.getByRole("button",{name:"Close enquiry"}));
          offscreen=padFrames===await page.evaluate(()=>window.pressQA.parts.pad.frames);
          a.ok(offscreen);
          await fit(page.getByRole("navigation",{name:"Footer"}));
          a.ok(await page.getByRole("link",{name:"Back to top"}).isVisible());
        }
        const stats=await page.evaluate(()=>{
          const q=window.pressQA;
          const first=Number(document.querySelector("[data-track=pad]").dataset.firstFrameMs)||6000;
          return {canvas:q.parts,contextLosses:q.lost,blockingBeforeHeroMs:Math.round(q.longTasks.filter(x=>x.startTime<first).reduce((n,x)=>n+Math.max(0,x.duration-50),0)),
            navigationMs:Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd),
            heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null};
        });
        if(!baseline)a.deepEqual(errors,[]);
        const result={label,...dimensions,heroFirstFrameMs:hero?Number(hero):null,toolkitFirstFrameMs:toolkit?Number(toolkit):null,manualKey,resume,contact,scrollFrames,offscreen,cover,errors,...stats};
        results.push(result);console.log(JSON.stringify(result));
      } finally {
        await context.close();
        if(video)await video.saveAs(path.join(dir,label+".webm"));
      }
    }
  } finally {
    await fs.writeFile(path.join(dir,`${kind}-${engine}-${selected.join("-")||"matrix"}.json`),JSON.stringify(results,null,2));
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1});
