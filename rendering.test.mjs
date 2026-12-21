import assert from "node:assert/strict";
import * as T from "three";
import { Run, Track } from "./rally.ts";
import { SnowSystem } from "./snow.ts";
import { AdaptiveResolution, preset, profiles } from "./profiles.ts";
import { batch } from "./world.ts";
assert.equal(preset("auto", true), profiles.low);
assert.equal(preset("auto", false), profiles.medium);
for (const [q, profile] of Object.entries(profiles))
  assert.equal(preset(q, true), profile);
const adaptive = new AdaptiveResolution();
for (let i = 0; i < 60; i++) adaptive.measure(30, 16.67);
assert.equal(adaptive.scale, 0.9);
for (let i = 0; i < 30; i++) assert.equal(adaptive.measure(30, 16.67), false);
for (let i = 0; i < 270; i++) adaptive.measure(30, 16.67);
assert.ok(adaptive.scale < 0.61 && !adaptive.economy);
for (let i = 0; i < 90; i++) adaptive.measure(30, 16.67);
assert.ok(adaptive.economy);
const geometry = new T.BoxGeometry();
const root = new T.Group(),
  scene = new T.Scene();
for (const opacity of [0.27, 0.63]) {
  const mat = new T.MeshPhysicalMaterial({
    color: 0xabcdff,
    clearcoat: 0.65,
    transparent: true,
    opacity,
    map: new T.Texture(),
  });
  for (let i = 0; i < 3; i++) root.add(new T.Mesh(geometry, mat));
}
batch(root, scene);
assert.equal(scene.children.length, 2);
assert.deepEqual(
  scene.children.map((o) => o.material.opacity),
  [0.27, 0.63],
);
for (const part of scene.children) {
  assert.ok(
    part.material.map &&
      part.material.transparent &&
      part.material.clearcoat === 0.65,
  );
  assert.equal(part.count, 3);
}
const track = new Track(9);
const masks = Object.values(profiles).map((p) => {
  const mask = new SnowSystem();
  mask.reset(p.rank);
  return mask;
});
const runs = masks.map(() => new Run(track, 0, [], 1, false, [3]));
const baseline = new Run(track, 0, [], 1, false, [3]);
for (let i = 0; i < 105; i++) {
  const input = { gas: 1, turn: Math.sin(i / 25) * 0.16, brake: false };
  baseline.step(input);
  for (const [index, run] of runs.entries()) {
    run.step(input);
    masks[index].step(run);
    for (const prop of [
      "d",
      "x",
      "y",
      "vd",
      "vx",
      "speed",
      "roll",
      "pitch",
      "health",
      "coins",
      "time",
    ])
      assert.equal(run[prop], baseline[prop], prop);
  }
}
const mask = masks[3],
  run = runs[3];
mask.reset();
const stamp = (d) => {
  run.d = d;
  run.air = false;
  run.road = 1;
  run.wheels.forEach((w) => (w.contact = true));
  mask.step(run);
};
stamp(31.3);
stamp(32.4);
const original = mask.data.slice();
for (let k = 0; k < 4; k++)
  assert.ok(
    original.some((v, i) => i % 4 === k && v > 0),
    "missing mask channel " + k,
  );
stamp(31.3);
assert.ok(mask.data.some((v, i) => i % 4 === 0 && v > original[i]));
mask.reset();
assert.ok(!mask.data.some(Boolean));
for (const m of masks) m.dispose();
console.log(
  "Profiles, adaptive resolution, instanced materials, simulation parity, snow tiles and reverse passes passed",
);
