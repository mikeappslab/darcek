import { fleet, stages } from "./content.ts";
export const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));
const { sin, cos, abs, min, max, hypot, PI } = Math;
export type Obstacle = {
  x: number;
  d: number;
  r: number;
  type: "rock" | "log" | "ball" | "bank" | "pine" | "house";
  swing: number;
};
export type Prize = { x: number; d: number; type: number; taken: boolean };
export type Controls = { turn: number; gas: number; brake: boolean };
export function spline(path: number[], u: number) {
  const i = clamp(Math.floor(u), 0, path.length - 2),
    t = clamp(u - i, 0, 1);
  const a = path[i],
    b = path[i + 1],
    m = (b - (path[i - 1] ?? a)) / 2,
    n = ((path[i + 2] ?? b) - a) / 2;
  return (
    a + t * (m + t * (3 * (b - a) - 2 * m - n + t * (2 * (a - b) + m + n)))
  );
}
export class Track {
  spec;
  length;
  bridge;
  jump;
  hazards: Obstacle[] = [];
  prizes: Prize[] = [];
  id: number;
  constructor(id: number) {
    this.id = id;
    const s = (this.spec = stages[id]);
    this.length = (s.path.length - 1) * s.span;
    this.bridge = s.bridge * s.span;
    this.jump = s.jump * s.span;
    for (let i = 1; i < s.path.length - 1; i++) {
      let d = i * s.span;
      if (i !== s.bridge && i !== s.jump && (id > 0 || i % 2 === 0)) {
        const type: Obstacle["type"] =
          id >= 2 && i % 4 === 3
            ? "ball"
            : (["bank", "log", "rock"] as const)[(i + id) % 3];
        this.hazards.push({
          x: this.center(d) + (i % 2 ? 1 : -1) * this.width(d) * 0.69,
          d,
          r: type === "log" ? 2.35 : 1.52,
          type,
          swing: type === "ball" ? this.width(d) * 0.6 : 0,
        });
      }
      let kind = i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 0;
      for (let n = 0; n < 3; n++) {
        let at = d - 36 + n * 9,
          offset = (i % 2 ? 1 : -1) * (kind === 2 ? 0.86 : 0.33);
        if (i === s.bridge || i === s.jump) offset = 0;
        this.prizes.push({
          x: this.center(at) + this.width(at) * offset,
          d: at,
          type: n === 1 ? kind : 0,
          taken: false,
        });
      }
    }
  }
  center(d: number) {
    return spline(this.spec.path, d / this.spec.span);
  }
  slope(d: number) {
    return (this.center(d + 1) - this.center(d - 1)) * 0.5;
  }
  width(d: number) {
    return (
      (this.spec.width + 0.82 * sin(d * 0.04)) * Math.hypot(1, this.slope(d))
    );
  }
  deck(d: number) {
    return abs(d - this.bridge) <= 23;
  }
  limit(d: number) {
    return this.deck(d)
      ? this.width(d) * (this.id >= 3 && abs(d - this.bridge) < 8 ? 0.62 : 0.81)
      : this.id === 4
        ? 15
        : 32;
  }
  height(d: number) {
    let r = d - this.jump;
    return (
      spline(this.spec.hills, d / this.spec.span) +
      (abs(r) < 10 ? (1 + cos((PI * r) / 10)) * (0.81 + this.id * 0.068) : 0)
    );
  }
  ground(x: number, d: number) {
    let excess = max(0, abs(x - this.center(d)) - this.width(d));
    return (
      this.height(d) +
      (this.deck(d) || this.id === 4
        ? 0
        : min(excess * 0.18, 1) *
            (0.36 + 0.34 * sin(x * 0.53) + 0.27 * cos(d * 0.61)) +
          max(0, excess - 10) * 0.13)
    );
  }
  road(d: number) {
    if (this.deck(d)) return 6;
    if (this.id === 4) return 3;
    const section = Math.floor((d + 12) / this.spec.span);
    if (section < 1) return this.spec.base;
    if (section % 5 === 2 && this.id >= 1) return 4;
    if (section % 4 === 3 && this.id >= 2) return 3;
    if (section % 4 === 0) return this.id === 4 ? 3 : 1;
    if (this.id === 7 && section % 3 === 0) return 2;
    return this.spec.base;
  }
  surface(x: number, d: number) {
    return abs(x - this.center(d)) > this.width(d) && !this.deck(d)
      ? this.id === 4
        ? 3
        : 5
      : this.road(d);
  }
}
export function obstacleX(o: Obstacle, time: number) {
  return o.swing ? o.x + o.swing * (sin(time * 1.65 + o.d) - 1) : o.x;
}
export class Run {
  x = 0;
  d = 0;
  y = 0;
  vy = 0;
  vx = 0;
  vd = 0;
  yaw = 0;
  turn = 0;
  roll = 0;
  pitch = 0;
  slip = 0;
  time = 0;
  furthest = 0;
  health = 100;
  stuck = 0;
  cooldown = 0;
  hits = 0;
  air = false;
  land = 0;
  coins = 0;
  gifts = 0;
  stars = 0;
  outcome = "";
  tipped = 0;
  spec;
  road = 0;
  track: Track;
  vehicle: number;
  mods: number[];
  constructor(track: Track, vehicle: number, mods: number[]) {
    this.track = track;
    this.vehicle = vehicle;
    this.mods = mods;
    this.spec = fleet[vehicle];
    this.y = track.height(0);
    this.road = track.road(0);
    for (let p of track.prizes) p.taken = false;
  }
  get speed() {
    return hypot(this.vx, this.vd);
  }
  get score() {
    return Math.round(
      this.furthest +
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
  get rating() {
    return this.outcome === "win"
      ? 1 +
          Number(this.health >= 60 || this.gifts >= 2) +
          Number(
            this.score >= this.track.length * 2.35 + 1300 && this.health > 40,
          )
      : 0;
  }
  get reward() {
    return this.outcome === "win"
      ? 60 +
          this.coins * 3 +
          this.gifts * 15 +
          this.stars * 20 +
          this.rating * 16
      : 0;
  }
  damage(amount: number) {
    this.health = max(
      0,
      this.health -
        amount / (this.spec.tough * (this.mods.includes(6) ? 1.65 : 1)),
    );
    this.cooldown = 0.74;
    this.hits++;
    if (!this.health) this.outcome = "crash";
  }
  step({ turn, gas, brake }: Controls, dt = 1 / 60) {
    if (this.outcome) return;
    if (this.time || gas) this.time += dt;
    const previousD = this.d;
    const car = this.spec,
      tr = this.track,
      has = (i: number) => this.mods.includes(i),
      v = this.speed;
    this.cooldown = max(0, this.cooldown - dt);
    this.land *= 0.88;
    const r = (this.road = tr.surface(this.x, this.d)),
      rough = r === 4 || r === 5;
    const grip = min(
      1.6,
      [1, 0.72, 0.84, 0.32, 0.56, 0.47, 0.86][r] *
        car.grip *
        (has(1) ? 1.26 : 1) *
        (has(0) && [1, 3, 5].includes(r) ? 1.65 : 1) *
        (rough && has(5) ? 1.45 : 1),
    );
    const grade = (tr.height(this.d + 1) - tr.height(this.d - 1)) * 0.5;
    let forward = this.vx * sin(this.yaw) + this.vd * cos(this.yaw);
    this.turn += (turn - this.turn) * min(1, dt * (turn ? 8 : 13));
    const steering =
      this.turn *
      min(1, v / 2.5) *
      (forward < 0 ? -1 : 1) *
      (0.72 + 0.28 * min(1.4, grip)) *
      (this.vehicle === 0 ? 1.13 : 1) *
      (this.air ? 0.12 : 1);
    this.yaw += steering * dt * (1.97 - min(1.05, v * 0.046));
    let side = this.vx * cos(this.yaw) - this.vd * sin(this.yaw);
    forward = this.vx * sin(this.yaw) + this.vd * cos(this.yaw);
    if (!this.air) {
      const stop = brake || gas * forward < -0.4;
      const power =
        car.power * (has(2) ? 1.35 : 1) * (rough && !has(5) ? 0.65 : 1);
      const cap =
        car.speed *
        (gas < 0 ? 0.45 : 1) *
        (rough ? (has(5) ? 0.83 : r === 5 ? 0.42 : 0.58) : 1);
      if (stop || !gas) {
        forward =
          Math.sign(forward) *
          max(
            0,
            abs(forward) -
              dt *
                (stop
                  ? car.brake * (has(3) ? 1.5 : 1) * (0.45 + 0.55 * grip)
                  : 2.9),
          );
      } else {
        forward += dt * (gas * power - grade * cos(this.yaw) * 12);
        if (abs(forward) > cap)
          forward =
            Math.sign(forward) * max(cap, abs(forward) - dt * (power + 10));
      }
      side *= Math.exp(-dt * grip * (brake ? 3.5 : 8.9));
      this.vx = sin(this.yaw) * forward + cos(this.yaw) * side;
      this.vd = cos(this.yaw) * forward - sin(this.yaw) * side;
    }
    this.slip = abs(side) + (gas && grip < 0.68 ? 1.5 : 0);
    this.x += this.vx * dt;
    this.d += this.vd * dt;
    const floor = tr.ground(this.x, this.d),
      prior = this.y;
    this.vy -= 22 * dt;
    this.y += this.vy * dt;
    if (this.y <= floor + 0.012) {
      if (this.air) {
        this.land = min(0.55, abs(this.vy) * 0.034);
        if (this.vy < -12) this.damage((-this.vy - 12) * (has(4) ? 1 : 3));
      }
      this.vy = clamp((floor - prior) / dt, -10, 11);
      this.y = floor;
      this.air = false;
    } else this.air = true;
    let balance = car.stability * (has(4) ? 1.47 : 1);
    let tilt = (steering * v * (rough ? 1.42 : 1)) / balance;
    this.roll += dt * 6 * (tilt * 0.012 - this.roll);
    this.pitch +=
      dt *
      7 *
      (Math.atan(grade * cos(this.yaw)) * (this.air ? 0.42 : 1) - this.pitch);
    this.tipped = abs(tilt) > 22 ? this.tipped + dt : 0;
    if (this.tipped > 0.34) this.outcome = "flip";
    let edge = abs(this.x - tr.center(this.d));
    if (this.d < -19 || this.d > tr.length + 18 || edge > tr.limit(this.d))
      this.outcome = "fall";
    if (this.outcome) return;
    for (let o of tr.hazards) {
      if (abs(this.d - o.d) > o.r + 2) continue;
      let dx = this.x - obstacleX(o, this.time),
        dd = this.d - o.d,
        len = hypot(dx, dd) || 0.001;
      if (len > o.r + 1.23 || this.y > floor + 2) continue;
      dx /= len;
      dd /= len;
      let impact = max(0, -this.vx * dx - this.vd * dd);
      this.x += dx * (o.r + 1.24 - len);
      this.d += dd * (o.r + 1.24 - len);
      this.vx += dx * impact * 1.33;
      this.vd += dd * impact * 1.33;
      if (this.cooldown <= 0 && impact > 3)
        this.damage(
          (impact - 3) *
            (o.type === "bank" ? 2.3 : o.type === "ball" ? 3.2 : 5.7),
        );
    }
    this.stuck = gas && !brake && v < 0.48 ? this.stuck + dt : 0;
    if (this.stuck > 4) this.outcome = "stuck";
    if (this.outcome) return;
    for (let p of tr.prizes)
      if (!p.taken && hypot(this.x - p.x, this.d - p.d) < 2.33) {
        p.taken = true;
        if (p.type === 0) this.coins++;
        else if (p.type === 1) this.gifts++;
        else this.stars++;
      }
    this.furthest = clamp(max(this.d, this.furthest), 0, tr.length);
    if (
      this.d >= tr.length &&
      previousD < tr.length &&
      edge < tr.width(tr.length)
    )
      this.outcome = "win";
  }
}
