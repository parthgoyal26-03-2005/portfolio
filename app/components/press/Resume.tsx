"use client";

import {useEffect,useRef,useState,type RefObject} from "react";
import {Download,FileText,X} from "lucide-react";
import {PROFILE} from "@/app/lib/portfolio";
import type {createResumeRig} from "./resume-scene";
import {watchScene,type ScenePhase} from "./scene-lifecycle";
import s from "./press.module.css";

const preview="/branding/resume-134aebb4.webp";
let assets:Promise<[typeof import("./resume-scene"),HTMLImageElement]>|undefined;

function prepareResume(){
  if(!assets){
    const image=new Image();
    image.src=preview;
    assets=Promise.all([import("./resume-scene"),image.decode().then(()=>image)]).catch(error=>{
      assets=undefined;throw error;
    });
  }
  return assets;
}

export function warmResume(){
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches) void prepareResume().catch(()=>{});
}

export function ResumeDialog({dialog,open}:{dialog:RefObject<HTMLDialogElement|null>;open:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const rig=useRef<ReturnType<typeof createResumeRig>|null>(null);
  const [result,finish]=useState<ScenePhase>("loading");
  const reduce=useRef(false);

  useEffect(()=>()=>{rig.current?.dispose();rig.current=null},[]);
  useEffect(()=>{
    if(!open)return;
    const surface=canvas.current!;
    const preference=matchMedia("(prefers-reduced-motion: reduce)");
    reduce.current=preference.matches;
    const started=performance.now();
    let cancelled=false,frame=0,x=0,y=0;
    function draw(){
      frame=0;
      if(cancelled||document.hidden||reduce.current||scene.phase==="fallback"||!rig.current)return;
      try{
        if(rig.current.draw(x,y)){
          surface.dataset.firstFrameMs??=String(Math.round(performance.now()-started));
          scene.ready();
        }
      }catch{scene.fallback()}
    }
    function queue(){
      if(!cancelled&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);
    }
    const scene=watchScene(surface,finish,queue);
    scene.begin();
    function pointer(e:PointerEvent){
      if(reduce.current||!rig.current)return;
      const r=surface.getBoundingClientRect();
      x=(e.clientX-r.left)/r.width-.5;y=(e.clientY-r.top)/r.height-.5;queue();
    }
    function reset(){x=0;y=0;queue()}
    function tap(e:PointerEvent){if(e.pointerType==="touch")pointer(e)}
    function changed(){
      reduce.current=preference.matches;
      if(reduce.current)scene.fallback();
    }
    const resize=new ResizeObserver(queue);resize.observe(surface);
    surface.addEventListener("pointermove",pointer);surface.addEventListener("pointerleave",reset);
    surface.addEventListener("pointerup",tap);surface.addEventListener("pointercancel",reset);
    preference.addEventListener("change",changed);
    // First allow the native dialog and mechanical loader to paint.
    const kickoff=requestAnimationFrame(()=>{
      if(preference.matches){scene.fallback();return}
      if(rig.current){queue();return}
      void prepareResume().then(([module,image])=>{
        if(cancelled||scene.phase==="fallback"||preference.matches||!dialog.current?.open)return;
        rig.current=module.createResumeRig(surface,image);
        queue();
      }).catch(()=>{if(!cancelled)scene.fallback()});
    });
    return ()=>{
      cancelled=true;scene.dispose();cancelAnimationFrame(frame);cancelAnimationFrame(kickoff);
      resize.disconnect();surface.removeEventListener("pointermove",pointer);
      surface.removeEventListener("pointerleave",reset);
      surface.removeEventListener("pointerup",tap);surface.removeEventListener("pointercancel",reset);
      preference.removeEventListener("change",changed);
    };
  },[dialog,open]);

  return <dialog ref={dialog} className={s.resumeDialog} aria-labelledby="press-resume-title" onClose={()=>{
    if(canvas.current)delete canvas.current.dataset.firstFrameMs;
    finish("loading");
  }}>
    <button type="button" aria-label="Close resume" onClick={()=>dialog.current?.close()}><X size={22}/></button>
    <div className={s.resumeHeader}>
      <small>Parth Goyal</small><h2 id="press-resume-title">Resume<b>.</b></h2>
      <div className={s.resumeActions}>
        <a href={PROFILE.resume} target="_blank" rel="noreferrer" className={s.black}><FileText size={16}/> View PDF</a>
        <a href={PROFILE.resume} download="Parth-Goyal-Resume.pdf" className={s.pdfDownload}><Download size={16}/> Download PDF</a>
      </div>
    </div>
    <div className={s.resumeStage} data-resume-state={result} aria-busy={result==="loading"||result==="restoring"}>
      <canvas ref={canvas} aria-label="Interactive 3D preview of Parth Goyal's resume" role="img"/>
      {(result==="loading"||result==="restoring")&&<div className={s.resumeLoader} role="status"><i aria-hidden="true"/><span>{result==="restoring"?"Restoring resume preview":"Loading resume preview"}</span></div>}
      {result==="fallback"&&<div className={s.resumeLoader} role="status"><FileText size={36}/><span>View or download the PDF above.</span></div>}
    </div>
  </dialog>;
}
