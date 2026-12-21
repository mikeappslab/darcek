import * as T from "three";
import assert from "node:assert/strict";
import { machine } from "./vehicle.ts";
import { CockpitRig } from "./cockpit.ts";
import { Run, Track } from "./rally.ts";
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return { fillRect() {}, fillText() {} };
      },
    };
  },
};
const scene = new T.Scene(),
  rig = machine(scene),
  car = rig.car;
const point = new T.Vector3(),
  instance = new T.Matrix4(),
  matrix = new T.Matrix4(),
  inverse = new T.Matrix4();
const triangle = new T.Triangle(),
  origin = new T.Vector3();
const seen = new Set();
const guardLimits = new Map();
// Separating plane normal to the articulated rear axle's direction of travel.
// Each extremum is taken over actual transformed guard vertices.
function checkNeighbour(i, key) {
  const g = rig.guards[i],
    rear = !!(i % 2),
    other = rig.guards[i ^ 1].envelope;
  inverse.copy(car.pivot.matrixWorld).invert();
  if (!guardLimits.has(key)) {
    let edge = -Infinity;
    g.mount.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      const pos = mesh.geometry.attributes.position;
      matrix.multiplyMatrices(inverse, mesh.matrixWorld);
      for (let n = 0; n < pos.count; n++) {
        point.fromBufferAttribute(pos, n).applyMatrix4(matrix);
        edge = Math.max(edge, rear ? -point.z : point.z);
      }
    });
    guardLimits.set(key, edge);
  }
  matrix.multiplyMatrices(inverse, rig.guards[i ^ 1].mount.matrixWorld);
  const opposite = matrix.elements[14];
  const lateral =
    Math.abs(matrix.elements[2]) * Math.max(other.inside, other.outside);
  const gap =
    ((rear ? -opposite : opposite) -
      guardLimits.get(key) -
      lateral -
      Math.abs(matrix.elements[10]) * other.length) *
    car.a.scale.x;
  assert.ok(gap >= 0.04, JSON.stringify({ i, gap, key, other }));
  minimum = Math.min(gap, minimum);
}
let minimum = Infinity,
  total = 0;
