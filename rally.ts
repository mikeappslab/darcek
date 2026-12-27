import { tilt, bladePoint } from "./plough.ts";
import { bladeFor, fittedUpgrades, tankId } from "./content.ts";
import { adventureObjects, buildDrive, type Drive } from "./kykula.ts";
import { Delivery, Hitch, type Tow } from "./trailers.ts";
import { startsInSnow, snowDepth } from "./drifts.ts";
import {
  Combo,
  SnowResistance,
  approachForest,
  entranceTime,
  createSwarms,
  memberX,
  type Swarm,
  type Member,
} from "./swarms.ts";
import { runningGear, traction, type Setup } from "./runningGear.ts";
import { routes, kykulaAdventure, rocketShortcut } from "./routes.ts";
import { profiles, lengths, cashPrize } from "./journey.ts";
import {
  fleet,
  transportRatio,
  stages,
  chassis,
  axle,
  replayDistance,
  jumpGoals,
} from "./content.ts";
export const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));
const { sin, cos, abs, min, max, hypot, PI } = Math;
const gravity = 9.81;
const smooth = (t: number) => {
  const a = clamp(t, 0, 1);
  return a * a * (3 - 2 * a);
};
export type Ramp = {
  at: number;
  gap: number;
  rise: number;
  slope: number;
  run: number;
  minSpeed: number;
  rocket: boolean;
};
export type Obstacle = {
  x: number;
  d: number;
  r: number;
  type:
    | "snowman"
    | "hay"
    | "crate"
    | "wall"
    | "fence"
    | "barrel"
    | "pudding"
    | "rock"
    | "outcrop"
    | "log"
    | "ball"
    | "bank"
    | "pine"
    | "house";
  swing: number;
  broken?: boolean;
  kind?: "friend" | "sleepy" | "naughty" | "giant";
  contact?: Impact;
  dodge?: number;
  member?: Member;
};
export type Impact = {
  o: Obstacle;
  time: number;
  x: number;
  speed: number;
  side: number;
  vx: number;
  vd: number;
  plough: boolean;
  rocket: boolean;
  shell?: boolean;
};
export type ContactSound = {
  id: Obstacle | Track;
  material: NonNullable<Obstacle["kind"]> | Obstacle["type"] | "barrier";
  normal: number;
  side: number;
  x: number;
  d: number;
};
export type Prize = { x: number; d: number; type: number; taken: boolean };
export type Controls = {
  turn: number;
  gas: number;
  brake: boolean;
  boost?: boolean;
};
// d is distance along the route, x is lateral displacement. Integrate the
// heading at metre intervals so bends can turn through 180 degrees.
export class Track {
  get openWorld(): boolean {
    return false;
  }
  spec: (typeof stages)[number];
  length;
  bridge;
  jump;
  event;
  fork;
  hazards: Obstacle[] = [];
  private nearby = new Map<number, Obstacle[]>();
  // Each 40 m bucket also contains the neighbours needed by the camera.
  indexHazards() {
    this.nearby.clear();
    for (const o of this.hazards) {
      for (
        let k = Math.floor((o.d - 22) / 40);
        k <= Math.floor((o.d + 22) / 40);
        k++
      ) {
        if (!this.nearby.has(k)) this.nearby.set(k, []);
        this.nearby.get(k)!.push(o);
      }
    }
  }
  obstaclesAt(d: number) {
    return this.nearby.get(Math.floor(d / 40)) ?? [];
  }
  prizes: Prize[] = [];
  id: number;
  main: Track;
  shortcut?: Track;
  merge: number;
  side: number;
  fast: boolean;
  ramps: Ramp[] = [];
  junctionLength = 0;
  // Metres measured from the nearest branch endpoint, including on the shorter path.
  branchDistance(d: number) {
    return min(d - this.fork, this.merge - d) * this.scale;
  }
  inJunction(d: number, padding = 0) {
    const u = this.branchDistance(d);
    return u >= -padding && u <= this.junctionLength + padding;
  }
  // Recover lane coordinates from a world point without changing the world pose.
  project(point: { x: number; z: number }, seed: number, branchOnly = true) {
    let d = seed;
    for (let i = 0; i < 6; i++) {
      const c = this.point(0, d),
        dx = point.x - c.x,
        dz = point.z - c.z;
      const along = dx * sin(c.a) - dz * cos(c.a);
      if (abs(along) < 0.00001) break;
      const x = dx * cos(c.a) + dz * sin(c.a);
      d = clamp(
        d + along / (this.metric(d) * max(0.45, 1 - x * this.bend(d))),
        branchOnly ? this.fork : -38,
        branchOnly ? this.merge : this.length + 38,
      );
    }
    const c = this.point(0, d);
    return {
      d,
      x: (point.x - c.x) * cos(c.a) + (point.z - c.z) * sin(c.a),
      a: c.a,
    };
  }
  private connect() {
    const alt = this.shortcut!;
    // Match the ends in physical metres. Keep both roads level until
    // their carriageways are separated, then blend into the climb.
    let length = 18;
    for (; length < 46; length++) {
      const p = this.point(0, this.fork + length),
        q = alt.point(0, this.fork + length / alt.scale);
      if (hypot(p.x - q.x, p.z - q.z) > this.spec.width + 5.9) break;
    }
    this.junctionLength = alt.junctionLength = length;
    // Approach both junctions on level ground. Rocket lanes span a
    // ravine between equal-height rims, other lanes follow the net climb.
    const start = this.elevation[this.fork],
      end = this.elevation[this.merge];
    const distance = alt.scale * (this.merge - this.fork);
    for (let d = this.fork; d <= this.merge; d++) {
      const m = (d - this.fork) * alt.scale;
      const u = smooth((m - length) / (distance - 2 * length));
      alt.elevation[d] = start + (end - start) * u;
      if (!alt.ramps.length && this.id !== 4)
        alt.elevation[d] +=
          Math.sin(Math.PI * u) * Math.min(7, this.spec.peak * 0.14);
    }
  }
  checkpoints: number[] = [];
  scale = 1;
  turns: number[][] = [];
  elevation: Float64Array;
  woods: Uint8Array;
  frames: { x: number; z: number; a: number }[] = [];
  mappedDrive?: ReturnType<typeof buildDrive>;
  drive?: { style: Drive };
  get adventure() {
    return !!this.drive && !this.mappedDrive;
  }
  practice = false;
  swarms: Swarm[] = [];
  private originals: Obstacle[] = [];
  private regular: Obstacle[] = [];

