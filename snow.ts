import { soilTyre } from "./runningGear.ts";
import * as T from "three";
import { axle, chassis } from "./content.ts";
import type { Run } from "./rally.ts";
import {
  colour,
  normals,
  roadNoise,
  shared,
  snowDepth,
} from "./roadSurface.ts";
import type { Track } from "./rally.ts";

// Eight columns of 16 × 32 metre tiles. Channels store compaction, bank,
// tread and the fraction removed by the blade. Only dirty rows are uploaded.
export class SnowSystem {
  data!: Uint8Array;
  texture!: T.DataTexture;
  grid = { value: new T.Vector4() };
  private marks: { value: T.DataTexture } = { value: null! };
  private start: number;
  private length: number;
  private lastBlade?: { d: number; x: number; yaw: number };
  readonly spray = [0, 0];
  readonly roll = [0, 0];
  readonly tyreSnow = [0, 0];
  flow = 0;
  detail = { value: 1 };
  beam = { value: new T.Vector4() };
  spindrift = { value: new T.Vector3() };
  reach = { value: 0 };
  private last = new Map<number, [number, number]>();
  private fullUpload = true;
  private dirty = new Set<number>();
  // Sparse half-metre patches, indexed by longitudinal metre. Preserve an
  // unfaded copy for byte precision, so light snowfall can't round to zero.
  private clock = 0;
  private snowfall = new Map<
    number,
    Map<number, { t: number; row: number; fade: number; initial?: Uint8Array }>
  >();
  private previousD = NaN;
  private remember(base: number, k: number, d: number) {
    const res = this.grid.value.z;
    if (k < 0 || k >= 16 * res) return;
    const metre = Math.floor(Math.round(d * res) / res);
    let spans = this.snowfall.get(metre);
    if (!spans) this.snowfall.set(metre, (spans = new Map()));
    const start = (base + Math.floor(k / (res / 2)) * (res / 2)) * 4;
    const old = spans.get(start);
    if (old) {
      old.t = this.clock;
      old.initial = undefined;
      old.fade = 0;
    } else spans.set(start, { t: this.clock, row: base, fade: 0 });
  }
  age(lane: Track, d: number, ticks = 1) {
    this.clock += ticks;
    const instant =
      !Number.isFinite(this.previousD) ||
      Math.abs(d - this.previousD) > 3 ||
      ticks > 1;
    this.previousD = d;
    const n = this.grid.value.z * 2;
    for (let i = Math.floor(d) - 48; i <= d + 95; i++) {
      if (!instant && Math.abs(i - d) > 8 && (this.clock + i) % 30 !== 0)
        continue;
      const spans = this.snowfall.get(i);
      if (!spans) continue;
      const weather = lane.weather(i + 0.5);
      if (weather < 0.04) continue;
      const duration =
        weather < 0.35
          ? 360 - weather * 350
          : Math.max(32, 152 - 128 * weather);
      for (const [key, p] of spans) {
        const elapsed = (this.clock - p.t) / 60 - 5;
        if (elapsed <= 0) continue;
        const fade = Math.min(255, Math.floor((elapsed / duration) * 255));
        if (fade === p.fade) continue;
        p.initial ??= this.data.slice(key, key + n);
        p.fade = fade;
        for (let j = 0; j < n; j++)
          this.data[key + j] = Math.round((p.initial[j] * (255 - fade)) / 255);
        this.dirty.add(p.row);
        if (fade === 255) spans.delete(key);
      }
      if (!spans.size) this.snowfall.delete(i);
    }
  }
  constructor(lane?: Track) {
    this.start = lane?.fast ? Math.floor(lane.fork / 32) * 32 : 0;
    this.length = lane?.fast ? lane.merge - this.start : (lane?.length ?? 1536);
    this.reset(0);
  }
  reset(rank = this.detail.value) {
    const res = Math.min(
        this.length > 6000 ? 6 : this.length > 2500 ? 10 : 16,
        [8, 12, 16, 16][rank],
      ),
      columns = this.length > 2500 ? 24 : 8,
      width = 16 * columns * res,
      height = 32 * res * Math.ceil(this.length / (32 * columns));
    if (res !== this.grid.value.z) {
      this.texture?.dispose();
      const bytes = new Uint8Array(width * height * 4);
      this.data = bytes;
      this.marks.value = this.texture = new T.DataTexture(bytes, width, height);
      this.texture.minFilter = this.texture.magFilter = T.LinearFilter;
      this.grid.value.set(width, height, res, this.start);
    } else this.data.fill(0);
    this.detail.value = rank;
    this.texture.clearUpdateRanges();
    this.texture.onUpdate = () => {
      this.fullUpload = false;
    };
    this.fullUpload = true;
    this.texture.needsUpdate = true;
    this.clock = 0;
    this.previousD = NaN;
    this.snowfall.clear();
    this.last.clear();
    this.dirty.clear();
    this.lastBlade = undefined;
    this.flow = 0;
    this.roll.fill(0);
    this.spray.fill(0);
    this.tyreSnow.fill(0);
  }
  dispose() {
    this.texture.dispose();
  }
  material() {
    return snowMaterial({
      marks: this.marks,
      grid: this.grid,
      detail: this.detail,
      beam: this.beam,
      reach: this.reach,
      spindrift: this.spindrift,
    });
  }
  private row(v: number) {
    const { x: width, y: height, z: res } = this.grid.value;
    const columns = width / (16 * res);
    if (v < 0 || v >= height * columns) return -1;
    const tile = Math.floor(v / (32 * res));
    return (
      (Math.floor(tile / columns) * 32 * res + (v % (32 * res))) * width +
      (tile % columns) * 16 * res
    );
  }
  private index(x: number, d: number, write = false) {
    const res = this.grid.value.z;
    const base = this.row(Math.round((d - this.start) * res));
    const k = Math.round((x + 8) * res);
    if (base < 0 || k < 0 || k >= 16 * res) return -1;
    if (write) {
      this.dirty.add(base);
      this.remember(base, k, d);
    }
    return (base + k) * 4;
  }
  bankHeight(x: number, d: number) {
    const i = this.index(x, d);
    return i < 0 ? 0 : this.data[i + 1] / 255;
  }
  hasBank(x: number, d: number) {
    const i = this.index(x, d);
    return i >= 0 && this.data[i + 1] > 30;
  }
  remaining(lane: Track, x: number, d: number) {
    const i = this.index(x, d);
    const depth = snowDepth(lane, x, d, lane.surface(x, d));
    if (i < 0 || !depth) return depth;
    return (
      depth * (1 - this.data[i + 3] / 255) * (1 - (0.55 * this.data[i]) / 255) +
      this.data[i + 1] / 255
    );
  }
  private stamp(
    id: number,
    x: number,
    d: number,
    radius: number,
    tyre: number,
    strength: number,
    drift: number,
    snowy: boolean,
  ) {
    const res = this.grid.value.z;
    const last = this.last.get(id);
    x = (x + 8) * res;
    d = (d - this.start) * res;
    const dist = last ? Math.hypot(last[0] - x, last[1] - d) : 1;
    if (dist < 0.81) return;
    const n = dist > res * 3 ? 1 : Math.ceil(dist);
    for (let j = 0; j < n; j++) {
      const u = last ? x + ((last[0] - x) * j) / n : x,
        v = Math.round(last ? d + ((last[1] - d) * j) / n : d);
      const base = this.row(v);
      if (base < 0) continue;
      const rad = radius * res,
        lip = res * 0.18;
      for (let k = Math.floor(u - rad - lip); k <= u + rad + lip; k++) {
        if (k < 0 || k >= 16 * res) continue;
        const i = (base + k) * 4,
          offset = k - u,
          edge = Math.abs(offset) - rad;
        if (edge > 0) {
          if (this.detail.value > 0 && edge < lip) {
            const ridge =
              (49 + Math.max(0, drift * Math.sign(offset)) * 14) *
              (1 - edge / lip) *
              (1 - this.data[i + 3] / 255);
            this.data[i + 1] = Math.max(this.data[i + 1], Math.min(190, ridge));
          }
        } else {
          this.data[i] = Math.min(255, this.data[i] + strength);
          this.data[i + 1] *= 0.24;
          const across = offset / res,
            along = v / res;
          const tread =
            tyre === 1
              ? Math.abs(across) * 9
              : tyre === 2
                ? along * 2.9 + across * 2
                : tyre === 3
                  ? along * 5 + Math.round(across * 12) * 0.5
                  : tyre === 4
                    ? along * 1.72
                    : tyre === 5
                      ? (along - Math.abs(across)) * 2.45
                      : tyre === 6
                        ? along * 4.3
                        : (along + Math.abs(across)) * 3.1;
          if (this.detail.value > 0)
            this.data[i + 2] = tread % 1 < 0.32 ? 221 : 0;
        }
      }
      if (snowy) {
        const step = res / 2;
        for (
          let k = Math.floor((u - rad - lip) / step) * step;
          k <= u + rad + lip;
          k += step
        )
          this.remember(base, k, v / res + this.start);
      }
      this.dirty.add(base);
    }
    this.last.set(id, [x, d]);
  }
  private blade(r: Run, scale: number, metric: number) {
    const blade = r.blade,
      heavy = blade?.id === 3,
      last = this.lastBlade,
      res = this.grid.value.z;
    if (
      !blade ||
      !r.workingBlade ||
      r.vd < 0.15 ||
      (!r.wheels[0].contact && !r.wheels[2].contact)
    ) {
      this.lastBlade = undefined;
      return;
    }
    this.lastBlade = { x: r.x, d: r.d, yaw: r.yaw };
    if (!last) return;
    const travel = Math.hypot((r.d - last.d) * metric, r.x - last.x);
    if (travel < 0.0001 || travel > 3) return;
    const radius = blade.span * scale;
    const steps = Math.ceil(
      (travel + Math.abs(r.yaw - last.yaw) * 4) * res * 1.35,
    );
    const half = Math.ceil(radius * res * 1.35);
    // Sweep each wing of the V from the last contact to this one. Measure
    // displaced snow once per texel, including old banks under the new pass.
    for (let j = 1; j <= steps; j++) {
      const u = j / steps,
        x = last.x + (r.x - last.x) * u,
        d = last.d + (r.d - last.d) * u;
      const yaw = last.yaw + (r.yaw - last.yaw) * u,
        c = Math.cos(yaw),
        h = Math.sin(yaw);
      for (let k = -half; k <= half; k++) {
        const w = (k / half) * radius,
          z = 3.36 * scale - blade.sweep * Math.abs(w);
        const px = x + c * w + h * z,
          pd = d + (z * c - w * h) / metric;
        const i = this.index(px, pd);
        if (i < 0) continue;
        const a = this.data[i + 3],
          bank = this.data[i + 1];
        if (a === 255 && !bank) continue;
        const depth = snowDepth(r.track, px, pd, r.track.surface(px, pd));
        if (!depth) continue;
        const mass =
          depth * (1 - a / 255) * (1 - (0.55 * this.data[i]) / 255) +
          bank / 255;
        this.spray[k < 0 ? 0 : 1] += mass;
        this.data[i + 3] = 255;
        this.data[i + 1] = 0;
        this.index(px, pd, true);
      }
    }
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1;
      const load =
        this.spray[i] / (res * res * radius * Math.max(travel, 1 / res));
      this.spray[i] = Math.min(1.3, load);
      if (!load) continue;
      const bankWidth = heavy ? 0.64 : 0.48;
      for (let j = 0; j < steps; j++) {
        const f = j / steps;
        for (let k = 0; k < bankWidth * res; k++) {
          const w = (radius + Math.max(0.04, 1 / res) + k / res) * side,
            z = 3.36 * scale - blade.sweep * radius;
          const yaw = r.yaw + (last.yaw - r.yaw) * f;
          const px =
            r.x + (last.x - r.x) * f + Math.cos(yaw) * w + Math.sin(yaw) * z;
          const pd =
            r.d +
            (last.d - r.d) * f +
            (Math.cos(yaw) * z - Math.sin(yaw) * w) / metric;
          const at = this.index(px, pd, true);
          if (at < 0) continue;
          const ridge =
            Math.sin((Math.PI * (k + 0.5)) / (bankWidth * res)) ** 0.65;
          const lip =
            255 *
            ridge *
            Math.min(1, load * (heavy ? 1.4 : 1.12)) *
            (0.91 + 0.09 * Math.sin(pd * 7 + side));
          this.data[at + 1] = Math.max(this.data[at + 1], lip);
        }
      }
    }
  }
  trail(r: Run, lane: Track) {
    const tow = r.tow;
    if (!tow || tow.lane !== lane || tow.air || r.recover) {
      this.last.delete(8);
      this.last.delete(9);
      return;
    }
    const h = tow.current.yaw - lane.heading(tow.d);
    for (const side of [-1, 1]) {
      const x = tow.x + side * 1.12 * Math.cos(h),
        d = tow.d - (side * 1.12 * Math.sin(h)) / lane.metric(tow.d),
        id = side < 0 ? 8 : 9;
      const kind = lane.surface(x, d),
        depth = this.remaining(lane, x, d);
      if (kind === 3 || kind === 4 || depth > 0.01)
        this.stamp(
          id,
          x,
          d,
          0.208,
          2,
          tow.config.loaded ? 132 : 80,
          r.vx,
          depth > 0,
        );
      else this.last.delete(id);
    }
  }
  disconnect() {
    this.lastBlade = undefined;
    this.last.clear();
    this.flow = 0;
    this.spray.fill(0);
    this.roll.fill(0);
    this.tyreSnow.fill(0);
  }
  step(r: Run) {
    this.spray.fill(0);
    this.tyreSnow.fill(0);
    if (r.air || r.recover || r.track.gap(r.d)) {
      this.last.clear();
      this.lastBlade = undefined;
      this.flow = 0;
      this.roll.fill(0);
      this.trail(r, r.track);
      this.flush();
      return;
    }
    const scale = chassis[r.vehicle].scale,
      c = Math.cos(r.yaw) * scale,
      h = Math.sin(r.yaw) * scale,
      metric = r.track.metric(r.d);
    if (!r.workingBlade) this.roll.fill(0);
    this.blade(r, scale, metric);
    for (let i = 0; i < 2; i++)
      this.roll[i] += 0.24 * (this.spray[i] - this.roll[i]);
    this.flow = (this.roll[0] + this.roll[1]) * 0.5;
    for (let i = 0; i < 4; i++) {
      if (!r.wheels[i].contact) {
        this.last.delete(i);
        this.last.delete(i + 4);
        continue;
      }
      const side = i < 2 ? -1 : 1,
        choice = r.running.pair[i % 2],
        z = i % 2 ? -axle.halfLength : axle.halfLength;
      const width =
        [0.31, 0.27, 0.39, 0.33, 0.41, 0.47, 0.45][choice.tyre] *
        (r.mods.includes(1) ? 1.21 : 1);
      const twins = i % 2 && r.running.dual;
      for (let j = 0; j <= (twins ? 1 : 0); j++) {
        const id = i + j * 4,
          lateral = side * (axle.halfWidth + j * 0.73);
        const x = r.x + lateral * c + z * h,
          d = r.d + (z * c - lateral * h) / metric;
        const kind = r.track.surface(x, d);
        const depth = this.remaining(r.track, x, d);
        if (!j) soilTyre(r.wheels[i], kind, depth);
        if (i % 2)
          this.tyreSnow[i >> 1] = Math.max(this.tyreSnow[i >> 1], depth);
        if (kind !== 4 && kind !== 3 && !depth) {
          this.last.delete(id);
          continue;
        }
        this.stamp(
          id,
          x,
          d,
          width * scale,
          choice.tyre,
          Math.min(
            250,
            61 +
              Math.abs(r.land) * 250 +
              (kind === 5 ? 25 : 0) +
              (kind === 4 ? Math.min(68, Math.abs(r.slip) * 12) : 0),
          ),
          r.vx,
          depth > 0,
        );
      }
    }
    this.trail(r, r.track);
    this.flush();
  }
  flush() {
    if (this.dirty.size) {
      if (!this.fullUpload)
        for (const base of this.dirty)
          this.texture.addUpdateRange(base * 4, 16 * this.grid.value.z * 4);
      this.texture.needsUpdate = true;
      this.dirty.clear();
    }
  }
}

