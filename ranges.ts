import { dist, type Point } from "./trails.ts";

// North-facing lanes, away from delivery roads and the village targets.
export const ranges = [
  {
    x: 70,
    z: 360,
    name: "Južná strelnica|South range",
    distances: [25, 45, 60],
  },
  {
    x: -112,
    z: 218,
    name: "Lesná strelnica|Forest range",
    distances: [35, 60, 90],
  },
];
export const rangeRadius = 8;
export function inLane(x: number, z: number) {
  return ranges.some(
    (p) =>
      Math.abs(p.x - x) < 19 && z <= p.z + 12 && z >= p.z - p.distances[2] - 6,
  );
}
export function firingLine(p: Point) {
  return ranges.findIndex((site) => dist(site, p) <= rangeRadius);
}

export type RangeMode = "practice" | "accuracy" | "timed";
export type RangeBests = Record<string, number>;
export const shotsPerRound = 5,
  secondsPerRound = 30;

export class RangeRound {
  site: number;
  mode: RangeMode;
  hits = 0;
  shots = 0;
  left = secondsPerRound;
  pending = false;
  constructor(site: number, mode: RangeMode) {
    this.site = site;
    this.mode = mode;
  }
  fired() {
    this.shots++;
    this.pending = true;
  }
  hit(site: number) {
    if (!this.pending || site !== this.site) return;
    this.pending = false;
    this.hits++;
  }
  // Score only shells fired during this round. Allow the last accuracy
  // shot to land, and stop the timed event at the deadline.
  step(dt: number, inFlight: boolean) {
    if (!inFlight) this.pending = false;
    if (this.mode === "timed" && this.shots) {
      this.left = Math.max(0, this.left - dt);
      return this.left < 1e-8;
    }
    return this.mode === "accuracy" && this.shots >= shotsPerRound && !inFlight;
  }
  finish(records: RangeBests) {
    const key = this.site + "-" + this.mode;
    if (this.mode === "practice" || this.hits <= (records[key] ?? 0))
      return false;
    records[key] = this.hits;
    return true;
  }
}