  timed = false;
  // A single track can be reused by sequential practice, adventure or record attempts.
  layout(timed: boolean) {
    if (this.drive) return;
    for (const lane of [this.main, this.main.shortcut!]) {
      if (lane.practice || timed === lane.timed) continue;
      lane.timed = timed;
      const decorations = lane.hazards.slice(
        (timed ? lane.regular : lane.originals).length,
      );
      lane.hazards = [
        ...(timed ? lane.originals : lane.regular),
        ...decorations,
      ];
      lane.indexHazards();
    }
  }
  constructor(id: number, main?: Track, practice = false, drive?: Drive) {
    this.practice = practice;
    this.id = id;
    this.main = main ?? this;
    this.fast = !!main;
    const s = (this.spec = stages[id]);
    this.length = lengths[id];
    this.side = id % 2 ? -1 : 1;
    if (this.openWorld) {
      this.fork = this.bridge = this.merge = this.jump = this.event = Infinity;
      this.elevation = new Float64Array();
      this.woods = new Uint8Array();
      return;
    }
    if (drive && (practice || drive === "quiet")) {
      this.fork = this.bridge = this.merge = this.jump = this.event = 0;
      this.woods = new Uint8Array();
      this.elevation = new Float64Array();
      this.drive = this.mappedDrive = buildDrive(this, practice, drive);
      return;
    }
    if (drive) {
      this.drive = { style: drive };
      this.length = 3110;
      this.spec = {
        ...s,
        name: "Chocholná → Kykula",
        base: 0,
        width: 5.5,
        sky: 1,
        storm: 0.23,
      };
    }
    const route = drive ? kykulaAdventure : routes[id];
    const [fork, q, arm, cross, degrees, offset] = route.fork;
    this.fork = fork;
    this.event = route.event;
    this.jump = route.jumps.at(-1)?.[0] ?? this.length;
    this.merge = fork + 4 * q + arm * 2 + cross;
    this.bridge = (fork + this.merge) / 2;
    const sweep = degrees * this.side;
    this.turns = [
      ...route.bends,
      [fork, q, -sweep],
      [fork + q + arm, q, sweep],
      [this.merge - 2 * q - arm, q, sweep],
      [this.merge - q, q, -sweep],
    ];
    this.elevation = new Float64Array(this.length + 1);
    this.woods = new Uint8Array(this.length + 1);
    if (drive) {
      this.woods.fill(1, 370, this.fork - 72);
      this.woods.fill(1, this.merge + 62, 2170);
    } else if ([2, 3, 5, 6, 9, 11, 12, 13, 14, 15].includes(id)) {
      this.woods.fill(1, 28, this.event - 54);
      this.woods.fill(1, this.fork - 36, this.merge + 12);
      if (id === 2 || id === 5 || id === 9 || id >= 14)
        this.woods.fill(1, this.merge, this.length - 45);
    }
    const grades = [
      [0, 0],
      [24, 0],
      ...route.grade,
      [this.length - 8, 0],
      [this.length, 0],
    ];
    let x = 0,
      z = 0;
    for (let d = 0; d <= this.length; d++) {
      let i = grades.findIndex((k) => k[0] >= d);
      if (d > 0) {
        const [from, g] = grades[i - 1],
          [to, h] = grades[i];
        const u = (d - from - 0.5) / (to - from);
        this.elevation[d] =
          this.elevation[d - 1] + (g + (h - g) * u * u * (3 - 2 * u)) / 100;
      }
      const angle = (at: number) =>
        (this.turns.reduce(
          (sum, [start, len, deg]) =>
            sum + deg * clamp((at - start) / len, 0, 1),
          0,
        ) *
          PI) /
        180;
      this.frames.push({ x, z, a: angle(d) });
      const mid = angle(d + 0.5);
      x += sin(mid);
      z -= cos(mid);
    }
    if (main) {
      // A separate physical centreline joins the same endpoints. Station
      // numbers are shared for progress, travel uses the real local distance.
      const start = main.frames[this.fork],
        end = main.frames[this.merge];
      const dist = hypot(end.x - start.x, end.z - start.z),
        span = this.merge - this.fork;
      this.scale = dist / span;
      const jumping = !!route.bypass;
      for (let d = this.fork; d <= this.merge; d++) {
        const u = (d - this.fork) / span,
          edge = jumping ? 0.23 : 0.5;
        const t = clamp(min(u, 1 - u) / edge, 0, 1),
          profile = 0.5 - 0.5 * cos(PI * t);
        const dx = this.side * offset * profile;
        this.frames[d] = {
          x: start.x + u * (end.x - start.x) + cos(start.a) * dx,
          z: start.z + u * (end.z - start.z) + sin(start.a) * dx,
          a:
            start.a +
            Math.atan(
              (this.side * offset * PI * sin(PI * t) * (u > 0.5 ? -1 : 1)) /
                (2 * edge * dist),
            ),
        };
      }
    }
    const ramp = (at: number, gap: number, rocket = false) => {
      const run = gap < 10 ? 12 : 16;
      const range = gap + 1.6;
      // Choose a tangent from the ballistic range, including the easing
      // section's height. The last three metres support both axles.
      // Early tracks teach the jump before the player owns a booster.
      // Shape the actual lip for a slower approach, keeping flight ballistic.
      const speed = rocket
        ? 24.5
        : !drive && id < 6
          ? 9.5 + gap * 0.23
          : Math.min(17.6, 10.6 + gap * 0.29);
      const slope =
        (gravity * range ** 2) / (2 * speed ** 2 * (range + (run + 3) * 0.5));
      const rise = slope * (run + 3) * 0.5;
      const minSpeed = Math.ceil(speed);
      this.ramps.push({ at, gap, rocket, run, rise, slope, minSpeed });
    };
    if (!main) {
      for (const [at, gap] of route.jumps) ramp(at, gap);
    } else if (route.bypass)
      ramp(this.bridge, route.bypass, rocketShortcut(route));
    if (drive) {
      adventureObjects(this);
      if (!main) {
        this.shortcut = new Track(id, this, practice, drive);
        this.connect();
      }
      return;
    }
    this.checkpoints = [
      this.event - 28,
      this.fork - 42,
      this.merge + 4,
      // Restart on the straight after the first Farm bend.
      ...route.jumps.map(([d]) => d - (id === 1 ? 52 : 59)),
    ].filter(
      (d) => !this.ramps.some((r) => d > r.at - 30 && d < r.at + r.gap + 9),
    );
    const add = (
      d: number,
      x: number,
      type: Obstacle["type"],
      r = 1,
      swing = 0,
    ) => this.hazards.push({ d, x, type, r, swing });
    const prize = (d: number, x: number, type: number) =>
      this.prizes.push({ d, x, type, taken: false });
    if (!main) {
      for (let i = 0, d = 39; d < this.length - 35; d += 68, i++) {
        let side = i % 2 ? -1 : 1;
        if (!this.clear(d)) continue;
        let type: Obstacle["type"] =
          id === 9
            ? "snowman"
            : id === 1
              ? "hay"
              : (
                  [
                    "snowman",
                    "crate",
                    "barrel",
                    "fence",
                    "wall",
                    "snowman",
                  ] as const
                )[(i + id) % 6];
        add(d, side * min(3, this.width(d) * 0.48), type);
        if (id === 9) for (let k of [-1, 1]) add(d + 14, k * 1.65, "snowman");
        if (i % 3 === 1 && id > 1)
          add(
            // Leave room for the rolling log that crosses this bend.
            id === 5 && d + 17 === 940 ? d + 10 : d + 17,
            -side * (this.width(d) - 1),
            id === 5 ? "log" : "rock",
            1.24,
          );
      }
      if (id === 1)
        for (const d of [49, 209, 291, 343, 827, 921, 1010]) add(d, 0, "hay");
      if (id === 9) for (let d = 52; d < 300; d += 48) add(d, 0, "snowman");
      if ([3, 9, 11, 13, 15].includes(id))
        add(this.event + 22, 3, id === 9 ? "pudding" : "ball", 1.5, 2);
      if (id === 10)
        for (let k = -3; k <= 3; k++) if (k) prize(this.event + k * 9, 0, 1);
      if (id === 5)
        for (const d of [309, 475, 940, 1117]) add(d, 4, "log", 1.14, 1.1);
      if (id === 2) for (const d of [124, 723, 933]) add(d, -3.9, "log", 1.2);
      prize(this.event, 0, 6);
      prize(this.merge + 22, 0, 4);
      for (const j of this.ramps) prize(j.at - 45, 0, 5);
    } else {
      prize(this.bridge - 65, 0, 3);
      add(this.fork + 98, -2.5, id === 9 ? "wall" : id === 1 ? "hay" : "crate");
      add(this.merge - 76, 2.4, id === 5 ? "log" : "snowman");
    }
    for (let i = 0, d = 28; d < this.length - 18; d += 51, i++) {
      if (this.fast && (d < this.fork + 45 || d > this.merge - 44)) continue;
      if (id === 10 && abs(d - this.event) < 45) continue;
      if (
        abs(d - this.fork) < 34 ||
        abs(d - this.merge) < 32 ||
        this.ramps.some((r) => abs(d - r.at) < 59)
      )
        continue;
      const off = clamp(this.bend(d) * 60, -1.7, 1.7);
      // Keep each coin trail intact. Test the actual world positions on
      // the shorter branch, including the swept path of rolling hazards.
      const clearTrail = (start: number) => {
        for (let j = 0; j < 3; j++) {
          const at = start + j * 6;
          const p = this.point(off, at);
          const near = (x: number, station: number, radius: number) => {
            if (abs(at - station) * this.scale > 10) return false;
            const q = this.point(x, station);
            return hypot(q.x - p.x, q.z - p.z) < radius;
          };
          if (
            this.prizes.some((q) => near(q.x, q.d, 2.4)) ||
            this.hazards.some((o) =>
              near(
                clamp(off, o.x - 2 * o.swing, o.x),
                o.d,
                1.3 + max(o.r, o.swing ? 1.5 : 1),
              ),
            )
          )
            return false;
        }
        return true;
      };
      let start = d;
      for (let delta = 0; delta <= 18; delta++) {
        if (clearTrail(d + delta)) {
          start = d + delta;
          break;
        }
        if (delta && clearTrail(d - delta)) {
          start = d - delta;
          break;
        }
      }
      for (let j = 0; j < 3; j++)
        prize(start + j * 6, off, j === 1 ? (i % 2 ? 1 : 2) : 0);
    }
    for (const r of this.ramps)
      for (let j = 1; j <= 4; j++)
        prize(
          r.at + (j * (r.gap + 1)) / 4 / this.metric(r.at),
          0,
          j === 3 ? 2 : 0,
        );
    let seed = 134 + id;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const sign of [-1, 1])
      for (let d = 48; d < this.length; d += 4 + random() * 4) {
        if (
          !this.forest(d) ||
          (this.branchDistance(d) >= 0 && this.branchDistance(d) < 50) ||
          this.ramps.some(
            (r) => abs(d - r.at) * this.metric(r.at) < r.gap + 18,
          ) ||
          abs(d - this.event) < 55 ||
          abs(d - this.fork) < 55 ||
          abs(d - this.merge) < 55 ||
          (this.fast && (d < this.fork || d > this.merge))
        )
          continue;
        const size = 0.87 + random() * 0.97;
        add(
          d,
          sign * (this.width(d) + size * 2.15 + random() * 2),
          "pine",
          0.32 * size,
        );
      }
    this.hazards = this.hazards.filter(
      (o) =>
        !this.ramps.some((j) => {
          const offset = (o.d - j.at) * this.metric(j.at);
          return offset > -j.run - 6 && offset < j.gap + 15;
        }),
    );
    if (practice && !main) {
      this.hazards = this.hazards.filter((o) => o.type === "pine");
      this.prizes = [];
      for (const d of [22, 46, 74, 96, 185, 208])
        add(d, d === 74 ? -2 : 0, "snowman");
    }
    let n = 0;
    for (const o of this.hazards) {
      if (o.type !== "snowman") continue;
      const i = n++;
      if (practice) o.kind = i === 2 ? "naughty" : i === 4 ? "giant" : "sleepy";
      else if (id === 9) {
        // Keep the shared sections rich in targets on both routes.
        o.kind =
          o.x === 0
            ? "sleepy"
            : i % 3 === 0
              ? i % 2
                ? "friend"
                : "giant"
              : o.x < 0
                ? "sleepy"
                : "naughty";
      } else if (id === 0)
        o.kind = o.d === 39 || o.d === 787 ? "sleepy" : "friend";
      else if (id < 3 || (!main && i % 3 === 0)) o.kind = "friend";
      else
        o.kind =
          id >= 10 && i % 3 === 2
            ? "giant"
            : id >= 4 && i % 2
              ? "naughty"
              : "sleepy";
      if (o.kind === "giant") o.r = 1.38;
    }
    this.swarms = createSwarms(this);
    this.originals = this.hazards;
    const adventure = this.originals.filter(
      (o) =>
        o.kind &&
        o.kind !== "friend" &&
        (practice || (!this.fast && (id === 0 || id === 9) && o.d === 39)),
    );
    for (const group of this.swarms) adventure.push(...group.members);
    this.hazards = this.hazards.filter((o) => !o.kind || o.kind === "friend");
    this.hazards.unshift(...adventure);
    this.regular = this.hazards.slice();
    this.indexHazards();
    if (!main) {
      this.shortcut = new Track(id, this, practice);
      this.connect();
    }
  }
  // A peak far to the side of one curve may sit right across a later
  // switchback. Check the footprint in world space before placing it.
  sceneryFits(x: number, d: number, radius: number) {
    const p = this.point(x, d);
    for (const lane of [this.main, this.main.shortcut!]) {
      const to = lane.fast ? lane.merge : lane.length;
      for (let i = lane.fast ? lane.fork : 0; i <= to; i += 4) {
        const f = lane.frames[i];
        if (
          (p.x - f.x) ** 2 + (p.z - f.z) ** 2 <
          (radius + lane.spec.width + 8) ** 2
        )
          return false;
      }
    }
    return true;
  }
  clear(d: number) {
    return (
      abs(d - this.fork) > 44 &&
      abs(d - this.merge) > 32 &&
      abs(d - this.event) > 32 &&
      abs(d - this.bridge) > 36 &&
      !this.ramps.some((r) => abs(d - r.at) < 64)
    );
  }
  heading(d: number) {
    const i = clamp(Math.floor(d), 0, this.length - 1);
    return (
      this.frames[i].a +
      (this.frames[i + 1].a - this.frames[i].a) * clamp(d - i, 0, 1)
    );
  }
  metric(d: number) {
    if (!this.fast || d < this.fork || d > this.merge) return 1;
    return this.scale / cos(this.heading(d) - this.frames[this.fork].a);
  }
  point(x: number, d: number) {
    const i = clamp(Math.floor(d), 0, this.length - 1),
      f = this.frames[i],
      g = this.frames[i + 1],
      a = this.heading(d);
    return {
      x: f.x + (g.x - f.x) * (d - i) + cos(a) * x,
      z: f.z + (g.z - f.z) * (d - i) + sin(a) * x,
      a,
    };
  }
  center(d: number) {
    return 0;
  }
  slope(d: number) {
    return this.heading(d);
  }
  bend(d: number) {
    return (this.heading(d + 1) - this.heading(d - 1)) / (2 * this.metric(d));
  }
  width(d: number) {
    const u = this.branchDistance(d);
    for (const j of this.ramps) {
      const offset = (d - j.at) * this.metric(j.at) - j.gap;
      if (j.gap >= 18 && offset >= 0 && offset < 32)
        return (
          4.15 +
          smooth((offset - 10) / 22) *
            ((this.fast ? 4.65 : this.spec.width) - 4.15)
        );
    }
    const regular = this.fast ? 4.65 : this.spec.width + 0.52 * sin(0.035 * d);
    return (
      regular +
      (max(8.7, this.spec.width + 1.7) - regular) *
        smooth(1 - abs(u) / (u < 0 ? 22 : 24))
    );
  }
  deck(d: number) {
    return (
      !this.fast &&
      [2, 3, 5, 6, 8, 11, 12, 13, 14, 15].includes(this.id) &&
      abs(d - this.bridge) < 27
    );
  }
  cliff(d: number) {
    if (this.adventure)
      return !this.fast && ((d > 2420 && d < 2600) || (d > 2810 && d < 2960));
    return (
      [3, 8, 11, 12, 13, 15].includes(this.id) &&
      (this.fast
        ? abs(d - this.bridge) < 105
        : d > this.merge + 12 && d < this.jump - 55)
    );
  }
  limit(d: number) {
    if (this.mappedDrive) return this.width(d) + 1.55;
    return this.deck(d)
      ? this.width(d) * (this.adventure ? 1 : 0.8)
      : this.fast
        ? this.width(d) + 2.6
        : this.width(d) + 8;
  }
  forest(d: number) {
    return !!this.woods[Math.floor(d)] && !this.deck(d) && !this.cliff(d);
  }
  elevationAt(d: number) {
    d = clamp(d, 0, this.length);
    const i = min(Math.floor(d), this.length - 1);
    return (
      this.elevation[i] + (this.elevation[i + 1] - this.elevation[i]) * (d - i)
    );
  }
  grade(d: number) {
    return (
      (this.elevationAt(d + 3) - this.elevationAt(d - 3)) / (6 * this.metric(d))
    );
  }
  gap(d: number) {
    return this.ramps.find(
      (r) => d > r.at && (d - r.at) * this.metric(r.at) < r.gap,
    );
  }
  height(d: number) {
    for (const r of this.ramps) {
      const offset = (d - r.at) * this.metric(r.at);
      if (offset >= -r.run && offset <= 0) {
        const t = clamp((offset + r.run) / (r.run - 3), 0, 1);
        return (
          this.elevationAt(d) +
          r.slope * ((r.run - 3) * (t ** 3 - 0.5 * t ** 4) + max(0, offset + 3))
        );
      }
    }
    return this.elevationAt(d);
  }
  // Both approaches are clear through the merge. Snow starts with the
  // sustained ascent, including when restarting or reversing on the hill.
  get climbStart() {
    return this.merge + 28;
  }
  weather(d: number) {
    if (this.adventure)
      return 0.14 + 0.86 * smooth((d - this.climbStart + 24) / 125);
    const u = d / this.length;
    return (
      this.spec.storm *
      max(0, sin(u * PI)) ** 0.55 *
      (0.45 + 0.55 * sin(u * PI * 2 + this.id * 0.8) ** 2)
    );
  }
  ground(x: number, d: number) {
    let w = this.width(d),
      over = max(0, abs(x) - w),
      road = this.road(d);
    let bank =
      clamp(
        ((this.heading(d + 4) - this.heading(d - 4)) * -0.75) / this.metric(d),
        -0.14,
        0.14,
      ) *
      (1 - 1.5 * smooth((-0.74 - sin(d * 0.012)) / 0.12));
    let rut =
      road === 1 || road === 4
        ? -0.16 * max(0, 1 - abs(abs(x) - 1.2) * 1.8)
        : 0;
    let hole =
      max(0, 1 - abs((d % 137) - 68) / 2.3) *
      max(0, 1 - abs(x - 2.6 * sin(d * 0.006)) / 1.8);
    const base = this.height(d);
    if (this.mappedDrive) {
      const curb = smooth(over / 1.65) * (0.29 + 0.085 * sin(d * 0.45 + x));
      return (
        base +
        clamp(bank, -0.034, 0.034) * clamp(x, -w, w) +
        curb +
        this.mappedDrive.shoulder(d, x)
      );
    }
    const junction = this.branchDistance(d);
    let detail =
      junction < 0
        ? smooth(-junction / 12)
        : smooth((junction - this.junctionLength) / 12);
    for (const r of this.ramps) {
      const m = (d - r.at) * this.metric(r.at);
      detail *= smooth(max(-m - r.run, m - r.gap - 12) / 9);
    }
    let y =
      base +
      bank * x +
      rut +
      (road === 6
        ? 0.055 * sin(d * 3)
        : road === 2
          ? 0.091 * sin(d * 1.6 + x)
          : 0);
    if (this.id !== 4 && !this.deck(d)) {
      y +=
        min(1, over * 0.4) * (0.57 + 0.3 * sin(d * 0.57 + x)) +
        max(0, abs(x) - 19) * 0.55 -
        0.42 * hole;
      if (this.cliff(d) && x > w + 1.8) y -= 15;
    }
    return base + (y - base) * detail;
  }
  road(d: number) {
    if (this.mappedDrive) return 0;
    if (this.adventure && d >= this.climbStart) return 1;
    if (this.practice && d > 52 && d < 92) return 3;
    if (this.deck(d)) return 6;
    if (this.inJunction(d)) return this.spec.base;
    if (this.ramps.some((r) => abs(d - r.at) * this.metric(r.at) < 54))
      return this.id === 7 ? 0 : 1;
    if (this.fast)
      return [2, 4, 1, 2, 3, 4, 6, 2, 2, 5, 0, 2, 3, 1, 1, 2][this.id];
    for (const [start, end, surface] of (this.adventure
      ? kykulaAdventure
      : routes[this.id]
    ).surfaces)
      if (d >= start && d < end) return surface;
    return this.spec.base;
  }
  surface(x: number, d: number) {
    if (abs(x) > this.width(d)) return this.id === 4 ? 3 : 5;
    return this.road(d);
  }
  danger(x: number, d: number) {
    return (
      d < -24 ||
      d > this.length + 24 ||
      abs(x) > this.limit(d) ||
      (this.cliff(d) && x > this.width(d) + 1.8)
    );
  }
}
export function obstacleX(o: Obstacle, time: number) {
  if (o.member) return memberX(o, time);
  if (o.kind === "sleepy") return o.x + 0.65 * sin(time * 1.35 + o.d);
  if (o.kind === "giant") return o.x + 0.34 * sin(time + o.d);
  if (o.kind === "naughty")
    return o.x + (o.dodge ?? 0) + 0.4 * sin(time * 2.7 + o.d);
  return o.swing ? o.x + o.swing * (sin(time * 1.65 + o.d) - 1) : o.x;
}
export class Run {
  tow?: Hitch;
  job?: Delivery;
  bladeLift = 1;
  bladeAngle = 0;
  discharge = 0;
  ploughLoad = 0;
  cycleAngle() {
    this.discharge = this.discharge === 0 ? 1 : this.discharge === 1 ? -1 : 0;
  }
  get bladeArrow() {
    return this.discharge > 0 ? "↗" : this.discharge < 0 ? "↖" : "↑";
  }
  lowering = false;
  get equippedBlade() {
    return !!this.blade;
  }
  get blade() {
    return bladeFor(this.gear);
  }
  get workingBlade() {
    return this.equippedBlade && this.lowering && this.bladeLift === 0;
  }
  toggleBlade() {
    if (!this.equippedBlade || this.outcome || this.recover || this.job?.phase)
      return;
    this.lowering = !this.lowering;
  }
  x = 0;
  d = 0;
  y = 0;
  vy = 0;
  vx = 0;
  vd = 0;
  yaw = 0;
  turn = 0;
  roll = 0;
  bodyLean = 0;
  pitch = 0;
  slip = 0;
  // Mean excess tread speed on powered wheels, in metres per second.
  wheelspin = 0;
  time = 0;
  furthest = 0;
  health = 100;
  stuck = 0;
  cooldown = 0;
  hits = 0;
  air = false;
  land = 0;
  landVelocity = 0;
  impact = 0;
  private launch?: Ramp;
  private launchPitch = 0;
  // Change only the coordinates used to describe the tractor. Neither the
  // world velocity nor the heading is steered towards the new lane.
  private changeFrame(lane: Track, d: number, x: number) {
    const delta = lane.heading(d) - this.track.heading(this.d);
    const lateral = this.vx;
    this.vx = lateral * cos(delta) - this.vd * sin(delta);
    this.vd = this.vd * cos(delta) + lateral * sin(delta);
    this.yaw -= delta;
    this.track = lane;
    this.d = d;
    this.x = x;
  }
  private junction() {
    const t = this.track,
      main = t.main,
      alt = main.shortcut!;
    const start = this.d < t.bridge,
      end = start ? t.fork : t.merge;
    const metres = t.branchDistance(this.d);
    if (metres < 0) {
      if (t.fast)
        this.changeFrame(main, end + (this.d - end) * t.scale, this.x);
      return;
    }
    if (metres < t.junctionLength + 2) {
      const other = t.fast ? main : alt;
      const point = t.point(this.x, this.d);
      const next = other.project(
        point,
        end + ((start ? 1 : -1) * metres) / other.scale,
      );
      if (abs(next.x) + 0.05 < abs(this.x)) {
        const q = other.point(next.x, next.d);
        if (hypot(q.x - point.x, q.z - point.z) < 0.002)
          this.changeFrame(other, next.d, next.x);
      }
    }
    if (
      !this.shortcut &&
      this.track.fast &&
      start &&
      this.vd > 0 &&
      this.track.branchDistance(this.d) >= t.junctionLength &&
      abs(this.x) < alt.width(this.d)
    ) {
      this.award("Skratka!|Shortcut!", 100);
      this.shortcut = true;
    }
  }
  coins = 0;
  gifts = 0;
  stars = 0;
  outcome = "";
  load = 0;
  rpm = 800;
  throttle = 0;
  driveGear = 1; // -1 reverse, 0 low, 1..4 road gears
  shift = 0;
  engineBrake = 0;
  transfer = 0;
  private hold = 0;
  private shiftLock = 0;
  // Race velocity follows the lane. In the valley the axes stay fixed to the map.
  get travelSpeed() {
    return this.track.openWorld
      ? this.vx * sin(this.yaw) + this.vd * cos(this.yaw)
      : this.vd;
  }
  cargoMass = 0;
  private drivetrain(
    pedal: number,
    braking: boolean,
    hill: number,
    dt: number,
  ) {
    const speed = this.speed / (this.spec.speed * transportRatio);
    this.throttle +=
      (Math.abs(pedal) - this.throttle) *
      (1 - Math.exp(-dt * (braking ? 24 : pedal ? 8 : 6)));
    this.shift = Math.max(0, this.shift - dt);
    this.shiftLock = Math.max(0, this.shiftLock - dt);
    const ratios = [0.27, 0.39, 0.61, 0.82, 1.08];
    const pull = clamp(hill * 1.6, 0, 0.4) * this.throttle;
    let next = this.driveGear;
    if (pedal < 0 && this.travelSpeed < 0.4) next = -1;
    else if (next < 0 && pedal > 0) next = 1;
    else if (next >= 0) {
      if (hill > 0.23 && speed < 0.32) next = 0;
      else if (next === 0 && (hill < 0.14 || speed > 0.39)) next = 1;
      else if (next > 0 && next < 4 && speed > ratios[next] + pull * 0.26)
        next++;
      else if (next > 1 && speed < ratios[next - 1] - 0.11 + pull * 0.36)
        next--;
    }
    if (
      !this.air &&
      next !== this.driveGear &&
      (!this.shiftLock || next < 0 || this.driveGear < 0)
    ) {
      this.driveGear = next;
      this.shift = 0.14;
      this.shiftLock = 0.53;
    }
    const ratio = ratios[Math.max(0, this.driveGear)];
    this.engineBrake =
      !braking && !pedal && this.travelSpeed > 0 ? clamp(-hill * 2.7, 0, 1) : 0;
    const engine = clamp(
      speed / ratio +
        0.12 * this.throttle +
        this.slip * 0.023 +
        this.wheelspin * 0.055 +
        (this.boost ? 0.14 : 0),
      0,
      1.23,
    );
    const target =
      750 + engine * (this.vehicle === 3 ? 2400 : 1570) - this.shift * 970;
    this.rpm += (Math.max(740, target) - this.rpm) * (1 - Math.exp(-9 * dt));
  }
  spec;
  road = 0;
  track: Track;
  vehicle: number;
  mods: number[];
  difficulty: number;
  profile;
  trial: boolean;
  gear: number[];
  boost = 0;
  recharge = 0;
  pressed = false;
  checkpoint = 0;
  recover = 0;
  recoveries = 0;
  penalty = 0;
  message = "";
  messageTime = 0;
  shortcut = false;
  fragment = false;
  smashes = 0;
  snowmen = 0;
  zombieCoins = 0;
  combo = new Combo();
  private resistance = new SnowResistance();
  impacts: Impact[] = [];
  contacts: ContactSound[] = [];
  warnings: { side: number; step: boolean }[] = [];
  collected: {
    item: Prize;
    lane: Track;
    point: ReturnType<Track["point"]>;
    award: number;
  }[] = [];
  readonly running;
  dent = 0;
  kick = 0;
  recoil = 0;
  get snowReward() {
    return this.outcome === "win" && !this.trial ? this.zombieCoins : 0;
  }
  hay = 0;
  bonus = 0;

