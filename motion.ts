import type { Run } from "./rally.ts";

const continuous = [
  "bladeLift",
  "bladeAngle",
  "d",
  "x",
  "y",
  "vd",
  "vx",
  "yaw",
  "pitch",
  "roll",
  "bodyLean",
  "turn",
  "land",
  "transfer",
  "kick",
  "recoil",
  "load",
  "rpm",
  "shake",
  "time",
] as const;
type Sample = Pick<Run, (typeof continuous)[number]>;
export const stepSeconds = 1 / 60;

// The fixed-step Run supplies the current pose. Only the renderer sees the
// interpolated fields. Discrete state (equipment, collisions, prizes) stays live.
export class RenderPose {
  private previous = {} as Sample;
  private wheel = new Float64Array(8);
  private bogies?: Float32Array;
  private view: Run;
  private source: Run;
  private lane: Run["track"];
  constructor(run: Run) {
    this.source = run;
    this.lane = run.track;
    this.view = Object.create(run);
    if (run.bogies) {
      this.bogies = run.bogies.slice();
      this.view.bogies = run.bogies.slice();
    }
    this.view.wheels = run.wheels.map((w) => Object.create(w));
    this.capture();
  }
  capture() {
    const r = this.source;
    this.lane = r.track;
    if (r.bogies) this.bogies?.set(r.bogies);
    for (const key of continuous) this.previous[key] = r[key];
    for (let i = 0; i < 4; i++) {
      this.wheel[2 * i] = r.wheels[i].spin;
      this.wheel[2 * i + 1] = r.wheels[i].compression;
    }
  }
  sample(alpha: number) {
    const r = this.source,
      v = this.view,
      p = this.previous;
    if (
      r.track !== this.lane ||
      r.recover ||
      r.outcome ||
      alpha >= 1 ||
      Math.abs(r.d - p.d) > 3 ||
      Math.abs(r.time - p.time) > stepSeconds + 0.001
    )
      return r;
    for (const key of continuous) v[key] = p[key] + (r[key] - p[key]) * alpha;
    for (let i = 0; i < 4; i++) {
      const spin = this.wheel[2 * i],
        compression = this.wheel[2 * i + 1];
      v.wheels[i].spin = spin + (r.wheels[i].spin - spin) * alpha;
      v.wheels[i].compression =
        compression + (r.wheels[i].compression - compression) * alpha;
    }
    if (this.bogies && r.bogies && v.bogies)
      for (let i = 0; i < 6; i++)
        v.bogies[i] = this.bogies[i] + (r.bogies[i] - this.bogies[i]) * alpha;
    return v;
  }
}

// Reuse pose objects, including their wheel transforms and snow buffers.
// Transferring a pre-roll swaps storage so later writes never touch a replay.
export class Ring<T> {
  private data: T[] = [];
  private head = 0;
  length = 0;
  private capacity: number;
  private create: () => T;
  constructor(capacity: number, create: () => T) {
    this.capacity = capacity;
    this.create = create;
  }
  at(i: number) {
    return this.data[(this.head + i) % this.capacity];
  }
  clear() {
    this.head = this.length = 0;
  }
  drop() {
    if (!this.length) return;
    this.head = (this.head + 1) % this.capacity;
    this.length--;
  }
  private reserve() {
    if (this.length === this.capacity) this.drop();
    return (this.head + this.length++) % this.capacity;
  }
  next() {
    return (this.data[this.reserve()] ??= this.create());
  }
  take(other: Ring<T>) {
    this.clear();
    while (other.length) {
      const i = this.reserve();
      const spare = this.data[i];
      this.data[i] = other.at(0);
      other.data[other.head] = spare;
      other.drop();
    }
  }
}
