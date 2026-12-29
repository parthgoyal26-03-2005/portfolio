import manifest from "../../public/neko/manifest.json";

export type NekoDirection =
  | "east"
  | "southeast"
  | "south"
  | "southwest"
  | "west"
  | "northwest"
  | "north"
  | "northeast";
export type NekoMode = "follow" | "roam" | "sleep";
export type NekoActivity = "idle" | "walk" | "run" | "sleep" | "reaction" | "yawn";
export type NekoClip = {
  frames: readonly string[];
  fps: number;
  loop: boolean;
  /** Optional verified per-frame durations take precedence over runtime FPS. */
  durationsMs?: readonly number[];
};
export type NekoAssets = {
  id: string;
  enabled: boolean;
  integrationAuthorized: boolean;
  approvalReference: string | null;
  blockedReason: string;
  width: number;
  height: number;
  clips: Partial<Record<NekoActivity, NekoClip>>;
  directionalWalk?: Partial<Record<NekoDirection, NekoClip>>;
};

const localClip = (clip: NekoClip): NekoClip => ({
  ...clip, frames: clip.frames.map(frame => `/neko/${frame}`),
});

export const NEKO_ASSETS: NekoAssets = {
  id: "kitten-white",
  enabled: true,
  integrationAuthorized: true,
  approvalReference: "User-requested incorporation from cursorfollow_project, 17 November 2026; not a standalone asset pack.",
  blockedReason: "The companion could not be loaded.",
  width: 128,
  height: 128,
  clips: Object.fromEntries(Object.entries(manifest.clips).map(([name, clip]) => [name, localClip(clip)])),
  directionalWalk: Object.fromEntries(Object.entries(manifest.directionalWalk).map(([direction, clip]) => [direction, localClip(clip)])),
};

export const NEKO_PROVENANCE = {
  artist: "Last tick",
  source: "https://last-tick.itch.io/animated-pixel-kittens-cats-32x32",
  record: "cursorfollow_project/docs/verified-assets/PROVENANCE.md",
  timing:
    "Source Aseprite: one 100ms atlas frame, no animation tags. Desktop FPS is runtime tuning, not authored timing.",
  decision:
    "Original runtime frames incorporated into the local portfolio at the user's request. No source atlases or standalone asset pack included; artwork remains credited to Last tick.",
} as const;