  landing = 0;
  landed = new Set<number>();
  cleanQuarry = false;
  award(message: string, score = 0) {
    this.message = message;
    this.messageTime = 1.6;
    this.bonus += score;
  }
  fail(reason: string) {
    if (this.difficulty === 2) {
      this.outcome = reason;
      return;
    }
    const delay = (this.difficulty ? 2 : 1) * (reason === "fall" ? 2 : 3);
    this.sprint = 0;
    this.safeStop = 0;
    if (
      this.track.id === 3 &&
      this.d > this.track.merge &&
      this.d < this.track.jump
    )
      this.stoppedOnClimb = true;
    this.penalty = delay;
    this.time += delay;
    this.recoveries++;
    this.recover = 1.5;
    if (this.boost) this.recharge = 20;
    this.boost = 0;
    this.launch = undefined;
    this.landVelocity = this.impact = 0;
    this.flight = 0;
    this.air = false;
    this.vd = this.vx = this.vy = 0;
    this.award("Späť na trať|Back on track");
  }
  constructor(
    track: Track,
    vehicle: number,
    mods: number[],
    difficulty = 1,
    trial = false,
    gear: number[] = [],
    setup?: Setup,
    tow?: Tow,
    delivery = -1,
  ) {
    this.difficulty = difficulty;
    if (vehicle === tankId) {
      this.bogies = new Float32Array(6);
      this.bogieSpeed = new Float32Array(6);
      tow = undefined;
      gear = gear.filter((id) => !!bladeFor([id]));
    }
    this.gear = gear;
    this.profile = profiles[difficulty];
    this.trial = trial;
    this.track = track;
    this.vehicle = vehicle;
    this.mods = fittedUpgrades(vehicle, mods);
    this.running = runningGear(vehicle, gear, setup);
    this.spec = { ...fleet[vehicle], speed: this.running.speed };
    this.y = track.height(0);
    this.road = track.road(0);
    this.track = track.main;
    if (delivery >= 0 && tow && delivery === tow.index && !trial) {
      this.job = new Delivery(delivery);
      this.d = this.checkpoint = this.job.spec.from;
      this.road = track.road(this.d);
      this.y = track.ground(0, this.d);
      this.pitch = Math.atan(track.grade(this.d));
    }
    this.lowering = this.equippedBlade && startsInSnow(track, this.d);
    this.bladeLift = this.lowering ? 0 : 1;
    if (tow && (!trial || track.practice)) this.tow = new Hitch(this, tow);
    if (track.openWorld) return;
    track.layout(trial);
    for (const lane of [track.main, track.main.shortcut!]) {
      for (const swarm of lane.swarms) {
        swarm.wake = Infinity;
        if (swarm.forest) swarm.forest.start = Infinity;
      }
      for (let p of lane.prizes) p.taken = false;
      for (let o of lane.hazards) {
        o.broken = false;
        o.contact = undefined;
        o.dodge = 0;
      }
    }
  }
  get speed() {
    return hypot(this.vx, this.vd);
  }
  get score() {
    return Math.round(
      this.furthest +
        this.bonus +
        Math.floor(min(12, this.drift) * 55) +
        this.coins * 25 +
        this.gifts * 180 +
        this.stars * 250 +
        (this.outcome === "win"
          ? 500 +
            this.health * 6 +
            max(0, this.track.length / 10 - this.time) * 20
          : 0),
    );
  }
  get objective() {
    return [
      this.gifts >= 3,
      this.hay >= 2,
      this.helped,
      this.bestJump >= jumpGoals[0],
      this.drift >= 2,
      this.shortcut,
      !this.hits && !this.recoveries,
      this.stars >= 3,
      this.bestJump >= jumpGoals[1],
      this.snowmen >= 5,
      this.bell,
      this.health >= 80,
      this.drift >= 3,
      !this.recoveries,
      this.gifts >= 5,
      !this.recoveries,
    ][this.track.id];
  }
  get target() {
    return Math.round(
      (this.track.length * 5.25 + 1330 - 125 * this.track.main.ramps.length) *
        [0.85, 1, 1.08][this.difficulty],
    );
  }
  get rating() {
    return this.outcome === "win"
      ? 1 + Number(this.objective) + Number(this.score >= this.target)
      : 0;
  }
  collisions = new Set<Obstacle["type"]>();
  rollingLogHit = false;
  lostHealth = false;
  stoppedOnClimb = false;
  stoppedAtRail = false;
  hitBarrier = false;
  private safeStop = 0;
  private sprint = 0;
  bestSprint = 0;
  factoryGifts = 0;
  poweredClimb = false;
  private starBranch?: Track;
  private paid = false;
  private get routeStars() {
    const t = this.track.main;
    const branch = this.starBranch ?? t;
    return [
      ...t.prizes.filter(
        (p) => p.type === 2 && (p.d < t.fork || p.d > t.merge),
      ),
      ...branch.prizes.filter(
        (p) => p.type === 2 && p.d >= t.fork && p.d <= t.merge,
      ),
    ];
  }
  get challenge() {
    const t = this.track;
    const check = (ok: boolean, failed = false, progress = "") => ({
      ok,
      failed,
      progress,
    });
    const count = (n: number, goal: number, unit = "") =>
      check(
        n >= goal,
        false,
        Math.min(goal, Math.floor(n)) + "/" + goal + unit,
      );
    const avoid = (hit: boolean) => check(!hit, hit);
    switch (t.id) {
      case 0:
        return avoid(this.lostHealth);
      case 1:
        return count(this.hay, 5);
      case 2:
        return avoid(
          this.collisions.has("pine") ||
            this.collisions.has("rock") ||
            this.collisions.has("outcrop") ||
            this.collisions.has("log"),
        );
      case 3:
        return avoid(this.stoppedOnClimb);
      case 4:
        return count(this.drift, 5, " s");
      case 5:
        return avoid(this.rollingLogHit);
      case 6:
        return check(
          this.stoppedAtRail && !this.hitBarrier,
          this.hitBarrier || (!this.stoppedAtRail && this.furthest >= t.event),
        );
      case 7:
        return count(this.bestSprint, 8, " s");
      case 8:
        return check(this.cleanQuarry);
      case 9:
        return count(this.snowmen, 10);
      case 10:
        return count(this.factoryGifts, 6);
      case 11:
        return avoid(this.poweredClimb);
      case 12:
        return count(this.landed.size, 2);
      case 13:
        return avoid(this.recoveries > 0);
      case 14: {
        const stars = this.routeStars;
        return count(stars.filter((p) => p.taken).length, stars.length);
      }
      default:
        return avoid(this.collisions.size > 0);
    }
  }
  get cashBonus() {
    return !this.trial && this.outcome === "win" && this.challenge.ok
      ? cashPrize(this.track.id)
      : 0;
  }
  get ratingReward() {
    return this.trial
      ? 0
      : Math.round(this.rating * 12 * [0.95, 1.08, 1.21][this.difficulty]);
  }
  get reward() {
    if (this.track.drive)
      return this.trial
        ? 0
        : this.coins + this.gifts * 2 + this.stars * 2 + this.snowReward;
    return this.job ? 0 : this.stageReward + this.cashBonus + this.snowReward;
  }
  claim() {
    if (this.job || this.trial || this.paid || this.outcome !== "win") return 0;
    this.paid = true;
    return this.reward;
  }
  get stageReward() {
    return this.outcome === "win" && !this.trial
      ? Math.round(
          (68 +
            min(54, this.coins * 0.6 + this.gifts * 2 + this.stars * 2) +
            this.rating * 12 +
            (this.fragment ? 5 : 0)) *
            [0.95, 1.08, 1.21][this.difficulty],
        )
      : 0;
  }
  damage(amount: number) {
    if (amount > 0) this.lostHealth = true;
    this.health = max(
      0,
      this.health -
        (amount * this.profile.damage * (this.gear.includes(2) ? 0.6 : 1)) /
          (this.spec.tough * (this.mods.includes(6) ? 1.65 : 1)),
    );
    this.cooldown = 0.74;
    this.hits++;
    if (!this.health) this.fail("crash");
  }
  // The outer four contacts support the chassis. Each intermediate road
  // wheel has independent spring travel and carries the belt over local bumps.
  bogies?: Float32Array;
  private bogieSpeed?: Float32Array;
  wheels = Array.from({ length: 4 }, () => ({
    height: 0,
    compression: 0,
    spin: 0,
    contact: true,
    surface: 0,
    traction: 1,
    velocity: 0,
    spinSpeed: 0,
    snow: 0,
    mud: 0,
  }));
  bell = false;
  helped = false;
  drift = 0;
  bestJump = 0;
  flight = 0;
  eventTime = -1;
  shake = 0;
  offset = 0;
  // The snow front sweeps across the right lane on Blizzard Pass.
  // Its leading edge is also used to position the visible powder.
  get avalancheEdge() {
    return 32 - 31 * smooth((this.eventTime - 7) / 7);
  }
  snowCaught = false;
  get train() {
    return this.track.id === 6 && this.eventTime >= 0 && this.eventTime < 7;
  }
  shellHit(o: Obstacle, x: number, vx: number, vd: number) {
    if (this.vehicle !== tankId || o.broken || !o.kind) return;
    const hit: Impact = {
      o,
      time: this.time,
      x,
      speed: 22,
      side: 0,
      vx,
      vd,
      plough: false,
      rocket: false,
      shell: true,
    };
    o.contact = hit;
    o.broken = true;
    this.impacts.push(hit);
    this.contacts.push({
      id: o,
      material: o.kind,
      normal: 22,
      side: 0,
      x,
      d: o.d,
    });
    if (o.kind !== "friend") {
      this.smashes++;
      this.rewardSnowman(o.kind === "giant" ? 2 : 1);
    }
  }
  private rewardSnowman(tough: number) {
    this.snowmen++;
    if (!this.trial) this.zombieCoins += 5 * tough + this.combo.hit(this.time);
    this.award(
      this.trial
        ? "Čaro zlomené!|Spell broken!"
        : "Čaro zlomené! +" +
            5 * tough +
            " 🪙|Spell broken! +" +
            5 * tough +
            " 🪙",
      100 * tough,
    );
  }
  step(input: Controls, dt = 1 / 60) {
    if (this.outcome) return;
    const job = this.job,
      recovering = this.recover > 0;
    if (!recovering)
      this.bladeAngle += clamp(
        this.discharge * tilt - this.bladeAngle,
        -dt * 1.6,
        dt * 1.6,
      );
    if (!this.workingBlade || recovering || this.air) this.ploughLoad = 0;
    else if (!job?.phase && !this.track.openWorld) {
      // Rally physics must be identical across all render resolutions, even
      // in headless runs. Probe the course at three positions along the edge.
      let depth = 0;
      if (this.travelSpeed > 0.1)
        for (let i = -1; i <= 1; i++) {
          const { x, d } = bladePoint(this, i * 0.78);
          depth += snowDepth(this.track, x, d, this.track.surface(x, d)) / 3;
        }
      const load = min(1, depth * (0.7 + this.blade!.span * 0.2));
      this.ploughLoad += (load - this.ploughLoad) * (1 - Math.exp(-dt * 8));
    }
    if (!recovering)
      this.bladeLift = clamp(
        this.bladeLift + (this.lowering ? -1 : 1) * dt * 2.15,
        0,
        1,
      );
    if (job?.phase) {
      this.impacts.length =
        this.contacts.length =
        this.warnings.length =
        this.collected.length =
          0;
      job.advance(this, dt);
      return;
    }
    this.integrate(input, dt);
    if (this.tow && !this.recover) this.tow.update(this, dt, recovering);
  }
  private integrate({ turn, gas, brake, boost = false }: Controls, dt: number) {
    const job = this.job;
    if (job) {
      boost = false;
      if (job.canPark(this) && gas === 0) {
        this.vd = this.vx = 0;
        brake = true;
      }
    }
    if (this.outcome) return;
    this.impacts.length =
      this.contacts.length =
      this.warnings.length =
      this.collected.length =
        0;
    this.kick *= Math.exp(-dt * 9);
    this.recoil *= Math.exp(-dt * 8);
    this.messageTime -= dt;
    if (this.recover > 0) {
      this.recover = max(0, this.recover - dt);
      if (!this.recover) {
        this.track = this.track.main;
        this.d = this.checkpoint;
        this.x =
          this.yaw =
          this.turn =
          this.roll =
          this.bodyLean =
          this.pitch =
          this.stuck =
          this.land =
            0;
        this.vd = this.vx = this.vy = 0;
        this.y = this.track.height(this.d);
        this.health = max(65, this.health);
        this.driveGear = 1;
        this.transfer = this.throttle = this.shift = this.shiftLock = 0;
        this.hold = 0.66;
        this.cooldown = 1;
        this.wheelspin = 0;
        this.bogies?.fill(0);
        this.bogieSpeed?.fill(0);
        this.wheels.forEach((w) => {
          w.velocity = w.spinSpeed = 0;
          w.compression = 0;
          w.contact = true;
        });
      }
      return;
    }
    if (this.time || gas || boost || (turn && this.vehicle === tankId))
      this.time += dt;
    if (this.boost > 0) {
      this.boost = brake || gas < 0 ? 0 : max(0, this.boost - dt);
      if (!this.boost) this.recharge = 20;
    } else this.recharge = max(0, this.recharge - dt);
    if (
      boost &&
      !this.pressed &&
      this.gear.includes(1) &&
      !this.boost &&
      !this.recharge &&
      !brake &&
      gas >= 0 &&
      !this.air &&
      this.travelSpeed >= 0
    ) {
      this.boost = 5;
      this.award("Raketový štart!|Blast off!");
    }
    this.pressed = boost;
    if (this.boost) gas = 1;
    let metric = this.track.metric(this.d),
      tr = this.track;
    const spec = chassis[this.vehicle],
      half = spec.scale * (this.vehicle === tankId ? 1.64 : axle.halfLength),
      width = spec.scale * axle.halfWidth;
    const previousD = this.d,
      car = this.spec,
      has = (i: number) => this.mods.includes(i),
      v = this.speed,
      p = this.profile;
    this.cooldown = max(0, this.cooldown - dt);

    this.shake *= 0.89;
    if (this.d > tr.event - (tr.id === 6 ? 72 : 100))
      this.eventTime = max(0, this.eventTime) + dt * p.pace;
    if (tr.id === 2 && abs(this.d - tr.event) < 11 && v < 10)
      this.helped = true;
    if (
      tr.id === 3 &&
      this.d > tr.merge + 8 &&
      this.d < tr.jump - 37 &&
      v < 0.35
    )
      this.stoppedOnClimb = true;
    if (tr.id === 6) {
      this.safeStop =
        this.d >= tr.event - 30 && this.d < tr.event - 6.1 && v < 0.5
          ? this.safeStop + dt
          : 0;
      if (this.safeStop >= 0.28 && this.furthest < tr.event)
        this.stoppedAtRail = true;
    }
    if (
      tr.id === 13 &&
      !this.snowCaught &&
      this.d > tr.event + 17 &&
      this.d < tr.event + 63 &&
      this.x > this.avalancheEdge
    ) {
      this.snowCaught = true;
      this.vd *= 0.52;
      this.shake = 0.13;
      this.award("Lavína! Drž sa vľavo.|Avalanche! Keep left.");
    }
    if (tr.id === 7) {
      this.sprint = v >= 42 / 3.6 && this.vd > 0 ? this.sprint + dt : 0;
      this.bestSprint = max(this.bestSprint, this.sprint);
    }
    if (tr.id === 11 && this.boost && tr.grade(this.d) > 0.035)
      this.poweredClimb = true;
    if (tr.id === 14 && tr.branchDistance(this.d) > tr.junctionLength)
      this.starBranch = tr;
    let grip = 0,
      rough = 0;
    const angle = this.yaw,
      cs = cos(angle),
      sn = sin(angle);
    let floor = 0;
    for (let i = 0; i < 4; i++) {
      let wheel = this.wheels[i],
        a = (i < 2 ? -1 : 1) * width,
        b = (i % 2 ? -1 : 1) * half;
      let x = this.x + cs * a + sn * b,
        d = this.d + (-sn * a + cs * b) / metric;
      let r = (wheel.surface = tr.surface(x, d));
      wheel.height = tr.ground(x, d);
      floor += wheel.height * 0.25;
      rough += r === 4 || r === 5 ? 0.25 : 0;
      wheel.traction =
        [1, 0.72, 0.84, 0.32, 0.56, 0.47, 0.86][r] *
        (has(1) ? 1.26 : 1) *
        (has(0) && [1, 3, 5].includes(r) ? 1.65 : 1) *
        ([4, 5].includes(r) && has(5) ? 1.45 : 1) *
        traction(this.running.pair[i % 2].tyre, r) *
        (wheel.contact ? 1 : 0.12);
      const normal =
        1 +
        (i % 2 ? 1 : -1) * this.transfer +
        (i < 2 ? 1 : -1) * (this.roll + this.bodyLean) * 0.74;
      grip += wheel.traction * normal * 0.25;
    }
    grip = min(1.85, grip * p.grip * car.grip * this.running.grip);
    const [fl, rl, fr, rr] = this.wheels;

    const camber =
      (fr.height + rr.height - fl.height - rl.height) / (4 * width);
    this.road = tr.surface(this.x, this.d);
    let forward = this.vx * sn + this.vd * cs,
      side = this.vx * cs - this.vd * sn;
    const hill = tr.openWorld
      ? (fl.height + fr.height - rl.height - rr.height) / (4 * half)
      : tr.grade(this.d) * cs;
    this.drivetrain(gas, brake, hill, dt);
    const response =
      (this.vehicle === 5 ? 7.3 : this.vehicle === 2 ? 10 : 9) /
      Math.sqrt(spec.mass);
    this.turn +=
      (turn - this.turn) *
      (1 - Math.exp((-dt * (response + (!turn ? 1.4 : 0))) / (1 + v * 0.012)));
    const tracked = this.vehicle === tankId;
    const steering =
      this.turn *
      min(1, v / 2.5) *
      (forward < 0 ? -1 : 1) *
      (0.72 + 0.28 * min(1.4, grip)) *
      [1.13, 1, 0.97, 1.06, 0.92, 0.82, 1][this.vehicle] *
      (this.air ? 0.12 : 1) *
      p.turn *
      this.running.steering;
    // Above the tyre force limit the nose can turn faster than the momentum.
    const tractionLimit =
      ((12.8 * grip + 1.4) * (brake ? 0.74 : 1)) / Math.pow(spec.mass, 0.19);
    const yawRate =
      min(1.84, tractionLimit / max(3, v) + 0.29) *
      (1 - clamp((v - 12) / 9, 0, 1) * (0.46 + (gas > 0 ? 0.09 : 0)));
    const assist =
      this.difficulty === 0 && !tr.inJunction(this.d, 22)
        ? clamp(tr.bend(this.d + 5) * v * 0.24 - this.yaw * 0.45, -0.32, 0.32)
        : 0;
    // A differential can drive the belts in opposite directions from rest.
    // The weaker contact limits available yaw torque, including on split ice.
    let angular = steering * yawRate;
    let beltSlip = 0;
    if (tracked) {
      const bite = min(
        1,
        (fl.traction + rl.traction) * 0.82,
        (fr.traction + rr.traction) * 0.82,
      );
      const differential = this.turn * width * min(1.47, yawRate);
      const left = forward + differential,
        right = forward - differential;
      angular = this.air ? 0 : ((left - right) * bite) / (2 * width);
      beltSlip = this.air ? 0 : differential * (1 - bite);
    }
    const turnStep = dt * (angular + (v > 3 && !this.air ? assist : 0));
    this.yaw += turnStep;
    let old = forward;
    forward = this.vx * sin(this.yaw) + this.vd * cos(this.yaw);
    side = this.vx * cos(this.yaw) - this.vd * sin(this.yaw);
    // Estimate traction demand at each driven contact before applying torque.
    // Spin rises under power and winds down quickly when grip returns.
    const stop = brake || gas * forward < -0.4;
    const allWheel =
      tracked || has(5) || this.vehicle === 2 || this.vehicle === 5;
    const uphill = clamp((hill * gas - 0.035) / 0.16, 0, 1);
    const launch = max(0, 1 - abs(forward) / 10);
    const demandSpin =
      this.throttle *
      (0.62 +
        launch * 0.4 +
        uphill * 0.2 +
        (this.boost ? 0.28 : 0) +
        (job?.mass ?? this.cargoMass) * 0.35);
    let excess = 0;
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i];
      const mud = w.surface === 4,
        deep = w.surface === 5;
      const loose = max(
        this.ploughLoad * 0.23,
        mud ? 0.9 : deep ? 1 : w.surface === 1 ? 0.88 * uphill : 0,
      );
      const powered = allWheel || i % 2;
      if (!loose || !powered || stop || !gas || !w.contact || this.air) {
        w.spinSpeed = 0;
        continue;
      }
      const tyre = this.running.pair[i % 2].tyre;
      const specialist =
        tyre === 6 ||
        tyre === 5 ||
        (tyre === 2 && (mud || deep)) ||
        (tyre === 4 && deep) ||
        (tyre === 3 && !mud);
      const protection =
        (has(0) ? 0.18 : 1) *
        (specialist ? 0.22 : 1) *
        (has(1) && !mud ? 0.42 : 1) *
        (allWheel ? 0.68 : 1) *
        (this.running.dual && i % 2 ? 0.78 : 1);
      const target =
        gas * loose * protection * clamp((demandSpin - 0.36) * 12, 0, 10);
      w.spinSpeed += (target - w.spinSpeed) * (1 - Math.exp(-dt * 10));
      excess += abs(w.spinSpeed);
    }
    this.wheelspin = excess / (allWheel ? 4 : 2);
    if (!this.air) {
      const drive = tracked || has(5);
      const power =
        (car.power /
          Math.sqrt(spec.mass) /
          (1 + (job?.mass ?? this.cargoMass))) *
        (this.boost ? 1.8 : 1) *
        (has(2) ? 1.35 : 1) *
        (1 - rough * (drive ? 0.04 : 0.36));

      const climbing = hill * (gas || Math.sign(forward));
      const traction = min(1, 0.62 + grip * 0.38 + (drive ? 0.23 : 0));
      const strain = clamp(
        (climbing * 9) / (power * traction * (drive ? 1.18 : 1)),
        0,
        1,
      );
      const demand = stop
        ? 0
        : this.throttle *
          (0.21 +
            strain * 0.81 +
            this.ploughLoad * 0.32 +
            rough * 0.25 +
            max(0, 1 - v / car.speed) * 0.43 +
            (this.boost ? 0.4 : 0));
      this.load += (min(1, demand) - this.load) * (1 - Math.exp(-dt * 5));
      // Allow the designed run-up speed near rally jumps. Elsewhere use a
      // transport gear and progressively lower working gears under snow load.
      const runUp =
        !tr.openWorld &&
        tr.ramps.some((ramp) => {
          const ahead = (ramp.at - this.d) * metric;
          return ahead >= -ramp.gap && ahead < ramp.run + 68;
        });
      const work =
        this.workingBlade && gas >= 0 ? clamp(this.ploughLoad, 0, 1) : 0;
      const travelRatio = runUp || this.boost ? 1 : transportRatio;
      const workingRatio = runUp
        ? 1
        : (this.equippedBlade ? 0.97 : 1) *
          (this.workingBlade && gas >= 0 ? 0.92 - 0.55 * Math.sqrt(work) : 1);
      // Snow work is limited by available engine torque, rather than the
      // tractor's highest road gear. Larger engines retain a higher working
      // speed and an engine upgrade increases it even at full throttle.
      const snowEffort =
        this.road === 5 || this.road === 1
          ? rough + (1 - rough) * (this.road === 1 ? 0.35 : 0)
          : 0;
      const workingShare = runUp ? 0 : min(1, max(snowEffort, work * 3));
      const engineReserve = (car.power * (has(2) ? 1.35 : 1)) / fleet[0].power;
      const workingSpeed = fleet[0].speed * Math.pow(engineReserve, 0.55);
      const effectiveSpeed =
        car.speed + (workingSpeed - car.speed) * workingShare;
      const cap =
        effectiveSpeed *
        travelRatio *
        workingRatio *
        (this.boost ? 1.55 : 1) *
        (gas < 0 ? 0.45 : 1) *
        (1 - rough * (drive ? 0.17 : this.road === 5 ? 0.58 : 0.42)) *
        (1 - strain * 0.67 + max(0, -climbing) * 0.39);
      // Gravity acts along the slope. Low gear supplies extra torque from
      // rest, with a hill hold when neither pedal is pressed.
      const gravity = (10 * hill) / Math.sqrt(1 + hill * hill);
      if (stop || (v < 0.2 && !gas)) this.hold = 0.66;
      else this.hold = max(0, this.hold - dt);
      if (v > 0.25 || gas) forward -= gravity * dt;
      if (stop || !gas) {
        const braking =
          ((car.brake * 0.56) /
            spec.mass /
            (1 + (job?.mass ?? this.cargoMass) * 0.62)) *
          (has(3) ? 1.35 : 1) *
          p.brake *
          (0.28 + 0.72 * grip) *
          (1 - abs(this.turn) * 0.16);
        const resistance =
          0.72 + 0.0033 * v * v + this.engineBrake * 1.8 + rough * 2;
        forward =
          Math.sign(forward) *
          max(
            0,
            abs(forward) -
              dt * (stop ? braking : resistance * (1 - 0.63 * this.throttle)),
          );
      } else {
        const torque =
          this.driveGear === 0 ? 1.24 : 1.04 - 0.022 * this.driveGear;
        const clutch = this.shift > 0 && !this.boost ? 0.44 : 1;
        const lowGear = max(0, 1 - abs(forward) / 7) * max(0, climbing) * 8;
        const pull = power * torque * (1 - strain * (1 - traction)) * clutch;
        // Preserve the low-gear hill assist so a stock tractor can still climb.
        const usable = 1 - min(0.35, this.wheelspin * 0.038);
        forward +=
          dt *
          gas *
          this.throttle *
          ((pull + (this.boost ? 5 : 0)) *
            usable *
            (runUp || this.boost ? 1 : 0.83 - 0.28 * work) +
            lowGear);
        if (abs(forward) > cap)
          forward =
            Math.sign(forward) * max(cap, abs(forward) - dt * (power + 6));
      }
      if (forward > 0)
        forward *= 1 - (dt * this.ploughLoad * 0.18) / Math.sqrt(spec.mass);
      if (this.hold && hill > 0 && gas >= 0 && old >= 0)
        forward = max(0, forward);
      if (v < 0.35 && abs(hill) > 0.1 && gas * forward < 0 && abs(old) < 0.2)
        forward = 0;
      if (v > 0.4 && !tr.gap(this.d + half / metric)) side -= camber * dt * 9;
      if (v > 4) {
        const wind = tr.weather(this.d);
        side +=
          (tr.adventure ? min(0.29, wind) : wind) *
          dt *
          sin(this.d * 0.043) *
          1.3;
      }
      const lateral = side * (1 - Math.exp(-dt * grip * (brake ? 4.1 : 12)));
      side -= clamp(lateral, -dt * tractionLimit, dt * tractionLimit);
      this.vx = sin(this.yaw) * forward + cos(this.yaw) * side;
      this.vd = cos(this.yaw) * forward - sin(this.yaw) * side;
      if (job) {
        // Ease into the marked area even if the driver holds the pedal.
        const ahead = max(0, (job.stop + 1 - this.d) * metric);
        this.vd = clamp(
          this.vd,
          -Math.sqrt(9 * max(0, this.d - job.spec.from + 2)),
          Math.sqrt((11 - 7 * job.mass) * ahead),
        );
      }
    }
    const weight = this.air
      ? 0
      : clamp(((forward - old) / dt) * 0.024, -0.31, 0.27);
    this.transfer += (weight - this.transfer) * (1 - Math.exp(-dt * 8));
    this.slip =
      this.wheelspin * 0.6 +
      this.load * max(0, 1 - grip) * 6 +
      abs(side) +
      (gas && grip < 0.68 ? 1.5 : 0);
    if (
      !this.air &&
      abs(side) > 1.85 &&
      forward > 5 &&
      abs(this.x) < tr.width(this.d)
    ) {
      this.drift += dt;
      if (Math.floor(this.drift) > Math.floor(this.drift - dt))
        this.award("Kráľ driftu!|Drift king!");
    }
    // Rotate the reference frame under the vehicle, preserving its actual world heading.
    this.x += this.vx * dt;
    this.d +=
      (this.vd * dt) / metric / clamp(1 - this.x * tr.bend(this.d), 0.5, 1.5);
    const delta = tr.heading(this.d) - tr.heading(previousD);
    this.yaw -= delta;
    const dx = this.vx;
    this.vx = dx * cos(delta) - this.vd * sin(delta);
    this.vd = this.vd * cos(delta) + dx * sin(delta);
    if (tr.inJunction(this.d, 4)) {
      this.junction();
      tr = this.track;
      metric = tr.metric(this.d);
    }
    // A wheel over a void has no support. Until the last wheel leaves,
    // extrapolate the lip tangent for the chassis only, never the gap floor.
    const oldFloor = floor;
    floor = 0;
    const near = tr.ramps.find((r) => {
      const s = (this.d - r.at) * tr.metric(r.at);
      return s >= -r.run - 4 && s < r.gap + 55;
    });
    let supported = 0;
    const c = cos(this.yaw),
      s = sin(this.yaw);
    for (let i = 0; i < 4; i++) {
      const wheel = this.wheels[i];
      const a = i < 2 ? -width : width,
        b = i % 2 ? -half : half;
      const d = this.d + (c * b - s * a) / metric,
        x = this.x + c * a + s * b;
      const gap = tr.gap(d);
      wheel.contact = !gap;
      if (!gap) supported++;
      wheel.height =
        gap && !this.air
          ? tr.ground(x, gap.at) + (d - gap.at) * tr.metric(gap.at) * gap.slope
          : tr.ground(x, d);
      floor += wheel.height * 0.25;
    }
    const grade = (fl.height + fr.height - rl.height - rr.height) / (4 * half);
    const bank = (fr.height + rr.height - fl.height - rl.height) / (4 * width);
    if (!this.air && near && supported === 0) {
      this.launch = near;
      this.air = true;
      this.flight = 0;
      this.launchPitch = this.pitch;
      this.vy = min(this.vd * near.slope, 11.4);
    }
    const balance = car.stability * (has(4) ? 1.47 : 1) * p.balance;
    // Only the terrain banks the axles. Cornering loads the outside tyres
    // and rocks the sprung body, without pulling a wheel away from the road.
    const bankTarget = this.air ? 0 : clamp(Math.atan(bank), -0.26, 0.26);
    this.roll += (1 - Math.exp(-dt * 9)) * (bankTarget - this.roll);
    const lateralAccel = clamp(
      (forward * turnStep) / dt,
      -tractionLimit,
      tractionLimit,
    );
    const leanTarget = this.air
      ? 0
      : clamp((lateralAccel * 0.0026) / balance, -0.038, 0.038);
    this.bodyLean += (1 - Math.exp(-dt * 7)) * (leanTarget - this.bodyLean);
    const floorSpeed = this.air
      ? tr.grade(this.d) * this.vd
      : (floor - oldFloor) / dt;
    if (this.air) {
      // Quadratic air resistance limits overshoot on fast rocket runs.
      const drag =
        1 / (1 + ((0.0022 + 0.0019 * max(0, v - 21)) * v * dt) / spec.mass);
      this.vx *= drag;
      this.vd *= drag;
      this.y += this.vy * dt - gravity * dt * dt * 0.5;
      this.vy -= gravity * dt;
      this.flight += v * dt;
      const nose = clamp(
        Math.atan2(this.vy, max(5, v)) * 0.62,
        -0.25,
        this.launchPitch,
      );
      this.pitch += (nose - this.pitch) * (1 - Math.exp(-dt * 4.8));
      const lip = this.launch!;
      const beyond = (this.d - lip.at) * tr.metric(lip.at);
      const surface = tr.elevationAt(this.d);
      if (this.y < surface - 0.08 && beyond < lip.gap) {
        this.fail("fall");
        return;
      }
      let contact = -Infinity;
      for (let i = 0; i < 4; i++) {
        const w = this.wheels[i];
        const dy =
          (i % 2 ? -half : half) * Math.tan(this.pitch) +
          (i < 2 ? -width : width) * this.roll;
        const level = w.height - dy;
        w.contact =
          w.contact && level >= this.y - 0.005 && this.vy <= floorSpeed;
        if (w.contact) contact = max(contact, level);
      }
      if (contact > -Infinity) {
        if (abs(this.x) > tr.width(this.d) - width * 0.55) {
          this.fail("fall");
          return;
        }
        if (!tr.fast) this.landed.add(lip.at);
        const beforeLanding = this.health;
        this.air = false;
        this.launch = undefined;
        this.impact =
          max(0, floorSpeed - this.vy) / hypot(1, tr.grade(this.d), bank);
        this.bestJump = max(this.bestJump, this.flight);
        this.landing = this.flight;
        this.landVelocity =
          min(7, this.impact * 0.63) *
          Math.sqrt(spec.mass) *
          (has(4) ? 0.7 : 1);
        this.shake = min(0.1, this.impact * 0.009);
        if (this.impact > 17)
          this.damage((this.impact - 17) * (has(4) ? 1 : 2));
        if (
          tr.id === 8 &&
          !tr.fast &&
          lip.at === tr.jump &&
          this.health === beforeLanding
        )
          this.cleanQuarry = true;
        if (this.impact < 15)
          this.award(
            this.flight >= replayDistance
              ? "Vzdušné kombo!|Airborne combo!"
              : "Skvelý dopad!|Smooth landing!",
            this.flight >= replayDistance ? 180 : 90,
          );
        this.flight = 0;
        this.y = contact;
        this.vy = floorSpeed;
      }
    } else {
      const pitch =
        Math.atan(grade) -
        0.024 * this.ploughLoad +
        this.transfer * (near ? 0.025 : 0.135);
      this.pitch +=
        (clamp(pitch, -0.68, 0.68) - this.pitch) *
        (1 - Math.exp(-dt * (near ? 30 : 15)));
      // As the trailing axle settles, rotate about the first tyre to touch.
      this.y =
        floor +
        (this.landVelocity || this.land
          ? max(0, abs(Math.tan(this.pitch) - grade) * half - 0.03)
          : 0);
      this.vy = floorSpeed;
    }
    if (this.recover || this.outcome) return;
    const freq = spec.spring / Math.sqrt(spec.mass);
    this.landVelocity -=
      dt *
      (freq * freq * this.land + 2 * spec.damping * freq * this.landVelocity);
    this.land = clamp(this.land + this.landVelocity * dt, -0.06, 0.25);
    if (abs(this.land) + abs(this.landVelocity) < 0.0001)
      this.land = this.landVelocity = 0;
    for (let i = 0; i < 4; i++) {
      const wheel = this.wheels[i],
        radius = this.running.radii[i % 2];
      const h =
        wheel.height -
        this.y -
        (i < 2 ? -width : width) * Math.tan(this.roll) -
        (i % 2 ? -half : half) * Math.tan(this.pitch);
      wheel.contact = wheel.contact && !this.air && h > -0.24;
      const travel = wheel.contact
        ? clamp((h + this.land) / spec.scale, -0.25, 0.27)
        : -0.085;
      wheel.compression +=
        (travel - wheel.compression) *
        (wheel.contact && near ? 1 : 1 - Math.exp(-dt * 22));
      const driven = i % 2 || allWheel;
      const skid =
        driven && gas && !stop && wheel.surface === 3
          ? gas * max(0, 1 - wheel.traction * car.grip) * this.load * 8
          : wheel.spinSpeed;
      const rolling =
        forward + (i < 2 ? 1 : -1) * ((turnStep * width) / dt + beltSlip);
      const contactSpeed = brake
        ? rolling * min(1, wheel.traction * 1.48)
        : rolling + skid;
      wheel.velocity +=
        ((wheel.contact
          ? contactSpeed
          : driven
            ? forward + this.throttle * 3
            : forward) -
          wheel.velocity) *
        (1 - Math.exp(-dt * (wheel.contact ? 32 : 4)));
      wheel.spin += (wheel.velocity * dt) / (radius * spec.scale);
    }
    if (this.bogies && this.bogieSpeed) {
      for (let i = 0; i < 6; i++) {
        const a = i < 3 ? -width : width,
          b = (1 - (i % 3)) * half * 0.5;
        const x = this.x + c * a + s * b,
          d = this.d + (c * b - s * a) / metric;
        const target =
          this.air || tr.gap(d)
            ? -0.085
            : clamp(
                (tr.ground(x, d) -
                  this.y +
                  this.land -
                  a * Math.tan(this.roll) -
                  b * Math.tan(this.pitch)) /
                  spec.scale,
                -0.18,
                0.15,
              );
        const delta = target - this.bogies[i];
        this.bogieSpeed[i] += (625 * delta - 42 * this.bogieSpeed[i]) * dt;
        this.bogies[i] = clamp(
          this.bogies[i] + this.bogieSpeed[i] * dt,
          -0.18,
          0.15,
        );
      }
    }
    if (tr.openWorld) return;
    if (tr.danger(this.x, this.d)) {
      this.fail("fall");
      return;
    }
    if (!tr.fast && (!job || job.loaded))
      for (const d of tr.checkpoints)
        if (d <= this.d && d > this.checkpoint && !this.air)
          this.checkpoint = d;
    if (job) {
      if (this.d < job.spec.from - 2 || this.d > job.stop + 4) {
        this.d = clamp(this.d, job.spec.from - 2, job.stop + 4);
        this.vx = this.vd = 0;
      }
      if (Math.abs(this.d - job.stop) < 5 && this.speed < 0.85 && gas === 0)
        this.vd = this.vx = 0;
      return;
    }
    if (
      this.furthest < tr.bridge &&
      previousD < tr.bridge &&
      this.d >= tr.bridge &&
      tr.spec.peak >= 40 &&
      !tr.fast
    )
      this.award("Kráľ hôr!|Mountain conqueror!", 100);
    if (this.d >= tr.length && abs(this.x) >= tr.width(tr.length)) {
      this.fail("fall");
      return;
    }
    if (this.outcome) return;
    if (this.train && this.d > tr.event - 6 && previousD <= tr.event - 6) {
      if (v > 0.9)
        this.contacts.push({
          id: tr,
          material: "barrier",
          normal: v,
          side: 0,
          x: this.x,
          d: tr.event - 6,
        });
      this.hitBarrier = true;
      if (v > 8 && !this.cooldown) this.damage((v - 8) * 2);
      if (this.outcome || this.recover) return;
      this.d = tr.event - 6;
      this.vd = -0.3;
      this.stuck = 0;
    }
    if (!tr.timed)
      for (const group of tr.swarms) {
        if (group.forest) {
          const before = group.wake;
          approachForest(
            group,
            (group.members[0].d - this.d) * tr.metric(group.at),
            this.vd,
            this.time,
            p.pace,
          );
          if (before === Infinity && group.wake !== Infinity) {
            this.warnings.push({ side: group.side, step: false });
            if (group.forest.paired)
              this.warnings.push({ side: -group.side, step: false });
          }
          if (group.forest.start !== Infinity)
            for (const o of group.members) {
              if (o.broken) continue;
              const elapsed = entranceTime(o.member!, this.time * p.pace);
              if (elapsed >= 0 && elapsed < dt)
                this.warnings.push({
                  side: o.member!.entrance!.side,
                  step: true,
                });
            }
          continue;
        }
        if (
          group.wake === Infinity &&
          abs(group.at - this.d) * tr.metric(group.at) < 43
        )
          group.wake = this.time * p.pace;
      }
    for (let o of tr.obstaclesAt(this.d)) {
      if (
        o.broken &&
        tr.practice &&
        o.contact &&
        this.time - o.contact.time > 4 &&
        abs(o.d - this.d) > 6
      ) {
        o.broken = false;
        o.contact = undefined;
      }
      if (o.broken) continue;
      if (
        o.member?.entrance &&
        entranceTime(o.member, this.time * p.pace) < 0.54
      )
        continue;
      if (
        o.kind === "naughty" &&
        o.member?.group.formation !== "mega" &&
        o.d - this.d < 13 &&
        o.d > this.d
      ) {
        const away = o.x >= this.x ? 1 : -1;
        o.dodge = clamp((o.dodge ?? 0) + away * dt * 1.7, -1.15, 1.15);
      }
      const blade =
        this.workingBlade && (!!o.kind || o.type === "wall") && this.blade;
      if (abs(this.d - o.d) * metric > o.r + (tracked ? 7 : 4)) continue;
      let dx = this.x - obstacleX(o, this.time * p.pace),
        dd = (this.d - o.d) * metric;
      // Project onto the axle line, extending it to the leading edge of a fitted blade.
      let alongAxle = tracked
        ? clamp(dx * sn + dd * cs, -1.62, 1.62)
        : clamp(dx * sn + dd * cs, blade ? -2.1 : -0.91, 0.91);
      dx -= alongAxle * sn;
      dd -= alongAxle * cs;
      let len = hypot(dx, dd) || 0.001;
      let radius = tracked ? 1.7 : blade ? blade.reach : 1.17;
      if (tracked && this.blade) {
        const ox = obstacleX(o, this.time * p.pace);
        for (let j = -6; j <= 6; j++) {
          const edge = bladePoint(this, j / 6);
          const ex = edge.x - ox,
            ed = (edge.d - o.d) * metric;
          const dist = hypot(ex, ed);
          if (dist - 0.34 < len - radius) {
            dx = ex;
            dd = ed;
            len = dist || 0.001;
            radius = 0.34;
          }
        }
      }
      if (len > o.r + radius || this.y > floor + (o.kind === "giant" ? 3 : 2))
        continue;
      this.collisions.add(o.type);
      if (o.type === "log" && o.swing) this.rollingLogHit = true;
      if (
        ["hay", "snowman", "crate", "fence", "wall", "barrel"].includes(o.type)
      ) {
        if (
          o.kind === "friend" &&
          o.contact &&
          this.time - o.contact.time < 1.6
        )
          continue;
        const side = clamp((dx * cs - dd * sn) / len, -1, 1);
        const speed = this.speed;
        const direct = clamp(
          -(dx * this.vx + dd * this.vd) / (len * max(1, speed)),
          0,
          1,
        );
        o.contact = {
          o,
          time: this.time,
          x: obstacleX(o, this.time * p.pace),
          speed,
          side,
          vx: this.vx,
          vd: this.vd,
          plough: !!blade,
          rocket: !!this.boost,
        };
        this.impacts.push(o.contact);
        this.contacts.push({
          id: o,
          material: o.kind ?? o.type,
          normal: speed * direct,
          side: -side,
          x: o.contact.x,
          d: o.d,
        });
        if (o.kind === "friend") continue;
        o.broken = true;

        this.smashes++;
        if (o.type === "hay") this.hay++;
        const snow = o.type === "snowman" || o.type === "wall";
        const tough = o.kind === "giant" ? 2 : 1;
        const resistance =
          o.type === "wall"
            ? 0.69
            : o.kind
              ? 0.36 * tough
              : o.type === "hay"
                ? 0.18
                : o.type === "barrel"
                  ? 0.34
                  : 0.27;
        const factor = blade ? blade.impact : 1;
        let loss = min(
          0.7,
          (resistance *
            factor *
            this.running.resistance *
            (0.38 + direct * 0.62) *
            min(1.12, (13 + speed * 0.17) / (car.power + car.tough * 8))) /
            spec.mass,
        );
        if (o.member) {
          const cap = blade ? blade.loss : 0.3;
          loss = this.resistance.limit(
            this.time,
            loss,
            this.boost ? 0.018 : cap,
          );
        }
        this.vd *= 1 - loss;
        this.vx = this.vx * (1 - loss) + side * speed * loss * 0.11;
        this.kick = side * min(0.1, loss * speed * 0.035);
        this.recoil = min(0.09, loss * speed * 0.018);
        if (o.kind) {
          this.rewardSnowman(tough);
        } else
          this.award(
            snow ? "Snehová vlna!|Snow wave!" : "Bum!|Smash!",
            snow ? 55 : 30,
          );
        continue;
      }
      dx /= len;
      dd /= len;
      const moving =
        o.swing * 1.65 * p.pace * cos(this.time * p.pace * 1.65 + o.d);
      let impact = max(0, -(this.vx - moving) * dx - this.vd * dd);
      if (impact > 0.9)
        this.contacts.push({
          id: o,
          material: o.type,
          normal: impact,
          side: clamp(dd * sn - dx * cs, -1, 1),
          x: obstacleX(o, this.time * p.pace),
          d: o.d,
        });
      this.x += dx * (o.r + (tracked ? radius + 0.01 : 1.18) - len);
      this.d += (dd * (o.r + (tracked ? radius + 0.01 : 1.18) - len)) / metric;
      const bounce = 1 + (o.type === "bank" ? 0.14 : 0.33) / spec.mass;
      this.vx += dx * impact * bounce;
      this.vd += dd * impact * bounce;
      if (this.cooldown <= 0 && impact > 3) {
        this.shake = min(0.23, impact * 0.021);
        this.kick = clamp((dx * cs - dd * sn) * impact * 0.025, -0.18, 0.18);
        this.recoil = clamp(-dd * impact * 0.017, -0.15, 0.15);
        if (impact > 6) this.dent = (dx > 0 ? -1 : 1) * min(1, impact / 12);
        this.damage(
          (impact - 3) *
            (o.type === "bank" ? 2.3 : o.type === "ball" ? 3.2 : 5.7),
        );
      }
    }
    if (this.recover || this.outcome) return;
    this.stuck = gas && !brake && v < 0.48 && !this.train ? this.stuck + dt : 0;
    if (this.stuck > 4) {
      this.fail("stuck");
      return;
    }
    if (this.outcome || this.recover) return;
    for (let p of tr.prizes)
      if (
        !p.taken &&
        abs(this.d - p.d) < 2.33 &&
        hypot(this.x - p.x, this.d - p.d) < 2.33
      ) {
        p.taken = true;
        const before =
          p.type === 4
            ? this.health
            : p.type === 5 && this.gear.includes(1)
              ? this.recharge
              : this.coins;
        if (p.type === 0) this.coins++;
        else if (p.type === 1) {
          this.gifts++;
          if (tr.id === 10 && abs(p.d - tr.event) <= 27) this.factoryGifts++;
        } else if (p.type === 2) this.stars++;
        else if (p.type === 3) this.bell = true;
        else if (p.type === 4) {
          this.dent = 0;
          this.health = min(100, this.health + 25);
          this.award("Oprava +25 %|Repair +25%");
        } else if (p.type === 5) {
          this.recharge = max(0, this.recharge - 5);
          if (!this.gear.includes(1)) this.coins += 3;
          else this.award("Palivo +5 s|Rocket fuel +5 s");
        } else {
          this.fragment = true;
          this.award("Úlomok hviezdy!|Star fragment!", 150);
        }
        this.collected.push({
          item: p,
          lane: tr,
          point: tr.point(p.x, p.d),
          award:
            p.type === 4
              ? this.health - before
              : p.type === 5 && this.gear.includes(1)
                ? before - this.recharge
                : p.type === 6
                  ? 150
                  : p.type === 0 || p.type === 5
                    ? this.coins - before
                    : 1,
        });
      }
    if (tr.practice && !tr.drive && this.d >= 226) this.outcome = "win";
    this.furthest = clamp(max(this.d, this.furthest), 0, tr.length);
    if (
      this.d >= tr.length &&
      previousD < tr.length &&
      abs(this.x) < tr.width(tr.length)
    ) {
      this.outcome = "win";
      if (!this.recoveries && !this.hits)
        this.award("Čistá jazda!|Clean run!", 150);
    }
  }
}
