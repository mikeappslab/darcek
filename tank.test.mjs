import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { tankId, fleet, chassis, bladeOffset } from "./content.ts";
import { bladePoint, tilt } from "./plough.ts";
import { Run, Track } from "./rally.ts";
import { Driver, restore, ValleyTrack, height } from "./trails.ts";
import { SnowSystem } from "./snow.ts";
import { ranges, RangeRound, firingLine } from "./ranges.ts";
import { ValleySnow } from "./valleySnow.ts";
import { tankRig } from "./tankRig.ts";
import { cannon, bore } from "./cannon.ts";
import { cottageFrame, snowTargets } from "./destruction.ts";

const dt = 1 / 60,
  idle = { gas: 0, turn: 0, brake: false };
assert.equal(fleet.length - 1, tankId);
assert.ok(fleet.slice(0, -1).every((v) => v.cost < fleet[tankId].cost));
const tow = { index: 0, style: {}, loaded: true };
const ride = restore(undefined, tankId, tow);
assert.equal(ride.tow, undefined);
assert.equal(restore({ ...ride, tow }, tankId, tow).tow, undefined);
const run = new Run(
  new ValleyTrack(),
  tankId,
  [],
  1,
  false,
  [1, 4, 5],
  [
    { tyre: 0, size: 0 },
    { tyre: 0, size: 0 },
  ],
  tow,
  0,
);
assert.deepEqual(run.gear, []);
assert.ok(!run.tow && !run.job);
assert.ok(run.running.pair.every((a) => a.tyre === 6));

// Upgrades bought for tractors stay in the shared garage.
const kit = [0, 1, 2, 3, 4, 5, 6, 7];
const tankKit = [2, 3, 4, 7];
assert.deepEqual(new Run(new Track(0), tankId, kit).mods, tankKit);
const driver = new Driver({ ...ride }, [], kit, undefined, () => false);
assert.deepEqual(driver.kit, tankKit);
assert.deepEqual(new Run(new Track(0), 0, kit).mods, [0, 1, 2, 3, 4, 5, 6, 7]);

const buffer = readFileSync("assets/tank.glb");
const asset = await new GLTFLoader().parseAsync(
  buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
  "",
);
const tank = tankRig(asset.scene, new T.MeshStandardMaterial());
let meshes = 0,
  triangles = 0;
tank.model.traverse((o) => {
  if (o.isMesh) {
    meshes++;
    triangles += (o.geometry.index.count / 3) * (o.count ?? 1);
  }
});
assert.ok(meshes <= 10 && triangles < 18000);
console.log("Tank model", meshes, "draws,", triangles, "triangles");
for (let i = 0; i < 80; i++) run.step({ ...idle, turn: 1 });
assert.ok(run.yaw > 1 && run.speed < 0.01);
assert.ok(run.wheels[0].spin > 0 && run.wheels[2].spin < 0);
tank.tracks(run.wheels);
const pose = new T.Matrix4();
const shoes = tank.model.children.find((o) => o.count === 120);
for (let i = 0; i < 120; i++) {
  shoes.getMatrixAt(i, pose);
  assert.ok(pose.elements.every(Number.isFinite));
  assert.ok(Math.abs(Math.abs(pose.elements[12]) - 1.14) < 0.001);
}
// Bore and live muzzle must agree through a compound terrain rotation.
Object.assign(run, { pitch: 0.13, roll: -0.2, yaw: 1.75, x: -13, d: -320 });
const pos = new T.Vector3(),
  dir = new T.Vector3();
bore(run, -0.74, 0.19, pos, dir);
tank.model.position.set(run.x, run.y - run.land, -run.d);
tank.model.rotation.set(run.pitch, -run.yaw, run.roll, "YXZ");
tank.model.scale.setScalar(chassis[tankId].scale);
tank.aim(-0.74, 0.19, 0);
const muzzle = tank.model
  .getObjectByName("Barrel")
  .localToWorld(new T.Vector3(0, 0, -4));
assert.ok(
  muzzle.distanceTo(pos.addScaledVector(dir, 4 * chassis[tankId].scale)) < 1e-5,
);

for (const gear of [0, 3, 6, 7]) {
  const driver = new Driver({ ...ride }, [gear], [], undefined, () => false);
  const r = driver.run;
  Object.assign(r, { lowering: true, bladeLift: 0, bladeAngle: tilt, vd: 8 });
  const edge = bladePoint(r, 1);
  driver.blocked = (x, z, radius) =>
    Math.hypot(x - edge.x, z + edge.d) < radius;
  assert.ok(driver.collision(ride.x, ride.z, 0, 0));
  assert.ok(
    Math.abs(
      bladePoint(r, 0).d -
        r.d -
        (3.36 + bladeOffset(tankId)) * chassis[tankId].scale,
    ) < 1e-6,
  );
  const snow = new ValleySnow();
  for (let i = 0; i < 60; i++) {
    r.d += 0.2;
    snow.stamp(r);
  }
  assert.ok(snow.area > 26 && snow.flow > 0);
}

