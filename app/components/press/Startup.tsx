import Image from "next/image";
import mark from "./brand-ivory.svg";
import s from "./press.module.css";

// SSR remains visible without JavaScript. The watchdog also covers a failed hydration.
const bootstrap = `(() => {
 const root = document.documentElement;
 const hash = location.hash;
 const compact = "(max-height:700px), (max-height:790px) and (max-width:760px), (max-width:359px)";
 if (matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia(compact).matches ||
     navigator.hardwareConcurrency < 3 || (hash && hash !== "#home" && hash !== "#hero")) return;
 const nav = performance.getEntriesByType("navigation")[0];
 if (nav && nav.type === "reload") {
   try { if (Number(sessionStorage.getItem("press-position:" + location.href)) > 120) return; } catch {}
 }
 if (nav && nav.type === "back_forward") return;
 root.dataset.pressStartup = "loading";
 let watchdog;
 const finish = (phase) => {
   if (root.dataset.pressStartup !== "loading") return;
   root.dataset.pressStartup = phase;
   clearTimeout(watchdog);
   window.removeEventListener("pressstartupfinish", completed);
   window.removeEventListener("keydown", escape);
   window.removeEventListener("hashchange", skip);
   document.removeEventListener("click", click);
   window.dispatchEvent(new Event("pressstartup"));
 };
 const completed = (event) => finish(event.detail === "ready" ? "ready" : "fallback");
 const skip = () => finish("fallback");
 const escape = (event) => { if (event.key === "Escape") skip(); };
 const click = (event) => { if (event.target.closest && event.target.closest("#press-startup-skip")) skip(); };
 window.addEventListener("pressstartupfinish", completed);
 window.addEventListener("keydown", escape);
 window.addEventListener("hashchange", skip);
 document.addEventListener("click", click);
 watchdog = setTimeout(skip, 8500);
})();`;

export function Startup(){
  return <>
    <script dangerouslySetInnerHTML={{__html:bootstrap}}/>
    <div className={s.startup} id="press-startup">
      <div className={s.startupAssembly}>
        <Image src={mark} alt="Parth Goyal" width={70} height={74} unoptimized loading="eager"/>
        <div className={s.startupKeys} aria-hidden="true"><i/><i/><i/></div>
        <span role="status">Loading portfolio</span>
      </div>
      <button type="button" id="press-startup-skip">Skip intro</button>
    </div>
  </>;
}
