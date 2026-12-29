import { TankSnow } from "./tankSnow.ts";
import { soilTyre } from "./runningGear.ts";
import { Plough } from "./plough.ts";
import * as T from "three";
import { snowMaterial } from "./snow.ts";
import { axle, chassis, tankId } from "./content.ts";
import type { Run } from "./rally";
import { surface, drifts, type Trip } from "./trails.ts";

// A dusting in town, a deeper cover above the tree line. Both rendering
// and contact use this profile, including when a road crosses a tile.
export function valleyDepth(kind: number, x: number, z: number) {
  if (kind === 5) return 1;
  if (kind === 1) return 0.67;
  if (kind === 2) return 0.18;
  if (kind === 0)
    return (
      0.405 +
      0.091 * Math.sin(0.11 * z + 0.069 * x) +
      0.055 * Math.cos(0.17 * x - 0.24 * z)
    );
  return 0;
}

// Each 96 m terrain square gets a mask on first contact. The shared edge
// texel belongs to both neighbours, even while one is outside draw range.
const res = 6,
  N = 96 * res,
  size = N + 1;
const blank = new T.DataTexture(new Uint8Array(4), 1, 1);
blank.needsUpdate = true;
class Sheet {
  marks = { value: blank };
  first = size;
  last = -1;
  uploaded = false;
  dot(x: number, z: number, ch: number, value: number, replace = false) {
    if (this.marks.value === blank) {
      const map = (this.marks.value = new T.DataTexture(
        new Uint8Array(size * size * 4),
        size,
        size,
      ));
      map.onUpdate = () => {
        this.uploaded = true;
      };
      map.magFilter = map.minFilter = T.LinearFilter;
    }
    const bytes = this.marks.value.image.data!,
      i = 4 * (z * size + x) + ch;
    if (replace ? bytes[i] !== value : bytes[i] < value) {
      bytes[i] = value;
      this.first = Math.min(z, this.first);
      this.last = Math.max(z, this.last);
    }
  }
}
export class ValleySnow extends Plough {
  private sheets = new Map<number, Sheet>();
  private tracks = new Map<number, { x: number; z: number }>();
  private driftJob?: Trip;
  private activeDrifts: number[] = [];
  private credit = new Float32Array(drifts.length);
  readonly detail = { value: 0 };
  readonly beam = { value: new T.Vector4() };
  private reach = { value: 0 };
  private spindrift = { value: new T.Vector3() };
  private page(i: number, j: number) {
    const key = i * 100 + j;
    let page = this.sheets.get(key);
    if (!page) {
      page = new Sheet();
      this.sheets.set(key, page);
    }
    return page;
  }
  material(x: number, z: number) {
    return snowMaterial(
      {
        marks: this.page(x / 96, z / 96).marks,
        grid: { value: new T.Vector4(x - 48, z - 48, res / size, 0.5 / size) },
        detail: this.detail,
        tankTreads: this.tankTreads,
        beam: this.beam,
        reach: this.reach,
        spindrift: this.spindrift,
      },
      true,
    );
  }
  private dot(
    x: number,
    z: number,
    ch: number,
    value: number,
    replace = false,
  ) {
    const u = Math.round(x * res) + N / 2,
      v = Math.round(z * res) + N / 2;
    const i = Math.floor(u / N),
      j = Math.floor(v / N),
      a = u - i * N,
      b = v - j * N;
    this.page(i, j).dot(a, b, ch, value, replace);
    if (!a) this.page(i - 1, j).dot(N, b, ch, value, replace);
    if (!b) this.page(i, j - 1).dot(a, N, ch, value, replace);
    if (!a && !b) this.page(i - 1, j - 1).dot(N, N, ch, value, replace);
  }
  read(x: number, z: number, channel: number) {
    const u = Math.round(x * res) + N / 2,
      v = Math.round(z * res) + N / 2;
    const i = Math.floor(u / N),
      j = Math.floor(v / N);
    const bytes = this.sheets.get(i * 100 + j)?.marks.value.image.data;
    return (bytes?.[4 * ((v - j * N) * size + u - i * N) + channel] ?? 0) / 255;
  }
  bankHeight(x: number, d: number) {
    return this.read(x, -d, 1);
  }
  readonly tankTreads = { value: false };
  private belts = new TankSnow();
  disconnect() {
    this.belts.reset();
    super.disconnect();
    this.tracks.clear();
  }

  // Seed job drifts into the same deformable surface as the roadside banks.
  prepareDrifts(job?: Trip) {
    if (job?.id !== 5 || !job.leg) job = undefined;
    if (this.driftJob === job) return;
    this.driftJob = job;
    this.activeDrifts = [];
    this.credit.fill(0);
    if (!job) return;
    drifts.forEach(({ x, z }, i) => {
      if (job.cleared.includes(i)) return;
      this.activeDrifts.push(i);
      for (let j = -4 * res; j <= 4 * res; j++)
        for (let k = -4 * res; k <= 4 * res; k++) {
          const a = j / res,
            b = k / res;
          const t = 1 - (a * a + b * b) / 16;
          if (t > 0)
            this.dot(
              x + a,
              z + b,
              1,
              Math.round(255 * t * (0.9 + 0.08 * Math.sin(a + b * 2))),
            );
        }
    });
  }
  clearedDrift(i: number) {
    return this.credit[i] >= 3;
  }
  protected cut(r: Run, x: number, d: number) {
    const z = -d,
      a = this.read(x, z, 3),
      bank = this.read(x, z, 1);
    if (a === 1 && !bank) return 0;
    const kind = surface(x, z).kind;
    if (kind === 3 || kind === 6) return 0;
    const depth = valleyDepth(kind, x, z);
    if (!depth && !bank) return 0;
    if (!a && kind !== 5 && kind !== 4) this.area += 1 / (res * res);
    if (bank > 0.1)
      for (const i of this.activeDrifts) {
        const p = drifts[i];
        if ((x - p.x) ** 2 + (z - p.z) ** 2 < 12)
          this.credit[i] += 1 / (res * res);
      }
    const mass = depth * (1 - a) * (1 - 0.55 * this.read(x, z, 0)) + bank;
    this.dot(x, z, 3, 255);
    this.dot(x, z, 1, 0, true);
    this.dot(x, z, 0, 0, true);
    this.dot(x, z, 2, 0, true);
    return mass;
  }
  protected pile(x: number, d: number, height: number) {
    this.dot(
      x,
      -d,
      1,
      Math.min(255, Math.round((this.read(x, -d, 1) + height) * 255)),
    );
  }

