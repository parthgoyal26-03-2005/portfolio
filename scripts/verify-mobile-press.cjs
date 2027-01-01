const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const a = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const base = process.env.PORTFOLIO_URL || "http://127.0.0.1:3181";
const dir = path.resolve(process.env.PORTFOLIO_EVIDENCE || "artifacts/mobile-press");
const baseline = process.argv.includes("--before");
const fallback = process.argv.includes("--fallback");
const reduced = process.argv.includes("--reduced");
const engine = process.env.PLAYWRIGHT_ENGINE || "chromium";
const selected = process.argv.filter(arg => /^\d+$/.test(arg)).map(Number);
const sizes = [[320,690],[360,780],[375,812],[390,844],[393,852],[412,915],[430,932],[768,1024],[1440,900]];
const kind = baseline ? "before" : fallback ? "no-webgl" : reduced ? "reduced" : "after";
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
        await page.goto(base,{waitUntil:"domcontentloaded",timeout:60000});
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
          still:document.querySelector("main").dataset.still,phase:document.documentElement.dataset.pressStartup??null,
        }));
        a.ok(dimensions.scrollWidth<=width+1);
        if(!baseline&&!fallback&&!reduced)await visible("pad");
        await page.screenshot({path:path.join(dir,label+"-hero.jpg")});
        const hero=await page.locator("[data-track=pad]").getAttribute("data-first-frame-ms");
        if(fallback||reduced){
          a.equal(hero,null);
          if(reduced)a.equal(dimensions.still,"true");
          if(fallback)a.equal(dimensions.phase,"fallback");
          a.ok(await page.getByAltText("PG mechanical keypad").isVisible());
        }
        let toolkit=null,manualKey=false,resume=false,contact=false,scrollFrames=null,offscreen=null;
        if(!baseline&&!fallback&&!reduced){
          if(mobile){
            // A short native scroll across the first chapter must render different frames.
            scrollFrames=await page.evaluate(async()=>{
              const stamps=[],start=performance.now();
              await new Promise(resolve=>{
                const step=t=>{
                  stamps.push(t);
                  scrollTo(0,Math.min(230,(t-start)*.4));
                  if(t-start<580)requestAnimationFrame(step);else resolve();
                };
                requestAnimationFrame(step);
              });
              const gaps=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((x,y)=>x-y);
              return {frames:stamps.length,p95Ms:gaps[Math.floor((gaps.length-1)*.95)]};
            });
            a.ok(await page.evaluate(()=>window.pressQA.parts.pad.frames)>1);
            await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
            const pad=page.locator(canvasFor("pad"));
            await fit(pad);
            // Hit a rendered key with an actual tap, not a dispatched custom event.
            const box=await pad.boundingBox();
            for(const y of [.53,.45,.6,.38,.68]) {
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
          await tap(gallery.getByRole("button",{name:"Newora Jewels",exact:true}));
          await gallery.getByRole("heading",{name:"Newora Jewels",exact:true}).waitFor();
          await page.screenshot({path:path.join(dir,label+"-work.jpg")});
          await fit(page.locator(canvasFor("tools")));
          await visible("tools");
          toolkit=await page.locator("[data-track=tools]").getAttribute("data-first-frame-ms");
          const tools=page.locator("#toolkit");
          await tap(tools.getByRole("button",{name:"Frontend",exact:false}).first());
          await page.screenshot({path:path.join(dir,label+"-toolkit.jpg")});
          await tap(page.getByRole("link",{name:"View resume",exact:true}));
          await visible("resume");
          resume=await page.locator("[data-resume-state]").getAttribute("data-resume-state")==="ready";
          a.ok(resume);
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
        const result={label,...dimensions,heroFirstFrameMs:hero?Number(hero):null,toolkitFirstFrameMs:toolkit?Number(toolkit):null,manualKey,resume,contact,scrollFrames,offscreen,errors,...stats};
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
