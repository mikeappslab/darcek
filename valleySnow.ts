import { soilTyre } from "./runningGear.ts";
import * as T from "three";
import { snowMaterial } from "./snow";
import { axle, chassis } from "./content";
import type { Run } from "./rally";
import { surface } from "./trails";

// Each 96 m terrain square gets a mask on first contact. The shared edge
// texel belongs to both neighbours, even while one is outside draw range.
const res = 4,
  N = 96 * res,
  size = N + 1;
const blank = new T.DataTexture(new Uint8Array(4), 1, 1);
blank.needsUpdate = true;
class Sheet {
  marks = { value: blank };
  first = size;
  last = -1;
  uploaded = false;
  dot(x: number, z: number, ch: number, value: number) {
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
    if (bytes[i] < value) {
      bytes[i] = value;
      this.first = Math.min(z, this.first);
      this.last = Math.max(z, this.last);
    }
  }
}
export class ValleySnow {
  private sheets = new Map<number, Sheet>();
  spray = [0, 0];
  tyreSnow = [0, 0];
  roll = [0, 0];
  flow = 0;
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
        beam: this.beam,
        reach: this.reach,
        spindrift: this.spindrift,
      },
      true,
    );
  }
  private dot(x: number, z: number, ch: number, value: number) {
    const u = Math.round(x * res) + N / 2,
      v = Math.round(z * res) + N / 2;
    const i = Math.floor(u / N),
      j = Math.floor(v / N),
      a = u - i * N,
      b = v - j * N;
    this.page(i, j).dot(a, b, ch, value);
    if (!a) this.page(i - 1, j).dot(N, b, ch, value);
    if (!b) this.page(i, j - 1).dot(a, N, ch, value);
    if (!a && !b) this.page(i - 1, j - 1).dot(N, N, ch, value);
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
  stamp(r: Run) {
    this.spray.fill(0);
    this.tyreSnow.fill(0);
    this.flow = 0;
    this.roll.fill(0);
    if (r.air || r.recover || (r.speed < 0.05 && r.wheelspin < 0.1)) return;
    const c = Math.cos(r.yaw),
      s = Math.sin(r.yaw),
      k = chassis[r.vehicle].scale;
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const X =
          r.x + k * (side * axle.halfWidth * c + end * axle.halfLength * s);
        const Z =
          -r.d + k * (side * axle.halfWidth * s - end * axle.halfLength * c);
        const wheel = r.wheels[(side === 1 ? 2 : 0) + (end === -1 ? 1 : 0)];
        if (!wheel.contact) continue;
        const kind = surface(X, Z).kind;
        const depth =
          (kind === 5 ? 0.85 : kind === 1 ? 0.59 : 0) *
          (1 - this.read(X, Z, 3));
        soilTyre(wheel, kind, depth);
        if (end === -1) this.tyreSnow[side === 1 ? 1 : 0] = depth;
        for (let n = -1; n <= 1; n++) {
          this.dot(X + 0.18 * n * c, Z + 0.18 * n * s, 0, n === 0 ? 255 : 174);
          if (Math.sin(wheel.spin * 15 + n * side) > 0)
            this.dot(X + 0.18 * n * c, Z + 0.18 * n * s, 2, 225);
        }
      }
    if (r.tow) {
      const p = r.tow.current;
      for (const side of [-1, 1])
        this.dot(
          r.tow.x + side * Math.cos(p.yaw) * 1.12,
          -r.tow.d + side * Math.sin(p.yaw) * 1.12,
          0,
          220,
        );
    }
    if (!r.workingBlade || r.travelSpeed <= 0) return;
    const blade = r.blade!;
    const width = blade.span * k;
    for (let a = -width; a <= width + 0.24; a += 0.16) {
      const forward = 3.36 * k - blade.sweep * Math.abs(a);
      const x = r.x + forward * s + a * c,
        z = -r.d - forward * c + a * s;
      const kind = surface(x, z).kind;
      if (kind === 3 || kind === 6) continue;
      const snow =
        (kind === 5 ? 0.97 : kind === 1 ? 0.68 : kind === 2 ? 0.13 : 0.055) *
        (1 - this.read(x, z, 3));
      const side = a < 0 ? 0 : 1;
      this.spray[side] = this.roll[side] = Math.max(snow, this.spray[side]);
      this.flow = Math.max(this.flow, snow);
      for (const offset of [0, 0.16, 0.32, 0.48])
        this.dot(
          x - offset * s,
          z + offset * c,
          Math.abs(a) > width - 0.12 ? 1 : 3,
          255,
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
