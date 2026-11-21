import Image from "next/image";
import Link from "next/link";
import { Download, Github } from "lucide-react";
import { SELECTED_WORK, ADDITIONAL_WORK, JOURNEY, PROFILE, type Work } from "@/app/lib/portfolio";
import { Reveal } from "@/app/components/animations/Reveal";
import { LiveStats } from "./LiveStats";
import { SkillsSection } from "../cinematic/SkillsSection";

export function WorkActions({ work }: { work: Work }) {
  return <div className="work-actions"><Link href={`/work/${work.id}`} className="text-link">Inside the project </Link>{work.live && <a href={work.live} className="text-link" target="_blank" rel="noopener noreferrer">Visit site </a>}{work.repository && <a className="icon-button" href={work.repository} target="_blank" rel="noopener noreferrer" aria-label={`${work.title} source on GitHub`}><Github size={17} /></a>}</div>;
}

export function WorkShowcase() {
  const recover = SELECTED_WORK.find(work => work.id === "recoverai")!;
  return <section className="work-section" aria-label="More selected work">
    <div className="section-shell supporting-work">
      <Reveal><div className="supporting-heading"><h2 className="eyebrow">More projects</h2><span className="mono-label">SELECTED EXPLORATIONS</span></div></Reveal>
      <div className="supporting-grid">
        <Reveal><article className="supporting-project"><Link href={`/work/${recover.id}`} className="supporting-image"><Image src={recover.image!} alt={recover.imageAlt!} fill sizes="(max-width: 650px) 100vw, 33vw" /></Link><h3><Link href={`/work/${recover.id}`}>{recover.title}</Link></h3><p>{recover.summary}</p><span className="technology-line">{recover.technologies.join(" / ")}</span><WorkActions work={recover} /></article></Reveal>
        {ADDITIONAL_WORK.map(work => <Reveal key={work.title}><article className="supporting-project"><a className="supporting-image" href={work.href} target="_blank" rel="noopener noreferrer"><Image src={work.title === "Planora" ? "/work/covers/planora.webp" : "/work/covers/melody.webp"} alt={`${work.title} application interface`} fill sizes="(max-width: 650px) 100vw, 33vw" /></a><h3><a href={work.href} target="_blank" rel="noopener noreferrer">{work.title}</a></h3><p>{work.detail}</p><a href={work.href} className="text-link" target="_blank" rel="noopener noreferrer">View source <Github size={15} /></a></article></Reveal>)}
      </div>
    </div>
  </section>;
}

export function JourneySection() {
  return <section id="experience" className="section-band experience-about">
    <div className="section-shell">
      <div className="experience-about-grid">
        <div><Reveal><p className="eyebrow">The journey</p><h2 className="section-heading">Experience</h2></Reveal><div className="timeline">{JOURNEY.map(job => <article key={job.company} className="timeline-entry"><span className="timeline-node" /><p className="timeline-meta">{job.period}</p><h3>{job.company}</h3><h4>{job.role}</h4><p>{job.description}</p><span className="technology-line">{job.technologies}</span></article>)}</div></div>
        <ProfileSection />
      </div>
      <details className="activity-disclosure" open><summary>Coding activity</summary><LiveStats /></details>
    </div>
  </section>;
}

export function CapabilitiesSection() { return <SkillsSection />; }

export function ProfileSection() {
  return (
    <div id="about" className="about-column">
      <Reveal><p className="eyebrow">Behind the work</p><h2 className="section-heading">About me</h2></Reveal>
      <div className="about-introduction">
        <div className="about-photo">
          <Image src="/parth-goyal-latest.jpeg" alt="Parth Goyal, software engineer based in New Delhi" width={300} height={360} sizes="(max-width: 650px) 125px, 200px" />
        </div>
        <Reveal>
          <h3>I&apos;m Parth Goyal, a software engineer who loves turning ideas into real, interactive products.</h3>
          <p>{PROFILE.about}</p>
        </Reveal>
      </div>
      <Reveal>
        <div className="education"><span className="mono-label">EDUCATION</span><p>{PROFILE.education}</p></div>
        <a href={PROFILE.resume} className="text-link" target="_blank" rel="noopener noreferrer">View resume <Download size={16} /></a>
        <div className="about-disciplines"><span>Interactive interfaces</span><span>Backend & APIs</span><span>E-commerce</span><span>Desktop experiences</span></div>
      </Reveal>
    </div>
  );
}
