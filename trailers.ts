import { lengths } from "./journey.ts";
import type { Run, Track } from "./rally.ts";
import { chassis } from "./content.ts";

export const trailers = [
  {
    id: "gifts",
    name: "Darčekový vozík|Gift trailer",
    icon: "🎁",
    price: 200,
    reward: 80,
    stage: 0,
    length: 3.98,
    deck: 3.22,
    mass: 0.13,
    job: "Darčeky pre dielňu|Presents for the workshop",
    origin: "Trh|Market",
    destination: "Dielňa|Workshop",
    cargo: "Tri darčeky|Three presents",
  },
  {
    id: "hay",
    name: "Valník na seno|Hay flatbed",
    icon: "🌾",
    price: 300,
    reward: 100,
    stage: 1,
    length: 4.65,
    deck: 4.24,
    mass: 0.2,
    job: "Seno pre soby|Feed the reindeer",
    origin: "Lúka|Meadow",
    destination: "Stodola|Barn",
    cargo: "Dva balíky sena|Two hay bales",
  },
  {
    id: "logs",
    name: "Lesný príves|Forestry trailer",
    icon: "🪵",
    price: 450,
    reward: 120,
    stage: 5,
    length: 4.9,
    deck: 4.48,
    mass: 0.32,
    job: "Drevo na pílu|Logs for the sawmill",
    origin: "Sklad dreva|Timber yard",
    destination: "Píla|Sawmill",
    cargo: "Tri kmene|Three logs",
  },
  {
    id: "grit",
    name: "Sklápač|Tipper",
    icon: "❄",
    price: 550,
    reward: 140,
    stage: 13,
    length: 4.24,
    deck: 3.52,
    mass: 0.28,
    job: "Posyp po víchrici|Grit after the storm",
    origin: "Sklad|Depot",
    destination: "Cestári|Road crew",
    cargo: "Posyp|Grit",
  },
].map((spec) => ({
  ...spec,
  map: spec.stage,
  from: 0,
  to: lengths[spec.stage],
}));
export const paints = [
  0xcb2536, 0x1265b8, 0x07826a, 0xff9f16, 0x8e44c9, 0xf5f2e3,
];
export type Trim = {
  paint: number;
  rim: number;
  festive: boolean;
  lights: boolean;
};
export const defaultTrim = (i: number): Trim => ({
  paint: [0, 2, 1, 3][i],
  rim: 0,
  festive: i === 0,
  lights: true,
});
export type Tow = { index: number; loaded: boolean; style: Trim };
export type Locker = {
  owned: number[];
  claimed: number[];
  selected: number;
  loaded: boolean;
  styles: Trim[];
};
export function locker(raw?: Partial<Locker>): Locker {
  const ids = (items?: number[]) =>
    trailers.flatMap((_, i) =>
      Array.isArray(items) && items.includes(i) ? [i] : [],
    );
  const owned = ids(raw?.owned),
    selected = raw?.selected ?? -1;
  return {
    owned,
    claimed: ids(raw?.claimed),
    selected: owned.includes(selected) ? selected : -1,
    loaded: raw?.loaded !== false,
    styles: trailers.map((_, i) => {
      const s = raw?.styles?.[i],
        d = defaultTrim(i);
      if (!s) return d;
      return {
        paint: Number.isInteger(s.paint) && paints[s.paint] ? s.paint : d.paint,
        rim: [0, 1, 2].includes(s.rim) ? s.rim : 0,
        lights: s.lights !== false,
        festive: s.festive === true,
      };
    }),
  };
}
export function equipment(l: Locker, job = -1): Tow | undefined {
  const index = job >= 0 ? job : l.selected;
  if (!trailers[index] || (job < 0 && !l.owned.includes(index))) return;
  return {
    index,
    loaded: job < 0 && l.loaded,
    style: {
      ...(l.owned.includes(index) ? l.styles[index] : defaultTrim(index)),
    },
  };
}
export function claimDelivery(l: Locker, i: number) {
  if (!trailers[i] || l.claimed.includes(i)) return 0;
  l.claimed.push(i);
  return trailers[i].reward;
}

