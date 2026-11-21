"use client";

import { useEffect, useRef, useState } from "react";
import {
  Footprints,
  Moon,
  MousePointer2,
  Pause,
  Play,
  Sparkles,
  Cat,
  X,
  SlidersHorizontal,
} from "lucide-react";
import {
  canActivateNeko,
  NEKO_ASSETS,
  NEKO_PROVENANCE,
  NekoController,
  type NekoAssets,
  type NekoMode,
} from "../../lib/neko";

export type NekoDemoProps = { assets?: NekoAssets; className?: string };

export function NekoDemo({
  assets = NEKO_ASSETS,
  className = "",
}: NekoDemoProps) {
  if (!canActivateNeko(assets)) {
    return (
      <div className={`neko-demo ${className}`} data-neko-state="blocked">
        <p className="neko-status">Browser preview</p>
        <h3>Meet Neko</h3>
        <div className="neko-demo-stage" data-neko-state="blocked">
          <p className="neko-status" role="status">
            {assets.blockedReason || NEKO_ASSETS.blockedReason}
          </p>
        </div>
        <p className="neko-credit">
          Artwork by{" "}
          <a
            href={NEKO_PROVENANCE.source}
            target="_blank"
            rel="noopener noreferrer"
          >
            {NEKO_PROVENANCE.artist}
          </a>
          .
        </p>
      </div>
    );
  }
  return (
    <NekoSurface
      key={JSON.stringify(assets)}
      assets={assets}
      className={className}
    />
  );
}

