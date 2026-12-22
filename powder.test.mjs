import assert from "node:assert/strict";
import * as T from "three";
import { machine } from "./vehicle.ts";
import { powder } from "./powder.ts";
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
  car = rig.car,
  fx = powder(scene, rig);
const deposits = scene.children.find(
  (m) => m.isInstancedMesh && m.geometry.type === "SphereGeometry",
);
const road = new Track(0),
  transform = new T.Matrix4(),
  centre = new T.Vector3();
for (let vehicle = 0; vehicle < 6; vehicle++)
  for (const gear of [[], [2], [0], [3], [6], [7]]) {
    rig.configure({ vehicle, kit: [], mods: [], gear, hat: true });
    rig.wheels();
    const run = new Run(road, vehicle, [], 1, false, gear);
    fx.reset();
    fx.emit(
      run,
      {
        o: { d: 10, kind: "sleepy" },
        side: 0,
        speed: 20,
        x: 0,
        time: 1,
        vd: 20,
        vx: 0,
        plough: run.equippedBlade,
      },
      false,
      false,
    );
    const frame = fx.snapshot();
    for (const lift of [0, 0.72]) {
      rig.liftBlade(lift);
      for (const coverage of [fx.coverage, 0.35]) {
        fx.replay(coverage, frame);
        assert.ok(deposits.visible && deposits.count > 0);
        const panels = [];
        car.plough.traverseVisible((o) => {
          if (car.bladePanels.includes(o)) panels.push(o);
        });
        const covered = new Set();
        for (let i = 0; i < deposits.count; i++) {
          deposits.getMatrixAt(i, transform);
          centre.setFromMatrixPosition(transform);
          const point = car.a.worldToLocal(centre.clone());
          if (point.z >= -2.5) continue;
          const panel = panels.find((m) => {
            const v = m.worldToLocal(centre.clone());
            return (
              Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) <= 0.501
            );
          });
          assert.ok(
            panel,
            `floating snow on tractor ${vehicle}, gear [${gear}], lift ${lift}, at ${point.toArray()}`,
          );
          covered.add(panel);
        }
        if (coverage > 0.8)
          assert.equal(covered.size, run.equippedBlade ? panels.length : 0);
      }
    }
    fx.paint(0);
    assert.equal(deposits.visible, false);
  }
console.log(
  "Snowman impacts, fading and replay passed for six tractors, bare fronts, bumpers and all four ploughs raised and lowered",
);