// Absolute poses keep the hitch aligned when two axles occupy different routes.
export const towPose = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  spin: 0,
  sag: 0,
  l: 0,
  r: 0,
});
export type TowPose = ReturnType<typeof towPose>;
const fields = Object.keys(towPose()) as (keyof TowPose)[];
export function blendTow(out: TowPose, a: TowPose, b: TowPose, t: number) {
  for (const key of fields) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}
const { sin, cos, hypot, atan2, abs, min, max } = Math;
const limit = (v: number, n: number) => min(n, max(-n, v));
const wrap = (a: number) => atan2(sin(a), cos(a));
export class Hitch {
  config: Tow;
  current = towPose();
  prev = towPose();
  lane: Track;
  d = 0;
  x = 0;
  air = false;
  articulation = 0;
  private vy = 0;
  private axleHeight = 0;
  private lastX = 0;
  private lastZ = 0;
  constructor(run: Run, opt: Tow) {
    this.config = { ...opt };
    this.lane = run.track;
    this.update(run, 1 / 60, true);
  }
  update(run: Run, dt: number, reset = false, initialYaw?: number) {
    const p = this.current,
      track = run.track,
      k = chassis[run.vehicle].scale;
    const L = trailers[this.config.index].length;
    const base = track.point(run.x, run.d),
      yaw = base.a + run.yaw;
    const joint = run.vehicle === 5 ? run.turn * 0.26 : 0;
    const x = sin(joint) * 2.31,
      z = cos(joint) * 2.31;
    const a = x * cos(run.roll) - 0.76 * sin(run.roll),
      b = x * sin(run.roll) + 0.76 * cos(run.roll);
    const longitudinal = b * sin(run.pitch) + z * cos(run.pitch);
    Object.assign(this.prev, p);
    p.x = base.x + k * (a * cos(yaw) - longitudinal * sin(yaw));
    p.z = base.z + k * (a * sin(yaw) + longitudinal * cos(yaw));
    p.y = run.y - run.land + k * (b * cos(run.pitch) - z * sin(run.pitch));
    const dx = p.x - this.prev.x,
      dz = p.z - this.prev.z,
      rear = yaw - joint;
    if (reset || hypot(dx, dz) > 3) {
      p.yaw = initialYaw ?? rear;
      reset = true;
      this.vy = 0;
      this.air = false;
      this.lane = track;
    } else {
      // Resolve lateral hitch travel into yaw. Backing up progressively
      // straightens the drawbar, with a tighter stop for twin wheels.
      const turn = atan2(
        dx * cos(p.yaw) + dz * sin(p.yaw),
        L + dx * sin(p.yaw) - dz * cos(p.yaw),
      );
      p.yaw += turn;
      const delta = wrap(rear - p.yaw);
      if (run.travelSpeed < -0.05)
        p.yaw += delta * min(0.32, -run.travelSpeed * dt * (0.31 + abs(delta)));
      p.yaw += delta - limit(delta, run.running.dual ? 0.66 : 0.86);
    }
    this.articulation = wrap(rear - p.yaw);
    const flat = L * cos(p.pitch);
    const ax = p.x - flat * sin(p.yaw),
      az = p.z + flat * cos(p.yaw);
    if (!reset)
      p.spin -=
        ((ax - this.lastX) * sin(p.yaw) - (az - this.lastZ) * cos(p.yaw)) /
        0.64;
    this.lastX = ax;
    this.lastZ = az;
    // Keep the axle on the branch it actually occupies through the merge.
    let lane = this.lane;
    if (
      reset ||
      (lane !== track &&
        (run.d < track.bridge || !lane.fast || run.d > track.merge + 10))
    )
      lane = track;
    const seed = run.d - (longitudinal * k + flat) / lane.metric(run.d);
    let sample = lane.project({ x: ax, z: az }, seed, false);
    if (lane.fast && (sample.d < lane.fork || sample.d > lane.merge)) {
      lane = track.main;
      sample = lane.project({ x: ax, z: az }, seed, false);
    }
    this.lane = lane;
    this.d = sample.d;
    this.x = sample.x;
    const across = cos(p.yaw - sample.a) * 1.12,
      offset = (sin(p.yaw - sample.a) * 1.12) / lane.metric(sample.d);
    const h1 = lane.ground(this.x - across, this.d + offset),
      h2 = lane.ground(this.x + across, this.d - offset),
      floor = (h1 + h2) * 0.5;
    const gap = lane.gap(this.d);
    if (!gap && (!this.air || this.axleHeight <= floor + 0.03 || reset)) {
      this.vy = reset ? 0 : limit((floor - this.axleHeight) / dt, 14);
      this.axleHeight = floor;
      this.air = false;
    } else {
      this.air = true;
      this.vy -= dt * 17;
      this.axleHeight = max(p.y - 2.25, this.axleHeight + this.vy * dt);
    }
    const target = limit(
      Math.asin(limit((p.y - this.axleHeight - 0.76) / L, 0.85)),
      0.72,
    );
    const ease = reset ? 1 : 1 - Math.exp(-dt * 22);
    p.pitch += (target - p.pitch) * ease;
    p.roll +=
      ((this.air ? run.roll : limit(atan2(h2 - h1, 2.24), 0.32)) - p.roll) *
      ease;
    p.sag +=
      ((this.config.loaded ? trailers[this.config.index].mass * 0.42 : 0) +
        run.land * 0.22 -
        p.sag) *
      ease;
    const bump = this.axleHeight - (p.y - L * sin(p.pitch) - 0.76);
    p.l = limit(bump + (this.air ? 0 : h1 - floor + 1.12 * sin(p.roll)), 0.32);
    p.r = limit(bump + (this.air ? 0 : h2 - floor - 1.12 * sin(p.roll)), 0.32);
    if (reset) Object.assign(this.prev, p);
  }
}

