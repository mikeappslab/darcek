import assert from "node:assert/strict";
import { Run, Track } from "./rally.ts";
import { ValleyTrack, roads, surface } from "./trails.ts";
import { SnowSystem } from "./snow.ts";
import { soilTyre } from "./runningGear.ts";

const drive = (r, gas = 1, frames = 60, brake = false) => {
  for (let i = 0; i < frames; i++) r.step({ gas, turn: 0, brake });
  return r;
};
function start(kind, slope = 0, kit = [], rear = 0, gas = 1) {
  const tr = new ValleyTrack();
  tr.surface = typeof kind === "function" ? kind : () => kind;
  tr.ground = (_, d) => slope * d;
  tr.grade = () => slope;
  const r = new Run(
    tr,
    0,
    kit,
    1,
    false,
    [],
    [
      { tyre: 0, size: 1 },
      { tyre: rear, size: 1 },
    ],
  );
  Object.assign(r, { y: 0, d: 0, pitch: Math.atan(slope) });
  return drive(r, gas);
}
for (const [kind, slope, special] of [
  [4, 0, 2],
  [5, 0, 4],
  [1, 0.18, 3],
]) {
  const stock = start(kind, slope),
    chained = start(kind, slope, [0]),
    tyres = start(kind, slope, [], special);
  console.log(
    kind,
    slope,
    [stock, chained, tyres].map((r) =>
      [r.speed, r.wheelspin, r.rpm].map((n) => n.toFixed(2)),
    ),
  );
  assert.ok(stock.wheelspin > 2.4 && stock.speed > 0);
  assert.equal(stock.wheels[0].spinSpeed, 0);
  assert.ok(stock.wheels[1].velocity > stock.travelSpeed + 2);
  for (const protectedRun of [chained, tyres]) {
    assert.ok(protectedRun.wheelspin < stock.wheelspin * 0.35);
    assert.ok(protectedRun.speed > stock.speed);
  }
  drive(stock, 0, 10, true);
  assert.equal(stock.wheelspin, 0);
  stock.track.surface = () => 0;
  drive(stock);
  assert.equal(stock.wheelspin, 0);
}
assert.equal(start(0).wheelspin, 0);
assert.equal(start(1, -0.18).wheelspin, 0);
assert.equal(start(1, 0).wheelspin, 0);
assert.ok(start(4, 0, [], 0, -1).wheels[1].spinSpeed < 0);
assert.ok(start(4, 0, [5]).wheels[0].spinSpeed > 0);
const split = start((x) => (x < 0 ? 4 : 0));
assert.ok(split.wheels[1].spinSpeed > 0);
assert.equal(split.wheels[3].spinSpeed, 0);
assert.ok(roads[1].points.some((p) => surface(p.x, p.z).kind === 4));
const lane = new Track(0),
  mask = new SnowSystem(lane),
  r = new Run(lane, 0, [], 1);
mask.reset(0);
lane.surface = (x) => (x < 0 ? 4 : 5);
for (let i = 0; i < 90; i++) {
  r.d = 100 + i * 0.15;
  for (const w of r.wheels) w.velocity = 9;
  mask.step(r);
}
assert.ok(r.wheels[0].mud > 0.9 && r.wheels[0].snow === 0);
assert.ok(r.wheels[2].snow > 0.8 && r.wheels[2].mud === 0);
for (const w of r.wheels) {
  const total = w.mud + w.snow;
  w.velocity = 0;
  for (let i = 0; i < 240; i++) soilTyre(w, 0, 0);
  assert.equal(w.snow + w.mud, total);
  w.velocity = 10;
  for (let i = 0; i < 120; i++) soilTyre(w, 0, 0);
  assert.ok(w.snow + w.mud > 0 && w.snow + w.mud < total);
  for (let i = 0; i < 125; i++) soilTyre(w, 0, 0);
  assert.equal(w.snow + w.mud, 0);
}
mask.dispose();
console.log(
  "Wheelspin, grip aids, split surfaces, reverse, stationary coating and tarmac cleanup passed",
);