// Clip each face to the strut footprint plus a 50 mm margin. A triangle
// can extend from the flat centre all the way to the lower curled ends.
function strutFloor(vertices) {
  let height = Infinity;
  for (let j = 0; j < 3; j++) {
    const a = vertices[j],
      b = vertices[(j + 1) % 3];
    if (Math.abs(a.z) <= 0.43) height = Math.min(height, a.y);
    for (const z of [-0.43, 0.43]) {
      if (a.z === b.z) continue;
      const t = (z - a.z) / (b.z - a.z);
      if (t >= 0 && t <= 1) height = Math.min(height, a.y + (b.y - a.y) * t);
    }
  }
  return height;
}
function clearance(i, travel) {
  const guard = rig.guards[i],
    pod = rig.pods[i].pod,
    w = car.wheels[i];
  const belt = pod.visible;
  inverse.copy(guard.mount.matrixWorld).invert();
  let radius = 0,
    minX = Infinity,
    maxX = -Infinity,
    innerTop = -Infinity,
    outerTop = -Infinity;
  for (const root of belt
    ? [pod]
    : car.chains.visible
      ? [w, car.chains.children[i]]
      : [w]) {
    root.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      for (let j = 0; j < (mesh.isInstancedMesh ? mesh.count : 1); j++) {
        matrix.multiplyMatrices(inverse, mesh.matrixWorld);
        if (mesh.isInstancedMesh) {
          mesh.getMatrixAt(j, instance);
          matrix.multiply(instance);
        }
        const pos = mesh.geometry.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          point.fromBufferAttribute(pos, k).applyMatrix4(matrix);
          minX = Math.min(minX, point.x);
          maxX = Math.max(maxX, point.x);
          radius = Math.max(
            radius,
            Math.hypot(point.y + 0.27 - travel, point.z),
          );
          if (Math.abs(point.z) < 0.38) innerTop = Math.max(innerTop, point.y);
          else outerTop = Math.max(outerTop, point.y);
        }
      }
    });
  }
  let gap = Infinity;
  guard.mount.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    matrix.multiplyMatrices(inverse, mesh.matrixWorld);
    const pos = mesh.geometry.attributes.position,
      indices = mesh.geometry.index;
    const vertices = [triangle.a, triangle.b, triangle.c];
    for (let n = 0; n < (indices?.count ?? pos.count); n += 3) {
      let lo = Infinity,
        hi = -Infinity,
        minY = Infinity,
        near = Infinity,
        far = -Infinity;
      for (let j = 0; j < 3; j++) {
        const p = vertices[j]
          .fromBufferAttribute(pos, indices ? indices.getX(n + j) : n + j)
          .applyMatrix4(matrix);
        lo = Math.min(lo, p.x);
        hi = Math.max(hi, p.x);
        minY = Math.min(minY, p.y);
        near = Math.min(near, p.z);
        far = Math.max(far, p.z);
        p.x = 0;
      }
      const side = Math.max(minX - hi, lo - maxX);
      // Test complete projected faces against the swept tyre cylinder, not
      // just the arch vertices. Belt struts stand above the moving shoes.
      const radial = belt
        ? Math.min(minY - outerTop, strutFloor(vertices) - innerTop)
        : triangle.closestPointToPoint(origin, point).length() - radius;
      const separation =
        Math.max(radial, side, belt ? near - 0.98 * pod.scale.z : -Infinity) *
        car.a.scale.x;
      if (separation < 0.04)
        throw Error(
          JSON.stringify({
            separation,
            radial,
            side,
            i,
            travel,
            guard: guard.profile,
            near,
            far,
            minY,
            shape: mesh.geometry.type,
            component: mesh.position,
          }),
        );
      gap = Math.min(gap, separation);
    }
  });
  minimum = Math.min(minimum, gap);
}
const choices = Array.from({ length: 21 }, (_, i) => ({
  tyre: Math.floor(i / 3),
  size: i % 3,
}));
for (let vehicle = 0; vehicle < 6; vehicle++) {
  for (const [a, front] of choices.entries())
    for (const [b, rear] of choices.entries()) {
      const kit = a % 2 || b % 2 ? [0, 1, 7] : [],
        gear = (a + b) % 3 ? [4] : [];
      rig.configure({
        vehicle,
        kit,
        gear,
        mods: [],
        hat: true,
        setups: { [vehicle]: [front, rear] },
      });
      const base = car.wheels.map((w) => w.position.y);
      for (const turn of [-1, -0.5, 0, 0.5, 1]) {
        const travel = turn === 0 ? -0.25 : Math.abs(turn) === 1 ? 0.27 : 0;
        car.pivot.rotation.y = vehicle === 5 ? turn * 0.26 : 0;
        car.wheels.forEach((w, i) => {
          w.position.y = base[i] + travel;
          w.rotation.set(
            turn * 2.35,
            i % 2 || front.tyre === 6
              ? 0
              : -turn *
                  (vehicle === 5 ? 0.15 : 0.41) *
                  (1 + (i < 2 ? -1 : 1) * turn * 0.12),
            0,
            "YXZ",
          );
        });
        rig.wheels();
        rig.damage(turn, 0.18 * turn, -0.15 * turn);
        car.a.updateMatrixWorld(true);
        for (const [i, g] of rig.guards.entries()) {
          const belt = (i % 2 ? rear : front).tyre === 6;
          assert.equal(
            g.mount.visible,
            vehicle >= 4 || (vehicle === 2 && belt),
          );
          if (!g.mount.visible) {
            assert.equal(g.shell.children.length + g.lip.children.length, 0);
            if (i % 2)
              assert.ok(
                g.snow.every(
                  (s) => s.parent === g.deck && s.position.y === 1.31,
                ),
              );
            continue;
          }
          const axle = car.wheels[i].visible ? car.wheels[i] : rig.pods[i].pod;
          inverse.copy(g.mount.matrixWorld).invert();
          matrix.multiplyMatrices(inverse, axle.matrixWorld);
          point.setFromMatrixPosition(matrix);
          assert.ok(point.distanceTo(origin.set(0, travel - 0.27, 0)) < 1e-6);
          origin.setScalar(0);
          assert.ok(Math.abs(matrix.elements[2]) < 1e-6);
          // Reuse measurements only for identical fitted profiles and transforms.
          const key = [vehicle, i, g.profile, turn].join("/");
          checkNeighbour(i, key);
          if (!seen.has(key)) {
            clearance(i, travel);
            seen.add(key);
          }
        }
      }
      total++;
    }
  console.log("Tractor", vehicle, total, "configurations checked");
}
assert.equal(total, 2646);
console.log("Minimum conservative clearance", Math.floor(minimum * 1000), "mm");

