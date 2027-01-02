import Image from "next/image";
import mark from "./brand-ivory.svg";
import s from "./press.module.css";

// SSR remains visible without JavaScript. The watchdog also covers a failed hydration.
const bootstrap = `(() => {
 const root = document.documentElement;
 const hash = location.hash;
 const desktop = matchMedia("(min-width:769px)").matches;
 if (matchMedia("(prefers-reduced-motion: reduce)").matches ||
     (desktop && (matchMedia("(max-height:700px)").matches || navigator.hardwareConcurrency < 3)) ||
     (hash && hash !== "#home" && hash !== "#hero")) return;
 const nav = performance.getEntriesByType("navigation")[0];
 if (desktop && nav && nav.type === "reload") {
   try { if (Number(sessionStorage.getItem("press-position:" + location.href)) > 120) return; } catch {}
 }
 if (nav && nav.type === "back_forward") return;
 root.dataset.pressStartup = "loading";
 let watchdog = 0, remaining = desktop ? 8500 : 11000, deadline = 0;
 const finish = (phase) => {
   if (root.dataset.pressStartup !== "loading") return;
   root.dataset.pressStartup = phase;
   clearTimeout(watchdog);
   window.removeEventListener("pressstartupfinish", completed);
   window.removeEventListener("keydown", escape);
   window.removeEventListener("hashchange", skip);
   document.removeEventListener("click", click);
   document.removeEventListener("visibilitychange", armWatchdog);
   window.dispatchEvent(new Event("pressstartup"));
 };
 const completed = (event) => finish(event.detail === "ready" ? "ready" : "fallback");
 const skip = () => finish("fallback");
 const escape = (event) => { if (event.key === "Escape") skip(); };
 const click = (event) => { if (event.target.closest && event.target.closest("#press-startup-skip")) skip(); };
 const armWatchdog = () => {
   if (watchdog) {
     clearTimeout(watchdog);
     watchdog = 0;
     remaining = Math.max(0, deadline - performance.now());
   }
   if (!document.hidden) {
     deadline = performance.now() + remaining;
     watchdog = setTimeout(skip, remaining);
   }
 };
 window.addEventListener("pressstartupfinish", completed);
 window.addEventListener("keydown", escape);
 window.addEventListener("hashchange", skip);
 document.addEventListener("click", click);
 document.addEventListener("visibilitychange", armWatchdog);
 armWatchdog();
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
