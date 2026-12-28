import Image from "next/image";
import {useEffect,useRef,useState,type MouseEvent} from "react";
import {ArrowRight,Play,Pause,X,Send} from "lucide-react";
import {ALL_WORK as works} from "@/app/lib/portfolio";
import raiko from "./raiko.webp";
import {Artwork} from "./Artwork";
import s from "./press.module.css";

function DemoRoom(){
 const [messages,receive]=useState<string[]>([]);
 const client=useRef<MessagePort|null>(null);
 useEffect(()=>{
   // Separate endpoints within this tab. The public chat app handles real WebSockets.
   const {port1,port2}=new MessageChannel();
   client.current=port1;
   port2.onmessage=e=>receive(list=>[...list.slice(-4),String(e.data)]);
   return ()=>{client.current=null;port1.close();port2.close()};
 },[]);
 return <form className={s.room} onSubmit={e=>{
   e.preventDefault();
   const field=e.currentTarget.elements.namedItem("message") as HTMLInputElement;
   if(field.value.trim()&&client.current){
    client.current.postMessage(field.value.trim());field.value="";
   }
 }}>
   <small>In-browser chat preview</small>
   <div aria-live="polite">{messages.map((m,i)=><p key={i}>Client B received: {m}</p>)}</div>
   <input aria-label="Client A message" maxLength={120} name="message" placeholder="Send from client A"/>
   <button aria-label="Send"><Send size={18}/></button>
 </form>
}

function PlayerPreview(){
 const [playing,setPlaying]=useState(false);
 const [time,seek]=useState(0);
 const [volume,setVolume]=useState(60);
 useEffect(()=>{
  if(!playing)return;
  const timer=window.setInterval(()=>seek(t=>(t+1)%121),1000);
  return ()=>window.clearInterval(timer);
 },[playing]);
 return <div className={s.room}>
  <small>Silent player preview</small>
  <button type="button" aria-label={playing?"Pause preview":"Play preview"} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button>
  <label>Position <input type="range" min="0" max="120" value={time} onChange={e=>seek(e.target.valueAsNumber)}/></label>
  <output>{Math.floor(time/60)}:{String(time%60).padStart(2,"0")}</output>
  <label>Volume <input type="range" min="0" max="100" value={volume} onChange={e=>setVolume(e.target.valueAsNumber)}/></label>
 </div>;
}

export function Showcase(){
 const [project,pick]=useState(0);
 const [opened,show]=useState(false);
 const [reacting,react]=useState(false);
 const modal=useRef<HTMLDialogElement>(null);
 const returnTo=useRef<{opener:HTMLButtonElement;y:number}|null>(null);
 const current=works[project];
 function open(event:MouseEvent<HTMLButtonElement>){
  returnTo.current={opener:event.currentTarget,y:window.scrollY};
  show(true);modal.current?.showModal();
 }
 function close(){
  show(false);
  const previous=returnTo.current;
  returnTo.current=null;
  if(!previous)return;
  // Native dialog focus can unpin the gallery when the scroll lock is released.
  previous.opener.focus({preventScroll:true});
  window.scrollTo({top:previous.y,behavior:"instant"});
 }
 function choose(i:number){pick(i);react(false)}
 function navigate(e:React.KeyboardEvent<HTMLButtonElement>,i:number){
  const j=({ArrowLeft:(i+works.length-1)%works.length,ArrowRight:(i+1)%works.length} as Record<string,number>)[e.key];
  if(j===undefined)return;
  e.preventDefault();choose(j);e.currentTarget.parentElement?.querySelectorAll("button")[j].focus({preventScroll:true});
 }
 return <section className={s.work} data-gallery="" data-project={project} aria-label="Selected work">
  <div className={s.line} data-guard=""><h2>Selected work<b>.</b></h2><small>0{project+1} / 06</small></div>
  <div className={s.index}>{works.map((w,i)=><button onKeyDown={e=>navigate(e,i)} aria-pressed={i===project} onClick={()=>choose(i)} key={w.id}>{w.title}</button>)}</div>
  <article key={current.id}>
   <div className={s.info}>
    <small>{current.category}</small>
    <h3>{current.title}</h3>
    <p>{current.summary}</p>
    <div className={s.stack} data-guard="">{current.technologies.join(" · ")}</div>
    <button onClick={open} className={s.orange}>{["Watch demo","Case study","Test room","Case study","Case study","Try player"][project]}{project?<ArrowRight size={17}/>:<Play size={16}/>}</button>
    <a target="_blank" rel="noreferrer" href={current.live||current.repository}>{current.live?"Live site":"GitHub"}</a>
    <a href={"/work/"+current.id} className="sr-only focus:not-sr-only">Read the {current.title} case study</a>
   </div>
   {project===0?<button className={s.media} data-work={project} onClick={()=>{if(!matchMedia("(prefers-reduced-motion: reduce)").matches)react(!reacting)}} aria-label="Animate Raiko">
    <strong>KURU</strong>
    {reacting?<span className={s.reaction} style={{backgroundImage:"url("+raiko.src+")"}} onAnimationEnd={()=>react(false)}/>:
     <Image alt="Raiko, a Kuru companion" src="/work/demos/view-raiko.webp" unoptimized width={1400} height={900}/>}
   </button>:<div className={s.media} data-work={project}>
    <Artwork index={project}/>
    {[1,5].includes(project)&&<button className={s.openArt} aria-label={"Open "+current.title} onClick={open}/>}
   </div>}
  </article>
  <dialog ref={modal} aria-label={current.title} onClose={close}>
    <button aria-label="Close" onClick={()=>modal.current?.close()}><X/></button>
    <small>{current.role}</small><h2>{current.title}</h2>
    {opened&&<>
     {!project&&<video controls playsInline muted preload="metadata" src="/work/demos/film-kuru.mp4" poster="/work/kuru-desktop.webp" aria-label="Silent Kuru desktop walkthrough"/>}
     {project===2&&<DemoRoom/>}
     {project===5&&<PlayerPreview/>}
     <p>{current.approach}</p>
     <Image width={1500} height={960} alt={current.title+" screen"} src={current.image!} unoptimized/>
     {current.repository&&<a href={current.repository}>View source</a>}
     <a href={"/work/"+current.id}>Full case study</a>
    </>}
  </dialog>
 </section>
}
