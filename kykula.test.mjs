import { visibility } from "./weather.ts";
import { snowDepth } from "./drifts.ts";
import { Track, Run } from "./rally.ts";
import { defaultTrim } from "./trailers.ts";
import { pilot } from "./rally.test.mjs";
import assert from "node:assert/strict";
for (const full of [false, true])
  for (const style of ["quiet", "festive"]) {
    const t = new Track(2, undefined, full, style);
    assert.equal(t.length, full ? 10786 : 3110);
    if (t.mappedDrive) {
      assert.equal(t.mappedDrive.station(150), 150);
      assert.equal(t.mappedDrive.station(10714), t.length - 72);
    } else {
      assert.equal(style, "festive");
      assert.ok(!full && t.adventure && t.deck(t.bridge));
      assert.ok(t.height(t.length) - t.height(t.merge) > 150);
      assert.ok(t.hazards.some((o) => o.swing));
    }
    assert.equal(t.swarms.length > 0, style === "festive");
    if (t.mappedDrive)
      assert.ok(
        [...t.prizes, ...t.hazards].every(
          (o) => o.d > 150 && o.d < t.length - 250,
        ),
      );
    for (let v = 0; v < 6; v++) {
      const r = new Run(t, v, [], 1, full, []);
      for (let i = 0; i < 100000 && !r.outcome; i++) r.step(pilot(r));
      console.log(style, full, v, r.outcome, r.d | 0, r.time | 0, r.recoveries);
      assert.equal(r.outcome, "win");
      assert.equal(r.recoveries, 0);
      if (full) assert.equal(r.claim(), 0);
      r.claim();
      assert.equal(r.claim(), 0);
    }
  }

for (const full of [true, false]) {
  const t = new Track(2, undefined, full, "quiet");
  for (let index = 0; index < 4; index++) {
    const r = new Run(t, 0, [], 1, full, [3], undefined, {
      index,
      style: defaultTrim(index),
      loaded: true,
    });
    for (let i = 0; i < 100000 && !r.outcome; i++) r.step(pilot(r));
    assert.equal(r.outcome, "win");
    assert.equal(r.recoveries, 0);
    console.log("Loaded", full, index, r.time | 0);
  }
}

const story = new Track(2, undefined, false, "festive");
for (const jump of [false, true]) {
  for (let i = 0; i < 10; i++) {
    const loaded = i >= 6;
    if (!jump && !loaded) continue; // Already covered by the main route runs.
    const r = new Run(
      story,
      loaded ? 0 : i,
      [],
      1,
      false,
      loaded ? [3] : [],
      undefined,
      loaded
        ? { index: i - 6, style: defaultTrim(i - 6), loaded: true }
        : undefined,
    );
    let airborne = false;
    for (let n = 0; n < 40000 && !r.outcome; n++) {
      r.step(pilot(r, jump));
      airborne ||= r.air;
    }
    assert.equal(r.outcome, "win");
    assert.equal(r.track, story);
    assert.equal(airborne, jump);
    assert.equal(r.recoveries, 0);
  }
}
const retry = new Run(story, 0, [], 1);
for (let n = 0; n < 40000 && !retry.recoveries; n++) {
  const input = pilot(retry, true);
  if (retry.track.fast && retry.d > story.bridge - 43) {
    input.gas = retry.speed < 7 ? 1 : 0;
    input.brake = retry.speed > 8;
  }
  retry.step(input);
}
assert.equal(retry.recoveries, 1);
while (retry.recover > 0) retry.step(pilot(retry));
assert.ok(
  retry.track === story && retry.d < story.fork && retry.d > story.fork - 70,
);
for (let n = 0; n < 40000 && !retry.outcome; n++) retry.step(pilot(retry));
assert.equal(retry.outcome, "win");
assert.equal(retry.recoveries, 1);
console.log("Bridge, jump, loaded trailers and missed jump recovery passed");

for (let d = story.climbStart; d <= story.length; d += 2) {
  assert.equal(story.road(d), 1);
  for (const x of [-story.width(d), 0, story.width(d)])
    assert.equal(snowDepth(story, x, d), 1);
  if (d >= story.climbStart + 110) {
    const front = visibility(story, d, 4, false);
    assert.ok(front.storm > 0.8 && front.far >= 60 && front.far < 80);
    assert.ok(visibility(story, d, 4, true).far > front.far);
  }
}
assert.equal(visibility(story.shortcut, story.bridge, 4, false).storm, 0);
for (let index = 0; index < 4; index++) {
  const r = new Run(story, 0, [], 1, false, [3], undefined, {
    index,
    style: defaultTrim(index),
    loaded: true,
  });
  for (const d of [2425, 2635, 2845]) {
    r.checkpoint = d;
    r.fail("fall");
    while (r.recover) r.step(pilot(r));
    const resets = r.recoveries;
    for (let n = 0; n < 1200 && r.d < d + 38; n++) r.step(pilot(r));
    assert.ok(
      r.d >= d + 38 && r.recoveries === resets,
      "Loaded restart " + [index, d, r.d],
    );
  }
}
console.log(
  "Full snow cover, storm visibility and 12 loaded hill starts passed",
);
