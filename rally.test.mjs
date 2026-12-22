import { Run, Track, clamp } from "./rally.ts";
import assert from "node:assert/strict";
export function pilot(r, fast = false) {
  const tr = r.track,
    d = r.d,
    v = r.speed,
    metric = tr.metric(d),
    look = clamp(v * 0.63, 4, 10);
  const bend = tr.bend(d + (look * 0.53) / metric);
  let goal = 0,
    target = 11.2;
  if (d < tr.fork)
    goal =
      (fast ? tr.side * 3.1 : -tr.side * 1.1) *
      clamp((d - tr.fork + 50) / 25, 0, 1);
  if (tr.fast) target = 11;
  for (let i = 0; i < 38; i += 3) {
    const at = d + i / metric,
      ice = tr.road(at) === 3;
    const rate = Math.abs(tr.bend(at));
    const cap =
      rate > 0.008
        ? Math.min(14, Math.sqrt((ice ? 2.45 : 5.7) / rate))
        : ice
          ? 10
          : 14;
    target = Math.min(target, Math.sqrt(cap * cap + Math.max(0, i - 5) * 10));
  }
  if (tr.fast && Math.abs(tr.bridge - r.d) < 155) target = 15;
  if (tr.ramps.some((j) => d < j.at + 40 && d > j.at - 62)) target = 18;
  if (r.train && tr.event - d < 24) target = 0;
  const delta = Math.atan2(goal - r.x, look) - r.yaw;
  const rate = clamp(
    delta * 2.7 + bend * v * 0.97 - (r.vx - v * Math.sin(r.yaw)) * 0.045,
    -1.7,
    1.7,
  );
  let scale = Math.min(
    1.84,
    (12.8 *
      Math.min(
        1.85,
        [1, 0.72, 0.84, 0.32, 0.56, 0.47, 0.86][r.road] *
          r.profile.grip *
          r.spec.grip,
      ) +
      1.4) /
      Math.max(3, v) +
      0.29,
  );
  const rocket =
    tr.fast &&
    tr.ramps.some((j) => j.rocket && j.at > d && (j.at - d) * metric < 22);
  if (rocket) target = 27;
  return {
    turn: clamp(rate / scale, -1, 1),
    gas: v < target ? 1 : 0,
    brake: !target || v > target + 1.4,
    boost: rocket,
  };
}
export function drive(i, v = 0, m = 1, fast = false) {
  const tr = new Track(i),
    r = new Run(
      tr,
      v,
      [],
      m,
      false,
      fast && tr.shortcut.ramps.some((j) => j.rocket) ? [1] : [],
    );
  for (let n = 0; n < 15000 && !r.outcome; n++) r.step(pilot(r, fast));
  return r;
}
if (import.meta.main) {
  const idle = { turn: 0, gas: 0, brake: false },
    pedal = { ...idle, gas: 1 };
  let duration = 0;
  for (let i = 0; i < 16; i++) {
    const r = drive(i);
    assert.equal(r.outcome, "win", "Stage " + (i + 1));
    assert.equal(r.recoveries, 0);
    assert.ok(r.time >= 90 && r.time <= 150);
    assert.ok(
      r.stageReward >= 100 &&
        r.stageReward <= 180 &&
        r.reward === r.stageReward + r.cashBonus + r.snowReward,
    );
    duration += r.time;
    const tr = r.track;
    assert.equal(tr.sceneryFits(0, tr.event, 48), false);
    assert.equal(tr.sceneryFits(5000, tr.event, 48), true);
    for (const at of [tr.fork, tr.merge]) {
      const a = tr.point(0, at),
        b = tr.shortcut.point(0, at);
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.001);
      assert.ok(Math.abs(tr.height(at) - tr.shortcut.height(at)) < 0.01);
    }
    for (let d = 0; d < tr.length; d += 8) {
      const a = tr.frames[d];
      for (let q = d + 96; q < tr.length; q += 8) {
        const b = tr.frames[q];
        assert.ok(
          Math.hypot(a.x - b.x, a.z - b.z) > 25,
          `Road overlap on stage ${i + 1} at ${d}, ${q}`,
        );
      }
    }
    assert.ok(tr.weather(tr.length) < 0.001);
    console.log(i + 1, Math.round(r.time) + "s", r.reward + " coins");
  }
  console.log("Normal campaign", (duration / 60).toFixed(1), "min");
  assert.ok(duration >= 1800 && duration < 2100);
  const start = (id = 0, v = 0, m = 1, gear = []) =>
    new Run(new Track(id), v, [], m, false, gear);
  for (let m = 0; m < 3; m++) {
    const r = start(3, 0, m);
    r.d = r.track.jump - 1;
    r.vd = 4.5;
    r.y = r.track.height(r.d);
    r.checkpoint = r.track.jump - 59;
    const prize = r.track.prizes[0];
    prize.taken = true;
    for (let i = 0; i < 150 && !r.recover && !r.outcome; i++) r.step(idle);
    if (m === 2) assert.equal(r.outcome, "fall");
    else {
      assert.equal(r.penalty, m ? 4 : 2);
      assert.ok(r.recover > 0);
      for (let j = 0; j < 93; j++) r.step(idle);
      assert.ok(Math.abs(r.d - r.checkpoint) < 0.2 && prize.taken && !r.air);
      r.damage(500);
      assert.equal(r.penalty, m ? 6 : 3);
    }
  }
  const rocket = start(7, 0, 1, [1]);
  const boost = { ...pedal, boost: true };
  for (let i = 0; i < 112; i++) rocket.step(boost);
  assert.ok(rocket.speed > rocket.spec.speed);
  rocket.step({ ...idle, brake: true });
  assert.equal(rocket.recharge, 20);
  assert.equal(rocket.boost, 0);
  rocket.step(boost);
  assert.equal(rocket.boost, 0);
  const off = start();
  off.step(boost);
  assert.equal(off.boost, 0);
  function hit(v, gear) {
    const r = start(9, v, 1, gear);
    const target = r.track.hazards.find((o) => o.type === "snowman");
    r.x = target.x;
    r.d = target.d - 1;
    r.y = r.track.height(r.d);
    r.vd = 14;
    r.step(idle);
    assert.ok(target.broken);
    assert.equal(r.smashes, 1);
    r.step(idle);
    assert.equal(r.smashes, 1);
    return r.speed;
  }
  assert.ok(
    hit(0, [3]) > hit(0, [0]) &&
      hit(0, [0]) > hit(0, []) &&
      hit(5, []) > hit(0, []),
  );
  function slide(id) {
    const r = start(id);
    r.d = 258;
    r.y = r.track.height(r.d);
    r.vx = 6;
    r.vd = 12;
    for (let j = 0; j < 15; j++) r.step(idle);
    return Math.abs(r.vx);
  }
  assert.ok(slide(4) > slide(0) * 1.3);
  for (let i of [3, 4, 6, 8, 11, 12, 13, 14, 15]) {
    // Transport gear is deliberately forgiving now. Check the same
    // high-speed braking challenge with the rocket fitted and engaged.
    const r = start(i, 0, 1, [1]);
    r.boost = 5;
    r.d = r.track.merge + 6;
    r.vd = r.spec.speed;
    r.y = r.track.height(r.d);
    let offRoad = false;
    for (
      let tick = 0;
      tick < 560 && !r.recover && r.d < r.track.jump - 65;
      tick++
    ) {
      r.step({ ...pilot(r), gas: 1, brake: false });
      offRoad ||= Math.abs(r.x) > r.track.width(r.d);
    }
    assert.ok(
      r.recover || r.hits || offRoad,
      "Brake needed on stage " + (i + 1),
    );
  }
  console.log(
    "Forks, checkpoints, jumps, terrain, rocket, plough, drift and braking passed",
  );
}
