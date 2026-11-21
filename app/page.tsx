import { Footer } from "@/app/components/layout/Footer";
import { Navbar } from "@/app/components/layout/Navbar";
import { HeroSection } from "@/app/components/sections/HeroSection";
import {
  WorkShowcase,
  JourneySection,
  CapabilitiesSection,
} from "@/app/components/sections/PortfolioSections";
import { ContactSection } from "@/app/components/sections/ContactSection";
import { PROFILE } from "@/app/lib/portfolio";
import { SOCIAL_LINKS } from "@/app/lib/data";
import { NekoCompanion } from "@/app/components/neko/NekoDemo";
import { CinematicSequence } from "@/app/components/cinematic/CinematicSequence";
import { SectionChoreography } from "@/app/components/cinematic/SectionChoreography";

export default function Home() {
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: PROFILE.name,
    url: "https://www.parthspace.in",
    jobTitle: "Full-Stack Software Engineer",
    sameAs: SOCIAL_LINKS.filter((link) => link.href.startsWith("https://")).map(
      (link) => link.href,
    ),
  };
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <CinematicSequence>
          <HeroSection />
        </CinematicSequence>
        <WorkShowcase />
        <SectionChoreography>
        <CapabilitiesSection />
        <JourneySection />
        <ContactSection />
        </SectionChoreography>
      </main>
      <Footer />
      <NekoCompanion />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(person).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
