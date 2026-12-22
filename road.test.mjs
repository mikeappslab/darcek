import { Track, Run } from "./rally.ts";
import { SnowSystem } from "./snow.ts";
import { snowDepth } from "./roadSurface.ts";
import { visibility } from "./weather.ts";
import { RoadSpray } from "./roadSpray.ts";
import { Group } from "three";
import assert from "node:assert/strict";

const village = new Track(0),
  storm = new Track(13);
const cleared = new SnowSystem(village);
const setUp = (t, gear) => {
  const r = new Run(t, 0, [], 1, false, gear);
  r.lowering = true;
  r.bladeLift = 0;
  r.wheels.forEach((w) => (w.contact = true));
  r.air = false;
  r.vd = 14;
  return r;
};
function drive(mask, r, from = 80, fx = null, reduced = false) {
  const load = [0, 0];
  for (let i = 0; i < 120; i++) {
    r.d = from + (i * 14) / 60;
    r.road = r.track.road(r.d);
    mask.step(r);
    fx?.step(r, mask, reduced);
    for (let k = 0; k < 2; k++) load[k] += mask.spray[k];
  }
  return load;
}
assert.equal(village.road(100), 0);
assert.ok(snowDepth(village, 0, 100) > 0.5);
assert.equal(snowDepth(village, 0, 1), 0);
assert.ok(snowDepth(new Track(1, undefined, true), 0, 24) > 0);
for (let rank = 0; rank <= 3; rank++) {
  cleared.reset(rank);
  assert.equal(cleared.grid.value.z, [8, 12, 16, 16][rank]);
  const r = setUp(village, [3]);
  const floor = village.ground(0, 100);
  // Before the renderer first uploads a fresh mask, partial updates must
  // not leave old pixels on the GPU after a race restart.
  cleared.texture.onUpdate(cleared.texture);
  const root = new Group(),
    fx = new RoadSpray(root);
  const first = drive(cleared, r, 80, fx, rank === 0);
  assert.ok(first.every((n) => n > 40));
  assert.ok(cleared.texture.updateRanges.length);
  assert.ok(
    cleared.texture.updateRanges.every(
      ({ start, count }) =>
        start >= 0 &&
        count === 16 * cleared.grid.value.z * 4 &&
        start + count <= cleared.data.length,
    ),
  );
  for (let d = 85; d <= 107; d += 0.0625)
    assert.equal(cleared.remaining(village, 0, d), 0);
  assert.equal(cleared.remaining(village, 2, 100), 0);
  for (const side of [-1, 1]) assert.ok(cleared.hasBank(2.5 * side, 100));
  assert.equal(village.ground(0, 100), floor);
  assert.equal(r.vd, 14);
  fx.draw(r, cleared, r.d, false, rank === 0);
  const points = root.children.find((p) => p.isPoints);
  assert.ok(points.geometry.drawRange.count > 0);
  assert.ok(points.geometry.drawRange.count <= [48, 310, 480, 640][rank]);
  const second = drive(cleared, r, 80, fx);
  assert.ok(
    second.every((n) => n === 0),
    JSON.stringify({ rank, first, second }),
  );
  fx.draw(r, cleared, r.d, false, rank === 0);
  assert.equal(points.geometry.drawRange.count, 0);
  r.x = 1.5;
  const [left, right] = drive(cleared, r);
  assert.ok(right > left + 10);
  fx.dispose();
  cleared.reset();
  assert.equal(cleared.remaining(village, 0, 100), snowDepth(village, 0, 100));
  assert.equal(cleared.flow, 0);
  assert.equal(cleared.texture.updateRanges.length, 0);
}
// All six chassis scales must leave their banks outside the blade's
// footprint, including on the coarsest grid.
for (let rank = 0; rank < 4; rank++) {
  for (let vehicle = 0; vehicle < 6; vehicle++)
    for (const blade of [0, 3, 6, 7]) {
      cleared.reset(rank);
      const r = new Run(village, vehicle, [], 1, false, [blade]);
      r.lowering = true;
      r.bladeLift = 0;
      r.wheels.forEach((w) => (w.contact = true));
      r.vd = 14;
      assert.ok(drive(cleared, r).every((n) => n > 40));
      assert.deepEqual(drive(cleared, r), [0, 0]);
      cleared.reset(rank);
      r.toggleBlade();
      assert.deepEqual(drive(cleared, r), [0, 0]);
      assert.ok(cleared.remaining(village, 0, 100) > 0.5);
      assert.equal(cleared.flow, 0);
    }
}
cleared.reset();
// The starter tractor scales its tools to 94% of their nominal spans.
for (const [id, halfWidth] of [[6, 1.45], [0, 1.8], [3, 2.33], [7, 2.65]]) {
  cleared.reset(3);
  const tool = setUp(village, [id]);
  drive(cleared, tool);
  for (const sign of [-1, 1]) {
    const edge = halfWidth * 0.94;
    assert.equal(cleared.remaining(village, sign * (edge - 0.1), 100), 0);
    assert.ok(cleared.remaining(village, sign * (edge + 0.15), 100) > 0);
  }
}
cleared.reset();
const standard = setUp(village, [0]);
drive(cleared, standard);
assert.ok(cleared.hasBank(1.95, 100));
assert.equal(cleared.remaining(village, 0, 100), 0);
assert.ok(cleared.remaining(village, 2.1, 100) > 0);
for (const opts of [
  { gear: [] },
  { air: true },
  { recover: 1 },
  { vd: -2 },
  { vd: 0 },
]) {
  cleared.reset();
  const r = Object.assign(setUp(village, [3]), opts);
  assert.deepEqual(drive(cleared, r), [0, 0]);
  assert.ok(cleared.remaining(village, 0, 100) > 0.5);
}
const farm = new Track(1),
  mud = setUp(farm, [3]);
cleared.reset(1);
assert.equal(farm.road(253), 4);
for (let n = 0; n < 2; n++) assert.deepEqual(drive(cleared, mud, 227), [0, 0]);
assert.ok(cleared.data.some((v, i) => i % 4 === 0 && v > 0));
assert.equal(cleared.remaining(farm, 1.25, 249), 0);
cleared.dispose();
const branch = village.shortcut,
  mid = (branch.fork + branch.merge) / 2;
const side = new SnowSystem(branch),
  rr = setUp(village, [3]);
rr.track = branch;
assert.ok(side.remaining(branch, 0, mid) > 0);
drive(side, rr, mid - 15);
assert.equal(side.remaining(branch, 0, mid), 0);
side.dispose();
const severe = visibility(storm, 745, 4.466, false),
  calm = visibility(storm, 0, 4.466, false);
assert.ok(
  severe.far >= 37 && severe.far < 48 && severe.near >= 4 && calm.far > 150,
);
assert.ok(visibility(storm, 745, 4.466, true).far >= 57);
assert.ok(visibility(storm, 745, 4.466, false, 70).far < 49);
for (let i = 0; i < 16; i++) {
  const t = new Track(i);
  for (const lane of [t, t.shortcut]) {
    for (const d of [
      t.fork,
      t.merge,
      ...lane.ramps.map((j) => j.at),
      ...(i === 6 ? [t.event] : []),
    ])
      assert.ok(visibility(lane, d, 7, false).far >= 97);
  }
}
console.log(
  "Plough widths, repeat passes, one-sided loading, spray, mud, restarts, shortcuts and storm sightlines passed",
);