  // Sweep a finite-width tyre along its contact segment, in any heading.
  private track(
    id: number,
    x: number,
    z: number,
    radius: number,
    spin: number,
  ) {
    const prev = this.tracks.get(id);
    const dx = prev ? x - prev.x : 0,
      dz = prev ? z - prev.z : 0;
    const length = Math.hypot(dx, dz);
    if (prev && length < 0.055) return;
    this.tracks.set(id, { x, z });
    const n = length > 3 ? 1 : Math.max(1, Math.ceil(length * res * 1.6));
    for (let i = 0; i < n; i++) {
      const u = x - (dx * i) / n,
        v = z - (dz * i) / n;
      for (let j = Math.ceil((u - radius) * res); j <= (u + radius) * res; j++)
        for (
          let l = Math.ceil((v - radius) * res);
          l <= (v + radius) * res;
          l++
        ) {
          const a = j / res,
            b = l / res;
          const weight = 1 - ((u - a) ** 2 + (v - b) ** 2) / radius ** 2;
          if (weight <= 0) continue;
          const pressure = Math.min(1, weight * 1.32);
          this.dot(a, b, 0, Math.round(218 * pressure));
          if (Math.sin(spin * 15 + 4 * weight) > 0)
            this.dot(a, b, 2, Math.round(157 * pressure));
          const bank = this.read(a, b, 1);
          if (bank)
            this.dot(
              a,
              b,
              1,
              Math.round(bank * 255 * (1 - 0.23 * pressure)),
              true,
            );
        }
    }
  }
  stamp(r: Run) {
    this.tankTreads.value = r.vehicle === tankId;
    this.tyreSnow.fill(0);
    this.sweep(r, res);
    if (r.air || r.recover) this.belts.reset();
    if (
      r.air ||
      r.recover ||
      (r.speed < 0.05 &&
        r.wheelspin < 0.1 &&
        !(r.vehicle === tankId && Math.abs(r.turn) > 0.01))
    )
      return;
    const c = Math.cos(r.yaw),
      s = Math.sin(r.yaw),
      k = chassis[r.vehicle].scale;
    for (let i = 0; i < 4; i++) {
      const wheel = r.wheels[i];
      if (!wheel.contact) {
        this.tracks.delete(i);
        continue;
      }
      const side = i < 2 ? -1 : 1,
        end = i % 2 ? -1 : 1;
      const x =
        r.x +
        k *
          (side * axle.halfWidth * c +
            end * (r.vehicle === tankId ? 1.64 : axle.halfLength) * s);
      const z =
        -r.d +
        k *
          (side * axle.halfWidth * s -
            end * (r.vehicle === tankId ? 1.64 : axle.halfLength) * c);
      const kind = surface(x, z).kind;
      const depth =
        valleyDepth(kind, x, z) *
          (1 - this.read(x, z, 3)) *
          (1 - 0.54 * this.read(x, z, 0)) +
        this.read(x, z, 1);
      soilTyre(wheel, kind, depth);
      if (i % 2) this.tyreSnow[i >> 1] = depth;
      if (r.vehicle === tankId) continue;
      this.track(i, x, z, k * (i % 2 ? 0.37 : 0.3), wheel.spin);
      if (i % 2 && r.running.dual)
        this.track(
          i + 4,
          x + 0.73 * k * c * side,
          z + 0.73 * k * s * side,
          0.36 * k,
          wheel.spin,
        );
    }
    if (r.vehicle === tankId) {
      this.belts.stamp(r, res, (x, d, pressure, bar) => {
        const z = -d,
          bank = this.read(x, z, 1);
        if (!bank && this.read(x, z, 3) === 1) return;
        if (this.read(x, z, 0) * 255 > pressure) return;
        this.dot(x, z, 0, pressure);
        this.dot(x, z, 2, bar, true);
        if (bank) this.dot(x, z, 1, Math.round(bank * 60), true);
      });
    }
    if (r.tow && !r.tow.air) {
      const p = r.tow.current;
      for (const side of [-1, 1])
        this.track(
          10 + side,
          r.tow.x + side * Math.cos(p.yaw) * 1.12,
          -r.tow.d + side * Math.sin(p.yaw) * 1.12,
          0.24,
          r.wheels[1].spin,
        );
    }
  }
  update(r: Run, rank: number, lights: boolean, time: number) {
    this.detail.value = rank;
    this.beam.value.set(r.x, -r.d, Math.sin(r.yaw), -Math.cos(r.yaw));
    this.reach.value = lights ? 32 : 0;
    this.spindrift.value.set(time, r.track.weather(r.d), 0.65);
    for (const sheet of this.sheets.values())
      if (sheet.last >= 0) {
        const texture = sheet.marks.value;
        if (sheet.uploaded) {
          for (let row = sheet.first; row <= sheet.last; row++)
            texture.addUpdateRange(row * size * 4, size * 4);
        }
        texture.needsUpdate = true;
        sheet.first = size;
        sheet.last = -1;
      }
  }
}
