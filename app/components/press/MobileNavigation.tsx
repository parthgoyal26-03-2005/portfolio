import {useEffect,useRef,useState,type RefObject} from "react";
import Image from "next/image";
import {ArrowDown,Download} from "lucide-react";
import mark from "./brand-ivory.svg";
import {PROFILE} from "@/app/lib/portfolio";
import {warmResume} from "./Resume";
import s from "./press.module.css";

export const sections=["Work","Toolkit","About","Experience","Services","Contact"];
export function MenuMark(){return <span aria-hidden="true" className={s.menuMark}><i/><i/></span>}

export function MobileNavigation({trigger,away,contact,resume}:{
 trigger:RefObject<HTMLButtonElement|null>;
 away:RefObject<HTMLButtonElement|null>;
 contact:(origin:HTMLButtonElement)=>void;resume:(origin:HTMLElement)=>void;
}){
 const [active,setActive]=useState("");
 const dialog=useRef<HTMLDialogElement>(null);
 const top=useRef(0),timer=useRef(0),next=useRef<(()=>void)|null>(null);
 const origin=useRef<HTMLButtonElement>(null);
 const closeButton=useRef<HTMLButtonElement>(null);
 function close(action?:()=>void){
  const panel=dialog.current;
  if(!panel?.open||panel.dataset.closing)return;
  next.current=action??null;
  panel.dataset.closing="yes";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduced)panel.close();
  else timer.current=window.setTimeout(()=>panel.close(),280);
 }
 useEffect(()=>{
  const panel=dialog.current!,buttons=[trigger.current!,away.current!];
  const media=matchMedia("(max-width:768px)");
  function open(event:MouseEvent){
   if(!media.matches||panel.open)return;
   const button=event.currentTarget as HTMLButtonElement;origin.current=button;
   top.current=scrollY;
   const current=sections.slice().reverse().find(name=>(document.getElementById(name.toLowerCase())?.getBoundingClientRect().top??Infinity)<=innerHeight*.26);
   setActive(current??"");
   delete panel.dataset.closing;
   panel.showModal();button.setAttribute("aria-expanded","true");
   panel.dispatchEvent(new Event("press-navigation",{bubbles:true}));
   panel.scrollTop=0;
   closeButton.current?.focus({preventScroll:true});
  }
  function narrow(){if(!media.matches&&panel.open)panel.close()}
  buttons.forEach(button=>button.addEventListener("click",open));media.addEventListener("change",narrow);
  return ()=>{clearTimeout(timer.current);buttons.forEach(button=>button.removeEventListener("click",open));media.removeEventListener("change",narrow)};
 },[trigger,away]);
 function finish(){
  clearTimeout(timer.current);
  origin.current?.setAttribute("aria-expanded","false");
  dialog.current?.dispatchEvent(new Event("press-navigation",{bubbles:true}));
  window.scrollTo({top:top.current,behavior:"instant"});
  const action=next.current;next.current=null;
  if(action)action();else origin.current?.focus({preventScroll:true});
 }
 function go(id:string){
  const hash="#"+id;
  if(location.hash!==hash)history.pushState(null,"",hash);
  const target=document.getElementById(id);
  target?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  // Section navigation moves the keyboard starting point with it, without another scroll.
  if(target){
   if(!target.hasAttribute("tabindex"))target.setAttribute("tabindex","-1");
   target.focus({preventScroll:true});
  }
 }
 return <dialog id="press-mobile-nav" ref={dialog} className={s.mobileNavigation} aria-label="Mobile navigation"
  onCancel={event=>{event.preventDefault();close()}} onClose={finish}>
  <div className={s.menuBar}>
   <a href="#home" aria-label="Parth Goyal home" onClick={e=>{e.preventDefault();close(()=>go("home"))}}>
    <Image src={mark} alt="" width={39} height={41} unoptimized/>
   </a>
   <button className={s.menuContact} onClick={()=>close(()=>{if(origin.current)contact(origin.current)})}>Get in touch</button>
   <button ref={closeButton} type="button" className={s.menuToggle} data-close-menu="" aria-label="Close navigation" onClick={()=>close()}><MenuMark/></button>
  </div>
  <nav aria-label="Sections" className={s.menuSections}>
   {sections.map((name,i)=><a key={name} href={"#"+name.toLowerCase()} aria-current={active===name?"location":undefined}
    style={{"--slot":i} as React.CSSProperties} onClick={e=>{e.preventDefault();close(()=>go(name.toLowerCase()))}}>
    <span>{name}</span><ArrowDown aria-hidden="true" size={18}/><small>{String(i+1).padStart(2,"0")}</small>
   </a>)}
   <a href={PROFILE.resume} target="_blank" rel="noreferrer" style={{"--slot":sections.length} as React.CSSProperties}
    onPointerEnter={warmResume} onFocus={warmResume} onClick={e=>{
     if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
     e.preventDefault();close(()=>{if(origin.current)resume(origin.current)});
    }}><span>Resume</span><Download aria-hidden="true" size={18}/><small>07</small></a>
  </nav>
  <div className={s.menuFoot}><span>Parth Goyal</span><span>New Delhi / UTC +05:30</span></div>
 </dialog>;
}
