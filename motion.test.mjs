import { Track, Run } from "./rally.ts";
import { defaultTrim } from "./trailers.ts";

import assert from "node:assert/strict";

let attempts = 0,
  maxLaunch = 0,
  maxLanding = 0;
for (let id = 0; id < 16; id++) {
  const main = new Track(id),
    alt = main.shortcut;
  for (const t of [main, alt])
    for (const ramp of t.ramps) {
      for (let car = 0; car < 6; car++)
        for (const mode of ["slow", "target", "stock", "boost", "angled"]) {
          const label = [
            id + 1,
            t.fast ? "shortcut" : "main",
            ramp.gap,
            car,
            mode,
          ].join(" ");
          const r = new Run(main, car, [], 1, false, [1]);
          r.track = t;
          const speed = {
            slow: 4.5,
            target: ramp.minSpeed,
            stock: r.spec.speed,
            boost: r.spec.speed * 1.55,
            angled: 18,
          }[mode];
          r.d =
            ramp.at - (mode === "slow" ? 1 : ramp.run + 1) / t.metric(ramp.at);
          r.y = t.ground(0, r.d);
          r.vd = speed;
          if (mode === "angled") r.yaw = 0.055;
          let lifted = false,
            rearSupport = false,
            airborne = 0;
          for (let n = 0; n < 280 && !r.landing && !r.recover; n++) {
            const y = r.y,
              air = r.air,
              v = r.speed;
            r.step({
              gas: mode === "slow" ? 0 : +(r.vd <= speed),
              brake: false,
              turn: 0,
              boost: mode === "boost" || (mode === "target" && ramp.rocket),
            });
            if (!r.wheels[0].contact && r.wheels[1].contact) rearSupport = true;
            if (!air && r.air) {
              lifted = true;
              maxLaunch = Math.max(maxLaunch, Math.abs(y - r.y));
              assert.ok(Math.abs(y - r.y) < 0.22, label + " takeoff pop");
            }
            if (air && r.air) {
              airborne++;
              assert.ok(
                r.speed <= v + 0.001,
                label + " gained speed with no traction",
              );
            }
            if (r.landing) maxLanding = Math.max(maxLanding, Math.abs(y - r.y));
            assert.ok(
              Math.abs(y - r.y) < 0.34,
              label + " discontinuous height",
            );
            assert.ok(Math.abs(r.pitch) < 0.7, label + " pitch");
          }
          assert.ok(
            lifted && rearSupport && airborne > 0,
            label + " expected sequential axle release",
          );
          if (mode === "slow") assert.ok(r.recover, label + " should miss");
          else if (
            !ramp.rocket ||
            mode === "boost" ||
            mode === "target" ||
            speed >= ramp.minSpeed
          ) {
            assert.ok(r.landing > 0 && !r.recover, label + " failed clearance");
            assert.equal(r.health, 100, label + " damaged on landing");
          }
          attempts++;
        }
    }
  // Start on the main path beyond the sign and change lanes within the
  // junction. Check both directions, including reversing through the merge.
  for (const end of [main.fork, main.merge]) {
    const sign = end === main.fork ? 1 : -1;
    const r = new Run(main, 0, [], 0);
    r.d = end + sign * 7;
    r.x = main.side * 3.7;
    r.y = main.ground(r.x, r.d);
    r.vd = sign * 5;
    const before = main.point(r.x, r.d);
    r.step({ turn: 0, gas: sign, brake: false });
    assert.equal(r.track.fast, true, "should follow physical position");
    assert.equal(r.shortcut, false, "no reward at mouth");
    const after = r.track.point(r.x, r.d);
    assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 0.11);
    assert.ok(
      Math.abs(r.yaw + after.a - before.a) < 0.0001,
      "unrequested steering",
    );
    r.vd = -sign * 5;
    for (let j = 0; j < 140 && r.track.fast; j++)
      r.step({ turn: 0, gas: -sign, brake: false });
    assert.ok(!r.track.fast && !r.recover, "reverse through junction");
  }
}
console.log(
  attempts,
  "jump cases. Largest launch and landing steps (m)",
  maxLaunch.toFixed(3),
  maxLanding.toFixed(3),
);

// An unobstructed landing anywhere on the road earns the same jump award.
const quarry = new Track(8);
const awards = [-2.9, 0, 2.9].map((x) => {
  const r = new Run(quarry, 0, [], 1, false, []);
  r.d = quarry.jump - 18;
  r.x = x;
  r.y = quarry.ground(x, r.d);
  r.vd = 18;
  for (let i = 0; i < 200 && !r.landing && !r.recover; i++)
    r.step({ gas: 1, turn: 0, brake: false, boost: false });
  assert.ok(r.landing > 0 && r.cleanQuarry && !r.recover);
  return r.bonus;
});
assert.equal(new Set(awards).size, 1);

// Use the actual acceleration curve from a standing start. The general
// flight tests above set entry speed directly and allow rocket equipment.
let starts = 0;
for (let id = 0; id < 6; id++) {
  const main = new Track(id);
  for (const lane of [main, main.shortcut]) {
    for (const ramp of lane.ramps) {
      assert.ok(!ramp.rocket);
      const checkpoint = lane.fast
        ? ramp.at - 35 / lane.metric(ramp.at)
        : Math.max(...lane.checkpoints.filter((d) => d < ramp.at));
      for (let vehicle = 0; vehicle < 6; vehicle++) {
        for (const loaded of [false, true]) {
          const tow = loaded
            ? { index: 2, loaded: true, style: defaultTrim(2) }
            : undefined;
          const r = new Run(main, vehicle, [], 1, false, [], undefined, tow);
          r.track = lane;
          r.d = checkpoint;
          r.y = lane.ground(0, r.d);
          r.tow?.update(r, 1 / 60, true);
          for (let n = 0; n < 600 && !r.landing && !r.recover; n++)
            r.step({ gas: 1, turn: 0, brake: false });
          const label = [id + 1, lane.fast, vehicle, loaded].join(" ");
          assert.ok(
            r.landing && !r.recover && r.health === 100,
            "Unassisted jump " + label,
          );
          assert.ok(Math.abs(r.x) < 1, "Straight approach " + label);
          starts++;
        }
      }
      // A player correcting their line should still clear the early gaps
      // at a steady 45 km/h even if they lift off just before takeoff.
      const r = new Run(main, 0, [], 1);
      r.track = lane;
      r.d = ramp.at - 2 / lane.metric(ramp.at);
      r.x = 0.8;
      r.y = lane.ground(r.x, r.d);
      r.vd = 12.5;
      for (let n = 0; n < 240 && !r.landing && !r.recover; n++)
        r.step({ gas: 0, turn: 0, brake: false });
      assert.ok(r.landing && !r.recover, "Moderate approach " + (id + 1));
    }
  }
}
console.log(starts, "early jump starts without boosters passed");