export function validNekoClip(clip: NekoClip | undefined): clip is NekoClip {
  return (
    !!clip &&
    clip.frames.length > 0 &&
    Number.isFinite(clip.fps) &&
    clip.fps > 0 &&
    clip.frames.every((frame) => /^\/(?!\/)[^\s"\\]+$/.test(frame)) &&
    (!clip.durationsMs ||
      (clip.durationsMs.length === clip.frames.length &&
        clip.durationsMs.every(
          (duration) => Number.isFinite(duration) && duration > 0,
        )))
  );
}

export function canActivateNeko(assets: NekoAssets): boolean {
  return (
    assets.enabled &&
    assets.integrationAuthorized &&
    !!assets.approvalReference?.trim() &&
    Number.isFinite(assets.width) &&
    assets.width > 0 &&
    Number.isFinite(assets.height) &&
    assets.height > 0 &&
    validNekoClip(assets.clips.idle) &&
    validNekoClip(assets.clips.walk) &&
    Object.values(assets.clips).every(validNekoClip) &&
    Object.values(assets.directionalWalk ?? {}).every(validNekoClip)
  );
}

export function nekoFrameIndex(clip: NekoClip, elapsedMs: number): number {
  if (!validNekoClip(clip)) return 0;
  const durations = clip.durationsMs ?? clip.frames.map(() => 1000 / clip.fps);
  const cycle = durations.reduce((sum, duration) => sum + duration, 0);
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  let remaining = clip.loop ? elapsed % cycle : Math.min(elapsed, cycle);
  for (let index = 0; index < durations.length; index++) {
    if (remaining < durations[index]) return index;
    remaining -= durations[index];
  }
  return durations.length - 1;
}

export type NekoBounds = { width: number; height: number };
export type NekoPoint = { x: number; y: number };
export type NekoSnapshot = NekoPoint & {
  active: boolean;
  activity: NekoActivity;
  direction: NekoDirection;
  frame: string | null;
};

const directions: readonly NekoDirection[] = [
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
  "north",
  "northeast",
];
const finite = (value: number) =>
  Number.isFinite(value) ? Math.max(0, value) : 0;
export const NEKO_NAP_AFTER_MS = 24_000;
export const NEKO_NAP_DURATION_MS = 8_000;

const FOLLOW_REST = 6;
const FOLLOW_START = 10;

/** Viewport pursuit in pixels and seconds, independent of the roaming speed. */
export function advanceNekoFollow(
  position: NekoPoint,
  velocity: NekoPoint,
  target: NekoPoint,
  bounds: NekoBounds,
  deltaMs: number,
) {
  let { x, y } = position;
  let { x: vx, y: vy } = velocity;
  let moving = vx !== 0 || vy !== 0;
  for (let remaining = Math.min(50, finite(deltaMs)); remaining > 0;) {
    // Substeps keep rapid turns and braking stable at different refresh rates.
    const stepMs = Math.min(remaining, 8);
    remaining -= stepMs;
    const dt = stepMs / 1000;
    const dx = target.x - x, dy = target.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance <= (moving ? FOLLOW_REST : FOLLOW_START)) {
      vx = vy = 0;
      break;
    }
    const ux = dx / distance, uy = dy / distance;
    const gap = distance - FOLLOW_REST;
    const speed = Math.min(1050, Math.sqrt(2 * 4400 * gap), gap * 19 + 28);
    const ease = 1 - Math.exp(-dt / 0.055);
    vx += (ux * speed - vx) * ease;
    vy += (uy * speed - vy) * ease;
    if ((vx * ux + vy * uy) * dt >= gap) {
      x += ux * gap;
      y += uy * gap;
      vx = vy = 0;
      break;
    }
    const nextX = x + vx * dt, nextY = y + vy * dt;
    x = Math.min(bounds.width, Math.max(0, nextX));
    y = Math.min(bounds.height, Math.max(0, nextY));
    if (x !== nextX) vx = 0;
    if (y !== nextY) vy = 0;
    moving = true;
  }
  return { position: { x, y }, velocity: { x: vx, y: vy } };
}

/** Pure browser-local simulation: no timers, listeners, storage, or desktop input. */
export class NekoController {
  private position: NekoPoint = { x: 0, y: 0 };
  private pointer: NekoPoint | null = null;
  private mode: NekoMode = "follow";
  private activity: NekoActivity = "idle";
  private direction: NekoDirection = "south";
  private elapsed = 0;
  private roamElapsed = 0;
  private roamIndex = 0;
  private reaction = false;
  private reactionActivity: "reaction" | "yawn" = "reaction";
  private paused = false;
  private roamingFloor = false;
  private roamCycle = 0;
  private automaticSleep = false;
  private readonly activated: boolean;
  private velocity = 0;
  private followVelocity: NekoPoint = { x: 0, y: 0 };

  constructor(readonly assets: NekoAssets, private readonly gentleSpeed?: number) {
    this.activated = canActivateNeko(assets);
  }

  setPointer(point: NekoPoint | null): void {
    this.pointer =
      point && Number.isFinite(point.x) && Number.isFinite(point.y)
        ? { ...point }
        : null;
  }

  setMode(mode: NekoMode): void {
    const waking = (this.mode === "sleep" || this.automaticSleep) && mode !== "sleep";
    this.roamCycle = 0;
    this.automaticSleep = false;
    this.mode = mode;
    this.followVelocity = { x: 0, y: 0 };
    this.reaction = false;
    if (waking && validNekoClip(this.assets.clips.yawn) && !this.paused) {
      this.reactionActivity = "yawn";
      this.reaction = true;
      this.activity = "yawn";
      this.elapsed = 0;
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.velocity = 0;
      this.followVelocity = { x: 0, y: 0 };
    }
  }

  setPosition(point: NekoPoint): void {
    if (Number.isFinite(point.x) && Number.isFinite(point.y)) this.position = { ...point };
  }

  setRoamingFloor(enabled: boolean): void {
    this.roamingFloor = enabled;
  }

  react(): void {
    if (
      !this.activated ||
      !validNekoClip(this.assets.clips.reaction) ||
      this.paused
    )
      return;
    this.reaction = true;
    this.automaticSleep = false;
    this.roamCycle = 0;
    this.reactionActivity = "reaction";
    this.activity = "reaction";
    this.elapsed = 0;
  }

  private clip(): NekoClip | undefined {
    return this.activity === "walk" || this.activity === "run"
      ? (this.assets.directionalWalk?.[this.direction] ??
          this.assets.clips.walk)
      : (this.assets.clips[this.activity] ?? this.assets.clips.idle);
  }

  tick(
    deltaMs: number,
    bounds: NekoBounds,
    reducedMotion = false,
    responsiveFollow = false,
  ): NekoSnapshot {
    const active = this.activated;
    if (!active)
      return {
        ...this.position,
        active: false,
        activity: "idle",
        direction: this.direction,
        frame: null,
      };
    const maxX = Math.max(0, finite(bounds.width) - this.assets.width);
    const maxY = Math.max(0, finite(bounds.height) - this.assets.height);
    this.position.x = Math.min(maxX, Math.max(0, this.position.x));
    this.position.y = Math.min(maxY, Math.max(0, this.position.y));
    const dt = Math.min(100, finite(deltaMs));
    if (reducedMotion) this.followVelocity = { x: 0, y: 0 };
    if (!this.paused && !reducedMotion) {
      let next: NekoActivity = "idle";
      let gaitTime=dt;
      if (this.mode === "roam" && validNekoClip(this.assets.clips.sleep)) {
        this.roamCycle += dt;
        if (this.roamCycle >= NEKO_NAP_AFTER_MS + NEKO_NAP_DURATION_MS) {
          this.roamCycle = 0;
          this.automaticSleep = false;
          if (validNekoClip(this.assets.clips.yawn)) {
            this.reaction = true;
            this.reactionActivity = "yawn";
            this.activity = "yawn";
            this.elapsed = 0;
          }
        } else if (this.roamCycle >= NEKO_NAP_AFTER_MS) this.automaticSleep = true;
      }
      if (this.reaction) {
        const clip = this.assets.clips[this.reactionActivity]!;
        const duration =
          clip.durationsMs?.reduce((sum, ms) => sum + ms, 0) ??
          (clip.frames.length * 1000) / clip.fps;
        if (this.elapsed + dt >= duration) this.reaction = false;
        else next = this.reactionActivity;
      }
      if (!this.reaction && (this.mode === "sleep" || this.automaticSleep) && this.assets.clips.sleep)
        next = "sleep";
      if (!this.reaction && this.mode !== "sleep" && !this.automaticSleep) {
        let target = this.pointer;
        if (this.mode === "roam") {
          this.roamElapsed += dt;
          if (this.roamElapsed >= 3000) {
            this.roamIndex = (this.roamIndex + 1) % 4;
            this.roamElapsed %= 3000;
          }
          const stops = [
            [0.75, 0.5],
            [0.25, 0.75],
            [0.75, 0.25],
            [0.25, 0.25],
          ];
          target = {
            x: maxX * stops[this.roamIndex][0] + this.assets.width / 2,
            y: (this.roamingFloor ? Math.max(0, maxY - 12) : maxY * stops[this.roamIndex][1]) + this.assets.height / 2,
          };
        }
        if (target) {
          const x = Math.min(
            maxX,
            Math.max(0, target.x - this.assets.width / 2),
          );
          const y = Math.min(
            maxY,
            Math.max(0, target.y - this.assets.height / 2),
          );
          const dx = x - this.position.x,
            dy = y - this.position.y;
          const distance = Math.hypot(dx, dy);
          if (responsiveFollow && this.mode === "follow") {
            const chase = advanceNekoFollow(this.position, this.followVelocity, { x, y }, { width: maxX, height: maxY }, dt);
            const movedX = chase.position.x - this.position.x, movedY = chase.position.y - this.position.y;
            this.position = chase.position;
            this.followVelocity = chase.velocity;
            const speed = Math.hypot(chase.velocity.x, chase.velocity.y);
            if (speed > 0 || Math.hypot(movedX, movedY) > 0.4) {
              const angle = Math.atan2(movedY, movedX);
              const offset = angle - directions.indexOf(this.direction) * Math.PI / 4;
              if (Math.abs(Math.atan2(Math.sin(offset), Math.cos(offset))) > Math.PI / 6)
                this.direction = directions[(Math.round(angle / (Math.PI / 4)) + 8) % 8];
              next = speed > (this.activity === "run" ? 315 : 400) ? "run" : "walk";
              // The authorized sheet has directional walks; running uses a quicker cadence.
              gaitTime = dt * (next === "run" ? 1.75 : 1);
            }
          } else if (distance > 4) {
            const speed=this.gentleSpeed;
            if(speed){
              const goal=Math.min(speed,Math.max(.024,distance/650));
              this.velocity+=(goal-this.velocity)*(1-Math.exp(-dt/165));
            }
            const step = Math.min(distance, dt * (speed ? this.velocity : 0.15));
            if(speed)gaitTime=step/.11;
            this.position.x += (dx / distance) * step;
            this.position.y += (dy / distance) * step;
            this.direction =
              directions[
                (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8
              ];
            next = "walk";
          }
        }
      }
      if (next !== "walk") this.velocity = 0;
      if (next !== "walk" && next !== "run") this.followVelocity = { x: 0, y: 0 };
      if (next !== this.activity) {
        const sameGait = (next === "walk" || next === "run") && (this.activity === "walk" || this.activity === "run");
        this.activity = next;
        this.elapsed = sameGait ? this.elapsed + gaitTime : 0;
      } else this.elapsed += gaitTime;
    }
    const activity = reducedMotion ? "idle" : this.activity;
    const clip = reducedMotion ? this.assets.clips.idle : this.clip();
    return {
      ...this.position,
      active,
      activity,
      direction: this.direction,
      frame:
        clip?.frames[nekoFrameIndex(clip, reducedMotion ? 0 : this.elapsed)] ??
        null,
    };
  }
}
