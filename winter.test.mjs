import assert from "node:assert/strict";
import { Run, Track, obstacleX } from "./rally.ts";
import { runningGear, tyres, sizes, tracks } from "./runningGear.ts";
import { pilot } from "./rally.test.mjs";
const idle = { gas: 0, turn: 0, brake: false };
const choices = tyres.flatMap((_, tyre) =>
  sizes.map((_, size) => ({ tyre, size })),
);
for (let v = 0; v < 6; v++)
  for (const front of choices)
    for (const rear of choices) {
      const fit = runningGear(v, [4], [front, rear]);
      assert.equal(fit.dual, rear.tyre !== tracks);
      assert.ok(fit.radii[0] + fit.radii[1] < 2.35);
      for (let i = 0; i < 7; i++) assert.ok(fit.surfaceGrip(i) > 0);
    }
function touch(r, o, speed) {
  r.d = o.d - 1.6;
  r.x = obstacleX(o, r.time * r.profile.pace);
  r.y = r.track.height(r.d);
  r.vd = speed;
  r.step(idle);
}
const valley = new Track(9);
for (const kind of ["friend", "sleepy", "naughty", "giant"]) {
  const r = new Run(valley, 0, []);
  const o = valley.hazards.find((h) => h.kind === kind);
  touch(r, o, 12);
  assert.ok(o.contact, kind);
  assert.equal(!!o.broken, kind !== "friend");
  assert.equal(r.health, 100);
  const cash = r.zombieCoins;
  assert.ok(cash >= (kind === "friend" ? 0 : kind === "giant" ? 10 : 5));
  r.step(idle);
  assert.equal(r.zombieCoins, cash);
  assert.equal(r.claim(), 0);
  r.outcome = "win";
  assert.equal(r.claim(), r.stageReward + r.cashBonus + cash);
  assert.equal(r.claim(), 0);
}
const course = new Track(1, undefined, true);
const practice = new Run(course, 0, [], 0, true);
touch(
  practice,
  course.hazards.find((o) => o.kind),
  13,
);
assert.equal(practice.zombieCoins, 0);
practice.outcome = "win";
assert.equal(practice.reward, 0);
const tree = valley.hazards.find((o) => o.type === "rock");
const r = new Run(valley, 0, []);
touch(r, tree, 13);
assert.ok(r.dent && r.health < 100);
const repair = valley.prizes.find((p) => p.type === 4);
r.x = repair.x;
r.d = repair.d;
r.vd = r.vx = 0;
r.y = valley.height(r.d);
r.step(idle);
assert.equal(r.dent, 0);
for (const pair of [
  [
    { tyre: 1, size: 0 },
    { tyre: 5, size: 2 },
  ],
  [
    { tyre: 6, size: 2 },
    { tyre: 6, size: 2 },
  ],
  [
    { tyre: 6, size: 1 },
    { tyre: 4, size: 2 },
  ],
]) {
  for (let stage = 0; stage < 16; stage++) {
    const run = new Run(new Track(stage), 0, [], 1, false, [], pair);
    for (let n = 0; n < 16000 && !run.outcome; n++) run.step(pilot(run));
    assert.equal(run.outcome, "win", JSON.stringify([stage, pair, run.d]));
  }
}
console.log(
  "2,646 axle combinations, 48 custom drives, zombie payouts, friendly contacts and repairs passed",
);
