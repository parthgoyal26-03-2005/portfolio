"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AudioLines, Boxes, Braces, BrainCircuit, CircleDot, GitBranch, Layers3, Search, Unplug } from "lucide-react";
import { RESUME_TOOLKIT, TOOLKIT_GROUPS, type ToolkitItem, type ToolkitGroup } from "@/app/lib/toolkit";
import { KineticRails } from "@/app/components/cinematic/KineticRails";
import styles from "./toolkit-preview.module.css";

const directions = [
  { id: "rails", label: "A", name: "Kinetic Rails" },
  { id: "library", label: "B", name: "Stack Library" },
  { id: "shelves", label: "C", name: "Category Slider" },
] as const;
type Direction = (typeof directions)[number]["id"];
const symbols = { socket: Unplug, model: BrainCircuit, rag: Layers3, embedding: AudioLines, agile: GitBranch, api: Braces };

function Mark({ item }: { item: ToolkitItem }) {
  const Icon = item.concept ? symbols[item.concept] : Boxes;
  return item.logo
    ? <Image src={`/tech/${item.logo}.svg`} alt="" width={44} height={44} className={item.light ? styles.lightLogo : undefined} loading="eager" unoptimized />
    : <Icon size={35} strokeWidth={1.5} aria-hidden="true" />;
}

function Tech({ item, selected, select, duplicate = false }: { item: ToolkitItem; selected: string; select: (id: string) => void; duplicate?: boolean }) {
  return <button type="button" className={styles.tech} data-selected={!duplicate && selected === item.id} aria-pressed={!duplicate && selected === item.id} tabIndex={duplicate ? -1 : 0} onClick={() => select(item.id)} title={`${item.name} / ${item.group}`}>
    <Mark item={item} /><span>{item.name}</span>
  </button>;
}

export function ToolkitPreview() {
  const [direction, setDirection] = useState<Direction>("rails");
  const [selected, setSelected] = useState("react");
  const [filter, setFilter] = useState<ToolkitGroup | "All">("All");
  const [search, setSearch] = useState("");
  const [shelf, setShelf] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  useEffect(() => {
    const sync = () => {
      const match = directions.find(item => item.id === location.hash.slice(1));
      if (match) setDirection(match.id);
    };
    sync(); window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function choose(value: Direction) {
    setDirection(value);
    history.replaceState(null, "", `#${value}`);
  }
  const active = RESUME_TOOLKIT.find(item => item.id === selected)!;
  const filtered = RESUME_TOOLKIT.filter(item => (filter === "All" || item.group === filter) && item.name.toLowerCase().includes(search.toLowerCase()));

  return <main className={styles.review}>
    <header className={styles.reviewHeader}><Link href="/" className={styles.back}><ArrowLeft size={16} /> ParthSpace</Link><span>Design review <i /> Toolkit</span></header>
    <div className={styles.directionBar}>
      <h1>Toolkit directions<span>.</span></h1>
      <div ref={tabs} className={styles.directionTabs} role="tablist" aria-label="Toolkit directions" onKeyDown={event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const index = directions.findIndex(item => item.id === direction);
        const next = event.key === "Home" ? 0 : event.key === "End" ? 2 : (index + (event.key === "ArrowRight" ? 1 : 2)) % 3;
        choose(directions[next].id); tabs.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
      }}>{directions.map(item => <button type="button" key={item.id} role="tab" id={`direction-${item.id}`} aria-selected={direction === item.id} aria-controls="toolkit-sample" tabIndex={direction === item.id ? 0 : -1} onClick={() => choose(item.id)}><span>{item.label}</span>{item.name}</button>)}</div>
    </div>
    <section id="toolkit-sample" className={styles.sample} role="tabpanel" aria-labelledby={`direction-${direction}`} data-direction={direction}>
      {direction !== "rails" && <div className={styles.sampleHeading}><div><p className={styles.eyebrow}>The toolkit</p><h2>Skills & tools<span>.</span></h2></div><div className={styles.headingMeta}><span>{String(RESUME_TOOLKIT.length).padStart(2, "0")} technologies & practices</span></div></div>}

      {direction === "rails" && <KineticRails headingId="preview-skills-title" />}

      {direction === "library" && <div className={styles.library}>
        <div className={styles.libraryToolbar}><div className={styles.filters} role="group" aria-label="Technology category">{["All", ...TOOLKIT_GROUPS].map(group => <button type="button" key={group} aria-pressed={filter === group} onClick={() => setFilter(group as ToolkitGroup | "All")}>{group}</button>)}</div><label className={styles.search}><Search size={16} /><input type="search" placeholder="Find a technology" aria-label="Find a technology" value={search} onChange={event => setSearch(event.target.value)} /></label></div>
        <div className={styles.libraryGrid}>{filtered.map(item => <Tech key={item.id} item={item} selected={selected} select={setSelected} />)}</div>
        {filtered.length === 0 && <p className={styles.empty} role="status">No matching technologies</p>}
      </div>}

      {direction === "shelves" && <div className={styles.shelves}>
        <div className={styles.shelfTabs} role="group" aria-label="Technology category">{TOOLKIT_GROUPS.map((group, index) => <button type="button" key={group} aria-pressed={shelf === index} onClick={() => setShelf(index)}><span>0{index + 1}</span>{group}</button>)}</div>
        <div className={styles.shelfViewport} onPointerDown={event => { if (event.pointerType === "touch") touch.current = event.clientX; }} onPointerUp={event => {
          if (touch.current === null) return;
          const delta = event.clientX - touch.current; touch.current = null;
          if (Math.abs(delta) > 50) setShelf(value => Math.max(0, Math.min(4, value + (delta < 0 ? 1 : -1))));
        }} onPointerCancel={() => { touch.current = null; }}><div className={styles.shelfTrack} style={{ transform: `translateX(-${shelf * 100}%)` }}>{TOOLKIT_GROUPS.map((group, index) => <div className={styles.shelf} key={group} inert={shelf !== index} aria-hidden={shelf !== index}>
          <div className={styles.shelfIdentity}><span className={styles.shelfNumber}>0{index + 1}</span><h3>{group}</h3><span>{RESUME_TOOLKIT.filter(item => item.group === group).length} technologies & practices</span></div>
          <div className={styles.shelfGrid}>{RESUME_TOOLKIT.filter(item => item.group === group).map(item => <Tech key={item.id} item={item} selected={selected} select={setSelected} />)}</div>
        </div>)}</div></div>
        <div className={styles.shelfNavigation}><button type="button" className={styles.iconButton} disabled={shelf === 0} title="Previous category" aria-label="Previous category" onClick={() => setShelf(value => value - 1)}><ArrowLeft size={18} /></button><div className={styles.pagination}>{TOOLKIT_GROUPS.map((group, index) => <button type="button" key={group} aria-label={`Show ${group}`} aria-current={shelf === index ? "step" : undefined} onClick={() => setShelf(index)}>{String(index + 1).padStart(2, "0")}</button>)}</div><button type="button" className={styles.iconButton} disabled={shelf === 4} title="Next category" aria-label="Next category" onClick={() => setShelf(value => value + 1)}><ArrowRight size={18} /></button></div>
      </div>}
      {direction !== "rails" && <footer className={styles.selection} aria-live="polite"><div><CircleDot size={14} /><strong>{active.name}</strong><span>{active.group}</span></div><span>Resume / {active.id === "clerk" ? "DarkComms" : "Technical skills"}</span></footer>}
    </section>
    <footer className={styles.reviewFooter}><span>PARTHSPACE / TOOLKIT STUDIES</span><span>A / B / C</span></footer>
  </main>;
}
