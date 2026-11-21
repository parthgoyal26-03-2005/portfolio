"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ProjectGallery } from "./ProjectGallery";
import { createStoryController, PROJECT_STOPS } from "./story-progress";
import { FEATURED_WORK } from "@/app/lib/portfolio";

export function CinematicSequence({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [controller] = useState(createStoryController);

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const element = root.current!;
    const stage = element.querySelector<HTMLElement>(".story-stage")!;
    const hero = element.querySelector<HTMLElement>(".hero")!;
    const gallery = element.querySelector<HTMLElement>(".project-gallery")!;
    const media = gsap.matchMedia();
    const restoreKey = "parthspace:story-position";
    const isReload = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
    let restoreProgress: number | null = null;
    const previousRestoration = history.scrollRestoration;
    try {
      const saved = JSON.parse(sessionStorage.getItem(restoreKey) || "null");
      if (isReload && saved?.path === location.pathname && Date.now() - saved.at < 60000 && Number.isFinite(saved.progress) && saved.progress >= 0 && saved.progress <= 1) {
        restoreProgress = saved.progress;
        history.scrollRestoration = "manual";
      }
    } catch { /* Storage can be disabled; native scrolling still works. */ }
    const savePosition = () => {
      const trigger = ScrollTrigger.getById("portfolio-story");
      try {
        if (trigger && scrollY >= trigger.start && scrollY <= trigger.end) sessionStorage.setItem(restoreKey, JSON.stringify({ path: location.pathname, at: Date.now(), progress: (scrollY - trigger.start) / (trigger.end - trigger.start) }));
        else sessionStorage.removeItem(restoreKey);
      } catch { /* No persistent state is needed for normal navigation. */ }
    };
    window.addEventListener("pagehide", savePosition);
    let navigation: gsap.core.Tween | undefined;
    const cancelNavigation = () => navigation?.kill();
    const keyCancel = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(event.key)) cancelNavigation();
    };
    window.addEventListener("wheel", cancelNavigation, { passive: true });
    window.addEventListener("touchstart", cancelNavigation, { passive: true });
    window.addEventListener("keydown", keyCancel);

    media.add({ all: "all", motion: "(prefers-reduced-motion: no-preference)", compact: "(max-width: 767px)", tall: "(min-height: 600px)" }, context => {
      const { motion, compact, tall } = context.conditions!;
      if (!motion || !tall) {
        history.scrollRestoration = previousRestoration;
        restoreProgress = null;
        element.classList.remove("story-enhanced");
        hero.inert = false;
        gallery.inert = false;
        controller.update(controller.get().progress);
        controller.navigate = index => element.querySelector(`#story-${FEATURED_WORK[index]?.id}`)?.scrollIntoView({ behavior: "instant", block: "center" });
        const observer = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) controller.update(PROJECT_STOPS[Number((entry.target as HTMLElement).dataset.index)]);
          });
        }, { rootMargin: "-35% 0px -35% 0px" });
        element.querySelectorAll(".project-story").forEach(node => observer.observe(node));
        return () => observer.disconnect();
      }

      element.classList.add("story-enhanced");
      let refreshFrame = 0;
      let refreshing = false;
      const publish = (progress: number) => {
        controller.update(progress);
        element.dataset.progress = progress.toFixed(4);
        hero.inert = progress > 0.26;
        gallery.inert = progress < 0.28;
      };
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "portfolio-story", trigger: element, pin: stage, start: "top top",
          end: () => `+=${Math.round(window.innerHeight * (compact ? 4.6 : 5.4))}`,
          scrub: 0.35, anticipatePin: 1, invalidateOnRefresh: true,
          onRefreshInit: () => { refreshing = true; },
          // Refresh temporarily rewinds scrubbed timelines with callbacks suppressed.
          // Publish the restored frame after layout, including late screenshot loads.
          onRefresh: self => {
            refreshing = false;
            cancelAnimationFrame(refreshFrame);
            refreshFrame = requestAnimationFrame(() => publish(self.animation?.progress() ?? self.progress));
          },
        },
      });
      timeline.to({}, { duration: 1 }, 0)
        .to(".hero-portrait-layer", { yPercent: -3, scale: 0.97, duration: 0.09 }, 0)
        .to(".hero-support, .hero-identity", { y: -45, duration: 0.13 }, 0.07)
        .to(".hero-support, .hero-identity, .hero-footnote", { autoAlpha: 0, duration: 0.09 }, 0.13)
        .to(".hero-headline", { z: -430, xPercent: -8, yPercent: -90, rotateY: -7, scale: 0.88, transformOrigin: "left top", duration: 0.24 }, 0.04)
        .to(".hero-headline", { autoAlpha: 0, duration: 0.12 }, 0.16)
        .to(".hero-portrait-layer", { scale: 0.82, xPercent: 8, yPercent: -9, rotateY: -5, autoAlpha: 0, duration: 0.22 }, 0.13)
        .to(".hero-environment", { backgroundColor: "#140b10", duration: 0.35 }, 0)
        .to(".hero", { autoAlpha: 0, duration: 0.08 }, 0.32)
        .fromTo(gallery, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.17 }, 0.14)
        .fromTo(".gallery-heading", { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.12 }, 0.24)
        .fromTo(".gallery-navigation", { y: 15, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.10 }, 0.32);

      timeline.eventCallback("onUpdate", () => { if (!refreshing) publish(timeline.progress()); });

      const trigger = timeline.scrollTrigger!;
      controller.navigate = index => {
        cancelNavigation();
        const target = trigger.start + PROJECT_STOPS[index] * (trigger.end - trigger.start);
        const scroll = { y: window.scrollY };
        navigation = gsap.to(scroll, { y: target, duration: 0.85, ease: "power2.inOut", onUpdate: () => window.scrollTo({ top: scroll.y, behavior: "instant" }) });
      };
      const anchor = (event?: MouseEvent) => {
        const link = event?.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
        const url = link ? new URL(link.href, location.href) : null;
        if (event && (!url || url.origin !== location.origin || url.pathname !== location.pathname || url.hash !== "#work" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
        if (event) { event.preventDefault(); history.pushState(history.state, "", "#work"); }
        if (link || location.hash === "#work") controller.navigate(0);
      };
      const hashChange = () => anchor();
      document.addEventListener("click", anchor, true);
      window.addEventListener("hashchange", hashChange);
      const initial = window.setTimeout(() => {
        ScrollTrigger.refresh();
        if (restoreProgress !== null) {
          window.scrollTo({ top: trigger.start + restoreProgress * (trigger.end - trigger.start), behavior: "instant" });
          ScrollTrigger.update();
          restoreProgress = null;
        } else if (!isReload && location.hash === "#work") anchor();
      }, 80);
      const restoreNativeHistory = window.setTimeout(() => { history.scrollRestoration = previousRestoration; }, 700);
      return () => {
        window.clearTimeout(initial);
        window.clearTimeout(restoreNativeHistory);
        cancelAnimationFrame(refreshFrame);
        document.removeEventListener("click", anchor, true);
        window.removeEventListener("hashchange", hashChange);
        cancelNavigation();
        element.classList.remove("story-enhanced");
        hero.inert = false; gallery.inert = false;
        controller.update(controller.get().progress);
      };
    }, element);

    // Images, fonts, expandable skills and the contact panel can all change geometry.
    let refreshTimer = 0;
    let disposed = false;
    const refresh = () => {
      if (disposed) return;
      clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    };
    document.addEventListener("load", refresh, true);
    const observer = new ResizeObserver(refresh);
    const main = document.getElementById("main");
    if (main) observer.observe(main);
    void document.fonts.ready.then(refresh);
    return () => {
      disposed = true;
      observer.disconnect(); document.removeEventListener("load", refresh, true);
      clearTimeout(refreshTimer); cancelNavigation(); media.revert();
      window.removeEventListener("wheel", cancelNavigation);
      window.removeEventListener("touchstart", cancelNavigation);
      window.removeEventListener("keydown", keyCancel);
      window.removeEventListener("pagehide", savePosition);
      history.scrollRestoration = previousRestoration;
      controller.navigate = () => {};
    };
  }, [controller]);

  return <div ref={root} className="cinematic-sequence"><div className="story-stage">{children}<ProjectGallery controller={controller} /></div></div>;
}
