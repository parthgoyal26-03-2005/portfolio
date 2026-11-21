"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function SectionChoreography({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        const skills = root.current!.querySelector(".skills-section")!;
        gsap.from("#skills-title [data-toolkit-title]", { yPercent: 105, ease: "power2.out", scrollTrigger: { trigger: skills, start: "top 85%", end: "top 45%", scrub: 0.4 } });
        gsap.from(skills.querySelectorAll("[data-rail-viewport]"), { y: 25, rotateX: 18, z: -35, stagger: 0.08, ease: "none", scrollTrigger: { trigger: skills, start: "top 85%", end: "center 55%", scrub: 0.4 } });

        const timeline = root.current!.querySelector<HTMLElement>(".timeline")!;
        gsap.fromTo(timeline, { "--timeline-progress": 0 }, { "--timeline-progress": 1, ease: "none", scrollTrigger: { trigger: timeline, start: "top 70%", end: "bottom 65%", scrub: 0.3 } });
        timeline.querySelectorAll<HTMLElement>(".timeline-entry").forEach(entry => {
          gsap.from(entry, { x: 14, ease: "none", scrollTrigger: { trigger: entry, start: "top 85%", end: "top 60%", scrub: 0.35 } });
          ScrollTrigger.create({ trigger: entry, start: "top 68%", end: "bottom 68%", toggleClass: "experience-active" });
        });
        const photo = root.current!.querySelector<HTMLElement>(".about-photo")!;
        gsap.from(photo, { clipPath: "inset(0 0 100% 0)", rotateY: -6, ease: "power2.out", scrollTrigger: { trigger: photo, start: "top 90%", end: "top 55%", scrub: 0.4 } });
        gsap.fromTo(".about-photo img", { yPercent: -3 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: ".about-column", start: "top bottom", end: "bottom top", scrub: 0.5 } });
        gsap.to(".about-column", { "--about-shift": "24px", ease: "none", scrollTrigger: { trigger: ".about-column", start: "top bottom", end: "bottom top", scrub: true } });
        gsap.from(".contact-layout .section-heading", { clipPath: "inset(0 0 100% 0)", rotateX: 7, y: 24, transformOrigin: "center bottom", ease: "none", scrollTrigger: { trigger: ".contact-section", start: "top 90%", end: "top 45%", scrub: 0.45 } });
        gsap.to(".experience-about-grid", { scale: 0.97, y: -15, transformOrigin: "center bottom", ease: "none", scrollTrigger: { trigger: ".contact-section", start: "top bottom", end: "top 45%", scrub: 0.4 } });
        gsap.from(".contact-conversation", { x: 25, ease: "none", scrollTrigger: { trigger: ".contact-section", start: "top 80%", end: "top 45%", scrub: 0.4 } });
      }, root);
      return () => context.revert();
    }, root);
    return () => media.revert();
  }, []);
  return <div ref={root} className="section-choreography">{children}</div>;
}
