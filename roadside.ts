import { Group } from "three";
import {
  group,
  ball,
  box,
  cyl,
  red,
  brown,
  dark,
  white,
  gold,
  type Obj,
} from "./models.ts";
import { deer } from "./landmarks.ts";
import type { Track, Run, ContactSound } from "./rally.ts";
import type { crowd } from "./crowd.ts";

const { sin, cos, abs, min, max, PI } = Math;
const unit = (u: number) => max(0, min(1, u));
const ease = (u: number) => unit(u) ** 2 * (3 - 2 * unit(u));
type Kind = "deer" | "rabbit" | "birds" | "family" | "dog" | "plough";
export type Cue = Kind | "snow";
type Sound = (kind: Cue, pan: number, distance: number) => void;
type Scene = {
  lane: Track;
  d: number;
  side: number;
  kind: Kind;
  alert: number;
  progress: number;
  heard: number;
  pace: number;
};

// Keep these rigs detached. The game's crowd renderer copies only active
// poses into shared instance buffers, independent of the number of stops.
function neighbour(parent: Obj, coat: number) {
  const body = group(parent);
  for (const side of [-1, 1]) {
    cyl(body, 0x243b62, side * 0.17, 0.35, 0, 0.14, 0.56);
    box(body, brown, side * 0.17, 0.12, 0.07, 0.29, 0.24, 0.46);
  }
  ball(body, coat, 0, 0.92, 0, 0.45, 0.57, 0.34);
  cyl(body, 0xffcb58, 0, 1.31, 0, 0.37, 0.16);
  const head = group(body, 0, 1.66, 0);
  ball(head, 0xf6bd8b, 0, 0, 0, 0.39, 0.39, 0.36);
  for (const side of [-1, 1]) ball(head, dark, side * 0.14, 0.005, 0.34, 0.047);
  ball(head, 0xe68c67, 0, -0.07, 0.364, 0.066);
  ball(head, coat, 0, 0.26, 0, 0.43, 0.31, 0.41);
  cyl(head, white, 0, 0.19, 0, 0.435, 0.115);
  ball(head, white, 0, 0.59, 0, 0.12);
  const arms = [-1, 1].map((side) => {
    const arm = group(body, 0.39 * side, 1.2, 0);
    cyl(arm, coat, 0, -0.25, 0, 0.13, 0.54);
    ball(arm, dark, 0, -0.55, 0, 0.145);
    return arm;
  });
  return { body, head, arms };
}
export function family(a: Obj) {
  const adult = neighbour(a, 0x18867f),
    child = neighbour(a, red);
  adult.body.position.x = -1.52;
  child.body.position.x = 0.13;
  child.body.scale.setScalar(0.77);
  const snow = group(a, 1.25, 0, 0);
  ball(snow, white, 0, 0.48, 0, 0.65, 0.59, 0.65);
  const head = group(snow, 0, 1.15, 0);
  ball(head, white, 0, 0, 0, 0.46);
  for (const side of [-1, 1]) ball(head, dark, 0.16 * side, 0.07, 0.42, 0.058);
  cyl(snow, red, 0, 0.87, 0, 0.47, 0.12);
  ball(head, 0xff8126, 0, -0.02, 0.49, 0.078, 0.078, 0.18);
  const lump = ball(a, white, 0, 0, 0, 0.23);
  return (t: number, look: number, beat: number, elapsed: number) => {
    adult.head.rotation.y = look;
    adult.arms[1].rotation.z = 0.22 + beat * (2.14 + 0.45 * sin(t * 7));
    adult.body.rotation.z = 0.06 * sin(3 * t) * beat;
    const u = (t * 0.33) % 1,
      lift = ease(u * 1.65),
      lean = 1 - lift;
    child.body.rotation.y = 1.2 - 0.84 * beat;
    child.body.rotation.x = 0.64 * lean;
    child.head.rotation.y = look * beat;
    for (const arm of child.arms) arm.rotation.x = -0.8 - 1.42 * lift;
    lump.position.set(0.9 + 0.28 * lift, 0.28 + 1.23 * lift, 0.25);
    lump.scale.setScalar(0.23 * ease(u * 8) * (1 - ease((u - 0.61) * 5)));
    const build = ease(elapsed / 1.26);
    head.position.set(
      -0.62 * (1 - build),
      0.42 + 0.73 * build,
      0.24 * (1 - build),
    );
    head.rotation.z = 1.6 * (1 - build);
  };
}
export function hound(a: Obj) {
  const dog = group(a);
  ball(dog, 0xab552e, 0, 0.66, 0, 0.37, 0.4, 0.7);
  for (const side of [-1, 1]) {
    for (const z of [-0.35, 0.35])
      cyl(dog, brown, side * 0.22, 0.31, z, 0.11, 0.58);
  }
  const head = group(dog, 0, 1, 0.43);
  ball(head, 0xca7739, 0, 0, 0, 0.42);
  ball(head, white, 0, -0.13, 0.36, 0.28, 0.2, 0.24);
  ball(head, dark, 0, -0.06, 0.59, 0.104);
  for (const s of [-1, 1]) {
    ball(head, dark, s * 0.15, 0.06, 0.37, 0.057);
    ball(head, brown, s * 0.37, 0.02, 0, 0.12, 0.34, 0.18);
  }
  cyl(dog, red, 0, 0.81, 0.41, 0.38, 0.14);
  const tail = group(dog, 0, 0.76, -0.55);
  ball(tail, brown, 0, 0.17, -0.27, 0.1, 0.11, 0.45).rotation.x = 0.64;
  for (let i = -5; i <= 5; i++) {
    box(a, brown, i * 0.46, 0.58, 1.06, 0.19, 1.12, 0.14);
    box(a, white, i * 0.46, 1.16, 1.06, 0.22, 0.11, 0.18);
  }
  for (const y of [0.29, 0.82]) box(a, 0xb36a43, 0, y, 1, 5, 0.11, 0.1);
  return (t: number, look: number, beat: number, retreat: number) => {
    dog.position.z = -retreat;
    dog.rotation.y = look * 0.53;
    tail.rotation.y = sin(t * (5 + beat * 10)) * (0.2 + 0.65 * beat);
    head.rotation.x = -beat * 0.39 * max(0, sin(t * 12));
    dog.position.y = beat * 0.23 * max(0, sin(t * 8));
  };
}
export function hare(a: Obj) {
  ball(a, 0xb5a69c, 0, 0.39, 0, 0.33, 0.36, 0.51);
  ball(a, white, 0, 0.42, 0.46, 0.17);
  ball(a, 0xd7c9b8, 0, 0.65, -0.35, 0.306);
  const ears = [-1, 1].map((s) => {
    ball(a, dark, s * 0.18, 0.69, -0.58, 0.052);
    ball(a, white, s * 0.23, 0.15, 0.08, 0.15, 0.13, 0.33);
    const ear = group(a, s * 0.125, 0.85, -0.32);
    ball(ear, 0xd7c9b8, 0, 0.22, 0, 0.105, 0.35, 0.095);
    ball(ear, 0xefafa7, 0, 0.21, -0.062, 0.062, 0.27, 0.055);
    ear.rotation.z = -s * 0.18;
    return ear;
  });
  return (phase: number) => {
    for (const ear of ears) ear.rotation.x = 0.14 + phase * 0.93;
  };
}
function flock(a: Obj) {
  const birds = Array.from({ length: 5 }, (_, i) => {
    const body = group(a);
    ball(body, 0x314968, 0, 0, 0, 0.16, 0.17, 0.33);
    ball(body, dark, 0, 0.12, -0.2, 0.15);
    box(body, gold, 0, 0.09, -0.37, 0.07, 0.07, 0.15);
    const wings = [-1, 1].map((s) => {
      const wing = group(body);
      ball(wing, 0x1c3455, s * 0.31, 0, 0, 0.39, 0.054, 0.21);
      ball(wing, 0x9caec6, s * 0.55, 0, 0.04, 0.16, 0.05, 0.13);
      return wing;
    });
    return { body, wings, i };
  });
  return (age: number, t: number, density: number) => {
    for (const { body, wings, i } of birds) {
      const f = max(0, age - 0.095 * i);
      body.scale.setScalar(i >= 3 && density < 0.6 ? 0 : 1);
      body.position.set(
        (i - 2) * (0.48 + f * 0.42),
        0.24 + f * (3.4 + 0.55 * i) + 0.1 * sin(t * 6 + i),
        (i % 2) - f * 3,
      );
      for (let j = 0; j < 2; j++)
        wings[j].rotation.z =
          (j ? 1 : -1) * (f > 0 ? sin(t * 21 + i) * 1.02 : 1.24);
    }
  };
}
export function snowplough(a: Obj) {
  const wheels: Obj[] = [];
  for (const side of [-1, 1])
    for (const z of [-1, 1]) {
      const wheel = group(a, side * 0.96, 0.67, z);
      cyl(wheel, dark, 0, 0, 0, 0.68, 0.49).rotation.z = PI / 2;
      cyl(wheel, gold, side * 0.25, 0, 0, 0.39, 0.04).rotation.z = PI / 2;
      box(wheel, brown, side * 0.28, 0, 0, 0.05, 0.12, 0.59);
      wheels.push(wheel);
    }
  box(a, 0xff8518, 0, 1.12, 0, 1.72, 0.92, 3.8);
  box(a, 0x244962, 0, 2.1, -0.46, 1.72, 1.49, 1.82);
  box(a, gold, 0, 2.94, -0.46, 2, 0.19, 2.1);
  for (const s of [-1, 1]) {
    box(a, gold, s * 0.8, 2.13, 0.43, 0.13, 1.47, 0.15);
    ball(a, -0xffdf98, s * 0.61, 1.32, 1.92, 0.17);
  }
  // A bundled driver and a bank rolling off the angled blade.
  for (const side of [-1, 1])
    box(a, gold, side * 0.8, 2.1, -1.31, 0.14, 1.5, 0.15);
  ball(a, 0xffc595, 0, 2.29, 0.49, 0.26);
  ball(a, red, 0, 2.45, 0.49, 0.28, 0.16, 0.28);
  for (const side of [-1, 1]) ball(a, dark, side * 0.1, 2.29, 0.735, 0.033);
  box(a, 0x136985, 0, 1.91, 0.51, 0.69, 0.38, 0.16);
  const beacon = ball(a, -0xff9227, 0, 3.17, -0.46, 0.21);
  const blade = group(a, 0, 0.54, 2.38);
  blade.rotation.y = 0.35;
  box(blade, red, 0, 0, 0, 3.46, 0.96, 0.25);
  box(blade, 0x45566c, 0, -0.41, 0, 3.48, 0.16, 0.31);
  const bank = ball(blade, white, 0.21, -0.19, 0.25, 1.57, 0.36, 0.53);
  const spray = Array.from({ length: 10 }, () =>
    ball(blade, white, 0, 0, 0, 0.19),
  );
  return (travel: number, t: number, reduced: boolean) => {
    wheels.forEach((w) => (w.rotation.x = travel / 0.67));
    bank.scale.y = 0.25 + 0.22 * ease(travel / 3);
    bank.position.x = 0.2 + 0.19 * sin(travel * 1.3);
    beacon.scale.setScalar(0.18 + (reduced ? 0 : 0.056 * sin(t * 6)));
    spray.forEach((p, i) => {
      const f = (travel * 0.38 + i * 0.1) % 1;
      p.position.set(
        1.34 + 1.3 * f,
        0.85 * sin(PI * f) - 0.19,
        0.25 + f * 0.66,
      );
      p.scale.setScalar(
        (reduced ? 0.11 : 0.26) * (1 - f) * ease(travel) * ease(12 - travel),
      );
    });
  };
}

