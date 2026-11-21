"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { editorialReveal } from "@/app/lib/motion";

export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "default",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: "default" | "depth" | "mask";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    let animation: Animation | undefined;
    const cancel = () => { if (media.matches) animation?.cancel(); };
    media.addEventListener("change", cancel);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (media.matches) { observer.disconnect(); return; }
        const frames = variant === "mask" ? [
          { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)" },
        ] : variant === "depth" ? [
          { opacity: 0.35, transform: "perspective(700px) translate3d(0, 20px, -30px) rotateX(15deg)" },
          { opacity: 1, transform: "perspective(700px) translate3d(0, 0, 0) rotateX(0deg)" },
        ] : [
            { opacity: 0.35, transform: "translateY(18px)" },
            { opacity: 1, transform: "translateY(0)" },
          ];
        animation = element.animate(
          frames,
          { ...editorialReveal, delay, fill: "backwards" },
        );
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(element);
    return () => { observer.disconnect(); animation?.cancel(); media.removeEventListener("change", cancel); };
  }, [delay, variant]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
