import { Run, Track, clamp } from "./rally.ts";
import assert from "node:assert/strict";
export function pilot(r) {
  const tr = r.track,
    d = r.d;
  let look = clamp(r.speed * 0.73, 5, 16);
  let x = tr.center(d + look);
  let obs = tr.hazards.find(
    (o) =>
      Math.abs(o.d - d - 6) < 18 && o.type !== "pine" && o.type !== "house",
  );
  if (obs) x += (obs.x > tr.center(obs.d) ? -1 : 1) * 2.8;
  let delta = Math.atan2(x - r.x, look) - r.yaw;
  let target =
    tr.deck(d + 16) || r.road === 3 || Math.abs(delta) > 0.42 ? 9 : 13;
  return {
    turn: clamp(delta * 3, -1, 1),
    gas: r.speed < target ? 1 : 0,
    brake: r.speed > target + 3,
  };
}
if (import.meta.main) {
  for (let i = 0; i < 8; i++) {
    let tr = new Track(i),
      r = new Run(tr, 0, []);
    for (let n = 0; n < 20000 && !r.outcome; n++) r.step(pilot(r));
    assert.equal(r.outcome, "win");
    assert.ok(r.reward > 0);
    console.log(
      i + 1,
      r.outcome,
      r.time.toFixed(1),
      r.rating + " stars",
      r.reward + " coins",
    );
  }
  const pedal = { gas: 1, brake: false, turn: 0 },
    idle = { gas: 0, turn: 0, brake: false };
  const run = (kit = []) => new Run(new Track(0), 0, kit);
  let parked = run();
  for (let n = 0; n < 100; n++) parked.step(idle);
  assert.equal(parked.d, 0);
  assert.equal(parked.time, 0);
  parked.step({ ...idle, gas: -1 });
  assert.ok(parked.d < 0);
  function measure(kit, init, input, count) {
    let r = run(kit);
    Object.assign(r, init);
    for (let i = 0; i < count; i++) r.step(input);
    return r;
  }
  assert.ok(
    measure([2], {}, pedal, 40).speed > measure([], {}, pedal, 40).speed,
  );
  assert.ok(
    measure([3], { vd: 15 }, { ...idle, brake: true }, 50).d <
      measure([], { vd: 15 }, { ...idle, brake: true }, 50).d,
  );
  assert.ok(
    measure([5], { x: 12 }, pedal, 60).d > measure([], { x: 12 }, pedal, 60).d,
  );
  let baseline;
  for (let kit of [[], [0], [1]]) {
    let r = new Run(new Track(4), 0, kit);
    r.vx = 10;
    for (let i = 0; i < 20; i++) r.step(idle);
    if (kit.length) assert.ok(r.vx < baseline * 0.9);
    else baseline = r.vx;
  }
  let crash = run();
  crash.damage(12);
  assert.equal(crash.outcome, "");
  crash.damage(102);
  assert.equal(crash.outcome, "crash");
  assert.equal(crash.reward, 0);
  let strong = run([6]);
  strong.damage(102);
  assert.ok(strong.health > 0);
  let gap = run();
  gap.d = gap.track.bridge;
  gap.x = gap.track.center(gap.d) + gap.track.limit(gap.d) + 1;
  gap.step(idle);
  assert.equal(gap.outcome, "fall");
  let outside = run();
  outside.d = outside.track.length - 0.1;
  outside.x = 18;
  outside.vd = 12;
  outside.step(pedal);
  assert.notEqual(outside.outcome, "win");
  let trophy = run();
  trophy.d = trophy.track.length - 0.1;
  trophy.vd = 16;
  trophy.time = 52;
  trophy.gifts = 3;
  trophy.stars = 3;
  trophy.step(pedal);
  assert.equal(trophy.rating, 3);
  let retry = new Run(trophy.track, 0, []);
  assert.equal(retry.d, 0);
  assert.equal(retry.health, 100);
  assert.equal(retry.reward, 0);
  console.log(
    "Driving, upgrades, damage, course boundaries and rewards passed",
  );
}
