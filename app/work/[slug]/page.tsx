import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Github } from "lucide-react";
import { SELECTED_WORK } from "@/app/lib/portfolio";
import { Navbar } from "@/app/components/layout/Navbar";
import { Footer } from "@/app/components/layout/Footer";
import { NekoDemo } from "@/app/components/neko/NekoDemo";

export function generateStaticParams() {
  return SELECTED_WORK.map((work) => ({ slug: work.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const work = SELECTED_WORK.find((work) => work.id === slug);
  if (!work) return {};
  const shareImage = work.image
    ? work.id === "newora-jewels" ? work.image : `/work/covers/${work.id}-og.png`
    : "/opengraph-image";
  return {
    title: work.title,
    description: work.summary,
    alternates: { canonical: `/work/${work.id}` },
    openGraph: {
      title: `${work.title} | Parth Goyal`,
      description: work.summary,
      url: `/work/${work.id}`,
      images: [{ url: shareImage, alt: work.imageAlt || work.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${work.title} | Parth Goyal`,
      description: work.summary,
      images: [shareImage],
    },
  };
}

export default async function CaseStudy({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const work = SELECTED_WORK.find((work) => work.id === slug);
  if (!work) notFound();
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="case-study section-shell">
        <Link href="/#work" className="text-link">
          <ArrowLeft size={16} />
          Back to selected work
        </Link>
        <p className="eyebrow" style={{ marginTop: 40 }}>
          {work.category} / {work.label}
        </p>
        <h1 className="case-title">
          {work.title}
          <span className="brand-stop">.</span>
        </h1>
        <p className="case-summary">{work.summary}</p>
        <div className="case-meta">
          <div>
            <span className="mono-label">My role</span>
            <strong>{work.role}</strong>
          </div>
          <div>
            <span className="mono-label">Tools & technologies</span>
            <strong>{work.technologies.join(" / ")}</strong>
          </div>
        </div>
        {work.image && (
          <figure className="case-image">
            <Image
              src={work.image}
              alt={work.imageAlt || `${work.title} interface`}
              width={1440}
              height={960}
              sizes="(max-width: 700px) 100vw, 1200px"
              className="natural-screenshot"
              unoptimized={work.imageUnoptimized}
              priority
            />
          </figure>
        )}
        <div className="work-actions">
          {work.live && (
            <a
              href={work.live}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-primary"
            >
              Visit {work.title}
              
            </a>
          )}
          {work.repository && (
            <a
              href={work.repository}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              <Github size={17} />
              View source
              
            </a>
          )}
        </div>
        <div className="case-body">
          <section>
            <p className="eyebrow">01 / The problem</p>
            <h2>What needed to work.</h2>
            <p>{work.problem}</p>
          </section>
          <section>
            <p className="eyebrow">02 / My approach</p>
            <h2>The engineering behind it.</h2>
            <p>{work.approach}</p>
          </section>
          <section>
            <p className="eyebrow">03 / Selected details</p>
            <h2>Where the work lives.</h2>
            <ul>
              {work.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </section>
          <section>
            <p className="eyebrow">04 / The result</p>
            <h2>What came out of it.</h2>
            <p>{work.outcome}</p>
          </section>
        </div>
        {work.mobileImage && (
          <div className="case-mobile-preview">
            <Image
              src={work.mobileImage}
              alt={`${work.title} public mobile storefront`}
              width={390}
              height={844}
              sizes="390px"
            />
            <p className="mono-label">Public storefront / Mobile preview</p>
          </div>
        )}
        {work.id === "kuru" && (
          <div className="case-neko">
            <NekoDemo />
          </div>
        )}
        {work.note && <p className="case-note">{work.note}</p>}
        <Link href="/#contact" className="text-link" style={{ marginTop: 35 }}>
          Talk about a project
          
        </Link>
      </main>
      <Footer />
    </>
  );
}
