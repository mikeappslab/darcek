import assert from "node:assert/strict";
import { Track, Run, obstacleX } from "./rally.ts";
import { SnowSystem } from "./snow.ts";
import {
  trailers,
  locker,
  claimDelivery,
  equipment,
  prepareJob,
} from "./trailers.ts";
import { pilot } from "./rally.test.mjs";

const idle = { gas: 0, turn: 0, brake: false },
  pedal = { ...idle, gas: 1 };
const garage = locker({
  owned: [-1, 2, 2, 42],
  selected: 2,
  claimed: [44],
  styles: [null, null, { paint: 4, rim: 2, festive: true, lights: false }],
});
assert.deepEqual(garage.owned, [2]);
assert.equal(equipment(garage).style.paint, 4);
assert.equal(equipment(locker({ selected: 0 })), undefined);
assert.equal(equipment(garage, 0).loaded, false);
assert.deepEqual(locker(JSON.parse(JSON.stringify(garage))), garage);
const stages = Array.from({ length: 16 }, (_, i) => new Track(i));
assert.deepEqual(
  stages.flatMap((t, i) =>
    new Run(t, 0, [], 1, false, [0]).workingBlade ? [i + 1] : [],
  ),
  [3, 5, 10, 12, 13, 14, 15, 16],
);
const trial = new Run(
  stages[0],
  0,
  [],
  1,
  true,
  [3],
  undefined,
  equipment(garage),
);
assert.equal(trial.tow, undefined);
const practice = new Run(
  new Track(1, undefined, true),
  0,
  [],
  0,
  true,
  [3],
  undefined,
  equipment(garage),
);
assert.ok(practice.workingBlade && practice.tow);
for (let v = 0; v < 6; v++)
  for (const g of [0, 3]) {
    const r = new Run(stages[2], v, [], 1, false, [g]);
    r.toggleBlade();
    assert.ok(!r.workingBlade);
    for (let n = 0; n < 12; n++) r.step(idle);
    assert.ok(r.bladeLift > 0 && r.bladeLift < 1);
    r.toggleBlade();
    for (let n = 0; n < 13; n++) r.step(idle);
    assert.ok(r.workingBlade);
    r.toggleBlade();
    for (let n = 0; n < 30; n++) r.step(idle);
    assert.equal(r.bladeLift, 1);
    r.fail("fall");
    for (let n = 0; n < 93; n++) r.step(idle);
    assert.equal(r.bladeLift, 1);
  }