export class Delivery {
  index: number;
  loaded = false;
  phase = 0;
  elapsed = 0;
  constructor(index: number) {
    this.index = index;
  }
  get spec() {
    return trailers[this.index];
  }
  get stop() {
    return this.loaded ? this.spec.to : this.spec.from + 12;
  }
  get mass() {
    return this.loaded ? this.spec.mass : 0;
  }
  get progress() {
    return min(1, this.elapsed / 3.6);
  }
  canPark(r: Run) {
    const axle = r.tow;
    return (
      !!axle &&
      !r.outcome &&
      !r.recover &&
      !r.air &&
      !axle.air &&
      abs(r.d - this.stop) < 5 &&
      abs(r.x) < r.track.width(r.d) - 0.48 &&
      abs(axle.x) < r.track.width(axle.d) - 0.96 &&
      axle.d > this.stop - 13 &&
      axle.d < this.stop + 2 &&
      r.speed < 0.85
    );
  }
  action(r: Run) {
    if (this.phase) {
      this.elapsed = 3.6;
      return;
    }
    if (!this.canPark(r)) return;
    this.phase = this.loaded ? 2 : 1;
    this.elapsed = 0;
    r.vx = r.vd = r.vy = 0;
    Object.assign(r.tow!.prev, r.tow!.current);
  }
  advance(r: Run, dt: number) {
    this.elapsed += dt;
    if (this.progress >= 1) {
      if (this.phase === 2) {
        r.tow!.config.loaded = false;
        r.outcome = "win";
      } else {
        this.loaded = true;
        r.tow!.config.loaded = true;
        r.checkpoint = this.spec.from + 12;
      }
      this.phase = 0;
      this.elapsed = 0;
    }
  }
}
// Delivery sessions get a fresh road instance, independent of the race cache.
export function prepareJob(track: Track) {
  for (const lane of [track, track.shortcut!]) {
    // The delivery road continues at grade across race jumps.
    lane.ramps = [];
    lane.swarms = [];
    lane.hazards = lane.hazards.filter(
      (h) => h.type === "pine" && Math.abs(h.x) > lane.width(h.d) + 1,
    );
    lane.prizes = [];
    lane.indexHazards();
  }
}
