import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

// Transpile in memory: no new test dependency, generated files, or artwork.
const manifest = readFileSync(new URL("../../../public/neko/manifest.json", import.meta.url), "utf8");
const source = readFileSync(new URL("../../lib/neko.ts", import.meta.url), "utf8").replace('import manifest from "../../public/neko/manifest.json";', `const manifest = ${manifest};`);
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { NEKO_ASSETS, NEKO_PROVENANCE, NekoController, canActivateNeko, nekoFrameIndex } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const clip = (name, loop = true) => ({ frames: [`/test-only/${name}-0.webp`, `/test-only/${name}-1.webp`], fps: 10, loop });
const approved = () => ({ ...NEKO_ASSETS, enabled: true, integrationAuthorized: true,
  approvalReference: "synthetic test fixture, not artwork approval", width: 32, height: 32,
  clips: { idle: clip("idle"), walk: clip("walk"), sleep: clip("sleep"), reaction: clip("reaction", false) } });
const bounds = { width: 300, height: 200 };

test("White uses real local runtime frames in every supported direction", () => {
  assert.equal(canActivateNeko(NEKO_ASSETS), true);
  assert.equal(Object.keys(NEKO_ASSETS.directionalWalk).length, 8);
  const clips = [...Object.values(NEKO_ASSETS.clips), ...Object.values(NEKO_ASSETS.directionalWalk)];
  for (const clip of clips) for (const frame of clip.frames) {
    assert.ok(readFileSync(new URL(`../../../public${frame}`, import.meta.url)).length > 0);
  }
});

test("approval, dimensions, idle and walk clips are required independently", () => {
  assert.equal(canActivateNeko(approved()), true);
  for (const patch of [{ enabled: false }, { integrationAuthorized: false }, { approvalReference: " " },
    { width: NaN }, { height: 0 }, { clips: { idle: clip("idle") } },
    { clips: { ...approved().clips, walk: { ...clip("walk"), fps: 0 } } },
    { clips: { ...approved().clips, idle: { ...clip("idle"), frames: ["https://unapproved.invalid/frame.webp"] } } }]) {
    assert.equal(canActivateNeko({ ...approved(), ...patch }), false);
  }
});

test("runtime timing loops and one-shot timing holds the last frame", () => {
  assert.equal(nekoFrameIndex(clip("idle"), 100), 1);
  assert.equal(nekoFrameIndex(clip("idle"), 200), 0);
  assert.equal(nekoFrameIndex(clip("reaction", false), 1000), 1);
  assert.equal(nekoFrameIndex(clip("idle"), NaN), 0);
});

test("invalid dimensions remain inert without corrupting coordinates", () => {
  const c = new NekoController({ ...approved(), width: NaN });
  const state = c.tick(100, bounds);
  assert.equal(state.active, false);
  assert.equal(state.frame, null);
  assert.equal(state.x, 0);
  assert.equal(state.y, 0);
});

test("gentle walking accelerates smoothly and does not exceed its configured speed", () => {
  const c = new NekoController(approved(), .067);
  c.setPointer({ x: 300, y: 45 });
  const first = c.tick(50, bounds);
  const second = c.tick(50, bounds);
  assert.ok(second.x - first.x > first.x);
  for (let i = 0, previous = second; i < 25; i++) {
    const current = c.tick(50, bounds);
    assert.ok(Math.hypot(current.x - previous.x, current.y - previous.y) <= 3.351);
    previous = current;
  }
});

test("responsive follow runs at a distance and brakes to a stable stop without crossing its target", () => {
  const c = new NekoController(approved(), .067);
  const viewport = { width: 1440, height: 900 };
  c.setPointer({ x: 1300, y: 16 });
  let state = c.tick(16, viewport, false, true);
  const first = state.x;
  const activities = new Set([state.activity]);
  state = c.tick(16, viewport, false, true);
  assert.ok(state.x - first > first, "accelerates from rest");
  activities.add(state.activity);
  for (let i = 0; i < 110; i++) {
    const next = c.tick(16, viewport, false, true);
    assert.ok(next.x >= state.x && next.x <= 1284);
    assert.ok(next.x - state.x <= 16.81);
    state = next;
    activities.add(state.activity);
  }
  assert.deepEqual([...activities], ["walk", "run", "idle"]);
  assert.ok(state.x >= 1277);
  c.setPointer({ x: 1298, y: 18 });
  assert.deepEqual(c.tick(16, viewport, false, true), state, "ignores tiny input jitter at rest");
});

test("responsive tracking agrees across refresh rates and preserves direction during a reversal", () => {
  const viewport = { width: 1800, height: 950 };
  const start = () => {
    const c = new NekoController(approved(), .067);
    c.setPointer({ x: 1680, y: 630 });
    return c;
  };
  const samples = [30, 60, 120].map(hz => {
    const c = start();
    let state;
    for (let i = 0; i < hz; i++) state = c.tick(1000 / hz, viewport, false, true);
    return state;
  });
  assert.ok(samples[0].x > 900, "covers most of the distance within a second");
  for (const sample of samples.slice(1)) {
    assert.ok(Math.hypot(sample.x - samples[0].x, sample.y - samples[0].y) < 7);
  }
  const c = start();
  let state;
  for (let i = 0; i < 36; i++) state = c.tick(16, viewport, false, true);
  const before = state;
  c.setPointer({ x: -60, y: -60 });
  const turning = c.tick(16, viewport, false, true);
  assert.ok(turning.x > before.x, "retains momentum briefly during an abrupt reversal");
  for (let i = 0; i < 110; i++) {
    state = c.tick(16, viewport, false, true);
    assert.ok(state.x >= 0 && state.y >= 0);
  }
  assert.ok(Math.hypot(state.x, state.y) <= 6.01);
  assert.equal(state.activity, "idle");
});

