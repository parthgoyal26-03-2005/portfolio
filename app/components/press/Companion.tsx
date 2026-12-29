"use client";

import { useEffect, useRef, useState } from "react";
import { Cat, Footprints, Moon, MousePointer2, Pause, Play, Sparkles, EyeOff } from "lucide-react";
import { NEKO_ASSETS, NekoController, type NekoMode } from "@/app/lib/neko";
import s from "./press.module.css";

import sheet from "./neko-sheet.json";
const groom=Array.from({length:9},(_,i)=>"groom/"+i+".webp");
const paw=Array.from({length:9},(_,i)=>"paw/"+i+".webp");
const slots=new Map(sheet.frames.map((frame,i)=>[frame,i]));
const idleFrame=NEKO_ASSETS.clips.idle!.frames[0];

const storage="press-v2:companion";
type Point={x:number;y:number};
type Grab={id:number;offset:Point;point:Point;released:boolean;moved:boolean};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

export default function Companion() {
  const sprite=useRef<HTMLCanvasElement>(null);
  const simulation=useRef<NekoController|null>(null);
  const grab=useRef<Grab|null>(null);
  const wake=useRef<()=>void>(()=>{});
  const [open,setOpen]=useState(false);
  const [mode,setMode]=useState<NekoMode>("roam");
  const [paused,setPaused]=useState(false);
  const [hidden,setHidden]=useState(false);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const restore=requestAnimationFrame(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(storage)||"{}");
      if(["follow","roam","sleep"].includes(saved.mode))setMode(saved.mode);
      setPaused(saved.paused===true);setHidden(saved.hidden===true);
    }catch{/* Private browsing may disable storage. */}
    setReady(true);
    });
    return ()=>cancelAnimationFrame(restore);
  },[]);
  useEffect(()=>{
    if(!ready)return;
    try{localStorage.setItem(storage,JSON.stringify({mode,paused,hidden}))}catch{}
    const canvas=sprite.current!;
    if(hidden)return;
    const context=canvas.getContext("2d")!;
    const page=canvas.closest("main")!;
    const dock=canvas.nextElementSibling;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const cat=simulation.current??new NekoController({...NEKO_ASSETS,width:64,height:64},.067);
    if(!simulation.current)cat.setPosition({x:innerWidth*.35,y:innerHeight-75});
    simulation.current=cat;
    cat.setPaused(paused);
    // Use the controller's directional clips but plan safe destinations, not floor stops.
    cat.setMode(mode==="sleep"?"sleep":"follow");
    let texture:HTMLImageElement|null=null,fallback:HTMLImageElement|null=null;
    let alive=true,last="",previous=0,raf=0,timer=0,cycle=0,stop=0,changed=true;
    let escaped=false,lastTransform="";
    const interactive='a,button,input,textarea,select,summary,label,[role="button"],[role="tab"],[data-guard] canvas';
    let target:Point|null=null,pointer:Point|null=null,obstacles:DOMRect[]=[],controls:DOMRect[]=[];
    let dockRect:DOMRect|undefined;
    let position=cat.tick(0,{width:innerWidth,height:innerHeight});
    const refresh=()=>{changed=true;request()};
    const move=(e:PointerEvent)=>{
      if(!e.isPrimary||e.pointerType==="touch"||grab.current)return;
      pointer={x:e.clientX,y:e.clientY};
      if(mode==="follow")request();
      if(mode==="roam"&&!paused&&distance(position,{x:pointer.x-32,y:pointer.y+12})<68&&cycle>4000&&cycle<6500){
        cycle=6500;cat.react();
      }
    };
    const leave=(e?:PointerEvent)=>{
      if(e?.relatedTarget||grab.current)return;
      pointer=null;
      if(mode==="follow")request();
    };
    const blur=()=>leave();
    const react=()=>{if(!paused&&!reduce.matches&&mode!=="sleep"){cat.react();request()}};
    const bounded=(p:Point)=>({x:Math.min(Math.max(innerWidth-64,0),Math.max(0,p.x)),y:Math.min(Math.max(innerHeight-64,0),Math.max(0,p.y))});
    function followGoal(p:Point){
      const goal=bounded({x:p.x-32,y:p.y+12});
      const r=dockRect, gap=8;
      if(!r||goal.x+64+gap<=r.left||goal.x>=r.right+gap||goal.y+64+gap<=r.top||goal.y>=r.bottom+gap)return goal;
      // Keep the settled sprite visible next to its controls, including at the window edge.
      return r.left>=64+gap?{x:r.left-64-gap,y:goal.y}:bounded({x:goal.x,y:r.top-64-gap});
    }
    const overlaps=({x,y}:Point,rects:DOMRect[])=>rects.some(r=>x+56>r.left&&x+8<r.right&&y+56>r.top&&y+8<r.bottom);
    const clear=(p:Point)=>p.x>=0&&p.y>=0&&p.x<=innerWidth-64&&p.y<=innerHeight-64&&!overlaps(p,obstacles);
    // Sample straight paths as well as endpoints, so one blocked route cannot trap her.
    function plan(){
      let best:Point|null=null,score=-Infinity;
      const phase=Math.random()*Math.PI*2;
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+phase;
        for(let d=20;d<=Math.min(245,innerWidth);d+=20){
          const next={x:position.x+Math.cos(a)*d,y:position.y+Math.sin(a)*d};
          if(!clear(next))break;
          const value=d*(.52+Math.random())+Math.abs(next.y-position.y)*.36;
          if(value>score){score=value;best=next}
        }
      }
      return best;
    }
    function findClearPosition(){
      let best:Point|null=null,score=Infinity;
      for(let y=innerHeight-64;y>=0;y-=16)for(let x=0;x<=innerWidth-64;x+=16){
        const d=distance(position,{x,y});
        if(d<score&&clear({x,y})){score=d;best={x,y}}
      }
      return best;
    }
    function request(){
      if(alive&&!raf&&!document.hidden){
        window.clearTimeout(timer);
        raf=requestAnimationFrame(draw);
      }
    }
    wake.current=request;
    function draw(now:number){
      raf=0;
      if(document.hidden||page.querySelector("dialog[open]"))return;
      const idle=paused||reduce.matches;
      const following=mode==="follow";
      const dt=previous?Math.min(following?34:90,now-previous):1000/60;
      previous=now;
      if(changed){
        dockRect=dock?.getBoundingClientRect();
        controls=[];obstacles=[];
        for(const el of page.querySelectorAll(interactive+",h1,h2,h3,p,small,[data-guard],output,[data-art],figure,#footer img,#footer span")){
          if(el===canvas||el.closest("[inert],dialog"))continue;
          const r=el.getBoundingClientRect();
          if(!r.width||!r.height||r.bottom<=0||r.top>=innerHeight)continue;
          obstacles.push(r);
          if(following&&el.matches(interactive))controls.push(r);
        }
        changed=false;
        if(mode==="roam"&&!clear(position)&&!grab.current&&!idle&&!escaped){
          target=findClearPosition();escaped=!!target;
        }
        if(target&&!clear(target))target=null;
      }
      const held=grab.current;
      if(held){
        cat.setPaused(true);
        const goal=bounded({x:held.point.x-held.offset.x,y:held.point.y-held.offset.y});
        const factor=reduce.matches?1:1-Math.exp(-dt/27);
        const next=held.released?goal:{x:position.x+(goal.x-position.x)*factor,y:position.y+(goal.y-position.y)*factor};
        // Preserve the pointer's grab offset; after release finish from the rendered position.
        if(!held.released)cat.setPosition(next);
        position=cat.tick(0,{width:innerWidth,height:innerHeight},reduce.matches);
        if(held.released){
          grab.current=null;cat.setPaused(paused);
          if(!held.moved&&!reduce.matches)cat.react();
          target=mode==="roam"&&!idle&&!clear(position)?findClearPosition():null;escaped=!!target;
          if(following)pointer=null;
          stop=now+(following?220:520);
        }
      }
      if(!idle&&!held&&mode==="roam")cycle=(cycle+dt)%27700;
      const nap=mode==="roam"&&cycle>22500&&cycle<26500;
      const extra=mode==="roam"?(cycle>8000&&cycle<9125?groom:cycle>16500&&cycle<17625?paw:null):null;
      if(nap!==sleeping){sleeping=nap;cat.setMode(nap?"sleep":"follow")}
      if(!held&&!idle&&mode==="roam"&&!nap&&!extra){
        if(target&&distance(position,target)<6){target=null;escaped=false;stop=now+850+Math.random()*950}
        if(!target&&now>=stop){target=plan();if(!target)stop=now+720}
      }
      // Follow uses the latest viewport pointer directly. Overlapped controls stay clickable.
      const goal=following?pointer&&now>=stop?followGoal(pointer):null:target;
      cat.setPointer(!held&&goal&&!extra?{x:goal.x+32,y:goal.y+32}:null);
      if(!held)position=cat.tick(dt,{width:innerWidth,height:innerHeight},reduce.matches,following);
      const action=extra===groom?"groom":"stretch";
      const activity=held&&!held.released?"held":extra&&!idle?action:position.activity;
      if(canvas.dataset.activity!==activity)canvas.dataset.activity=activity;
      const visiblePosition=bounded(position);
      const transform="translate3d("+Math.round(visiblePosition.x)+"px,"+Math.round(visiblePosition.y)+"px,0)";
      if(transform!==lastTransform){canvas.style.transform=transform;lastTransform=transform}
      canvas.style.pointerEvents=!held&&(following?overlaps(position,controls):!clear(position))?"none":"";
      const src=activity==="held"?idleFrame:extra&&!idle?extra[Math.floor((cycle-(extra===groom?8000:16500))/125)]:position.frame;
      const chosen=texture?(src??idleFrame):fallback?"fallback":"";
      if(chosen&&chosen!==last){
        context.imageSmoothingEnabled=false;context.clearRect(0,0,64,64);
        if(texture){
          const i=slots.get(chosen)??slots.get(idleFrame)!;
          context.drawImage(texture,(i%sheet.columns)*sheet.size,Math.floor(i/sheet.columns)*sheet.size,sheet.size,sheet.size,0,0,64,64);
        }else if(fallback)context.drawImage(fallback,0,0,64,64);
        last=chosen;
      }
      if(grab.current)request();
      else if(!idle){
        if(!following)timer=window.setTimeout(request,28);
        else if(["walk","run","reaction","yawn"].includes(activity))request();
        else {
          previous=0;
          if(pointer&&now<stop)timer=window.setTimeout(request,stop-now);
        }
      }
    }
    let sleeping=false;
    const image=new Image();image.src="/neko/press-sheet.webp";
    void image.decode().then(()=>{texture=image;request()}).catch(()=>{
      const idle=new Image();idle.src=idleFrame;
      void idle.decode().then(()=>{fallback=idle;request()}).catch(()=>{});
    });
    const observer=new MutationObserver(refresh);
    observer.observe(page,{subtree:true,childList:true,attributes:true,attributeFilter:["open","inert","aria-pressed","data-open"]});
    const resize=new ResizeObserver(refresh);resize.observe(page);
    window.addEventListener("scroll",refresh,{passive:true});window.addEventListener("resize",refresh);
    window.addEventListener("pointermove",move);window.addEventListener("pointerleave",leave);
    window.addEventListener("blur",blur);document.addEventListener("visibilitychange",refresh);
    page.addEventListener("project",react);reduce.addEventListener("change",refresh);request();
    return ()=>{
      alive=false;window.clearTimeout(timer);cancelAnimationFrame(raf);observer.disconnect();resize.disconnect();
      grab.current=null;wake.current=()=>{};
      window.removeEventListener("scroll",refresh);window.removeEventListener("resize",refresh);
      window.removeEventListener("pointermove",move);window.removeEventListener("pointerleave",leave);
      window.removeEventListener("blur",blur);document.removeEventListener("visibilitychange",refresh);
      page.removeEventListener("project",react);reduce.removeEventListener("change",refresh);
    };
  },[ready,paused,hidden,mode]);

  function choose(next:NekoMode){setMode(next);setPaused(false)}
  return <>
    {/* Stay outside the keyed project transition so navigation never resets Neko. */}
    <canvas className={s.sprite} ref={sprite} width={64} height={64} hidden={hidden||!ready}
      role="button" tabIndex={0} title="Pet Neko" aria-label="Pet Neko"
      onKeyDown={e=>{if(e.key==="Enter"||e.key===" ") {e.preventDefault();simulation.current?.react();wake.current()}}}
      onPointerDown={e=>{
        if(e.button!==0||grab.current)return;
        const r=e.currentTarget.getBoundingClientRect();
        grab.current={id:e.pointerId,offset:{x:e.clientX-r.left,y:e.clientY-r.top},point:{x:e.clientX,y:e.clientY},released:false,moved:false};
        e.currentTarget.setPointerCapture(e.pointerId);wake.current();
      }}
      onPointerMove={e=>{
        const held=grab.current;
        if(held?.id===e.pointerId&&!held.released){
          held.moved||=distance(held.point,{x:e.clientX,y:e.clientY})>2;
          held.point={x:e.clientX,y:e.clientY};wake.current();
        }
      }}
      onLostPointerCapture={e=>{if(grab.current?.id===e.pointerId){grab.current.released=true;wake.current()}}} />
    <aside className={s.dock}>
      <button aria-label="Neko controls" title="Neko controls" aria-expanded={open} onClick={()=>setOpen(!open)}><Cat size={19}/></button>
      {!hidden && open && <div className={s.modes}>
        {([["roam",Footprints],["follow",MousePointer2],["sleep",Moon]] as const).map(([value,Icon])=>
          <button key={value} title={value} aria-label={value} aria-pressed={value===mode}
            onClick={()=>choose(value)}><Icon/></button>)}
        <button title="React" aria-label="React" disabled={paused} onClick={()=>{simulation.current?.react();wake.current()}}><Sparkles/></button>
        <button title={paused?"Resume":"Pause"} aria-label={paused?"Resume":"Pause"}
          onClick={()=>{simulation.current?.setPaused(!paused);setPaused(!paused)}}>{paused?<Play/>:<Pause/>}</button>
      </div>}
      {open&&<button title={hidden?"Show Neko":"Hide Neko"} aria-label={hidden?"Show Neko":"Hide Neko"}
        onClick={()=>setHidden(!hidden)}>{hidden?<Cat/>:<EyeOff/>}</button>}
    </aside>
  </>;
}