function NekoSurface({
  assets,
  className = "",
  global = false,
}: NekoDemoProps & { assets: NekoAssets; global?: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLSpanElement>(null);
  const controller = useRef<NekoController | null>(null);
  const dragging = useRef(false);
  const [load, setLoad] = useState<"loading" | "ready" | "failed">("loading");
  const [mode, setMode] = useState<NekoMode>("roam");
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const simulation = new NekoController(global ? { ...assets, width: 96, height: 96 } : assets);
    simulation.setMode("roam");
    simulation.setRoamingFloor(global);
    if (global) simulation.setPosition({ x: 24, y: Math.max(90, window.innerHeight - assets.height - 64) });
    controller.current = simulation;
    let disposed = false;
    let raf = 0;
    let previous = 0;
    let visible = true;
    let lastFrame: string | null = null;
    let removeListeners = () => {};
    const pending: HTMLImageElement[] = [];
    const loaded = new Set<string>();
    const requests = new Map<string, Promise<void>>();
    const loadFrame = (url: string): Promise<void> => {
      const existing = requests.get(url);
      if (existing) return existing;
      const request = new Promise<void>((resolve, reject) => {
        const image = new Image();
        pending.push(image);
        image.onload = () => {
          if (image.naturalWidth > 0) {
            loaded.add(url);
            resolve();
          } else reject(new Error("Empty sprite"));
        };
        image.onerror = () => reject(new Error("Sprite unavailable"));
        image.src = url;
      });
      requests.set(url, request);
      return request;
    };
    const fail = () => {
      if (disposed) return;
      disposed = true;
      window.cancelAnimationFrame(raf);
      removeListeners();
      if (sprite.current) sprite.current.hidden = true;
      setLoad("failed");
    };
    // Warm all small runtime clips so turns never briefly hide the sprite.
    const ready = Promise.all(
      [
        ...new Set([
          ...assets.clips.idle!.frames,
          ...assets.clips.walk!.frames,
          ...(assets.clips.sleep?.frames ?? []),
          ...(assets.clips.yawn?.frames ?? []),
        ]),
      ].map(loadFrame),
    );

    ready
      .then(() => {
        if (disposed || !stage.current || !sprite.current) return;
        setLoad("ready");
        const root = stage.current;
        const art = sprite.current;
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const coarse = window.matchMedia("(pointer: coarse)");
        const move = (event: PointerEvent) => {
          if (event.pointerType === "touch" || coarse.matches) return;
          const rect = root.getBoundingClientRect();
          simulation.setPointer({
            x: event.clientX - rect.left,
            y: event.clientY - rect.top + (global ? 80 : 0),
          });
        };
        const leave = () => simulation.setPointer(null);
        let lastObstructionCheck = -250;
        let obstructions: DOMRect[] = [];
        const draw = (now: number) => {
          const snapshot = simulation.tick(
            previous ? now - previous : 0,
            { width: root.clientWidth, height: root.clientHeight },
            media.matches,
          );
          previous = now;
          if (global) {
            if (now - lastObstructionCheck > 200 || now === 0) {
              obstructions = Array.from(document.querySelectorAll<HTMLElement>("a, button, input, textarea, .hero-copy, .gallery-information, .gallery-heading"))
                .filter(node => !node.closest(".neko-companion, [inert]") && getComputedStyle(node).visibility !== "hidden")
                .map(node => node.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0);
              lastObstructionCheck = now;
            }
            const blocked = !dragging.current && obstructions.some(rect => snapshot.x < rect.right + 6 && snapshot.x + art.offsetWidth > rect.left - 6 && snapshot.y < rect.bottom + 6 && snapshot.y + art.offsetHeight > rect.top - 6);
            art.style.opacity = "1";
            art.style.pointerEvents = blocked ? "none" : "auto";
            art.tabIndex = blocked ? -1 : 0;
          }
          art.style.transform = `translate3d(${snapshot.x}px, ${snapshot.y}px, 0)`;
          art.dataset.activity = snapshot.activity;
          art.dataset.direction = snapshot.direction;
          const clip =
            snapshot.activity === "walk"
              ? (assets.directionalWalk?.[snapshot.direction] ??
                assets.clips.walk)
              : (assets.clips[snapshot.activity] ?? assets.clips.idle);
          if (clip && clip.frames.some((frame) => !loaded.has(frame))) {
            void Promise.all(clip.frames.map(loadFrame)).catch(fail);
            return;
          }
          if (lastFrame !== snapshot.frame) {
            art.style.backgroundImage = snapshot.frame
              ? `url("${snapshot.frame}")`
              : "none";
            lastFrame = snapshot.frame;
          }
          art.hidden = !snapshot.frame;
        };
        const animate = (now: number) => {
          raf = 0;
          if (disposed || document.hidden || !visible || media.matches) return;
          draw(now);
          raf = window.requestAnimationFrame(animate);
        };
        const resume = () => {
          window.cancelAnimationFrame(raf);
          raf = 0;
          previous = 0;
          setReduced(media.matches);
          if (document.hidden || !visible) {
            art.hidden = true;
            return;
          }
          draw(0);
          if (!media.matches) raf = window.requestAnimationFrame(animate);
        };
        const target = global ? window : root;
        target.addEventListener("pointermove", move as EventListener, {
          passive: true,
        });
        root.addEventListener("pointerleave", leave);
        document.addEventListener("visibilitychange", resume);
        media.addEventListener("change", resume);
        coarse.addEventListener("change", resume);
        window.addEventListener("resize", resume);
        const observer = new IntersectionObserver((entries) => {
          visible = entries[0]?.isIntersecting ?? false;
          resume();
        });
        observer.observe(root);
        removeListeners = () => {
          observer.disconnect();
          target.removeEventListener("pointermove", move as EventListener);
          root.removeEventListener("pointerleave", leave);
          document.removeEventListener("visibilitychange", resume);
          media.removeEventListener("change", resume);
          coarse.removeEventListener("change", resume);
          window.removeEventListener("resize", resume);
        };
        resume();
      })
      .catch(fail);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(raf);
      removeListeners();
      pending.forEach((image) => {
        image.onload = null;
        image.onerror = null;
      });
      controller.current = null;
    };
  }, [assets, global]);

  const chooseMode = (next: NekoMode) => {
    controller.current?.setMode(next);
    setMode(next);
  };
  const togglePause = () => {
    controller.current?.setPaused(!paused);
    setPaused(!paused);
  };

  return (
    <div
      className={`${global ? "neko-companion" : "neko-demo"} ${className}`}
      data-neko-state={load}
      style={
        global
          ? {
              position: "fixed",
              inset: 0,
              pointerEvents: "none",
              zIndex: 40,
              visibility: load === "ready" ? "visible" : "hidden",
            }
          : undefined
      }
    >
      {!global && <h3>Meet Neko</h3>}
      <div
        className="neko-demo-stage"
        ref={stage}
        style={{
          position: "relative",
          overflow: "hidden",
          ...(global
            ? { width: "100%", height: "100%" }
            : { minHeight: assets.height + 48 }),
        }}
      >
        <span
          ref={sprite}
          hidden
          role="button"
          tabIndex={0}
          aria-label="Pet White Neko"
          title="Pet White Neko"
          className="neko-sprite"
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              controller.current?.react();
            }
          }}
          onClick={() => controller.current?.react()}
          onPointerDown={(event) => {
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            controller.current?.setPaused(true);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId) || !stage.current) return;
            const rect = stage.current.getBoundingClientRect();
            controller.current?.setPosition({ x: event.clientX - rect.left - assets.width / 2, y: event.clientY - rect.top - assets.height / 2 });
          }}
          onPointerUp={(event) => {
            dragging.current = false;
            event.currentTarget.releasePointerCapture(event.pointerId);
            controller.current?.setPaused(paused);
            controller.current?.react();
          }}
          onPointerCancel={() => { dragging.current = false; controller.current?.setPaused(paused); }}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: assets.width,
            height: assets.height,
            pointerEvents: "auto",
            touchAction: "none",
            cursor: "grab",
            backgroundSize: "contain",
            backgroundRepeat: "no-repeat",
            imageRendering: "pixelated",
          }}
        />
        {!global && (
          <p className="neko-status" role="status">
            {load === "failed"
              ? "Preview unavailable: approved artwork could not be loaded."
              : load === "loading"
                ? "Loading approved artwork."
                : reduced
                  ? "Motion reduced"
                  : paused
                    ? "Paused"
                    : mode === "sleep"
                      ? "Resting"
                      : mode === "roam"
                        ? "Roaming"
                        : "Following"}
          </p>
        )}
      </div>
      {load === "ready" && !reduced && (
        <div className="demo-actions">
          <button
            type="button"
            title="Follow"
            aria-label="Follow"
            aria-pressed={mode === "follow"}
            onClick={() => chooseMode("follow")}
          >
            <MousePointer2 size={18} />
          </button>
          <button
            type="button"
            title="Roam"
            aria-label="Roam"
            aria-pressed={mode === "roam"}
            onClick={() => chooseMode("roam")}
          >
            <Footprints size={18} />
          </button>
          {assets.clips.sleep && (
            <button
              type="button"
              title="Rest"
              aria-label="Rest"
              aria-pressed={mode === "sleep"}
              onClick={() => chooseMode("sleep")}
            >
              <Moon size={18} />
            </button>
          )}
          {assets.clips.reaction && (
            <button
              type="button"
              title="React"
              aria-label="React"
              disabled={paused}
              onClick={() => controller.current?.react()}
            >
              <Sparkles size={18} />
            </button>
          )}
          <button
            type="button"
            title={paused ? "Resume" : "Pause"}
            aria-label={paused ? "Resume" : "Pause"}
            aria-pressed={paused}
            onClick={togglePause}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      )}
      {!global && <p className="neko-credit">White Kitten by <a href={NEKO_PROVENANCE.source} target="_blank" rel="noopener noreferrer">{NEKO_PROVENANCE.artist}</a></p>}
    </div>
  );
}

export type NekoCompanionProps = NekoDemoProps & { active?: boolean };

export function NekoCompanion({
  assets = NEKO_ASSETS,
  active = true,
  className,
}: NekoCompanionProps) {
  const [hidden, setHidden] = useState(false);
  const [awake, setAwake] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setAwake(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);
  if (!active || !awake || !canActivateNeko(assets)) return null;
  return (
    <>
    {!hidden && <NekoSurface
      key={JSON.stringify(assets)}
      assets={assets}
      className={`${className ?? ""} ${controlsOpen ? "neko-controls-open" : ""}`}
      global
    />}
    {!hidden && <button type="button" className="neko-settings icon-button" title="Neko controls" aria-label="Neko controls" aria-expanded={controlsOpen} onClick={() => setControlsOpen(!controlsOpen)}><SlidersHorizontal size={16} /></button>}
    <button type="button" className="neko-visibility icon-button" aria-label={hidden ? "Show White Neko" : "Hide White Neko"} title={hidden ? "Show White Neko" : "Hide White Neko"} onClick={() => setHidden(!hidden)}>
      {hidden ? <Cat size={20} /> : <X size={18} />}
    </button>
    </>
  );
}
