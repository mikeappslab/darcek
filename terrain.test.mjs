import { Track, Run } from "./rally.ts";
import { landscape } from "./world.ts";
import { pilot } from "./rally.test.mjs";
import { Raycaster, Vector3 } from "three";
import assert from "node:assert/strict";
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
let fail = 0;
for (let id = 0; id < 17; id++) {
  const main =
      id === 16 ? new Track(2, undefined, false, "festive") : new Track(id),
    scene = landscape(main);
  const terrain = scene.root.children.filter((o) => o.userData.unique);
  for (const mesh of terrain) mesh.geometry.computeBoundingBox();
  const hills = terrain.filter((m) => m.userData.hills);
  const roads = terrain.filter((m) => !m.userData.hills);
  assert.ok(hills.length);
  const cast = (meshes) =>
    ray.intersectObjects(
      meshes.filter((m) => ray.ray.intersectsBox(m.geometry.boundingBox)),
      false,
    );
  for (const t of [main, main.shortcut]) {
    const r = new Run(
      main,
      0,
      [],
      1,
      false,
      t.ramps.some((j) => j.rocket) ? [1] : [],
    );
    for (let n = 0; n < 40000 && !r.outcome; n++) r.step(pilot(r, t.fast));
    assert.ok(
      r.outcome === "win" && !r.recoveries && r.shortcut === t.fast,
      "Stage " + (id + 1),
    );
    // Check both tyre lines along both branches, including crests, and
    // verify that every off-road sample has a landscape beneath it.
    // Offset from exact jump lips, where a ray may graze the boundary.
    for (
      let d = t.fast ? t.fork + 2.37 : 2.37;
      d < (t.fast ? t.merge : t.length);
      d += 11
    ) {
      for (const side of [-1, 1]) {
        const point = t.point(side * 1.25, d);
        ray.ray.origin.set(point.x, 500, point.z);
        const floor = cast(hills)[0];
        assert.ok(
          floor && floor.point.y < t.elevationAt(d) - 4,
          "Valley clearance " + [id + 1, t.fast, d, side],
        );
        if (!t.gap(d)) {
          const road = cast(roads)[0];
          assert.ok(
            road && Math.abs(road.point.y - t.ground(side * 1.25, d)) < 0.55,
            "Road " +
              [
                id + 1,
                t.fast,
                d,
                side,
                road?.point.y,
                t.ground(side * 1.25, d),
              ],
          );
        }
        const outer = t.point(side * 65, d);
        ray.ray.origin.set(outer.x, 500, outer.z);
        assert.ok(cast(hills).length, "Missing ground " + [id + 1, d, side]);
      }
    }
    for (const end of [main.fork, main.merge]) {
      let missing = 0,
        raised = 0,
        highest = -Infinity,
        example = "";
      for (let m = -9.5; m < main.junctionLength + 18; m += 1.25) {
        if (t.fast && m < 0) continue;
        const d = end + ((end === t.fork ? 1 : -1) * m) / t.scale;
        for (const x of [-0.7, 0, 0.7]) {
          const offset = x * t.width(d),
            p = t.point(offset, d);
          ray.ray.origin.set(p.x, 350, p.z);
          const hits = cast(roads);
          const delta = hits[0]?.point.y - t.ground(offset, d);
          if (!hits.length || delta < -0.33) missing++;
          if (delta > 0.33) raised++;
          if (delta > highest) {
            highest = delta;
            example = [m, x].join(",");
          }
        }
      }
      if (missing || raised) {
        fail++;
        console.log(
          id + 1,
          t.fast ? "alt" : "main",
          end === t.fork ? "fork" : "merge",
          missing,
          raised,
          highest.toFixed(2),
          example,
        );
      }
    }
  }
  scene.dispose();
}
assert.equal(fail, 0);
console.log("34 routes and 68 junction approaches clear");
