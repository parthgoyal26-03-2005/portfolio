import {useLayoutEffect,type RefObject} from "react";
import type {Part,createRig} from "./mechanism";
import {watchScene} from "./scene-lifecycle";

let mechanism:Promise<typeof import("./mechanism")>|undefined;
function loadMechanism(){return mechanism??=import("./mechanism").catch(error=>{mechanism=undefined;throw error})}

const clamp=(n:number)=>Math.max(0,Math.min(1,n));
function ease(x:number,a:number,b:number){
 const t=clamp((x-a)/(b-a));return t*t*(3-2*t);
}

export function useMotion(ref:RefObject<HTMLElement|null>){
 useLayoutEffect(()=>{
  const root=ref.current!;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const compact=matchMedia("(max-height:700px)");
  const handheld=matchMedia("(max-width:768px)");
  const tracks=Array.from(root.querySelectorAll<HTMLElement>("[data-track]"));
  const rigs=tracks.map(el=>({
    el,part:el.dataset.track as Part,canvas:el.querySelector("canvas")!,
    model:null as ReturnType<typeof createRig>|null,dirty:true,scene:null as ReturnType<typeof watchScene>|null,
    time:-1,p:-1,hover:-1,press:-1,started:-1000,tilt:0,goal:0,near:false,building:false
  }));
  let selected=0,dead=false,frame=0,last=-1,category="";
  let previousStill:boolean|undefined,previousFlow:boolean|undefined;
  let mobileFallback=false;
  const cleanups:(()=>void)[]=[];
  const documentRoot=document.documentElement;
  const booting=()=>documentRoot.dataset.pressStartup==="loading";
  const finishStartup=(phase:"ready"|"fallback")=>{
   if(booting())window.dispatchEvent(new CustomEvent("pressstartupfinish",{detail:phase}));
  };
  const hero=root.querySelector<HTMLElement>("[data-person]")!;
  const heroArt=hero.querySelector<HTMLImageElement>("[data-keypad-art]")!;
  const heroHeader=hero.querySelector("header")!;
  const heroAction=hero.querySelector<HTMLElement>("section a")!;
  const heroName=hero.querySelector("h1")!;
  const heroCopy=hero.querySelector("section p")!;
  const menu=root.querySelector<HTMLDialogElement>("#press-mobile-nav")!;
  const gallery=root.querySelector<HTMLElement>("[data-gallery]")!;
  const bio=root.querySelector<HTMLElement>("#about")!;
  const on=(node:EventTarget,name:string,func:EventListener)=>{
   node.addEventListener(name,func);cleanups.push(()=>node.removeEventListener(name,func));
  };
  function request(){if(!frame&&!dead&&!document.hidden&&!menu.open)frame=requestAnimationFrame(update)}
  const fallback=()=>{
    const still=reduce.matches||(!handheld.matches&&!tracks[0].dataset.firstFrameMs&&(compact.matches||navigator.hardwareConcurrency<3));
    root.dataset.still=String(still);
    root.dataset.flow=String(handheld.matches&&(mobileFallback||still));
    root.dataset.cinema=String(handheld.matches&&!still&&!mobileFallback);
    if(root.dataset.still==="true")finishStartup("fallback");
    rigs.forEach(r=>{r.dirty=true});request();
  };
  const sound=(detail=1)=>root.dispatchEvent(new CustomEvent("project",{detail}));
  let navigationTimer=0;
  rigs.forEach(r=>{
   const c=r.canvas;
   r.el.dataset.scene="loading";
   r.scene=watchScene(c,phase=>{
    r.el.dataset.scene=phase;
    if(phase==="fallback"){
     delete r.el.dataset.loaded;
     r.model?.dispose();r.model=null;
     if(r.part==="pad"){
      if(handheld.matches){mobileFallback=true;fallback()}
      finishStartup("fallback");
     }
    }else if(phase==="ready"){
     r.el.dataset.loaded="yes";
     if(!r.el.dataset.firstFrameMs)r.el.dataset.firstFrameMs=String(Math.round(performance.now()));
     if(r.part==="pad"){finishStartup("ready");primeTools();schedule()}
    }
    r.dirty=true;request();
   },restored=>{
    if(restored)r.model?.recover();
    r.dirty=true;request();
   });
   const touch=(i:number)=>{
    r.press=i;r.started=performance.now();r.dirty=true;sound();request();
   };
   on(c,"pointermove",event=>{
    if(!r.model||r.scene?.phase!=="ready")return;
    const e=event as PointerEvent;
    if(e.pointerType==="touch")return;
    r.goal=e.offsetX/c.clientWidth-.5;
    r.hover=r.part==="enter"?0:r.model.hit(e);
    c.style.cursor=r.hover!==-1?"pointer":"default";r.dirty=true;request();
   });
   on(c,"pointerleave",()=>{r.goal=0;r.hover=-1;r.dirty=true;request()});
   on(c,"click",event=>{
    if(!r.model||r.scene?.phase!=="ready")return;
    if(r.part==="enter")return;
    const i=r.model.hit(event as PointerEvent);
    if(i<0)return;
    touch(i);
    if(r.part==="pad"){
     const navigate=()=>{location.hash=["about","toolkit","work"][i]};
     if(handheld.matches){clearTimeout(navigationTimer);navigationTimer=window.setTimeout(navigate,185)}
     else navigate();
    }
    if(r.part==="tools"){selected=i;root.dispatchEvent(new CustomEvent("technology",{detail:i}))}
   });
   if(r.part==="tools"){
    on(root,"play-key",e=>{selected=(e as CustomEvent).detail;touch(selected)});
    on(root,"category",e=>{category=(e as CustomEvent).detail;r.dirty=true;request()});
   }
   if(r.part==="enter"){
    on(root,"strike",()=>touch(0));
    for(const button of r.el.querySelectorAll("[data-mail]")){
     on(button,"pointerenter",()=>{r.press=0;r.hover=0;r.dirty=true;request()});
     on(button,"pointerleave",()=>{r.hover=-1;r.dirty=true;request()});

    }
   }
  });
  // Scroll remains native; the portrait camera and match cut read layout, not input.
  function update(now:number){
   frame=0;if(dead||document.hidden||menu.open)return;
   const still=root.dataset.still==="true";
   const handheldFlow=root.dataset.flow==="true";
   const portrait=root.dataset.cinema==="true";
   const delta=Math.min(.1,(now-last)/1000);last=now;
   const bioRect=bio.getBoundingClientRect();
   if(bioRect.bottom>0&&bioRect.top<innerHeight)bio.style.setProperty("--read",String(still?1:ease(innerHeight-bioRect.top,0,innerHeight*.62)));
   for(const r of rigs){
    const {el,canvas,part}=r,rect=el.getBoundingClientRect();
    const heroTrack=part==="pad";
    // Mobile chapters stay in native document flow. The fitted media slot, not
    // the whole section, sets the scroll range and the canvas projection.
    const media=handheldFlow?(heroTrack?heroArt:canvas.parentElement!):el;
    const view=handheldFlow?media.getBoundingClientRect():portrait?canvas.getBoundingClientRect():rect;
    if(handheldFlow&&heroTrack&&!still&&r.dirty){
     const host=hero.getBoundingClientRect();
     const top=`${Math.round(view.top-host.top)}px`, height=`${Math.round(view.height)}px`;
     if(canvas.style.top!==top)canvas.style.top=top;
     if(canvas.style.height!==height)canvas.style.height=height;
     const start=`${hero.offsetHeight}px`;
     if(el.style.getPropertyValue("--work-start")!==start)el.style.setProperty("--work-start",start);
    }else if(!handheldFlow&&heroTrack&&canvas.style.height){canvas.style.top="";canvas.style.height=""}
    const galleryTop=portrait&&heroTrack?gallery.getBoundingClientRect().top:0;
    const p=still?1:handheldFlow
     ? heroTrack ? 0
       : ease(innerHeight-view.top,view.height*.12,Math.min(innerHeight*.89,view.height+110))
     :portrait&&heroTrack?clamp(-rect.top/Math.max(1,gallery.offsetTop-hero.offsetHeight))
     :portrait&&part==="enter"?ease(innerHeight-rect.top,innerHeight*.12,innerHeight*.94)
     :part==="enter"?ease(innerHeight-rect.top,rect.height*.23,Math.min(rect.height,innerHeight)*.94):clamp(-rect.top/Math.max(1,rect.height-el.firstElementChild!.clientHeight));
    const project=heroTrack&&(portrait?galleryTop<=1:p>=.72);
    if(heroTrack){
     const dock=handheld.matches&&(portrait?project:hero.getBoundingClientRect().bottom<=0);
     if(root.hasAttribute("data-section-menu")!==dock)root.toggleAttribute("data-section-menu",dock);
    }
    if(heroTrack&&(portrait||root.hasAttribute("data-immersive")||gallery.style.getPropertyValue("--project-entry"))){
     const immersive=portrait&&p>.30&&galleryTop>innerHeight*.48;
     if(root.hasAttribute("data-immersive")!==immersive)root.toggleAttribute("data-immersive",immersive);
     if(portrait){
      const entry=String(ease(innerHeight-galleryTop,-2,innerHeight*.78));
      if(gallery.style.getPropertyValue("--project-entry")!==entry)gallery.style.setProperty("--project-entry",entry);
      // Hidden hero controls must not intercept taps on the exposed keys.
     }else gallery.style.removeProperty("--project-entry");
     const controlsHidden=portrait&&p>.30;
     if(heroHeader.inert!==controlsHidden)heroHeader.inert=controlsHidden;
     if(heroAction.inert!==controlsHidden)heroAction.inert=controlsHidden;
    }
    if(heroTrack&&(p!==r.p||el.dataset.show!==String(project)||still!==previousStill||handheldFlow!==previousFlow)){
     if(!still&&!handheldFlow&&project&&r.p<.72)sound();
     const hideHero=!still&&!handheldFlow&&project,hideGallery=!still&&!handheldFlow&&!portrait&&!project;
     if(hero.inert!==hideHero)hero.inert=hideHero;
     if(gallery.inert!==hideGallery)gallery.inert=hideGallery;
     el.style.setProperty("--leave",String(still||handheldFlow?0:portrait?ease(p,.045,.29):ease(p,.215,.305)));
     el.style.setProperty("--orange",String(still||handheldFlow||portrait?0:ease(p,.672,.72)));
     el.style.setProperty("--arrive",String(still||handheldFlow||portrait?1:ease(p,.69,.86)));
     el.dataset.show=String(!still&&!handheldFlow&&project);
    }
    if(heroTrack&&handheldFlow){
     const workTop=gallery.getBoundingClientRect().top;
     el.style.setProperty("--arrive",String(still?1:.76+.24*ease(innerHeight-workTop,0,innerHeight*.43)));
    }
    const inView=view.bottom>0&&view.top<innerHeight;
    const predictive=r.near&&(r.scene?.phase==="restoring"||!heroTrack&&r.scene?.phase==="loading");
    if(!inView&&!predictive){r.dirty=true;continue}
    if(r.p!==p){el.style.setProperty("--p",String(p));r.dirty=true;r.p=p}
    if(still||r.scene?.phase==="fallback"||!r.model||!canvas.clientWidth)continue;
    if(r.time<0)r.time=heroTrack&&booting()?now-1080:now;
    const intro=heroTrack?clamp((now-r.time)/1080):1;
    const time=clamp((now-r.started)/380);
    const active=Math.abs(r.tilt-r.goal)>.002;
    r.tilt=active?r.tilt+(r.goal-r.tilt)*Math.min(.95,delta*15):r.goal;
    if(!r.dirty&&!active&&time===1&&intro===1)continue;
    if(heroTrack&&!handheldFlow&&r.scene?.phase==="ready"&&(portrait?project:p>=.72)){r.dirty=true;r.time=now-1100;continue}
    // Compression followed by a short damped rebound.
    const travel=time===1?(part==="enter"&&r.hover===0?.5:0):
      time<.34?ease(time,0,.34):Math.cos((time-.34)*8)*Math.exp(-6*(time-.34));
    try{
     let slot;
     if(heroTrack&&portrait&&p<.22){
      const name=heroName.getBoundingClientRect(),copy=heroCopy.getBoundingClientRect();
      const top=clamp((name.bottom+9-view.top)/view.height),bottom=clamp((copy.top-11-view.top)/view.height);
      if(bottom-top>.10)slot={top,bottom};
     }
     if(!r.model.draw(p,intro,r.tilt,r.hover,r.press,travel,category,selected,portrait,slot))continue;
    }catch{
     r.scene?.fallback();continue;
    }
    r.scene?.ready();
    if(heroTrack)el.style.setProperty("--intro",String(intro));
    r.dirty=active||time<1||intro<1;
    if(r.dirty)request();
   }
   previousStill=still;previousFlow=handheldFlow;
  }
  fallback();
  // A refresh during smooth anchor navigation must not save the outgoing section.
  let anchorTime=-Infinity;
  on(window,"hashchange",()=>{anchorTime=performance.now()});
  const locationKey="press-position:"+location.href;
  const navigation=performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming|undefined;
  let savedY:number|null=null;
  if(navigation?.type==="reload"&&handheld.matches&&booting()){
   window.scrollTo({top:0,behavior:"instant"});
  }else if(navigation?.type==="reload"){
   try{
    const saved=sessionStorage.getItem(locationKey);
    if(saved!==null){sessionStorage.removeItem(locationKey);savedY=Number(saved)}
   }catch{/* Native restoration still works when storage is blocked. */}
  }
  const anchor=document.getElementById(location.hash.slice(1));
  let interrupted=false;
  const interrupt=()=>{interrupted=true};
  for(const event of ["wheel","touchstart","pointerdown","keydown","hashchange"])on(window,event,interrupt);
  function restore(){
   if(dead||interrupted||navigation?.type==="back_forward")return;
   if(savedY!==null)window.scrollTo({top:savedY,behavior:"instant"});
   else anchor?.scrollIntoView({behavior:"instant"});
  }
  restore();
  void document.fonts.ready.then(restore);
  on(window,"load",restore);
  on(window,"pagehide",()=>{
   try{
    const key="press-position:"+location.href;
    if(performance.now()-anchorTime<1000)sessionStorage.removeItem(key);
    else sessionStorage.setItem(key,String(scrollY));
   }catch{/* No persistent state is required. */}
  });
  on(window,"pageshow",fallback);
  const resize=new ResizeObserver(fallback);
  rigs.forEach(r=>resize.observe(r.el));
  resize.observe(heroArt);
  let engaged=false,idle=0;
  let primed=false;
  function primeTools(){
   if(primed)return;primed=true;
   void loadMechanism().then(module=>module.warmToolkit()).catch(()=>{primed=false});
  }
  function build(r:typeof rigs[number]){
   if(!r.near||r.model||r.building||r.scene?.phase==="fallback"||root.dataset.still==="true"||document.hidden||menu.open)return;
   r.building=true;
   r.scene?.begin();
   void loadMechanism().then(({createRig})=>{
    if(dead||!r.near||document.hidden||menu.open||root.dataset.still==="true"||r.scene?.phase==="fallback")return;
    r.model=createRig(r.canvas,r.part,()=>{r.dirty=true;request()});r.dirty=true;request();
   }).catch(()=>{if(!dead)r.scene?.fallback()}).finally(()=>{r.building=false});
  }
  function schedule(){
   if(dead||document.hidden||menu.open)return;
   if(booting()){rigs.filter(r=>r.part==="pad").forEach(build);return}
   if(engaged||rigs.some(r=>r.near&&Math.abs(r.canvas.getBoundingClientRect().top)<innerHeight)){rigs.forEach(build);return}
   if(!handheld.matches&&document.readyState!=="complete")return;
   // Keep the real hero image on the critical path; initialize its rig in a browser idle slot.
   if(typeof window.requestIdleCallback!=="function"){rigs.forEach(build);return}
   if(!idle)idle=window.requestIdleCallback(()=>{
    idle=0;rigs.forEach(build);
   },{timeout:2200});
  }
  const watch=(r:typeof rigs[number])=>handheld.matches
    ? r.part==="pad"?hero:r.canvas.parentElement! : r.el;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
     const r=rigs.find(x=>watch(x)===entry.target);
     if(r){r.near=entry.isIntersecting;r.scene?.interest(r.near&&!menu.open)}
    }
    schedule();
  },{rootMargin:"1000px 0px"});
  rigs.forEach(r=>observer.observe(watch(r)));
  on(window,"scroll",request);on(window,"resize",fallback);
  on(window,"pressstartup",()=>{
   const pad=rigs.find(r=>r.part==="pad")!;
   if(documentRoot.dataset.pressStartup==="fallback"&&pad.scene?.phase==="loading")pad.scene.fallback();
   schedule();
  });
  let suspendedAt=0;
  function continuity(){
   const paused=document.hidden||menu.open;
   // A modal that pauses drawing must also pause the scene's foreground deadline.
   for(const r of rigs)r.scene?.interest(r.near&&!menu.open);
   if(paused){
    if(!suspendedAt)suspendedAt=performance.now();
    if(menu.open)clearTimeout(navigationTimer);
    cancelAnimationFrame(frame);frame=0;return;
   }
   if(suspendedAt){
    const now=performance.now(),gap=now-suspendedAt;
    for(const r of rigs){if(r.time>=0)r.time+=gap;r.started+=gap;r.dirty=true}
    suspendedAt=0;last=now;
   }
   request();schedule();
  }
  on(document,"visibilitychange",continuity);
  on(root,"press-navigation",continuity);
  on(window,"load",schedule);
  const adjust=()=>{fallback();observer.disconnect();for(const r of rigs){r.near=false;r.scene?.interest(false);observer.observe(watch(r))}};
  const engage=()=>{if(!engaged){engaged=true;schedule()}};
  // Interaction promotes nearby work out of the idle queue, but is not required.
  for(const event of ["touchstart","pointerdown","keydown","wheel"])on(window,event,engage);
  on(reduce,"change",adjust);on(compact,"change",adjust);on(handheld,"change",adjust);
  return ()=>{dead=true;clearTimeout(navigationTimer);cancelAnimationFrame(frame);if(idle)window.cancelIdleCallback(idle);observer.disconnect();resize.disconnect();cleanups.forEach(f=>f());rigs.forEach(r=>{r.scene?.dispose();r.model?.dispose()})};
 },[ref]);
}
