import { ArrowUp } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import mark from "@/app/components/press/brand-ink.svg";
import { SITE, SOCIAL_LINKS } from "@/app/lib/data";
import { COPY } from "@/app/lib/portfolio";

export function Footer() {
  return (
    <footer className="site-footer section-shell">
      <div className="footer-top">
        <Link className="wordmark" href="/#hero" aria-label="ParthSpace home">
          <Image unoptimized src={mark} width={40} height={42} alt="" />
        </Link>
        <div className="footer-links">
          {SOCIAL_LINKS.filter((link) => link.label !== "Email").map((link) => (
            <a
              href={link.href}
              key={link.label}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.label}
            </a>
          ))}
        </div>
        <Link className="icon-button" href="/#hero" aria-label="Back to top">
          <ArrowUp size={18} />
        </Link>
      </div>
      <div className="footer-bottom">
        <span>{SITE.year} Parth Goyal</span>
        <span>{COPY.footer}</span>
      </div>
    </footer>
  );
}