// Exercise the actual seat controller at arbitrary world poses. Skip drawing
// to the instrument canvas here, which the browser suite covers.
const cockpit = new CockpitRig(rig),
  camera = new T.PerspectiveCamera(70, 16 / 9, 0.1, 410);
cockpit.cluster.update = () => {};
const tr = new Track(3),
  identity = new T.Quaternion(),
  seat = new T.Quaternion(),
  relative = new T.Quaternion();
for (let vehicle = 0; vehicle < 6; vehicle++) {
  rig.configure({ vehicle, gear: [], kit: [], mods: [], hat: true });
  const r = new Run(tr, vehicle, [], 1, false, []);
  for (let step = 0; step < 120; step++) {
    const t = step / 119;
    r.turn = 2 * t - 1;
    r.time = t * 2;
    r.transfer = 0.27 * r.turn;
    r.land = step === 70 ? 0.2 : 0;
    r.air = step > 45 && step < 70;
    r.recoil = 0.15 * Math.cos(23 * t);
    r.kick = 0.18 * Math.sin(t * 7);
    car.a.position.set(t * 50, Math.sin(t * 14) * 4, -t * 200);
    car.a.rotation.set(Math.sin(t * 10) * 0.45, t * 4, r.turn * 0.12, "YXZ");
    rig.damage(0, 0.18 * r.kick, 0.18 * r.recoil);
    const reduced = step > 95,
      restart = step % 40 === 0;
    cockpit.drive(
      camera,
      r,
      null,
      scene,
      0,
      reduced,
      1 / 60,
      restart,
      step === 73,
    );
    car.a.updateMatrixWorld(true);
    assert.equal(cockpit.cab.parent, car.exhaust.parent);
    const local = cockpit.cab
      .worldToLocal(point.copy(camera.position))
      .multiplyScalar(car.a.scale.x);
    assert.ok(Math.abs(local.x) <= 0.02 && Math.abs(local.y) <= 0.03);
    relative
      .copy(cockpit.cab.getWorldQuaternion(seat))
      .invert()
      .multiply(camera.quaternion);
    identity.setFromAxisAngle(new T.Vector3(1, 0, 0), -0.101);
    assert.ok(relative.angleTo(identity) < Math.PI / 90);
    if (reduced || restart)
      assert.ok(local.length() < 1e-8 && relative.angleTo(identity) < 1e-6);
    // All hands, cuffs and sleeves stay in front of the instrument face.
    inverse.copy(cockpit.console.matrixWorld).invert();
    for (const root of cockpit.cab.children) {
      if (
        [
          cockpit.console,
          cockpit.enclosed,
          cockpit.mirrors,
          cockpit.eye,
        ].includes(root)
      )
        continue;
      root.traverseVisible((mesh) => {
        if (!mesh.isMesh || mesh.parent === cockpit.hub || mesh === root)
          return;
        matrix.multiplyMatrices(inverse, mesh.matrixWorld);
        const positions = mesh.geometry.attributes.position;
        for (let j = 0; j < positions.count; j++) {
          point.fromBufferAttribute(positions, j).applyMatrix4(matrix);
          assert.ok(point.z > 0.065, "Wheel or hand entered instrument panel");
        }
      });
    }
  }
  cockpit.set(false);
  assert.ok(rig.driver.a.visible && !cockpit.cab.visible);
}
console.log(
  "Six cabs, steering sweep, sleeves, head limits, reduced motion and seat reset passed",
);