const look = { consumeFire: () => true, yaw: 0, pitch: 0 };
const cues = [];
const gun = cannon(
  new T.Scene(),
  {},
  look,
  () => false,
  (cue) => cues.push(cue),
);
const trial = new Run(new Track(1, undefined, true), tankId, [], 1, true);
for (let i = 0; i < 154; i++) {
  trial.step(idle);
  gun.step(trial, dt, false);
}
assert.deepEqual(cues, ["fire", "snow"]);
assert.equal(trial.snowmen, 1);
assert.equal(trial.zombieCoins, 0);
assert.ok(trial.track.hazards.some((o) => o.broken && o.contact?.shell));
for (let i = 0; i < 5; i++) {
  trial.step(idle);
  gun.step(trial, dt, false);
}
assert.deepEqual(cues.slice(2), ["reload", "fire"]);
let sample;
const flight = cannon(
  new T.Scene(),
  {},
  look,
  () => false,
  () => {},
  (_, p) => {
    sample = p.clone();
  },
);
const plain = new Run(new ValleyTrack(), tankId, []);
for (let i = 0; i < 30; i++) flight.step(plain, dt, false);
assert.ok(
  Math.abs(
    sample.y - (plain.y + 1.725 * chassis[tankId].scale - 9.81 * 0.125),
  ) < 1e-5,
);
const house = cottageFrame(new T.Scene(), 0, 0, 0, 0xe85216);
const y = height(0, 0) + 1.8;
assert.ok(house.strike(new T.Vector3(0, y, 3.54)));
assert.ok(!house.contains(0, 3.4, 0.15, y));
assert.ok(house.contains(3.84, 0, 0.15, y));
assert.ok(house.strike(new T.Vector3(3.84, y, 0)));
assert.ok(!house.contains(3.84, 0, 0.15));
assert.ok(house.contains(-3.84, 0, 0.15));
for (let i = 0; i < 240; i++) house.step(dt);
assert.ok(house.mesh.instanceMatrix.array.every(Number.isFinite));
house.reset();
assert.ok(house.contains(0, 3.4, 0.15, y));
console.log(
  "Tank pivot, mount, snow, gun, reload, impact, collapse and reset passed",
);

// Only the middle wheel of the left belt crosses a short ridge.
const ridge = new ValleyTrack();
ridge.ground = (x, d) => (x < 0 && Math.abs(d) < 0.25 ? 0.14 : 0);
const sprung = new Run(ridge, tankId, []);
for (let i = 0; i < 30; i++) sprung.step(idle);
assert.ok(sprung.bogies[1] > 0.09);
assert.equal(sprung.bogies[4], 0);

// Both masks should record a solid belt at the mid-axle, even on one step.
for (const valley of [false, true]) {
  const lane = valley ? new ValleyTrack() : new Track(0);
  const surface = valley ? new ValleySnow() : new SnowSystem(lane);
  const r = new Run(lane, tankId, []);
  Object.assign(r, { x: 0, d: 80, vd: 4, yaw: 0 });
  r.wheels.forEach((w) => (w.contact = true));
  const stamp = () => (valley ? surface.stamp(r) : surface.step(r));
  const value = (x, d, ch = 0) =>
    valley
      ? surface.read(x, -d, ch)
      : surface.data[surface.index(x, d) + ch] / 255;
  stamp();
  for (const sign of [-1, 1]) {
    const x = sign * 1.14 * chassis[tankId].scale;
    const bars = [];
    for (let i = -9; i <= 9; i++) {
      const d = 80 + i / 6;
      assert.ok(value(x, d) > 0.8);
      assert.equal(value(0, d), 0);
      assert.equal(value(x + sign * 0.62, d), 0);
      bars.push(value(x, d, 2));
    }
    assert.ok(Math.max(...bars) > 0.6 && Math.min(...bars) === 0);
  }
  for (let i = 0; i < 60; i++) {
    r.yaw += Math.PI / 120;
    stamp();
  }
  assert.ok(value(0, 81.33) > 0.7);
  assert.equal(value(0, 80), 0);
  Object.assign(r, { d: 90, air: true });
  stamp();
  assert.equal(value(0, 91.33), 0);
  Object.assign(r, { d: 110, air: false, vd: -4, yaw: 0 });
  for (let i = 0; i < 28; i++) {
    r.d -= 0.25;
    stamp();
  }
  for (let i = 0; i < 27; i++) assert.ok(value(-1.33, 109.75 - i * 0.25) > 0.7);
  assert.equal(value(-1.33, 96), 0);
  if (!valley) surface.dispose();
}

const figures = snowTargets(new T.Scene(), () => false);
let bursts = 0;
for (const vehicle of [0, tankId]) {
  const r = new Run(new ValleyTrack(), vehicle, [], 1, false, [7]);
  const tip = bladePoint(r, 1);
  r.x -= tip.x;
  r.d += -322 - tip.d;
  figures.reset();
  figures.collide(r, () => bursts++);
  figures.collide(r, () => bursts++);
}
assert.equal(bursts, 2);
figures.reset();
const impact = new T.Vector3(0, height(0, 322) + 2, 322);
assert.ok(figures.strike(impact));
assert.ok(!figures.strike(impact));
for (let i = 0; i < 190; i++) figures.step(dt, impact);
figures.reset();
assert.ok(figures.strike(impact));
const records = {};
for (const [site, p] of ranges.entries()) {
  assert.equal(firingLine(p), site);
  const test = new RangeRound(site, "accuracy");
  test.hit(site);
  assert.equal(test.hits, 0);
  for (let i = 0; i < 5; i++) {
    test.fired();
    assert.equal(test.step(dt, true), false);
    test.hit(i === 1 ? 1 - site : site);
    assert.equal(test.step(dt, false), i === 4);
  }
  assert.equal(test.hits, 4);
  assert.ok(test.finish(records));
  assert.ok(!test.finish(records));
  const timed = new RangeRound(site, "timed");
  assert.equal(timed.step(35, false), false);
  timed.fired();
  timed.hit(site);
  assert.equal(timed.step(29, false), false);
  assert.equal(timed.step(1, false), true);
  assert.ok(timed.finish(records));
  const practice = new RangeRound(site, "practice");
  practice.fired();
  practice.hit(site);
  assert.equal(practice.step(200, false), false);
  assert.ok(!practice.finish(records));
}
assert.equal(Object.keys(records).length, 4);
console.log(
  "Tank belt imprints, pivots, reverse, airborne gaps, village collisions and range scoring passed",
);
