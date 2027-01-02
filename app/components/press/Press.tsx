"use client";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import {ArrowDown,ArrowUp,CornerDownLeft,Plus,Download} from "lucide-react";
import {PROFILE,JOURNEY} from "@/app/lib/portfolio";
import {SOCIAL_LINKS} from "@/app/lib/data";
import {RESUME_TOOLKIT} from "@/app/lib/toolkit";
import press from "./pg.webp";
import enter from "./enter.webp";
import {useMotion} from "./motion";
import {Showcase} from "./Showcase";
import {keys} from "./keys";
import portrait from "./parth.webp";
import mark from "./brand-ink.svg";
import reverse from "./brand-ivory.svg";
import {ResumeDialog, warmResume} from "./Resume";
import Enquiry,{EmailActions} from "./Enquiry";
import {Artwork} from "./Artwork";
import {MenuMark,MobileNavigation,sections} from "./MobileNavigation";
import {SceneStatus} from "./SceneStatus";
import s from "./press.module.css";

const LiveStats=dynamic(()=>import("@/app/components/sections/LiveStats").then(module=>module.LiveStats));
const Companion=dynamic(()=>import("./Companion"));
const groups=["Frontend","Backend","Databases","AI & ML","DevOps & tools"];
const services=[
 ["Websites & storefronts","A responsive marketing site or Shopify theme with product galleries, mobile navigation and inquiry flows.","Newora Jewels"],
 ["Full-stack products","Sign-in, an admin interface and persistent data, from your first prototype through delivery.","Planora"],
 ["Real-time applications","Shared rooms, instant messaging and synchronized updates over WebSockets.","DarkComms"],
 ["AI integrations","Search over your documents, or AI recommendations with human review before actions run.","RecoverAI"],
 ["Backend development","REST endpoints, account access and payment workflows that check purchase entitlements before downloads.","Kuru"]
];

function Toolkit(){
 const [index,set]=useState(0);
 const [category,filter]=useState("");
 const area=useRef<HTMLElement>(null);
 useEffect(()=>{
  const page=area.current!.closest("main")!;
  const update=(e:Event)=>{set((e as CustomEvent).detail);filter("");page.dispatchEvent(new CustomEvent("category",{detail:""}))};
  page.addEventListener("technology",update);
  return ()=>page.removeEventListener("technology",update);
 },[]);
 function select(group:string,i:number){
  filter(group);set(i);
  const page=area.current!.closest("main")!;
  page.dispatchEvent(new CustomEvent("category",{detail:group}));
  page.dispatchEvent(new CustomEvent("play-key",{detail:i}));
 }
 return <section data-track="tools" ref={area} id="toolkit">
  <div className={s.tools}>
   <div><small>Engineering</small><h2>My toolkit<b>.</b></h2>
    <div className={s.filters}>{groups.map(g=><button key={g} aria-pressed={category===g} onClick={()=>select(category===g?"":g,keys.findIndex(k=>k.group===g))}>{g}</button>)}</div>
    <output aria-live="polite"><strong>{keys[index].name}</strong>{keys[index].note}</output>
    <details><summary>Technology index</summary>
     <div className={s.catalog}>{keys.map((k,i)=><button onClick={()=>select(k.group,i)} key={k.id}>{k.name}</button>)}</div>
     <p>{RESUME_TOOLKIT.filter(t=>!keys.some(k=>k.id===t.id)).map(t=>t.name).join(" · ")}</p>
    </details>
   </div>
   <div data-guard="" className={s.model}>
    <canvas aria-hidden="true"/>
    <SceneStatus/>
    <div className={s.backup}>{keys.map((k,i)=><button key={k.id} onClick={()=>select(k.group,i)}><Image width={25} height={25} src={"/tech/"+k.id+".svg"} alt="" unoptimized/>{k.name}</button>)}</div>
   </div>
  </div>
 </section>
}

