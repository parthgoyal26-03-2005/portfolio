"use client";

import { useEffect, useRef, useState } from "react";

export function useActiveSection() {
  const [active, setActive] = useState("hero");
  const current = useRef("hero");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let next = "hero";
      const story = document.querySelector<HTMLElement>(".cinematic-sequence");
      const storyRect = story?.getBoundingClientRect();
      if (scrollY > 40) {
        if (story?.classList.contains("story-enhanced") && storyRect && storyRect.bottom > innerHeight * 0.4) {
          next = Number(story.dataset.progress || 0) >= 0.30 ? "work" : "hero";
        } else {
          for (const id of ["work", "experience", "about", "contact"]) {
            const element = document.getElementById(id);
            if (element && element.getBoundingClientRect().top <= innerHeight * 0.4) next = id;
          }
        }
      }
      if (next !== current.current) { current.current = next; setActive(next); }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); };
  }, []);
  return active;
}
