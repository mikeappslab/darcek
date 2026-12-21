import assert from "node:assert/strict";
import { Track, Run } from "./rally.ts";
import { landscape } from "./world.ts";
import { crossing } from "./roadside.ts";
import { profiles } from "./profiles.ts";
import { foley } from "./foley.ts";

for (const speed of [2, 10, 22, 44, 70]) {
  for (const hz of [15, 30, 60, 120]) {
    let f = 0;
    for (let d = 60, t = 0; d >= -10; d -= speed / hz, t += 1 / hz) {
      const n = crossing(f, d, Math.max(0, t - (60 - 38) / speed), 1.95);
      assert.ok(n >= f && n <= 1);
      if (d < 14) assert.equal(n, 1);
      f = n;
    }
  }
}
const sounds = new Set();
foley(
  {
    createBuffer(_, length) {
      return {
        getChannelData() {
          return (this.samples ??= new Float32Array(length));
        },
      };
    },
  },
  (name, b) => {
    if (["bark", "hoof", "chirrup", "powder"].includes(name)) {
      const data = b.getChannelData(0);
      assert.ok(
        data.every((v) => Number.isFinite(v) && Math.abs(v) <= 1) &&
          data.some((v) => Math.abs(v) > 0.2),
      );
      sounds.add(name);
    }
  },
);
assert.equal(sounds.size, 4);
const seen = new Set();
let seed = 84;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 17; i++) {
  const track =
    i === 16 ? new Track(2, undefined, false, "festive") : new Track(i);
  const level = landscape(track),
    r = new Run(track, 0, []),
    life = level.life;
  const calls = [];
  const audio = (kind, pan, range) => {
    assert.ok(Number.isFinite(pan) && Math.abs(pan) <= 1 && range >= 0);
    calls.push(kind);
  };
  const count = track.hazards.length;
  life.reset(audio, random);
  const first = life.scenes.map((s) => s.d);
  life.reset(audio, random);
  assert.notDeepEqual(
    first,
    life.scenes.map((s) => s.d),
  );
  let t = 1;
  for (const scene of life.scenes) {
    const { kind, d, lane } = scene;
    assert.ok(!lane.gap(d) && !lane.deck(d) && !lane.inJunction(d));
    r.track = lane;
    seen.add(kind);
    for (const dist of [55, 42, 30, 17, 7, 0, -12]) {
      r.time = t += 0.48;
      r.d = d - dist / lane.metric(d);
      r.vd = dist > 17 ? 18 : 30;
      if (dist === 55) life.honk(t);
      for (const profile of Object.values(profiles))
        level.update(r, t, profile.trees, dist === 7);
      assert.ok(Number.isFinite(scene.alert));
      if (kind === "deer" && dist <= 7) assert.equal(scene.progress, 1);
      if (kind === "rabbit" && dist <= 7) assert.equal(scene.progress, 1);
    }
    for (const m of level.root.children)
      if (m.isInstancedMesh && !m.frustumCulled) {
        assert.ok(m.count <= m.instanceMatrix.count);
        assert.ok(
          m.instanceMatrix.array
            .subarray(0, m.count * 16)
            .every(Number.isFinite),
        );
      }
  }
  assert.equal(track.hazards.length, count);
  assert.equal(r.score, 0);
  assert.ok(calls.length > 0);
  const tree = track.hazards.find((h) => h.type === "pine");
  if (tree) {
    life.hit({ ...tree, material: "pine" }, track, t);
    assert.equal(calls.at(-1), "snow");
  }
  life.reset(audio, random);
  assert.ok(
    life.scenes.every((s) => s.progress === 0 && !Number.isFinite(s.alert)),
  );
  if (i === 16) {
    const garland = level.root.children.find((o) => o.userData.garland);
    level.update(r, 0);
    const dim = garland.material.color.r;
    level.update(r, 12);
    assert.ok(garland.material.color.r > dim);
  }
  level.dispose();
}
assert.equal(seen.size, 6);
console.log(
  "17 scenes, six encounter types, horn, clearance, audio, dusk and reset passed",
);
