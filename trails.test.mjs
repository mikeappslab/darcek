import assert from "node:assert/strict";
import {
  Driver,
  restore,
  canTransfer,
  route,
  stops,
  roads,
  height,
  surface,
  jobs,
  completeLeg,
  dist,
  payout,
} from "./trails.ts";
import { locker, equipment, trailers } from "./trailers.ts";
const loan = equipment(locker(), 2);
loan.loaded = true;
const fresh = () => restore(undefined, 0, structuredClone(loan));
const driver = (r, blocked = () => false) =>
  new Driver(r, [], [], undefined, blocked);
const trip = () => ({
  id: 3,
  leg: 1,
  left: 14,
  condition: 83,
  phase: 0,
  elapsed: 0,
  cleared: [],
});
for (const e of roads)
  for (const p of e.points) {
    assert.ok(surface(p.x, p.z).distance < 0.001);
    assert.ok(Number.isFinite(height(p.x, p.z)));
  }
for (const a of stops.filter((s) => !s.secret))
  for (const b of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13]) {
    const path = route(a, b, [], loan);
    assert.ok(dist(path.at(-1), stops[b]) < 0.001);
    for (const p of path)
      assert.ok(
        !roads.some((e) => e.secret && e.points.slice(1, -1).includes(p)),
      );
  }
const island = stops[11];
assert.ok(route(stops[1], 2, [1], loan).some((p) => dist(p, island) < 1));
assert.ok(!route(stops[8], 4, [2], loan).some((p) => dist(p, stops[10]) < 1));
assert.ok(route(stops[8], 4, [2]).some((p) => dist(p, stops[10]) < 1));
const r = fresh();
r.trip = trip();
const d = driver(r);
for (let i = 0; i < 80; i++) d.step(1 / 60, -1, 0.24, false);
assert.ok(r.z > 347 && r.tail !== r.yaw);
for (let i = 0; i < 80; i++) d.step(1 / 60, 0, 0, true);
assert.ok(!d.v);
r.found = [1, 2];
Object.assign(r, { x: -86, z: -390 });
r.trip.phase = 2;
r.trip.elapsed = 1.5;
const saved = JSON.parse(JSON.stringify(r));
const resumed = restore(saved, 4);
assert.deepEqual(resumed, r);
const recovered = driver(resumed, (_, z) => z < -380);
assert.ok(resumed.z >= -380);
assert.equal(recovered.v, 0);
assert.deepEqual(resumed.trip, r.trip);
assert.deepEqual(resumed.tow, r.tow);
const pay = payout(resumed.trip);
assert.equal(completeLeg(resumed), pay);
assert.ok(!restore(JSON.parse(JSON.stringify(resumed)), 5).trip);
assert.equal(payout({ ...trip(), condition: 0, left: 0 }), jobs[3].pay);
const reverse = fresh();
Object.assign(reverse, { trip: trip(), x: 260, z: 222, yaw: 0, tail: 0 });
const truck = driver(reverse);
for (let i = 0; i < 260 && !canTransfer(reverse); i++)
  truck.step(1 / 60, -1, 0, false);
assert.ok(canTransfer(reverse));
reverse.tail = 1;
assert.ok(!canTransfer(reverse));
console.log(
  "GPS, secrets, loaded reversing, parking, recovery, resume and payment checks passed",
);