function hit(gear, lift, wall) {
  const r = new Run(new Track(9), 0, [], 1, false, gear);
  if (lift) r.toggleBlade();
  const o = r.track.swarms[0].members[0];
  if (wall) {
    o.type = "wall";
    o.kind = undefined;
    o.member = undefined;
  }
  r.track.hazards = [o];
  r.track.swarms = [];
  r.track.indexHazards();
  r.d = o.d - 2;
  r.time = 1;
  r.x = obstacleX(o, 1);
  r.y = r.track.ground(r.x, r.d);
  r.vd = 14;
  r.step(pedal);
  assert.equal(r.impacts.length, 1);
  assert.equal(r.impacts[0].plough, !!gear.length && !lift);
  return r.vd;
}
for (const wall of [true, false]) {
  const base = hit([], false, wall);
  for (const blade of [0, 3]) {
    assert.equal(hit([blade], true, wall), base);
    assert.ok(hit([blade], false, wall) > base);
  }
}
const mask = new SnowSystem(stages[0]);
for (const intensity of [0, 0.16, 0.65, 0.98]) {
  const tr = new Track(0);
  tr.weather = () => intensity;
  const r = new Run(tr, 0, [], 1, false, [3]);
  r.bladeLift = 0;
  r.lowering = true;
  r.vd = 12;
  r.wheels.forEach((w) => (w.contact = true));
  mask.reset(1);
  const depth = mask.remaining(tr, 0, 95);
  function drive(gap = false) {
    let spray = 0;
    mask.disconnect();
    for (let n = 0; n < 185; n++) {
      r.d = 75 + n * 0.2;
      if (gap && (n === 50 || n === 110)) {
        r.toggleBlade();
        r.bladeLift = +!r.lowering;
      }
      mask.step(r);
      spray += mask.spray[0] + mask.spray[1];
    }
    return spray;
  }
  drive(true);
  assert.equal(mask.remaining(tr, 0, 82), 0);
  assert.equal(mask.remaining(tr, 0, 95), depth);
  assert.equal(mask.remaining(tr, 0, 108), 0);
  drive();
  assert.equal(drive(), 0);
  mask.age(tr, 95, 300);
  assert.equal(mask.remaining(tr, 0, 95), 0);
  mask.age(tr, 500, 60 * 38);
  mask.age(tr, 95);
  const ratio = mask.remaining(tr, 0, 95) / depth;
  if (intensity === 0) assert.equal(ratio, 0);
  else if (intensity < 0.2) assert.ok(ratio > 0.08 && ratio < 0.2);
  else if (intensity < 0.9) assert.ok(ratio > 0.4 && ratio < 0.8);
  else assert.equal(ratio, 1);
  assert.equal(drive() > 0, intensity > 0);
  mask.age(tr, 95, 60 * 400);
  assert.equal(mask.remaining(tr, 0, 95), intensity ? depth : 0);
}
mask.dispose();
console.log(
  "Blade starts, travel, reversal, gaps, wall and zombie contacts, recovery, clear, light, heavy and blizzard refill passed",
);
function start(v, index, owned = false) {
  const tr = new Track(trailers[index].map);
  assert.equal(tr.id, trailers[index].stage);
  assert.equal(tr.length, trailers[index].to);
  assert.ok(tr.ramps.length > 0);
  prepareJob(tr);
  assert.equal(tr.ramps.length, 0);
  const loan = equipment(
    owned ? locker({ ...garage, owned: [0, 1, 2, 3] }) : locker(),
    index,
  );
  if (owned)
    Object.assign(loan.style, {
      paint: 5,
      rim: 2,
      festive: true,
      lights: false,
    });
  return new Run(tr, v, [], 0, false, [0], undefined, loan, index);
}
function job(v, i, owned) {
  const r = start(v, i, owned);
  let transfers = 0;
  for (let f = 0; f < 18000 && !r.outcome; f++) {
    if (!r.job.phase && r.job.canPark(r)) {
      transfers++;
      r.job.action(r);
      const pos = [r.x, r.d, r.y, r.time, r.tow.current.spin];
      if (owned) {
        r.job.action(r);
        r.job.action(r);
      }
      while (r.job.phase) r.step(pedal);
      assert.deepEqual([r.x, r.d, r.y, r.time, r.tow.current.spin], pos);
      if (!r.outcome) assert.ok(r.tow.config.loaded && r.job.mass > 0);
    } else r.step(pilot(r));
  }
  assert.equal(transfers, 2);
  assert.equal(r.outcome, "win");
  assert.equal(r.claim(), 0);
  assert.equal(r.tow.config.loaded, false);
  assert.equal(r.recoveries, 0);
  return [r.d, r.x, r.time, r.health, r.tow.current.spin, r.tow.current.sag];
}
let total = 0;
for (let i = 0; i < 4; i++) {
  for (let v = 0; v < 6; v++)
    assert.deepEqual(job(v, i, true), job(v, i, false));
  total += claimDelivery(garage, i);
  assert.equal(claimDelivery(locker(JSON.parse(JSON.stringify(garage))), i), 0);
  const r = start(0, i);
  r.d = r.job.stop;
  r.tow.update(r, 1 / 60, true);
  r.job.action(r);
  r.job.action(r);
  r.step(idle);
  while (r.checkpoint <= 12 && r.time < 90) r.step(pilot(r));
  assert.ok(r.checkpoint > 12);
  r.fail("fall");
  for (let j = 0; j < 93; j++) r.step(idle);
  assert.ok(r.job.loaded && r.tow.config.loaded);
  assert.ok(Math.abs(r.d - r.checkpoint) < 0.2);
  for (let j = 0; j < 130; j++) {
    r.step({ gas: -1, turn: j < 65 ? 0.91 : 0, brake: false });
    assert.ok(Math.abs(r.tow.articulation) <= 0.861);
  }
  assert.ok(r.d < r.checkpoint);
}
assert.equal(total, 440);
assert.equal(garage.selected, 2);
const measure = (loaded, brake) => {
  const r = start(0, 1); // Give both test vehicles the same destination so parking assistance is identical.
  r.job.loaded = r.tow.config.loaded = loaded;
  Object.defineProperty(r.job, "stop", { value: r.job.spec.to });
  r.d = 219;
  r.y = r.track.ground(0, r.d);
  r.vd = brake ? 10 : 0;
  for (let j = 0; j < 120; j++) {
    r.step(brake ? { ...idle, brake } : pedal);
    if (brake && r.speed < 0.1) break;
  }
  return r.d;
};
assert.ok(measure(true, false) < measure(false, false));
assert.ok(measure(true, true) > measure(false, true));
console.log(
  "48 loaded delivery runs, 4 cargo recoveries, customization parity, reverse, load physics, trial parking and 440 unique coins passed",
);

