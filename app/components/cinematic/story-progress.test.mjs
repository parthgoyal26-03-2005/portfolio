import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync(new URL("./story-progress.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const { sampleStory, smoothRange, createStoryController, PROJECT_STOPS } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("project stops always resolve in the configured featured project order", () => {
  assert.deepEqual(PROJECT_STOPS.map(p => sampleStory(p).active), [0, 1, 2]);
  assert.equal(sampleStory(PROJECT_STOPS[0]).entrance, 1);
});
test("scroll geometry is bounded, continuous and exactly reversible", () => {
  let last = sampleStory(0);
  for (let step = 1; step <= 10000; step++) {
    const next = sampleStory(step / 10000);
    assert.ok(next.position >= last.position && next.position - last.position < 0.003);
    assert.ok(next.entrance >= 0 && next.entrance <= 1);
    assert.deepEqual(sampleStory((step - 1) / 10000), last);
    last = next;
  }
  assert.equal(last.position, 2);
  assert.equal(smoothRange(-10, 0, 1), 0);
  assert.equal(smoothRange(10, 0, 1), 1);
});
test("controller immediately synchronizes late subscribers and cleans up", () => {
  const controller = createStoryController();
  const seen = [];
  controller.update(0.70);
  const unsubscribe = controller.subscribe(frame => seen.push(frame.active));
  controller.update(0.96);
  controller.update(0.44);
  unsubscribe();
  controller.update(0.70);
  assert.deepEqual(seen, [1, 2, 0]);
  assert.equal(controller.get().active, 1);
});
