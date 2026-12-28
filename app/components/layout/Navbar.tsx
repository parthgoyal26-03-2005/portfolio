"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Menu, X } from "lucide-react";
import Link from "next/link";
import { NAV_LINKS } from "@/app/lib/data";
import Image from "next/image";
import mark from "@/app/components/press/brand-ink.svg";
import { PROFILE } from "@/app/lib/portfolio";
import { useActiveSection } from "@/app/hooks/useActiveSection";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const active = useActiveSection();
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
      if (event.key !== "Tab") return;
      const links = panel.current?.querySelectorAll<HTMLAnchorElement>("a");
      if (!links?.length) return;
      const first = links[0],
        last = links[links.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        toggle.current?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        toggle.current?.focus();
      } else if (document.activeElement === toggle.current) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    function resize() {
      if (window.innerWidth >= 900) setOpen(false);
    }
    window.addEventListener("keydown", keydown);
    window.addEventListener("resize", resize);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("resize", resize);
    };
  }, [open]);
  function close() {
    setOpen(false);
    toggle.current?.focus();
  }
  return (
    <header className="site-header">
      <nav className="nav-shell" aria-label="Main navigation">
        <Link
          href="/#hero"
          className="wordmark"
          aria-label="ParthSpace home"
          onClick={close}
        >
          <Image unoptimized src={mark} width={35} height={37} alt="" />
        </Link>
        <div className="desktop-links">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={`/${link.href}`}
              aria-current={
                active === link.href.slice(1) ? "location" : undefined
              }
            >
              {link.label}
            </Link>
          ))}
        </div>
        <a className="nav-contact" href={PROFILE.resume} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
          <FileText size={16} aria-hidden="true" /> View Resume
        </a>
        <button
          ref={toggle}
          className="icon-button menu-toggle"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>
      {open && (
        <div
          ref={panel}
          id="mobile-menu"
          className="mobile-menu"
          aria-label="Mobile navigation"
        >
          {NAV_LINKS.map((link, i) => (
            <Link key={link.href} href={`/${link.href}`} onClick={close}>
              <span>0{i + 1}</span>
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