test("verified variable frame durations override FPS", () => {
  const c = { ...clip("idle"), durationsMs: [75, 225] };
  assert.equal(nekoFrameIndex(c, 74), 0);
  assert.equal(nekoFrameIndex(c, 75), 1);
  assert.equal(nekoFrameIndex(c, 299), 1);
  assert.equal(nekoFrameIndex(c, 300), 0);
  assert.equal(canActivateNeko({ ...approved(), clips: { ...approved().clips, idle: { ...c, durationsMs: [0, 225] } } }), false);
});

test("follow moves within bounds and settles, pointer leaving stops pursuit", () => {
  const c = new NekoController(approved());
  c.setPointer({ x: 250, y: 100 });
  assert.equal(c.tick(100, bounds).activity, "walk");
  for (let i = 0; i < 40; i++) c.tick(100, bounds);
  assert.equal(c.tick(100, bounds).activity, "idle");
  c.setPointer(null);
  const still = c.tick(100, bounds);
  const next = c.tick(100, bounds);
  assert.equal(next.x, still.x);
  assert.equal(next.y, still.y);
  assert.equal(next.activity, "idle");
  assert.equal(c.tick(100, { width: 10, height: 10 }).x, 0);
});

test("directional clips are used without inventing or flipping frames", () => {
  const assets = { ...approved(), directionalWalk: { east: clip("east") } };
  const c = new NekoController(assets);
  c.setPointer({ x: 200, y: 16 });
  assert.equal(c.tick(100, bounds).frame, "/test-only/east-0.webp");
});

test("roam, sleep, reactions and return to prior mode", () => {
  const c = new NekoController(approved());
  c.setMode("roam");
  assert.equal(c.tick(100, bounds).activity, "walk");
  c.setMode("sleep");
  assert.equal(c.tick(100, bounds).activity, "sleep");
  c.react();
  assert.equal(c.tick(50, bounds).activity, "reaction");
  c.tick(100, bounds);
  assert.equal(c.tick(100, bounds).activity, "sleep");
});

test("pause and reduced motion freeze movement; reduced motion shows idle", () => {
  const c = new NekoController(approved());
  c.setPointer({ x: 300, y: 200 });
  const initial = c.tick(100, bounds);
  c.setPaused(true);
  assert.deepEqual(c.tick(100, bounds), initial);
  c.setPaused(false);
  const reduced = c.tick(100, bounds, true);
  assert.equal(reduced.x, initial.x);
  assert.equal(reduced.frame, "/test-only/idle-0.webp");
  assert.ok(c.tick(100, bounds).x > reduced.x);
});

test("waking from sleep plays the original yawn clip before resuming roaming", () => {
  const c = new NekoController(NEKO_ASSETS);
  c.setMode("sleep");
  assert.equal(c.tick(100, bounds).activity, "sleep");
  c.setMode("roam");
  assert.equal(c.tick(100, bounds).activity, "yawn");
  for (let i = 0; i < 12; i++) c.tick(100, bounds);
  assert.notEqual(c.tick(100, bounds).activity, "yawn");
});

test("roaming automatically naps, plays the real yawn, and continues without hiding", () => {
  const c = new NekoController(NEKO_ASSETS);
  c.setMode("roam");
  let state;
  for (let i = 0; i < 245; i++) state = c.tick(100, { width: 1440, height: 900 });
  assert.equal(state.activity, "sleep");
  assert.ok(NEKO_ASSETS.clips.sleep.frames.includes(state.frame));
  for (let i = 0; i < 75; i++) state = c.tick(100, { width: 1440, height: 900 });
  assert.equal(state.activity, "yawn");
  for (let i = 0; i < 25; i++) state = c.tick(100, { width: 1440, height: 900 });
  assert.notEqual(state.activity, "sleep");
  assert.ok(state.frame);
  c.setMode("sleep");
  for (let i = 0; i < 400; i++) state = c.tick(100, bounds);
  assert.equal(state.activity, "sleep", "Manual Rest must not wake automatically");
});

test("large gaps are bounded, invalid deltas never corrupt coordinates", () => {
  const c = new NekoController(approved());
  c.setPointer({ x: 10000, y: 10000 });
  const first = c.tick(100000, bounds);
  assert.ok(Math.hypot(first.x, first.y) <= 15.00001);
  assert.equal(c.tick(NaN, bounds).x, first.x);
});

test("disabled React exports render no controls, sprites, or global surface", async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const adapter = readFileSync(new URL("./NekoDemo.tsx", import.meta.url), "utf8");
  const js = ts.transpileModule(adapter, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS } }).outputText;
  const require = createRequire(import.meta.url);
  const controllerModule = { NEKO_ASSETS, NEKO_PROVENANCE, NekoController, canActivateNeko };
  const evaluated = { exports: {} };
  new Function("require", "module", "exports", js)(id => id === "../../lib/neko" ? controllerModule : require(id), evaluated, evaluated.exports);
  const { NekoDemo, NekoCompanion } = evaluated.exports;
  const disabled = { ...NEKO_ASSETS, enabled: false };
  const html = renderToStaticMarkup(React.createElement(NekoDemo, { assets: disabled }));
  assert.match(html, /neko-demo-stage/);
  assert.match(html, /Meet Neko/);
  assert.match(html, /Browser preview/);
  assert.match(html, /companion could not be loaded/);
  assert.match(html, /href="https:\/\/last-tick\.itch\.io\/animated-pixel-kittens-cats-32x32"/);
  assert.match(html, />Last tick<\/a>/);
  assert.doesNotMatch(html, /<button|<img|<span|demo-actions/);
  assert.equal(renderToStaticMarkup(React.createElement(NekoCompanion, { active: true, assets: disabled })), "");
});
