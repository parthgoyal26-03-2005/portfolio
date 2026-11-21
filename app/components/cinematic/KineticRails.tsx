"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { KINETIC_TOOLKIT } from "@/app/lib/toolkit";
import styles from "./kinetic-rails.module.css";

const split = Math.ceil(KINETIC_TOOLKIT.length / 2);
const rows = [KINETIC_TOOLKIT.slice(0, split), KINETIC_TOOLKIT.slice(split)];

export function KineticRails({ headingId = "skills-title" }: { headingId?: string }) {
  const rails = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = rails.current!;
    const observer = new IntersectionObserver(([entry]) => { element.dataset.visible = String(entry.isIntersecting); });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div className={styles.toolkit} data-kinetic-toolkit>
    <div className={styles.heading}>
      <div><p className="eyebrow">The toolkit</p><h2 id={headingId} className={styles.title}><span data-toolkit-title>Skills & tools<span className="brand-stop">.</span></span></h2></div>
    </div>
    <div ref={rails} className={styles.rails} data-visible="false">
      {rows.map((row, index) => <div className={styles.viewport} data-rail-viewport key={index} tabIndex={0} role="region" aria-label={`Technology logos, row ${index + 1}`}>
        <div className={`${styles.track} ${index === 1 ? styles.reverse : ""}`} data-rail-track>
          {[0, 1].map(copy => <ul className={styles.group} key={copy} aria-hidden={copy === 1 ? true : undefined}>
            {row.map(item => <li className={styles.tech} key={item.id} data-technology={item.id} title={`${item.name} / ${item.group}`}>
              <Image src={`/tech/${item.logo}.svg`} alt="" width={44} height={44} className={item.light ? styles.lightLogo : undefined} loading="eager" unoptimized />
              <span>{item.name}</span>
            </li>)}
          </ul>)}
        </div>
      </div>)}
    </div>
  </div>;
}