// A speed-independent clearance envelope backs up the timed gait. A boost,
// frame skip or checkpoint restore can never strand a deer in the lane.
export function crossing(
  previous: number,
  metres: number,
  elapsed: number,
  pace: number,
) {
  return max(previous, ease(elapsed / pace), ease((40 - metres) / 26));
}
export function roadside(main: Track, batch: ReturnType<typeof crowd>) {
  const rigs = {
    deer: new Group(),
    rabbit: new Group(),
    birds: new Group(),
    family: new Group(),
    dog: new Group(),
    plough: new Group(),
  };
  const stag = deer(rigs.deer),
    ears = hare(rigs.rabbit),
    fly = flock(rigs.birds),
    wave = family(rigs.family),
    bark = hound(rigs.dog),
    clear = snowplough(rigs.plough);
  const draw = new Map(
    Object.values(rigs).map((rig) => [rig, batch.register(rig)]),
  );
  const dust = new Group(),
    clumps = Array.from({ length: 26 }, () => ball(dust, white, 0, 0, 0, 0.2)),
    showSnow = batch.register(dust);
  const scenes: Scene[] = [];
  let sound: Sound | undefined,
    horn = -Infinity,
    burst = -Infinity,
    lastCall = -Infinity;
  function reset(audio?: Sound, random = Math.random) {
    sound = audio;
    scenes.length = 0;
    horn = burst = lastCall = -Infinity;
    function add(kind: Kind, at: number, lane = main) {
      const first = random() < 0.5 ? -1 : 1;
      for (let n = 0; n < 58; n++) {
        const d = at + (n % 2 ? 1 : -1) * Math.floor(n / 2) * 2;
        if (
          d < 14 ||
          d > lane.length - 12 ||
          lane.inJunction(d, 31) ||
          lane.deck(d) ||
          lane.ramps.some((j) => abs(j.at - d) < j.gap + 38) ||
          abs(d - lane.event) < 33 ||
          abs(lane.bend(d)) > 0.033
        )
          continue;
        if (
          (!lane.fast && d > lane.fork && d < lane.merge) ||
          (lane.fast && lane.branchDistance(d) < 42)
        )
          continue;
        const side = lane.cliff(d) ? -1 : n % 2 ? first : -first;
        if (
          kind === "deer" &&
          (lane.cliff(d) ||
            lane.prizes.some((p) => p.d > d - 13 && p.d < d + 4))
        )
          continue;
        const w = lane.width(d);
        if (
          lane.hazards.some(
            (o) =>
              abs(o.d - d) < (kind === "plough" ? 10 : 3) + o.r &&
              (kind === "deer"
                ? abs(o.x) < w + 4
                : abs(o.x - side * (w + 2.7)) < o.r + 1.6),
          )
        )
          continue;
        if (
          scenes.some(
            (s) =>
              s.lane === lane && abs(s.d - d) < (s.kind === kind ? 111 : 17),
          )
        )
          continue;
        scenes.push({
          kind,
          lane,
          d,
          side,
          alert: -Infinity,
          progress: 0,
          heard: -Infinity,
          pace: 1.55 + random() * 0.4,
        });
        return;
      }
    }
    if (main.mappedDrive || main.practice) return;
    add("family", 26);
    add("dog", 62 + random() * 6);
    const kinds: Kind[] = ["deer", "rabbit", "birds", "plough"];
    // Keep the first crossing legible. Vary subsequent encounters and spacing.
    for (
      let d = 136, i = 0;
      d < main.length - 95;
      d += 82 + random() * 48, i++
    ) {
      if (d > main.fork - 38 && d < main.merge + 38) continue;
      if (i >= 4 && i % 4 === 0) {
        for (let n = kinds.length - 1; n > 0; n--) {
          const j = Math.floor(random() * (n + 1));
          [kinds[n], kinds[j]] = [kinds[j], kinds[n]];
        }
      }
      add(kinds[i % 4], d);
    }
    add(
      "birds",
      main.shortcut!.fork + (main.bridge - main.fork) * 0.56,
      main.shortcut!,
    );
    add("family", main.length - 42);
    if (main.adventure) {
      add("dog", main.length - 82);
      add("family", 206);
      add("plough", 2320);
      add("rabbit", 610);
    }
  }
  function hit(contact: ContactSound, lane: Track, t: number) {
    if (contact.material !== "pine" || t - burst < 0.65) return;
    burst = t;
    const p = lane.point(contact.x, contact.d);
    dust.position.set(p.x, lane.ground(contact.x, contact.d), p.z);
    sound?.("snow", Math.sign(contact.x) * 0.58, 4);
  }
  function update(
    r: Run,
    t: number,
    d: number,
    x: number,
    density: number,
    reduced: boolean,
  ) {
    const age = t - burst;
    if (age >= 0 && age < 1.6) {
      clumps.forEach((p, i) => {
        const u = max(0, age - (i % 5) * 0.064);
        const y = 2.8 + (i % 6) - 6 * u * u;
        p.position.set(
          sin(i * 7) * (0.48 + u * 1.72),
          max(0.04, y),
          cos(i * 7) * (0.48 + u * 1.72),
        );
        p.scale.setScalar(
          y > 0 && i < (reduced ? 6 : 26 * density)
            ? 0.09 + 0.044 * (i % 5)
            : 0,
        );
      });
      showSnow();
    }
    for (const s of scenes) {
      const { lane, kind, side } = s;
      if (lane !== r.track) continue;
      const delta = (s.d - d) * lane.metric(s.d),
        range = abs(delta);
      if (delta < -23 || delta > 85) continue;
      const w = lane.width(s.d),
        heard = t - horn < 0.7 && range < 58;
      const speed = min(35, r.speed);
      const trigger =
        kind === "deer"
          ? 38 + speed * 0.98
          : kind === "birds"
            ? 16 + speed * 0.73
            : kind === "rabbit"
              ? 21 + speed * 0.65
              : 25 + speed * 0.6;
      if (!Number.isFinite(s.alert) && (range < trigger || heard)) {
        s.alert = t;
        if (heard) s.pace *= 0.83;
      }
      const active = Number.isFinite(s.alert);
      const elapsed = active ? max(0, t - s.alert) : 0;
      const a = rigs[kind];
      let at = s.d,
        off = side * (w + 2.65),
        lift = 0,
        turn = -side * 1.05;
      const beat = active
        ? ease(elapsed * 3) *
          max(heard ? 1 : 0, ease((trigger + 4 - range) / 12))
        : 0;
      const motionTime = reduced ? t * 0.5 : t;
      const look = side * min(1.2, Math.atan2(delta, 7)) * 0.7;
      a.rotation.set(0, 0, 0);
      if (kind === "deer" || kind === "rabbit") {
        const big = kind === "deer";
        if (active)
          s.progress = big
            ? crossing(s.progress, delta, elapsed, s.pace)
            : max(s.progress, unit(elapsed / 1.26), ease((24 - delta) / 16));
        const f = s.progress;
        if (f >= 1 && elapsed > 3.1) continue;
        off = side * (big ? (w + 3.1) * (1 - 2 * f) : w + 1.4 + f * 10);
        at += big ? sin(PI * f) * 1.45 : f * 4;
        turn = side * (big ? 1.57 : -1.22);
        const bound = abs(sin(f * PI * (big ? 5 : 4)));
        lift = bound * (big ? 0.41 : 0.54);
        if (big) {
          stag.a.scale.setScalar(1.19);
          stag.legs.forEach(
            (leg, i) =>
              (leg.rotation.x =
                sin(f * 10 * PI) * 0.74 * (i === 0 || i === 3 ? 1 : -1)),
          );
          stag.a.rotation.x = 0.075 * sin(10 * PI * f);
        } else ears(bound);
        // Leave the road behind the departing animal, even when a driver
        // cuts across the shoulder or reverses with a trailer.
        if (abs(at - d) < 9 && abs(off - x) < 5.4) continue;
        if (f === 1) {
          const runout = max(0, elapsed - (big ? s.pace : 1.26));
          off += (big ? -side : side) * runout * 4;
          lift += abs(sin(runout * 10)) * 0.31;
          if (big)
            stag.legs.forEach(
              (leg, i) =>
                (leg.rotation.x =
                  sin(runout * 10) * 0.58 * (i === 0 || i === 3 ? 1 : -1)),
            );
        }
      } else if (kind === "birds") {
        if (elapsed > 4) continue;
        off = side * (w - 0.54 + elapsed * 2);
        lift = max(0, (14 - range) * 0.67);
        turn = -side * 0.64;
        fly(elapsed, motionTime, density);
      } else if (kind === "family") wave(motionTime, look, beat, elapsed);
      else if (kind === "dog")
        bark(
          motionTime,
          look,
          beat,
          max(0, side * (x - off) + 5.2) * ease((18 - range) / 11),
        );
      else {
        const travel = 12 * ease(elapsed / 5);
        at += 6 - travel;
        off = side * (lane.width(at) + 3.4 + beat * 0.55);
        turn = side * 0.09;
        clear(travel, t, reduced);
      }
      // Keep the fence and bystanders outside the swept width of a
      // shoulder excursion, including the tractor's widest snow blade.
      if (kind === "family" || kind === "plough") {
        off += side * max(0, side * (x - off) + 5.2) * ease((18 - range) / 11);
      }
      const p = lane.point(off, at);
      a.position.set(p.x, lane.ground(off, at) + lift, p.z);
      a.rotation.y = turn - p.a;
      if (kind === "plough") a.rotation.x = Math.atan(lane.grade(at));
      const fade = ease((85 - delta) / 12) * ease((delta + 23) / 10);
      a.scale.setScalar(
        (kind === "rabbit" ? 1.23 : kind === "birds" ? 1.17 : 1) *
          fade *
          (kind === "deer" || kind === "rabbit"
            ? ease((3.1 - elapsed) / 0.7)
            : kind === "birds"
              ? ease((4 - elapsed) / 0.8)
              : 1),
      );
      if (
        active &&
        range < 48 &&
        t - lastCall > 0.43 &&
        (s.heard === -Infinity || (heard && horn > s.heard))
      ) {
        const eye = lane.point(x, d),
          heading = eye.a + r.yaw;
        const lateral =
            (p.x - eye.x) * cos(heading) + (p.z - eye.z) * sin(heading),
          dist = Math.hypot(p.x - eye.x, p.z - eye.z);
        sound?.(kind, max(-1, min(1, lateral / max(7, dist * 0.58))), dist);
        s.heard = lastCall = t;
      }
      draw.get(a)!();
    }
  }
  reset();
  return {
    reset,
    hit,
    update,
    honk(t: number) {
      horn = t;
    },
    sounding(t: number) {
      return t - horn < 0.7;
    },
    scenes,
  };
}
