"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { FEATURED_WORK, type Work } from "@/app/lib/portfolio";
import { usePrefersReducedMotion } from "@/app/hooks/usePrefersReducedMotion";
import { smoothRange, type StoryController } from "./story-progress";
import { ProjectPreview } from "./ProjectPreview";

const Scene = dynamic(() => import("./ProjectScene"), { ssr: false });
const projects = FEATURED_WORK;

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function ProjectGallery({ controller }: { controller: StoryController }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeIndex = useRef(0);
  const [spatial, setSpatial] = useState(false);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState<Work | null>(null);
  const reduced = usePrefersReducedMotion();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  useEffect(() => {
    const element = root.current!;
    const cards = Array.from(element.querySelectorAll<HTMLElement>(".project-story"));
    const images = Array.from(element.querySelectorAll<HTMLElement>(".gallery-image-layer"));
    return controller.subscribe(frame => {
      if (activeIndex.current !== frame.active) {
        activeIndex.current = frame.active;
        setActive(frame.active);
      }
      const enhanced = Boolean(element.closest(".story-enhanced"));
      cards.forEach((card, index) => {
        const distance = index - frame.position;
        if (enhanced) {
          card.style.opacity = String(index === frame.active ? Math.max(0.35, 1 - Math.abs(distance) * 1.3) * smoothRange(frame.progress, 0.31, 0.40) : 0);
          card.style.transform = `translate3d(${distance * 24}px,${(1 - frame.entrance) * 30}px,0)`;
          card.inert = index !== frame.active || frame.entrance < 0.6;
          card.setAttribute("aria-hidden", String(card.inert));
        } else {
          card.style.removeProperty("opacity"); card.style.removeProperty("transform");
          card.inert = false; card.removeAttribute("aria-hidden");
        }
      });
      images.forEach((image, index) => {
        const distance = index - frame.position;
        image.style.transform = `perspective(1200px) translate3d(${distance * 75}%,${Math.abs(distance) * 12 + (1 - frame.entrance) * 22}px,${-Math.abs(distance) * 150}px) rotateY(${distance * -6}deg) scale(${0.96 - Math.min(1, Math.abs(distance)) * 0.12})`;
        image.style.opacity = String(Math.max(0, 1 - Math.abs(distance)));
      });
    });
  }, [controller]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px) and (min-height: 600px)");
    let capable = false;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      capable = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { capable = false; }
    const update = () => setSpatial(media.matches && capable);
    update(); media.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(root.current!);
    return () => { media.removeEventListener("change", update); observer.disconnect(); };
  }, []);

  const select = (index: number) => controller.navigate(Math.max(0, Math.min(2, index)));
  const useScene = spatial && !reduced;
  const fallback = <div className="gallery-image-stack">{projects.map(work => <div className="gallery-image-layer" key={work.id}><Image src={work.image!} alt={work.imageAlt!} fill unoptimized loading="eager" sizes="(max-width: 767px) 95vw, 65vw" /></div>)}</div>;
  return <><section id="work" ref={root} className="project-gallery" role="region" aria-label="Featured project gallery" tabIndex={0} data-active-project={projects[active].id} onKeyDown={event => {
    if (event.target instanceof HTMLAnchorElement || event.target instanceof HTMLInputElement) return;
    let next: number | undefined;
    if (event.key === "ArrowRight") next = (active + 1) % 3;
    if (event.key === "ArrowLeft") next = (active + 2) % 3;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = 2;
    if (next !== undefined) { event.preventDefault(); select(next); if ((event.target as HTMLElement).getAttribute("role") === "tab") document.getElementById(`tab-${projects[next].id}`)?.focus({ preventScroll: true }); }
  }}>
    <div className="section-shell gallery-heading"><div><p className="eyebrow">Selected work</p><h2 className="section-heading">Projects I&apos;ve built<span className="brand-stop">.</span></h2></div><span className="mono-label">0{active + 1} / 03</span></div>
    <div className="section-shell gallery-layout">
      <div className="gallery-stage" data-renderer={useScene && ready ? "three" : "image"} onPointerDown={event => { swiped.current = false; if (event.pointerType === "touch") touchStart.current = { x: event.clientX, y: event.clientY }; }} onPointerUp={event => {
        const start = touchStart.current; touchStart.current = null;
        if (!start || event.pointerType !== "touch") return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped.current = true; select(active + (dx < 0 ? 1 : -1)); }
      }} onPointerCancel={() => { touchStart.current = null; }}>
        {(!useScene || !ready) && fallback}
        {useScene && <SceneBoundary fallback={fallback}><Scene projects={projects} controller={controller} visible={visible} onReady={() => setReady(true)} /></SceneBoundary>}
        <button type="button" className="gallery-preview-trigger" aria-label={`Enlarge ${projects[active].title} preview`} title={`Enlarge ${projects[active].title} preview`} onClick={() => { if (!swiped.current) setPreview(projects[active]); swiped.current = false; }}><span><Maximize2 size={19} aria-hidden="true" /></span></button>
      </div>
      <div className="gallery-information">{projects.map((work, index) => <article id={`story-${work.id}`} className="project-story" key={work.id} data-index={index} role="tabpanel" aria-labelledby={`tab-${work.id}`}>
        <button type="button" className="static-project-image" aria-label={`Enlarge ${work.title} preview`} onClick={() => setPreview(work)}><Image src={work.image!} alt={work.imageAlt!} width={1440} height={960} unoptimized sizes="100vw" /><span className="static-preview-icon"><Maximize2 size={19} /></span></button>
        <p className="eyebrow">{work.category}</p><h3>{work.title}<span className="brand-stop">.</span></h3>
        <p className="gallery-summary">{work.summary}</p><p className="technology-line">{work.technologies.join(" / ")}</p>
        <div className="gallery-links"><Link className="button button-primary" href={`/work/${work.id}`}>Inside the project </Link>{work.live && <a href={work.live} className="text-link" target="_blank" rel="noopener noreferrer">Visit site </a>}</div>
      </article>)}</div>
    </div>
    <div className="section-shell gallery-navigation"><button className="icon-button" aria-label="Previous project" disabled={active === 0} onClick={() => select(active - 1)} title="Previous project"><ArrowLeft size={19} /></button><div className="gallery-tabs" role="tablist" aria-label="Featured projects">{projects.map((project, index) => <button key={project.id} id={`tab-${project.id}`} role="tab" aria-selected={index === active} aria-controls={`story-${project.id}`} tabIndex={index === active ? 0 : -1} onClick={() => select(index)}>{project.title}</button>)}</div><button className="icon-button" aria-label="Next project" disabled={active === 2} onClick={() => select(active + 1)} title="Next project"><ArrowRight size={19} /></button></div>
  </section>{preview && <ProjectPreview work={preview} onDismiss={() => setPreview(null)} />}</>;
}
