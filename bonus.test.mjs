import { Run, Track } from "./rally.ts";
import { pilot } from "./rally.test.mjs";
import assert from "node:assert/strict";
function challenge(i) {
  const r = new Run(new Track(i), 0, []);
  for (let k = 0; k < 14000 && !r.outcome; k++) {
    const c = pilot(r);
    if (i === 4 && r.road === 3 && r.d < 850 && r.drift < 5) {
      c.turn = Math.min(
        1,
        Math.max(-1, c.turn + 0.55 * Math.sin(r.time * 1.8)),
      );
      c.gas = +(r.speed < 11.4);
      c.brake = r.speed > 12.2;
    }
    if (i === 5 || i === 15) {
      const moving = r.track.hazards.find(
        (o) => o.swing && o.d - r.d < 27 && o.d > r.d - 6,
      );
      if (moving) c.turn += (-3 - r.x) * 0.18;
    }
    if (i === 7 && r.d < 192) {
      c.gas = 1;
      c.brake = false;
    }
    if (i === 15 && r.d > 315 && r.d < 330 && r.time < 31.4) {
      c.brake = true;
      c.gas = 0;
    }
    r.step(c);
  }
  return r;
}
for (let i = 0; i < 16; i++) {
  const r = challenge(i);
  const label = "Stage " + (i + 1);
  assert.equal(r.outcome, "win", label);
  assert.equal(r.recoveries, 0, label);
  assert.equal(r.cashBonus, 30 + 15 * Math.floor(i / 4), label);
  assert.equal(r.claim(), r.stageReward + r.cashBonus + r.snowReward, label);
  assert.equal(r.claim(), 0, label);
}
const idle = { gas: 0, turn: 0, brake: false };
const repair = new Run(new Track(0), 0, []);
repair.damage(10);
repair.d = repair.track.merge + 22;
repair.step(idle);
assert.equal(repair.health, 100);
assert.equal(repair.challenge.failed, true);
assert.equal(repair.claim(), 0);
repair.outcome = "win";
assert.equal(repair.cashBonus, 0);
const trial = new Run(new Track(0), 0, [], 1, true);
trial.outcome = "win";
assert.equal(trial.claim(), 0);
assert.equal(trial.reward, 0);
const hit = new Run(new Track(15), 0, []);
const obstacle = hit.track.hazards.find((o) => o.type === "snowman");
hit.d = obstacle.d;
hit.x = obstacle.x;
hit.step(idle);
assert.equal(hit.health, 100);
assert.equal(hit.challenge.failed, true);
const climb = new Run(new Track(11), 0, [], 1, false, [1]);
climb.d = 80;
climb.step({ ...idle, boost: true });
assert.equal(climb.challenge.failed, true);
const restart = new Run(new Track(13), 0, []);
restart.d = 270;
restart.y = restart.track.height(restart.d);
for (let n = 0; n < 150; n++) {
  restart.step({ ...idle, gas: 1 });
  if (n === 60) assert.equal(restart.driveGear, 0);
}
assert.ok(restart.d > 275 && restart.load > 0.65 && restart.driveGear >= 1);
function brakeDistance(id) {
  const r = new Run(new Track(id), 0, []);
  r.d = id === 4 ? 258 : 0;
  const start = r.d;
  r.vd = 50 / 3.6;
  for (let k = 0; k < 300 && r.speed > 0.05; k++)
    r.step({ ...idle, brake: true });
  return r.d - start;
}
const dry = brakeDistance(0),
  ice = brakeDistance(4);
assert.ok(dry > 10 && dry < 16 && ice > dry * 1.5);
console.log(
  "16 cash challenges earned, single payouts, repair history, hill restart and braking at 50 km/h",
  dry.toFixed(1),
  "m dry",
  ice.toFixed(1),
  "m ice",
);
