import assert from "node:assert/strict";
import { Track, Run, obstacleX } from "./rally.ts";
import { RenderPose, Ring, stepSeconds } from "./motion.ts";
import { Combo, SnowResistance } from "./swarms.ts";
const almost = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, a + " differs from " + b);
for (const hz of [60, 75, 90, 120, 144]) {
  const r = new Run(new Track(0), 0, []);
  const poses = new RenderPose(r);
  let acc = 0,
    previous = -1;
  for (let i = 0; i < hz * 3; i++) {
    acc += 1 / hz;
    while (acc + 1e-9 >= stepSeconds) {
      poses.capture();
      r.d += 0.25;
      r.x += 0.1;
      r.time += stepSeconds;
      r.wheels[0].spin += 0.5;
      r.wheels[3].compression += 0.0002;
      acc = Math.max(0, acc - stepSeconds);
    }
    const d = r.d;
    const v = poses.sample(acc / stepSeconds);
    if (i > 2) almost(v.d - previous, 15 / hz);
    almost(v.wheels[0].spin, v.d * 2);
    almost(v.wheels[3].compression, v.d * 0.0008);
    almost(v.x, v.d * 0.4);
    assert.equal(d, r.d);
    previous = v.d;
  }
  r.d = 2;
  assert.equal(poses.sample(0.3).d, 2);
  r.track = r.track.shortcut;
  assert.equal(poses.sample(0.4).track, r.track);
}
let allocations = 0;
const factory = () => ({ value: allocations++ });
const small = new Ring(4, factory),
  big = new Ring(16, factory);
for (let i = 0; i < 100; i++) {
  for (let j = 0; j < 20; j++) small.next().value = j;
  big.take(small);
  assert.equal(big.at(0).value, 16);
  for (let j = 0; j < 12; j++) big.next().value = 20 + j;
  for (let j = 0; j < 16; j++) assert.equal(big.at(j).value, 16 + j);
}
assert.equal(allocations, 20);
const counts = [10, 10, 14, 12, 18, 16, 16, 22, 18, 60, 22, 18, 18, 22, 24, 30],
  waves = [2, 2, 3, 2, 3, 3, 3, 4, 3, 6, 4, 3, 3, 4, 4, 5],
  old = [2, 0, 0, 3, 2, 2, 2, 1, 1, 34, 2, 4, 2, 2, 2, 4];