export default function Press({copyrightYear}:{copyrightYear:number}){
 const ref=useRef<HTMLElement>(null);
 const menuTrigger=useRef<HTMLButtonElement>(null),awayTrigger=useRef<HTMLButtonElement>(null);
 const [stats,load]=useState(false);
 const [role,chooseRole]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);
 const resume=useRef<HTMLDialogElement>(null);
 const [resumeOpen,showResume]=useState(false);
 const [companionReady,allowCompanion]=useState(false);
 useEffect(()=>{
  function ready(){allowCompanion(true)}
  window.addEventListener("pressstartup",ready);
  const frame=requestAnimationFrame(()=>{if(document.documentElement.dataset.pressStartup!=="loading")ready()});
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener("pressstartup",ready)};
 },[]);
 function openResume(event:React.MouseEvent<HTMLAnchorElement>){
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!resume.current)return;
  event.preventDefault();
  launchResume(event.currentTarget);
 }
 function launchResume(opener:HTMLElement){
  if(!resume.current||resume.current.open)return;
  const top=scrollY;
  resume.current.showModal();
  showResume(true);
  resume.current.addEventListener("close",()=>{
   showResume(false);opener.focus({preventScroll:true});window.scrollTo({top,behavior:"instant"});
  },{once:true});
 }
 const resumeLink={href:PROFILE.resume,target:"_blank",rel:"noreferrer",onClick:openResume,onPointerEnter:warmResume,onFocus:warmResume};
 const timer=useRef(0);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 function enquire(event:React.MouseEvent<HTMLButtonElement>){
  launchEnquiry(event.currentTarget);
 }
 function launchEnquiry(opener:HTMLButtonElement){
  if(dialog.current?.open)return;
  const previousY=scrollY;
  ref.current?.dispatchEvent(new Event("strike"));
  clearTimeout(timer.current);
  timer.current=window.setTimeout(()=>{
   const form=dialog.current;
   if(!form||form.open)return;
   // Native focus return can scroll a partly visible key back into the center.
   form.addEventListener("close",()=>{
    opener.focus({preventScroll:true});
    window.scrollTo({top:previousY,behavior:"instant"});
   },{once:true});
   form.showModal();form.scrollTop=0;
   form.querySelector("input")?.focus({preventScroll:true});
  },matchMedia("(prefers-reduced-motion: reduce)").matches?0:205);
 }
 const [service,choose]=useState(0);
 const item=services[service];
 useMotion(ref);
 return <main id="home" className={s.page} ref={ref}>
  <a className="skip-link" href="#work">Skip to selected work</a>
  {/* A fragment at the physical end of the pin skips the camera move. */}
  <div data-track="pad" id="hero">
   <div className={s.stage}>
    <div className={s.person} data-person="">
     <header>
      <a className={s.logo} href="#home" aria-label="Parth Goyal home"><Image unoptimized src={mark} alt="" width={44} height={46}/></a>
      <nav aria-label="Main">{sections.map(n=><a key={n} href={"#"+n.toLowerCase()}>{n}</a>)}</nav>
      <a {...resumeLink} className={s.resume}>Resume <Download size={15}/></a>
      <button data-start="" className={s.black} onClick={enquire}>Get in touch</button>
      <button ref={menuTrigger} className={s.menuToggle} aria-label="Toggle navigation" aria-haspopup="dialog"
       aria-controls="press-mobile-nav" aria-expanded="false"><MenuMark/></button>
     </header>
     <section className={s.intro}>
      <div className={s.identity} data-guard=""><small>Software engineer</small>
       <h1><span>Parth</span><br/><span>Goyal</span><b>.</b></h1>
      </div>
      <Image src={press} data-keypad-art="" loading="eager" fetchPriority="low" sizes="(max-width:768px) 100vw, 63vw" alt="PG mechanical keypad" className={s.heroImage}/>
      <div className={s.summary} data-guard=""><p>I’m a freelance full-stack developer in New Delhi. I build custom web apps, Shopify storefronts and real-time products.</p>
       <a href="#work" className={s.black}>Explore work <ArrowDown size={17}/></a>
      </div>
     </section>
     <div className={s.strip}><span data-guard="">New Delhi, IN &nbsp; / &nbsp; UTC +05:30</span><i/><span data-guard="">Independent developer</span></div>
     <canvas className={s.pad} aria-hidden="true"/>
     <SceneStatus/>
    </div>
    <Showcase/>
   </div>
   <div id="work" className={s.stop} tabIndex={-1}/>
  </div>
  <Toolkit/>
  <section id="about" className={s.about}>
   <div className={s.photo} data-guard=""><Image src={portrait} sizes="(max-width:760px) 90vw, 40vw" alt="Parth Goyal, full-stack developer in New Delhi"/></div>
   <div><small>About me</small><h2>Behind<br/>the keys<b>.</b></h2>
    <p>I’m Parth, an independent product builder and full-stack engineer studying information technology in New Delhi.</p>
       <p>At PayMe India, I worked on the React interface and Django APIs for Viranchi AI. For Newora, I work on Shopify collections, filters and mobile product media.</p>
    <p>I also build my own software. With Kuru, I get to ask a different question: when should a desktop companion get out of your way?</p>
    <div className={s.stack} data-guard="">{PROFILE.education}</div>
    <a {...resumeLink} className={s.black}>View resume <Download size={16}/></a>
   </div>
  </section>
  <section className={s.history} id="experience">
   <h2>Experience<b>.</b></h2>
   {/* The selected job owns the description and visual, including on phones. */}
   <div className={s.journey}>{JOURNEY.map((job,i)=><article key={job.company} data-selected={role===i}>
    <h3><button aria-pressed={role===i} onClick={()=>chooseRole(i)}>
     <small>{job.period}</small>{job.company}<span>{job.role}{job.project?" / "+job.project:""}</span>
    </button></h3>
    <div className={s.jobVisual} hidden={role!==i} data-guard="">
     {i===0?<Image unoptimized src="/work/newora-jewels.webp" width={800} height={400} alt="Newora Jewels storefront"/>:
     i===1?<figure className={s.viranchi}>
      <picture><source media="(max-width: 760px)" srcSet="/work/viranchi-760.webp"/>
       <Image unoptimized src="/work/viranchi-1440.webp" width={1440} height={565} alt="Viranchi AI homepage showing its navigation, zodiac wheel and Daily Horoscope section"/>
      </picture>
      <figcaption>Viranchi AI / Website screenshot</figcaption>
     </figure>:
     <div className={s.jobDiagram}>{(i===2?["React","React Flow","Radar monitoring"]:["Mentorship","Code review","Accessible UI"]).map((v,k)=><span key={v}><small>0{k+1}</small>{v}</span>)}</div>}
     <p>{job.description}</p><div data-guard="" className={s.stack}>{job.technologies}</div>
    </div>
   </article>)}</div>
   <details className={s.activity} onToggle={e=>{if(e.currentTarget.open)load(true)}}>
    <summary>GitHub & LeetCode activity <Plus/></summary>{stats&&<LiveStats/>}
   </details>
  </section>
  <section className={s.services} id="services">
   <div><small>Freelance services</small><h2>What I build<b>.</b></h2>
    {services.map(([title,description],i)=><div key={title}><button aria-pressed={i===service} onClick={()=>choose(i)}><span>0{i+1}</span>{title}</button><p className="sr-only">{description}</p></div>)}
   </div>
   <figure data-guard=""><Artwork index={[1,4,2,3,0][service]} service/>
    <figcaption aria-live="polite"><small>{item[2]}</small><p>{item[1]}</p></figcaption>
   </figure>
  </section>
  <div data-track="enter" id="contact">
   <section className={s.finale}>
    <div><small>Contact</small><h2>Let’s build<br/>something<b>.</b></h2>
     <button className={s.orange} data-mail="" onClick={enquire}>Start a project <CornerDownLeft size={19}/></button>
     <EmailActions/>
    </div>
    <button className={s.enter} data-enter-key="" data-mail="" onClick={enquire} aria-label="Open project enquiry">
     <Image src={enter} sizes="(max-width:760px) 335px, 44vw" alt="Orange Enter key over a transparent switch"/><canvas aria-hidden="true"/><SceneStatus/>
    </button>
   </section>
  </div>
  {/* A real flow footer remains reachable without completing the animation. */}
  <footer className={s.end} id="footer" role="contentinfo">
   <div><Image unoptimized src={reverse} alt="Parth Goyal" width={56} height={59}/>
    <p>Independent developer. Based in New Delhi.</p></div>
   <nav aria-label="Footer">{SOCIAL_LINKS.slice(0,3).map(link=><a key={link.href} href={link.href} target="_blank" rel="noreferrer">{link.label==="Twitter"?"X / Twitter":link.label}</a>)}<a {...resumeLink}>Resume</a>
   <a href={"mailto:"+PROFILE.email}>{PROFILE.email}</a></nav>
   <div><span>© {copyrightYear} Parth Goyal</span><a href="#home" aria-label="Back to top">Back to top <ArrowUp size={18}/></a></div>
  </footer>
  <button ref={awayTrigger} className={s.awayMenu} aria-label="Open section navigation" aria-haspopup="dialog"
   aria-controls="press-mobile-nav" aria-expanded="false"><MenuMark/></button>
  <MobileNavigation trigger={menuTrigger} away={awayTrigger} contact={launchEnquiry} resume={launchResume}/>
  <Enquiry dialog={dialog}/>
  <ResumeDialog dialog={resume} open={resumeOpen}/>
  {companionReady&&<Companion/>}
 </main>
}
