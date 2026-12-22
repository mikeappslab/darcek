import { Track, Run } from "./rally.ts";
import { prepareJob, trailers } from "./trailers.ts";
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
  const ranges = scene.root.children.filter(
    (o) => o.isInstancedMesh && o.geometry.userData.mountain,
  );
  assert.ok(ranges.length);
  for (const m of ranges) {
    assert.ok(Number.isFinite(m.boundingSphere.radius));
    assert.ok(m.geometry.index, "Peaks need shared vertex normals");
    assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
  }
  for (const mesh of roads) {
    const pos = mesh.geometry.attributes.position;
    assert.ok(pos.array.every(Number.isFinite));
    const idx = mesh.geometry.index.array;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i],
        b = idx[i + 1];
      if (Math.abs(pos.getY(a) - pos.getY(b)) < 4) continue;
      assert.ok(
        Math.hypot(pos.getX(a) - pos.getX(b), pos.getZ(a) - pos.getZ(b)) > 0.01,
        "Collapsed snowbank on stage " + (id + 1),
      );
    }
  }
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
    r.track = t;
    for (const [i, p] of t.prizes.entries()) {
      const pt = t.point(p.x, p.d);
      for (const q of t.prizes.slice(i + 1)) {
        const other = t.point(q.x, q.d);
        assert.ok(
          Math.hypot(pt.x - other.x, pt.z - other.z) > 1.9,
          "Overlapping prizes " + [id + 1, t.fast, p.d, q.d],
        );
      }
      if (p.type !== 1) continue;
      const gift = scene.root.children.find(
        (m) =>
          m.userData.lane === t &&
          Math.hypot(m.position.x - pt.x, m.position.z - pt.z) < 1e-4,
      );
      assert.ok(gift);
      r.d = p.d - 5;
      scene.update(
        r,
        (1.5 * Math.PI + 2 * Math.PI * Math.ceil(p.d / (2 * Math.PI)) - p.d) /
          2.4,
      );
      gift.updateMatrixWorld(true);
      for (const x of [-0.5, 0.5])
        for (const z of [-0.5, 0.5]) {
          const v = new Vector3(x, 0, z).applyMatrix4(gift.matrixWorld);
          ray.ray.origin.set(v.x, 500, v.z);
          const hit = cast(roads)[0];
          // The last airborne gift straddles the landing lip. A missing
          // road is only valid if this particular corner is over the gap.
          const at = t.project(v, p.d, false);
          if (!hit) assert.ok(t.gap(at.d), "Missing surface " + [id + 1, p.d]);
          assert.ok(
            v.y > (hit?.point.y ?? t.elevationAt(at.d)) + 0.08,
            "Buried gift " + [id + 1, t.fast, p.d],
          );
        }
    }
    for (const o of t.hazards.filter((h) => h.type === "log" && !h.swing)) {
      const pt = t.point(o.x, o.d);
      const log = scene.root.children.find(
        (m) =>
          m.userData.lane === t &&
          Math.hypot(m.position.x - pt.x, m.position.z - pt.z) < 1e-4,
      );
      assert.ok(log);
      log.updateMatrixWorld(true);
      for (const x of [-1.5, 0, 1.5]) {
        const v = new Vector3(x, 0.69, 0).applyMatrix4(log.matrixWorld);
        ray.ray.origin.set(v.x, 500, v.z);
        const hit = cast(roads)[0];
        assert.ok(
          hit && v.y - hit.point.y > 0.42 && v.y - hit.point.y < 1.17,
          "Log height " + [id + 1, o.d, x, v.y - hit?.point.y],
        );
      }
    }
    r.track = main;
    r.d = 0;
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
        assert.ok(
          !ray
            .intersectObjects(ranges, false)
            .some((hit) => hit.point.y > t.ground(side * 1.25, d) - 0.5),
          "Mountain overlaps driving surface " + [id + 1, t.fast, d, side],
        );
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
// Delivery jobs close the jumps. Check the rebuilt road at each former
// gap, including the shortcut, with the actual job terrain.
for (const { stage } of trailers) {
  const t = new Track(stage);
  const gaps = [t, t.shortcut].flatMap((l) =>
    l.ramps.map((r) => [l, r.at + (0.5 * r.gap) / l.metric(r.at)]),
  );
  prepareJob(t);
  const job = landscape(t);
  const roads = job.root.children.filter(
    (m) => m.userData.unique && !m.userData.hills,
  );
  for (const [lane, d] of gaps) {
    const p = lane.point(0, d);
    ray.ray.origin.set(p.x, 500, p.z);
    const hit = ray.intersectObjects(roads, false)[0];
    assert.ok(
      hit && Math.abs(hit.point.y - lane.ground(0, d)) < 0.35,
      "Delivery road " + [stage, d],
    );
  }
  job.dispose();
}
assert.equal(fail, 0);
console.log("34 routes and 68 junction approaches clear");
