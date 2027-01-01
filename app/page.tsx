import type { Metadata } from "next";
import Press from "@/app/components/press/Press";
import { Startup } from "@/app/components/press/Startup";
import { PROFILE } from "@/app/lib/portfolio";
import { SOCIAL_LINKS } from "@/app/lib/data";

const title = "Parth Goyal | Freelance Full-Stack Developer in New Delhi";
const description = "Parth Goyal, a freelance full-stack developer in New Delhi, India. Explore React and Next.js apps, Shopify storefronts, backend APIs and AI integrations.";
const url = "https://www.parthspace.in/";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website", siteName: "ParthSpace" },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

export default function Home() {
  const person = {
    "@context": "https://schema.org", "@type": "Person", name: PROFILE.name, url,
    "@id": url+"#parth-goyal",
    image: url+"parth-goyal-latest.jpeg",
    jobTitle: "Freelance full-stack developer",
    homeLocation: { "@type": "City", name: "New Delhi" },
    sameAs: SOCIAL_LINKS.filter((link) => link.href.startsWith("https:")).map((link) => link.href),
    knowsAbout: ["React", "Next.js", "Shopify", "WebSockets", "Backend development", "AI integration"],
  };
  return <>
    <Startup />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
    <Press copyrightYear={new Date().getFullYear()} />
  </>;
}