// Compare solver coordinates with an independent Three.js scene transform.
// Sweep opposite locks with twin wheels and tracks, empty and loaded.
import { Object3D, Vector3 } from "three";
import { chassis } from "./content.ts";
import { blendTow, towPose } from "./trailers.ts";
const body = new Object3D(),
  rear = new Object3D(),
  tip = new Vector3(),
  view = towPose();
body.add(rear);
let anchors = 0;
for (let vehicle = 0; vehicle < 6; vehicle++)
  for (let i = 0; i < 4; i++)
    for (const loaded of [false, true])
      for (const tyre of [5, 6]) {
        const t = stages[5],
          config = equipment(garage, i);
        config.loaded = loaded;
        const r = new Run(
          t,
          vehicle,
          [],
          0,
          false,
          [1, 3, 4],
          Array.from({ length: 2 }, () => ({ tyre, size: 2 })),
          config,
        );
        body.scale.setScalar(chassis[vehicle].scale);
        for (let j = 0; j <= 90; j++) {
          const direction = j < 45 ? 1 : -1;
          r.turn = Math.cos((Math.PI * j) / 90);
          r.vd = direction * 8;
          r.d = 260 + Math.min(j, 90 - j) * 0.126;
          r.y = t.height(r.d);
          r.roll = r.turn * 0.18;
          r.pitch = Math.atan(t.grade(r.d));
          r.yaw = r.turn * 0.56;
          r.tow.update(r, 1 / 60);
          const a = t.point(r.x, r.d),
            p = r.tow.current;
          body.position.set(a.x, r.y - r.land, a.z);
          body.rotation.set(r.pitch, -(a.a + r.yaw), r.roll, "YXZ");
          rear.rotation.y = vehicle === 5 ? r.turn * 0.26 : 0;
          rear.localToWorld(tip.set(0, 0.76, 2.31));
          assert.ok(Math.hypot(tip.x - p.x, tip.y - p.y, tip.z - p.z) < 1e-8);
          assert.ok(
            Math.abs(r.tow.articulation) < (r.running.dual ? 0.661 : 0.861),
          );
          blendTow(view, r.tow.prev, p, 0.5);
          assert.ok(Math.abs(view.yaw - p.yaw) < 0.12);
          assert.equal(loaded, r.tow.config.loaded);
          anchors++;
        }
      }
console.log(
  anchors,
  "hitch poses match the articulated rear frame under steering, reversal and slope",
);