// Both road layouts use identical surface grain, relief, ice and headlight shaders.
export function snowMaterial(
  inputs: Pick<
    SnowSystem,
    "grid" | "detail" | "beam" | "reach" | "spindrift"
  > & { marks: { value: T.DataTexture } },
  world = false,
) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.79,
  });
  if (world) m.defines = { ...m.defines, VALLEY: 1 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.marks = inputs.marks;
    shader.uniforms.grid = inputs.grid;
    shader.uniforms.spindrift = inputs.spindrift;
    shader.uniforms.grainMap = { value: roadNoise() };
    shader.uniforms.detail = inputs.detail;
    shader.uniforms.beam = inputs.beam;
    shader.uniforms.reach = inputs.reach;
    shader.vertexShader =
      shared +
      "attribute vec3 station;attribute float snowCover;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 roadUV=station;terrainPos=position;cover=snowCover;
 #ifdef VALLEY
 terrainPos=(modelMatrix*vec4(position,1.)).xyz;
 #endif
 if(detail>0.){vec4 tr=imprint(roadUV.xy);transformed.y+=relief(tr,cover);}`,
      );
    shader.fragmentShader =
      shared +
      "uniform vec4 beam;uniform float reach;uniform sampler2D grainMap;uniform vec3 spindrift;\n" +
      shader.fragmentShader
        .replace("#include <color_fragment>", colour)
        .replace("#include <normal_fragment_maps>", normals)
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
 if(abs(kind-3.)<.5)roughnessFactor=.18;else if(mud>.5)roughnessFactor=mix(.68,.16,poolWater);
 roughnessFactor=mix(roughnessFactor,.88,powder)-tr.r*.095;
 roughnessFactor=max(.11,roughnessFactor-.19*tr.a*(1.-powder));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 // Wide dipped-beam spill. Preserve the underlying surface colour and ruts.
 if(reach>0.){
   vec2 delta=terrainPos.xz-beam.xy;
   float ahead=dot(delta,beam.zw);
   float across=abs(dot(delta,vec2(-beam.w,beam.z)));
   float width=1.84+max(0.,ahead)*.33;
   float pool=(1.-smoothstep(.12,1.,across/width))*smoothstep(2.35,6.8,ahead)*(1.-smoothstep(reach*.36,reach,ahead));
   outgoingLight+=pool*vec3(1.,.79,.49)*min(vec3(.29),sqrt(max(vec3(.0),diffuseColor.rgb))*.51);
 }
 if(spindrift.y>.03){
   vec2 slip=terrainPos.xz-spindrift.x*vec2(8.,2.8);
   vec2 uv=vec2(dot(slip,vec2(.945,.326))*.029,dot(slip,vec2(-.326,.945))*.089);
   vec4 veil=texture2D(grainMap,uv);
   outgoingLight=mix(outgoingLight,vec3(.69,.8,.93),nearFade*spindrift.y*(.135+.184*spindrift.z)*smoothstep(.41,.8,veil.b+.12*veil.g));
 }
 #include <opaque_fragment>`,
        );
  };
  return m;
}