const zombies = (t) => t.hazards.filter((o) => o.kind && o.kind !== "friend");
let shortcuts = 0;
for (let id = 0; id < 16; id++) {
  const tr = new Track(id);
  assert.equal(zombies(tr).length, counts[id]);
  assert.equal(tr.swarms.length, waves[id]);
  for (const lane of [tr, tr.shortcut]) {
    for (const g of lane.swarms) {
      if (lane.fast) shortcuts++;
      g.wake = 1;
      if (g.forest) g.forest.start = 1;
      for (const o of g.members) {
        const label = [id + 1, lane.fast, g.at, o.d].join(" ");
        assert.ok(lane.obstaclesAt(o.d).includes(o), label);
        assert.ok(lane.clear(o.d) && !lane.inJunction(o.d, 8), label);
        assert.ok(!lane.checkpoints.some((c) => Math.abs(c - o.d) < 14), label);
        assert.ok(
          !lane.prizes.some(
            (p) =>
              (p.type >= 3 || (id === 14 && p.type === 2)) &&
              Math.abs(p.d - o.d) * lane.metric(o.d) < 9,
          ),
          label,
        );
        assert.ok(
          !lane.ramps.some((j) => {
            const x = (o.d - j.at) * lane.metric(j.at);
            return x > -60 && x < j.gap + 30;
          }),
          label,
        );
        assert.ok(Math.abs(g.corridor) + 2.4 <= lane.width(o.d), label);
        for (const dodge of [-1.15, 0, 1.15]) {
          o.dodge = dodge;
          for (let t = 0; t < 6; t += 0.1) {
            const x = obstacleX(o, t);
            assert.ok(Math.abs(x - g.corridor) > o.r + 1.85, label);
            if (o.member.entrance) {
              const e = o.member.entrance;
              assert.ok(e.origin > e.edge && x * e.side <= e.origin, label);
              if (t > 3.7)
                assert.ok(Math.abs(x) + o.r <= lane.width(o.d), label);
              for (const h of lane.hazards)
                if (!h.member)
                  assert.ok(Math.hypot(x - h.x, o.d - h.d) >= o.r + h.r, label);
            } else assert.ok(Math.abs(x) + o.r <= lane.width(o.d), label);
          }
        }
        if (id === 7) assert.ok(o.d > 200);
      }
    }
  }
  new Run(tr, 0, [], 1, true);
  assert.equal(zombies(tr).length, old[id]);
  assert.ok([tr, tr.shortcut].every((l) => l.hazards.every((o) => !o.member)));
  new Run(tr, 0, []);
  assert.equal(zombies(tr).length, counts[id]);
  assert.ok(tr.swarms.every((g) => g.wake === Infinity));
}
assert.ok(shortcuts > 0);
const practice = new Track(0, undefined, true);
assert.equal(practice.swarms[0].members.length, 4);
const combo = new Combo();
assert.deepEqual(
  Array.from({ length: 12 }, (_, i) => combo.hit(i * 0.25)),
  [0, 0, 5, 0, 10, 0, 0, 15, 0, 20, 0, 0],
);
assert.equal(combo.hit(5.5), 0);
assert.equal(combo.hits, 1);
combo.hit(6);
assert.equal(combo.hit(7), 0);
assert.equal(combo.coins, 50);
for (const cap of [0.3, 0.12, 0.05, 0.018]) {
  const limit = new SnowResistance(),
    losses = [];
  for (let n = 0; n < 100; n++) {
    const loss = limit.limit(n / 60, 0.08, cap);
    losses.push(1 - loss);
    const retention = losses.slice(-36).reduce((a, b) => a * b, 1);
    assert.ok(retention >= 1 - cap - 1e-8);
    if (n === 10) almost(retention, 1 - cap);
  }
}
const r = new Run(new Track(9), 0, [], 1, false, [3]);
r.time = 1;
r.d = 70;
r.x = -2;
r.y = r.track.ground(-2, 70);
r.vd = 14;

for (let i = 0; i < 300 && r.snowmen < 12; i++) {
  r.step({
    gas: 1,
    brake: false,
    turn: Math.min(
      1,
      Math.max(-1, (-2 - r.x) * 0.42 - 2 * r.yaw + r.track.bend(r.d + 3) * 11),
    ),
  });
}
assert.equal(r.snowmen, 12);
assert.equal(r.combo.coins, 50);
assert.equal(r.zombieCoins, 110);
assert.equal(r.claim(), 0);
r.outcome = "win";
assert.equal(r.claim(), r.stageReward + r.cashBonus + 110);
assert.equal(r.claim(), 0);
console.log(
  "60–144 Hz pose interpolation, replay storage, all 330 zombies, " +
    shortcuts +
    " shortcut groups, corridors, legacy trials, chain resistance and payouts passed",
);

const together = new Run(new Track(9), 0, [], 1, false, [3]);
const [a, b] = together.track.swarms[0].members;
together.time = 1;
together.d = a.d - 3;
together.x = (obstacleX(a, 1) + obstacleX(b, 1)) / 2;
together.y = together.track.ground(together.x, together.d);
together.vd = 12;
together.step({ gas: 1, brake: false, turn: 0 });
assert.equal(together.impacts.length, 2);
assert.equal(together.combo.hits, 2);
assert.notEqual(together.impacts[0].x, together.impacts[1].x);
console.log("Simultaneous hits produce two independent contacts");
