import { strict as assert } from "node:assert";
import { Run, Track, obstacleX } from "./rally.ts";
import { approachForest, entranceTime } from "./swarms.ts";
import { pickupScale } from "./pickup.ts";
import { chassis } from "./content.ts";
import { seats } from "./cockpit.ts";
import { landscape } from "./world.ts";

const coast = { gas: 0, turn: 0, brake: false };
const track = new Track(0);
for (let v = 0; v < 6; v++)
  for (const gear of [[], [0], [3], [1, 3]]) {
    const scale = chassis[v].scale;
    for (let type = 0; type < 7; type++) {
      const mask = (d, x = 0) =>
        pickupScale(d, x, type, scale, seats[v].z, gear);
      const nose = (gear.includes(0) || gear.includes(3) ? 3.22 : 2.26) * scale;
      let last = 0;
      for (let i = 0; i < 80; i++) {
        const n = mask(i / 10);
        assert.ok(n >= last && n <= 1);
        if (i / 10 <= nose) assert.equal(n, 0);
        assert.equal(mask(i / 10, 4.7), 1);
        last = n;
      }
      assert.equal(last, 1);
      assert.equal(mask(-seats[v].z * scale), 0);
      for (const velocity of [-4, 1, 29]) {
        const r = new Run(track, v, [], 1, false, gear);
        r.d = 18;
        r.y = track.height(18);
        r.time = 1;
        r.vd = velocity;
        r.health = 55;
        r.recharge = 8;
        const item = { type, d: 18, x: 0, taken: false };
        const near = { ...item, x: 2.34 };
        track.prizes = [item, near];
        r.step(coast);
        assert.equal(r.collected.length, 1);
        const event = r.collected[0];
        assert.equal(event.lane, track);
        assert.equal(event.item, item);
        assert.equal(
          event.award,
          [1, 1, 1, 1, 25, gear.includes(1) ? 5 : 3, 150][type],
        );
        assert.equal(near.taken, false);
        r.step(coast);
        assert.equal(r.collected.length, 0);
      }
    }
  }
const r = new Run(track, 0, []);
track.prizes = Array.from({ length: 7 }, (_, type) => ({
  type,
  d: 0,
  x: 0,
  taken: false,
}));
r.step(coast);
assert.equal(r.collected.length, 7);
assert.equal(r.coins, 4);
r.step(coast);
assert.equal(r.collected.length, 0);
console.log(
  "Pickup masks, all seven awards, reverse, grazing misses, simultaneous collection and both ploughs passed",
);
let groups = 0;
for (const id of [2, 6, 12, 13, 14]) {
  const t = new Track(id),
    scene = landscape(t);
  for (const g of t.swarms.filter((g) => g.forest)) {
    groups++;
    for (const speed of [2, 14, 39])
      for (const pace of [0.77, 1, 1.18]) {
        const f = g.forest;
        f.start = g.wake = Infinity;
        const approach = (eta, v, now) =>
          approachForest(g, eta * speed, v, now, pace);
        approach(f.warning + 0.05, speed, 0);
        assert.equal(g.wake, Infinity);
        approach(f.warning - 0.001, speed, 1);
        assert.equal(g.wake, pace);
        approach(f.entry, 0, 2);
        approach(f.entry, -speed, 3);
        assert.equal(f.start, Infinity);
        approach(f.entry + 0.54 - 0.001, speed, 4);
        approach(f.entry, -speed, 5);
        assert.equal(f.start, 4 * pace);
        for (const o of g.members) {
          const e = o.member.entrance;
          assert.ok(e.origin > e.edge);
          assert.equal(obstacleX(o, 3 * pace), e.side * e.origin);
          const first = (4 + e.delay + 0.54) * pace;
          assert.ok(Math.abs(entranceTime(o.member, first) - 0.54) < 1e-6);
          assert.ok(Math.abs(obstacleX(o, first) - e.side * e.edge) < 1e-6);
          for (let i = 0; i < 145; i++) {
            const time = (4 + i / 60) * pace;
            const x = obstacleX(o, time);
            assert.ok(Math.abs(x - g.corridor) > o.r + 1.85);
            for (const h of t.obstaclesAt(o.d)) {
              if (h.member) continue;
              assert.ok(
                Math.hypot(x - h.x, o.d - h.d) >= o.r + h.r,
                [id, o.d, h.type, x, h.x].join(" "),
              );
            }
          }
        }
      }
  }
  scene.dispose();
}
assert.equal(groups, 6);
console.log(
  "Six wooded encounters with dressed scenery, three speeds, all difficulties, forward, stop, reverse and replay passed",
);

// Exercise the actual Three.js objects through the same level.update path as
// the game, including alternate lanes, camera changes and replay sampling.
{
  const main = new Track(0),
    level = landscape(main);
  let checks = 0;
  try {
    for (const lane of [main, main.shortcut]) {
      const byType = new Map();
      for (const prize of lane.prizes)
        if (!byType.has(prize.type)) byType.set(prize.type, prize);
      for (const item of byType.values()) {
        const pos = lane.point(item.x, item.d);
        const mesh = level.root.children.find(
          (m) =>
            m.userData.lane === lane &&
            Math.hypot(m.position.x - pos.x, m.position.z - pos.z) < 1e-5,
        );
        assert.ok(mesh, "Missing pickup " + item.type);
        const original = mesh.scale.x;
        assert.equal(original, item.type === 1 ? 1.48 : 1);
        for (let vehicle = 0; vehicle < 6; vehicle++)
          for (const gear of [[], [0], [3]]) {
            const driver = new Run(main, vehicle, [], 1, false, gear);
            driver.track = lane;
            driver.time = 3;
            const show = (ahead, offset, cab, replay = false) => {
              driver.d = item.d - ahead / lane.metric(item.d);
              driver.x = item.x + offset;
              driver.y = lane.ground(driver.x, driver.d);
              level.update(
                driver,
                3,
                0.4,
                true,
                replay,
                driver.d,
                driver.x,
                cab,
              );
              return mesh.visible ? mesh.scale.x : 0;
            };
            // The same mesh must come back at full scale when changing camera,
            // steering away or backing off. No visual pass can claim a prize.
            assert.equal(show(7, 0, true), original);
            assert.equal(show(1, 0, true), 0);
            assert.equal(show(1, 0, false), original);
            assert.equal(show(1, 0, true), 0);
            assert.equal(show(0, 4.7, true), original);
            assert.equal(show(7, 0, true), original);
            assert.equal(show(1, 0, false, true), original);
            assert.equal(item.taken, false);
            assert.equal(driver.collected.length, 0);
            show(0, 0, true);
            driver.step(coast);
            assert.ok(driver.collected.some((e) => e.item === item));
            assert.equal(show(1, 0, false, true), 0);
            driver.step(coast);
            assert.equal(driver.collected.length, 0);
            assert.equal(show(1, 0, false), 0);
            checks++;
          }
      }
    }
  } finally {
    level.dispose();
  }
  console.log(
    checks,
    "Three.js pickup checks passed with camera switches, misses, reversing, both routes and replay",
  );
}
