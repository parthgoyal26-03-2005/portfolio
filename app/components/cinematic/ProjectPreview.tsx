"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import type { Work } from "@/app/lib/portfolio";

export function ProjectPreview({ work, onDismiss }: { work: Work; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1);

  useLayoutEffect(() => {
    const element = dialog.current!;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <dialog ref={dialog} className="project-preview" aria-labelledby="preview-title" onClose={onDismiss} onClick={event => {
      if (event.target === event.currentTarget) dialog.current?.close();
    }}>
      <div className="preview-content">
        <header className="preview-toolbar">
          <h2 id="preview-title">{work.title}</h2>
          <div className="preview-tools">
            <button type="button" className="icon-button" aria-label="Zoom out" title="Zoom out" disabled={zoom === 1} onClick={() => setZoom(value => Math.max(1, value - 0.25))}><Minus size={18} /></button>
            <output aria-live="polite">{Math.round(zoom * 100)}%</output>
            <button type="button" className="icon-button" aria-label="Zoom in" title="Zoom in" disabled={zoom === 2} onClick={() => setZoom(value => Math.min(2, value + 0.25))}><Plus size={18} /></button>
            <button type="button" className="icon-button" aria-label="Reset zoom" title="Reset zoom" onClick={() => setZoom(1)}><RotateCcw size={17} /></button>
            <button type="button" className="icon-button preview-close" aria-label="Close project preview" title="Close preview" autoFocus onClick={() => dialog.current?.close()}><X size={21} /></button>
          </div>
        </header>
        <div className="preview-viewport" tabIndex={0} aria-label={`${work.title} screenshot`}>
          <div className="preview-image" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
            <Image src={work.image!} alt={work.imageAlt!} fill unoptimized sizes="100vw" className="preview-full-image" />
          </div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
