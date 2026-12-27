import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { tankId, fleet, chassis, bladeOffset } from "./content.ts";
import { bladePoint, tilt } from "./plough.ts";
import { Run, Track } from "./rally.ts";
import { Driver, restore, ValleyTrack, height } from "./trails.ts";
import { ValleySnow } from "./valleySnow.ts";
import { tankRig } from "./tankRig.ts";
import { cannon, bore } from "./cannon.ts";
import { cottageFrame } from "./destruction.ts";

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
