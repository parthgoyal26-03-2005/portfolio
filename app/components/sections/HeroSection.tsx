import Image from "next/image";
import { ArrowDown } from "lucide-react";

export function HeroSection() {
  return (
    <section id="hero" className="hero" aria-labelledby="hero-title">
      <div className="hero-environment" aria-hidden="true" />
      <div className="hero-portrait-layer">
        <Image src="/parth-red-chair.jpeg" alt="Parth Goyal seated in a red armchair" fill sizes="(max-width: 650px) 100vw, 75vw" className="hero-portrait" preload />
      </div>
      <div className="section-shell hero-content">
        <div className="hero-copy">
          <p className="eyebrow hero-identity">Software engineer / Product builder</p>
          <h1 id="hero-title" className="hero-headline" aria-label="Parth Goyal">
            <span className="headline-mask"><span>PARTH</span></span>
            <span className="headline-mask"><span>GOYAL<span className="hero-period">.</span></span></span>
          </h1>
          <div className="hero-support">
            <h2>Building software that feels alive.</h2>
            <p>Full-stack engineer crafting intuitive interfaces, reliable systems, and interactive digital products.</p>
            <div className="hero-actions">
              <a href="#work" className="button button-primary">Explore work</a>
              <a href="#contact" className="button button-secondary">Get in touch</a>
            </div>
          </div>
        </div>
        <div className="hero-footnote"><span>BASED IN NEW DELHI, INDIA</span><a href="#work" aria-label="Scroll to selected work"><ArrowDown size={17} /></a><span>DESIGN MEETS ENGINEERING</span></div>
      </div>
    </section>
  );
}
