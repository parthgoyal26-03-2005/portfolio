import {useEffect,useRef,useState,type FormEvent,type RefObject} from "react";
import {Check,Copy,Mail,Send,X,LoaderCircle} from "lucide-react";
import {categories,limits,validate} from "./inquiry";
import {PROFILE} from "@/app/lib/portfolio";
import s from "./press.module.css";

export function EmailActions(){
 const [notice,set]=useState("");
 const timer=useRef(0);
 useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 return <div className={s.emailActions}>
  <a href={"mailto:"+PROFILE.email} title="Open mail app"><Mail size={17}/>{PROFILE.email}</a>
  <button type="button" aria-label="Copy email" title="Copy email" onClick={async()=>{
   try{await navigator.clipboard.writeText(PROFILE.email);set("Copied");window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>set(""),2200)}catch{set("Select the email address to copy it.")}
  }}><Copy size={16}/></button><span role="status">{notice}</span>
 </div>
}

export default function Enquiry({dialog}:{dialog:RefObject<HTMLDialogElement|null>}){
 const [phase,set]=useState("idle");
 const [error,report]=useState("");
 const key=useRef("");
 const busy=useRef(false);
 const checking=useRef(false);
 const [available,setAvailability]=useState<boolean|null>(null);
 const done=["local","sent"].includes(phase);
 function checkAvailability(){
  if(checking.current||available!==null)return;
  checking.current=true;
  void fetch("/api/contact",{cache:"no-store",signal:AbortSignal.timeout(4500)})
   .then(r=>r.ok?r.json():null).then(value=>{if(typeof value?.available==="boolean")setAvailability(value.available)})
   .catch(()=>{}).finally(()=>{checking.current=false});
 }
 async function send(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy.current)return;
  const form=event.currentTarget;
  const data=Object.fromEntries(new FormData(form));
  if(!validate(data)){report("Check your name, email and project details (at least 10 characters).");set("error");return}
  busy.current=true;key.current||=crypto.randomUUID();
  set("pending");report("");
  try{
   const response=await fetch("/api/contact",{method:"POST",body:JSON.stringify(data),headers:{"Content-Type":"application/json","Idempotency-Key":key.current},signal:AbortSignal.timeout(15000)});
   // The edge firewall can return a plain-text 429 before the API runs.
   const receipt=response.ok?await response.json():null;
   if(!response.ok||!(receipt?.success===true||receipt?.detail==="local")){
     report(response.status===429?"Please wait a minute before retrying.":response.status===503?"Online enquiries are temporarily unavailable. Please email me directly.":"We couldn't confirm receipt. Retry or open your mail app.");
     set("error");return;
   }
   set(receipt.detail==="local"?"local":"sent");key.current="";
  }catch{report("We couldn't confirm receipt. Retry or open your mail app.");set("error")}
  finally{busy.current=false}
 }
 return <dialog ref={dialog} className={s.enquiry} aria-labelledby="project-title" onFocus={checkAvailability} onClose={()=>{setAvailability(null);if(done)set("idle")}}>
  <button type="button" aria-label="Close enquiry" onClick={()=>dialog.current?.close()}><X/></button>
  <small>Project enquiry</small>
  <h2 id="project-title">Let’s build something great<b>.</b></h2>
  {done?<div role="status" className={s.receipt}><Check size={40}/>
    <h3>{phase==="local"?"Local test received":"Enquiry accepted"}</h3>
    <p>{phase==="local"?"The preview inbox received your enquiry. No external email was sent.":"The mail service accepted your enquiry. Thanks for getting in touch."}</p>
    <button className={s.black} onClick={()=>dialog.current?.close()}>Done</button>
   </div>:available===false?<p role="status">Online enquiries are currently unavailable. Please email me directly.</p>:<>
   <p>Tell me a little about your project, and let’s see how I can help.</p>
   <form onSubmit={send} aria-busy={phase==="pending"} onChange={()=>{key.current="";if(error){report("");set("idle")}}}>
    <fieldset disabled={phase==="pending"}>
     <label>Full name<input autoComplete="name" required maxLength={limits.name} name="name"/></label>
     <label>Email address<input type="email" autoComplete="email" required maxLength={limits.email} name="email"/></label>
     <label className={s.wide}>Project category<select name="category" required defaultValue=""><option value="" disabled>Choose a service</option>{categories.map(option=><option key={option}>{option}</option>)}</select></label>
     <label>Estimated budget (optional)<input name="budget" maxLength={limits.budget}/></label>
     <label>Expected timeline (optional)<input name="timeline" maxLength={limits.timeline}/></label>
     <label className={s.wide}>Project description<textarea name="description" required rows={3} minLength={10} maxLength={limits.description}/></label>
     <input name="company" hidden tabIndex={-1} autoComplete="off"/>
    </fieldset>
    {error&&<p role="alert">{error}</p>}
    <button className={s.orange} disabled={phase==="pending"}>{phase==="pending"?<>Sending… <LoaderCircle size={17}/></>:<>{error?"Retry":"Send enquiry"} <Send size={16}/></>}</button>
   </form></>}
  <EmailActions/>
 </dialog>
}
