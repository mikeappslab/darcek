import { Track, Run } from "./rally.ts";
import { landscape } from "./world.ts";
import { pilot } from "./rally.test.mjs";
import { Raycaster, Vector3 } from "three";
import assert from "node:assert/strict";
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
let fail = 0;
for (let id = 0; id < 16; id++) {
  const main = new Track(id),
    scene = landscape(main);
  const terrain = scene.root.children.filter((o) => o.userData.unique);
  for (const mesh of terrain) mesh.geometry.computeBoundingBox();
  for (const t of [main, main.shortcut]) {
    const r = new Run(
      main,
      0,
      [],
      1,
      false,
      t.ramps.some((j) => j.rocket) ? [1] : [],
    );
    for (let n = 0; n < 15000 && !r.outcome; n++) r.step(pilot(r, t.fast));
    assert.ok(
      r.outcome === "win" && !r.recoveries && r.shortcut === t.fast,
      "Stage " + (id + 1),
    );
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
          const hits = ray.intersectObjects(terrain, false);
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
console.log("32 routes and 64 junction approaches clear");
