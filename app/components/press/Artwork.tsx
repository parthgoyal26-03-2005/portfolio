import Image from "next/image";
import {useRef,useState} from "react";
import {Check,ShieldCheck,MessageCircle,MousePointer2,RotateCcw,GripVertical,Clock3} from "lucide-react";
import s from "./press.module.css";
const sources=["/work/kuru-current.webp","/work/newora-jewels.webp","","","","/work/demos/view-melody.webp"];

function Signal(){
 return <div className={s.signal}>
  <div><MessageCircle/><strong>DarkComms</strong><span>Demo room</span></div>
  <div><small>Client A</small>Can you see this?</div>
  <div><small>Client B</small>Yes, loud and clear. <Check size={15}/></div>
  <div aria-hidden="true"><i/><i/><i/></div>
  <div><small>Client A</small>Let’s get started.</div>
 </div>
}

function Ledger(){
 return <div className={s.ledger}>
  <div><ShieldCheck/><strong>RecoverAI</strong><span>Test mode</span></div>
  <small>High-value retry</small><strong>Merchant review</strong>
  <div className={s.flow}>{["Payment failed","Policy check","Approval required"].map((v,i)=>
   <span key={v}>{i===2?<Clock3/>:<Check/>}{v}</span>)}</div>
 </div>
}

function Board(){
 const [step,move]=useState(0);
 const drag=useRef<number|null>(null);
 return <div className={s.board} data-step={step}>
  {["To do","In progress","Done"].map((v,i)=><div key={v}><strong>{v}</strong>
   <span><i/>{["Write copy","API routes","Wireframes"][i]}</span>
   <span><i/>{["Mobile QA","Navigation","Typography"][i]}</span></div>)}
  <button type="button" aria-label="Move task between columns" onPointerDown={e=>{
   // Native focus scrolling can move the pinned gallery as the card changes columns.
   e.preventDefault();e.currentTarget.focus({preventScroll:true});
   drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);
  }}
   onPointerCancel={()=>{drag.current=null}}
   onPointerUp={e=>{
    const delta=e.clientX-(drag.current??e.clientX);drag.current=null;
    move(delta<-8?1:delta>8?2:step===1?2:1);
   }} onClick={e=>{if(!e.detail)move(step===1?2:1)}}><GripVertical size={17}/>Design review<MousePointer2/></button>
 </div>
}

export function Artwork({index,service=false}:{index:number;service?:boolean}){
 const [play,replay]=useState(0);
 const [failed,setFailed]=useState(-1);
 const animated=index>=2&&index<=4;
 return <div className={s.art} data-art={index}>
  {animated?<div key={index+":"+play} className={s.scene}>
    {index===2?<Signal/>:index===3?<Ledger/>:<Board/>}
   </div>:<>
    <strong>{["Kuru","Newora Jewels","","","","Melody"][index]}</strong>
    {failed!==index&&<Image unoptimized key={index} src={sources[index]} width={1400} height={900} alt={["Kuru desktop companion","Newora Jewels storefront","","","","Melody player"][index]} onError={()=>setFailed(index)}/>}
    {index===5&&<span className={s.wave}>{Array.from({length:28},(_,i)=><i key={i} style={{animationDelay:-i*.19+"s"}}/>)}</span>}
   </>}
  {!service&&animated&&<button className={s.replay} title="Replay" aria-label="Replay illustration" onClick={()=>replay(p=>p+1)}><RotateCcw size={16}/></button>}
 </div>
}
