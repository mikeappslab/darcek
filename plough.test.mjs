import assert from "node:assert/strict";
import { Run } from "./rally.ts";
import { drifts, ValleyTrack } from "./trails.ts";
import { ValleySnow } from "./valleySnow.ts";
import { bladePoint, tilt } from "./plough.ts";

function setup(angle = 0) {
  const run = new Run(new ValleyTrack(), 0, [], 1, false, [0]);
  Object.assign(run, {
    lowering: true,
    bladeLift: 0,
    bladeAngle: angle,
    vd: 25,
    d: -344,
  });
  run.wheels.forEach((w) => (w.contact = true));
  return { run, snow: new ValleySnow() };
}

// Straight and angled passes. The outgoing bank can be cut into a second time.
for (const angle of [0, tilt, -tilt]) {
  const { run, snow } = setup(angle);
  for (let i = 0; i < 60; i++) {
    run.d = -344 + i * 0.52;
    snow.stamp(run);
  }
  assert.ok(snow.flow > 0.1 && run.ploughLoad > 0.1);
  assert.ok(snow.area > 85 && snow.area < 115);
  if (angle)
    assert.ok(snow.roll[Number(angle > 0)] > snow.roll[Number(angle < 0)] * 3);
  const x = angle < 0 ? -2.25 : 2.25;
  assert.ok(snow.bankHeight(x, -325) > 0.13);
  assert.equal(snow.read(0, 325, 3), 1);
  const first = snow.area;
  snow.disconnect();
  for (let i = 0; i < 60; i++) {
    run.d = -344 + i * 0.52;
    snow.stamp(run);
  }
  assert.equal(snow.area, first);
  run.x = x;
  snow.disconnect();
  for (let i = 0; i < 60; i++) {
    run.d = -344 + i * 0.52;
    snow.stamp(run);
  }
  assert.equal(snow.bankHeight(x, -325), 0);
  const front = bladePoint(run, 0, 0.46);
  run.lowering = false;
  snow.stamp(run);
  assert.equal(snow.flow, 0);
  assert.ok(snow.bankHeight(front.x, front.d) > 0.01);
}
// Sweep a fast bend through both sheet boundaries, changing the angle as we go.
{
  const { run, snow } = setup();
  const inside = [];
  for (let j = 0; j <= 42; j++) {
    run.yaw = j * 0.035;
    run.vd = 36 * Math.cos(run.yaw);
    run.vx = 36 * Math.sin(run.yaw);
    run.x = 41 + 18 * (1 - Math.cos(run.yaw));
    run.d = 33 + 18 * Math.sin(run.yaw);
    run.bladeAngle = tilt * Math.sin(j / 9);
    snow.stamp(run);
    if (j > 2 && j < 41)
      for (let k = -7; k <= 7; k++) inside.push(bladePoint(run, k / 10));
  }
  for (const p of inside) assert.equal(snow.read(p.x, -p.d, 3), 1);
  snow.disconnect();
  Object.assign(run, { x: -25, d: 20, vd: 0, vx: 0 });
  snow.stamp(run);
  assert.equal(snow.read(0, -30, 3), 0);
}
// Parked tractors and reverse travel don't auto-complete a snow job.
{
  const { run, snow } = setup();
  snow.prepareDrifts({ id: 5, leg: 1, cleared: [] });
  for (const [i, p] of drifts.entries()) {
    Object.assign(run, { x: p.x, d: -p.z - 4, vd: 0 });
    snow.stamp(run);
    run.vd = -4;
    snow.stamp(run);
    assert.ok(!snow.clearedDrift(i));
    run.vd = 8;
    for (let n = 0; n < 40; n++) {
      run.d = -p.z - 7 + (n * 8) / 60;
      snow.stamp(run);
    }
    assert.ok(snow.clearedDrift(i));
  }
}
console.log(
  "Angled blades, re-ploughing, fast curves, tile boundaries and all job drifts passed",
);

// Compare the same starter tractor at full throttle on level ground.
function drivingSpeed(gear, lowered, x) {
  const track = new ValleyTrack();
  track.ground = () => 0;
  const r = new Run(track, 0, [], 1, false, gear);
  const snow = new ValleySnow();
  Object.assign(r, {
    x,
    d: -350,
    y: 0,
    lowering: lowered,
    bladeLift: lowered ? 0 : 1,
  });
  for (let tick = 0; tick < 420; tick++) {
    r.step({ gas: 1, turn: 0, brake: false });
    snow.stamp(r);
  }
  return r.speed * 3.6;
}
const transport = drivingSpeed([], false, 0);
const raised = drivingSpeed([0], false, 0);
const clearing = drivingSpeed([0], true, 0);
const deep = drivingSpeed([0], true, 82);
assert.ok(transport > 45 && transport < 51);
assert.ok(raised < transport && raised > 0.9 * transport);
assert.ok(clearing < 0.7 * raised && clearing > 12);
assert.ok(deep < clearing && deep > 4);
console.log("Starter tractor speeds in km/h", {
  transport,
  raised,
  clearing,
  deep,
});

// Compare sustained speed on identical surfaces, using a fixed blade load
// to isolate the drivetrain from variations in the valley's snow cover.
function sustainedSnowSpeed(vehicle, kit, surface, load) {
  const track = new ValleyTrack();
  track.ground = () => 0;
  track.surface = () => surface;
  track.weather = () => 0;
  const r = new Run(track, vehicle, kit, 1, false, load ? [0] : []);
  Object.assign(r, {
    x: 0,
    d: 0,
    y: 0,
    ploughLoad: load,
    lowering: !!load,
    bladeLift: load ? 0 : 1,
  });
  for (let tick = 0; tick < 600; tick++)
    r.step({ gas: 1, turn: 0, brake: false });
  return r.speed * 3.6;
}
// Engine ratings in ascending order, regardless of purchase price.
for (const [surface, load] of [
  [0, 0.5],
  [5, 0],
  [5, 1],
]) {
  let previous = 0;
  for (const vehicle of [0, 2, 1, 3, 4, 5]) {
    const standard = sustainedSnowSpeed(vehicle, [], surface, load);
    const upgraded = sustainedSnowSpeed(vehicle, [2], surface, load);
    assert.ok(
      standard > previous,
      `vehicle ${vehicle}: ${standard} vs ${previous}`,
    );
    assert.ok(
      upgraded > standard * 1.1,
      `engine upgrade for vehicle ${vehicle}`,
    );
    previous = standard;
  }
}
console.log(
  "All six tractor engines and power upgrades improve sustained speed under snow load",
);