// Compare both real controllers on identical, straight test surfaces. Turn
// on flat ground, then climb without steering so the grade axes coincide.
import { Run, Track } from "./rally.ts";
let maxHitchError = 0;
const testTrack = new Track(0);
testTrack.ramps = [];
testTrack.hazards = [];
testTrack.indexHazards();
testTrack.prizes = [];
testTrack.swarms = [];
testTrack.bend = testTrack.heading = testTrack.weather = () => 0;
testTrack.width = () => 500;
testTrack.danger = testTrack.inJunction = () => false;
testTrack.point = (x, d) => ({ x, z: -d, a: 0 });
testTrack.project = ({ x, z }) => ({ x, d: -z, a: 0 });
testTrack.metric = () => 1;
for (let vehicle = 0; vehicle < 6; vehicle++)
  for (const [kind, slope] of [
    [0, 0],
    [1, 0.18],
    [2, 0],
    [3, 0],
    [5, 0],
    [6, 0],
  ])
    for (const loaded of [false, true]) {
      const kit = loaded ? [0, 1, 3] : [];
      const tow = loaded ? structuredClone(loan) : undefined;
      const r = restore(undefined, vehicle, tow);
      Object.assign(r, { x: 0, z: 0 });
      const valley = new Driver(r, [], kit, undefined, () => false);
      for (const lane of [testTrack, valley.run.track]) {
        lane.surface = () => kind;
        lane.ground = (_, d) => d * slope;
        lane.grade = () => slope;
        lane.weather = () => 0;
      }
      Object.assign(valley.run, { pitch: 0, roll: 0, y: 0 });
      valley.run.tow?.update(valley.run, 1 / 60, true);
      const story = new Run(
        testTrack,
        vehicle,
        kit,
        1,
        false,
        [],
        undefined,
        tow,
      );
      if (tow) story.cargoMass = trailers[tow.index].mass;
      for (let frame = 0; frame < 300; frame++) {
        const turn = !slope && frame > 70 && frame < 94 ? 0.35 : 0;
        const brake = frame >= 120 && frame < 228,
          gas = frame < 120 ? 1 : brake ? 0 : -1;
        story.step({ gas, turn, brake });
        valley.step(1 / 60, gas, turn, brake);
        const b = valley.run;
        for (const field of [
          "speed",
          "x",
          "d",
          "yaw",
          "roll",
          "bodyLean",
          "pitch",
          "rpm",
          "driveGear",
          "transfer",
        ]) {
          assert.ok(
            Math.abs(story[field] - b[field]) < 1e-6,
            `${field} on ${kind} frame ${frame}: ${story[field]} vs ${b[field]}`,
          );
        }
        if (tow)
          maxHitchError = Math.max(
            maxHitchError,
            Math.abs(story.tow.current.yaw - b.tow.current.yaw),
          );
        for (let i = 0; i < 4; i++)
          assert.ok(
            Math.abs(story.wheels[i].compression - b.wheels[i].compression) <
              1e-6,
          );
      }
    }
console.log(
  "72 matched Normal and valley runs passed across six tractors, six surfaces and two loads",
);

// The reverse hitch uses vehicle-relative speed instead of a fixed north axis.
assert.ok(maxHitchError < Math.PI / 900);
console.log(
  "Maximum trailer yaw difference in degrees",
  (maxHitchError * 180) / Math.PI,
);

// Full-lock inputs must not tilt the axle plane or unload an inside wheel on flat roads.
let peakLean = 0;
for (let vehicle = 0; vehicle < 6; vehicle++)
  for (const direction of [-1, 1]) {
    const r = new Run(testTrack, vehicle, [], 1, false, []);
    Object.assign(r, { vd: 17, d: 100, y: 0, pitch: 0, roll: 0 });
    testTrack.surface = () => 0;
    testTrack.grade = () => 0;
    testTrack.ground = () => 0;
    for (let i = 0; i < 38; i++) {
      r.step({ gas: 1, turn: direction, brake: false });
      assert.equal(r.roll, 0);
      assert.ok(r.wheels.every((w) => w.contact));
      assert.ok(
        Math.abs(r.wheels[0].compression - r.wheels[2].compression) < 1e-8,
      );
      assert.ok(
        Math.abs(r.wheels[1].compression - r.wheels[3].compression) < 1e-8,
      );
      peakLean = Math.max(peakLean, Math.abs(r.bodyLean));
    }
    assert.ok(r.bodyLean * direction > 0);
    for (let i = 0; i < 90; i++) r.step({ gas: 0, turn: 0, brake: false });
    assert.ok(Math.abs(r.bodyLean) < 0.001);
  }
assert.ok(peakLean <= 0.038);
console.log(
  "Full-lock steering passed both ways on all six tractors. Peak body lean in degrees",
  (peakLean * 180) / Math.PI,
);
