"use client";

import { useEffect, useRef, useState } from "react";
import { Cat, Footprints, Moon, MousePointer2, Pause, Play, Sparkles, EyeOff } from "lucide-react";
import { NEKO_ASSETS, NekoController, type NekoMode } from "@/app/lib/neko";
import s from "./press.module.css";

import groom0 from "./groom/0.webp";
import groom1 from "./groom/1.webp";
import groom2 from "./groom/2.webp";
import groom3 from "./groom/3.webp";
import groom4 from "./groom/4.webp";
import groom5 from "./groom/5.webp";
import groom6 from "./groom/6.webp";
import groom7 from "./groom/7.webp";
import groom8 from "./groom/8.webp";
const groom=[groom0,groom1,groom2,groom3,groom4,groom5,groom6,groom7,groom8].map(image=>image.src);
import paw0 from "./paw/0.webp";
import paw1 from "./paw/1.webp";
import paw2 from "./paw/2.webp";
import paw3 from "./paw/3.webp";
import paw4 from "./paw/4.webp";
import paw5 from "./paw/5.webp";
import paw6 from "./paw/6.webp";
import paw7 from "./paw/7.webp";
import paw8 from "./paw/8.webp";
const paw=[paw0,paw1,paw2,paw3,paw4,paw5,paw6,paw7,paw8].map(image=>image.src);

