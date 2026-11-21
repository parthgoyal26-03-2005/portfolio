"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function DepthSurface({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce), (pointer: coarse)",
    );
    let frame = 0;
    let x = 0,
      y = 0;
    function reset() {
      cancelAnimationFrame(frame);
      node!.style.transform = "";
    }
    function move(event: PointerEvent) {
      if (media.matches) return;
      const rect = node!.getBoundingClientRect();
      x = (event.clientX - rect.left) / rect.width - 0.5;
      y = (event.clientY - rect.top) / rect.height - 0.5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node!.style.transform = `perspective(1400px) rotateX(${-y * 3}deg) rotateY(${x * 3}deg)`;
      });
    }
    node.addEventListener("pointermove", move, { passive: true });
    node.addEventListener("pointerleave", reset);
    media.addEventListener("change", reset);
    return () => {
      reset();
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", reset);
      media.removeEventListener("change", reset);
    };
  }, []);
  return (
    <div ref={element} className={`depth-surface ${className}`}>
      {children}
    </div>
  );
}