const storage="press-v2:companion";
type Point={x:number;y:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

export default function Companion() {
  const sprite=useRef<HTMLCanvasElement>(null);
  const simulation=useRef<NekoController|null>(null);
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
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const cat=simulation.current??new NekoController({...NEKO_ASSETS,width:64,height:64});
    if(!simulation.current)cat.setPosition({x:innerWidth*.35,y:innerHeight-75});
    simulation.current=cat;
    cat.setPaused(paused);
    // Use the controller's directional clips but plan safe destinations, not floor stops.
    cat.setMode(mode==="sleep"?"sleep":"follow");
    const frames=new Map<string,HTMLImageElement>();
    const clips=Object.values({...NEKO_ASSETS.clips,...NEKO_ASSETS.directionalWalk});
    const urls=new Set([...clips.flatMap(c=>c.frames),...groom,...paw]);
    let alive=true,last="",previous=0,raf=0,cycle=0,stop=0,leg=0,changed=true;
    let target:Point|null=null,pointer:Point|null=null,obstacles:DOMRect[]=[];
    let position=cat.tick(0,{width:innerWidth,height:innerHeight});
    const refresh=()=>{changed=true;request()};
    const move=(e:PointerEvent)=>{
      pointer={x:e.clientX-32,y:e.clientY+12};
      if(mode==="follow"){target=null;stop=0}
      if(mode==="roam"&&!paused&&distance(position,pointer)<68&&cycle>4000&&cycle<6500){
        cycle=6500;cat.react();
      }
    };
    const react=()=>{if(!paused&&!reduce.matches&&mode!=="sleep")cat.react()};
    const clear=({x,y}:Point)=>x>=0&&y>=0&&x<=innerWidth-64&&y<=innerHeight-64&&
      !obstacles.some(r=>x+56>r.left&&x+8<r.right&&y+56>r.top&&y+8<r.bottom);
    // Sample straight paths as well as endpoints, so one blocked route cannot trap her.
    function plan(){
      if(mode==="follow"&&(!pointer||distance(position,pointer)<12))return null;
      let best:Point|null=null,score=-Infinity;
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        for(let d=12;d<=Math.min(490,innerWidth);d+=12){
          const next={x:position.x+Math.cos(a)*d,y:position.y+Math.sin(a)*d};
          if(!clear(next))break;
          const value=mode==="follow"&&pointer?-distance(next,pointer):d*(.52+Math.random())+Math.abs(next.y-position.y)*.36;
          if(value>score){score=value;best=next}
        }
      }
      return best;
    }
    function relocate(){
      let best:Point|null=null,score=Infinity;
      for(let y=innerHeight-64;y>=0;y-=16)for(let x=0;x<=innerWidth-64;x+=16){
        const d=distance(position,{x,y});
        if(d<score&&clear({x,y})){score=d;best={x,y}}
      }
      if(best){cat.setPosition(best);Object.assign(position,best)}
      target=null;
    }
    function request(){
      if(alive&&!raf&&!document.hidden)raf=requestAnimationFrame(draw);
    }
    function draw(now:number){
      raf=0;
      if(document.hidden||page.querySelector("dialog[open]"))return;
      const idle=paused||reduce.matches;
      const dt=Math.min(70,now-previous);
      if(dt<30&&!changed){request();return}
      previous=now;
      if(changed){
        obstacles=Array.from(page.querySelectorAll("a,button,input,summary,h1,h2,h3,p,small,label,[data-guard],output,[data-art],figure,#footer img,#footer span"))
          .filter(el=>!el.closest("[inert],dialog"))
          .map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.bottom>0&&r.top<innerHeight);
        changed=false;
        if(!clear(position))relocate();
        if(target&&!clear(target))target=null;
      }
      if(!idle)cycle=(cycle+dt)%27700;
      const nap=mode==="roam"&&cycle>22500&&cycle<26500;
      const extra=mode==="roam"?(cycle>8000&&cycle<9125?groom:cycle>16500&&cycle<17625?paw:null):null;
      if(nap!==sleeping){sleeping=nap;cat.setMode(nap?"sleep":"follow")}
      if(!idle&&mode!=="sleep"&&!nap&&!extra){
        if(target&&distance(position,target)<6){target=null;stop=now+400+Math.random()*550}
        if(!target&&now>=stop){target=plan();leg++;if(!target)stop=now+400}
      }
      cat.setPointer(target&&!extra?{x:target.x+32,y:target.y+32}:null);
      position=cat.tick(leg%4===3?dt*1.48:dt,{width:innerWidth,height:innerHeight},reduce.matches);
      if(!clear(position))relocate();
      const action=extra===groom?"groom":"stretch";
      const activity=extra&&!idle?action:position.activity;
      if(canvas.dataset.activity!==activity)canvas.dataset.activity=activity;
      canvas.style.transform="translate3d("+Math.round(position.x)+"px,"+Math.round(position.y)+"px,0)";
      const src=extra&&!idle?extra[Math.floor((cycle-(extra===groom?8000:16500))/125)]:position.frame;
      const image=frames.get(src||"")||frames.get(NEKO_ASSETS.clips.idle!.frames[0]);
      if(image&&image.src!==last){
        context.imageSmoothingEnabled=false;context.clearRect(0,0,64,64);context.drawImage(image,0,0,64,64);last=image.src;
      }
      if(!idle)request();
    }
    let sleeping=false;
    for(const src of urls){
      const image=new Image();image.src=src;
      image.decode().then(()=>{frames.set(src,image);request()}).catch(()=>{});
    }
    const observer=new MutationObserver(refresh);
    observer.observe(page,{subtree:true,childList:true,attributes:true,attributeFilter:["open","inert","aria-pressed","data-open"]});
    const resize=new ResizeObserver(refresh);resize.observe(page);
    window.addEventListener("scroll",refresh,{passive:true});window.addEventListener("resize",refresh);
    window.addEventListener("pointermove",move);document.addEventListener("visibilitychange",refresh);
    page.addEventListener("project",react);reduce.addEventListener("change",refresh);request();
    return ()=>{
      alive=false;cancelAnimationFrame(raf);observer.disconnect();resize.disconnect();
      window.removeEventListener("scroll",refresh);window.removeEventListener("resize",refresh);
      window.removeEventListener("pointermove",move);document.removeEventListener("visibilitychange",refresh);
      page.removeEventListener("project",react);reduce.removeEventListener("change",refresh);
    };
  },[ready,paused,hidden,mode]);

  function choose(next:NekoMode){setMode(next);setPaused(false)}
  return <>
    {/* Stay outside the keyed project transition so navigation never resets Neko. */}
    <canvas className={s.sprite} ref={sprite} width={64} height={64} hidden={hidden||!ready}
      role="button" tabIndex={0} title="Pet Neko" aria-label="Pet Neko"
      onKeyDown={e=>{if(e.key==="Enter"||e.key===" ") {e.preventDefault();simulation.current?.react()}}}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);simulation.current?.setPaused(true)}}
      onPointerMove={e=>{
        if(e.currentTarget.hasPointerCapture(e.pointerId))
          simulation.current?.setPosition({x:e.clientX-32,y:e.clientY-32});
      }}
      onLostPointerCapture={()=>{simulation.current?.setPaused(paused);simulation.current?.react()}} />
    <aside className={s.dock}>
      <button aria-label="Neko controls" title="Neko controls" aria-expanded={open} onClick={()=>setOpen(!open)}><Cat size={19}/></button>
      {!hidden && open && <div className={s.modes}>
        {([["roam",Footprints],["follow",MousePointer2],["sleep",Moon]] as const).map(([value,Icon])=>
          <button key={value} title={value} aria-label={value} aria-pressed={value===mode}
            onClick={()=>choose(value)}><Icon/></button>)}
        <button title="React" aria-label="React" disabled={paused} onClick={()=>simulation.current?.react()}><Sparkles/></button>
        <button title={paused?"Resume":"Pause"} aria-label={paused?"Resume":"Pause"}
          onClick={()=>{simulation.current?.setPaused(!paused);setPaused(!paused)}}>{paused?<Play/>:<Pause/>}</button>
      </div>}
      {open&&<button title={hidden?"Show Neko":"Hide Neko"} aria-label={hidden?"Show Neko":"Hide Neko"}
        onClick={()=>setHidden(!hidden)}>{hidden?<Cat/>:<EyeOff/>}</button>}
    </aside>
  </>;
}
