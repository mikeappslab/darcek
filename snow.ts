import { TankSnow } from "./tankSnow.ts";
import { Plough } from "./plough.ts";
import { soilTyre } from "./runningGear.ts";
import * as T from "three";
import { axle, chassis, tankId } from "./content.ts";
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
export class SnowSystem extends Plough {
  data!: Uint8Array;
  texture!: T.DataTexture;
  grid = { value: new T.Vector4() };
  private marks: { value: T.DataTexture } = { value: null! };
  private start: number;
  private length: number;
  detail = { value: 1 };
  beam = { value: new T.Vector4() };
  spindrift = { value: new T.Vector3() };
  reach = { value: 0 };
  private tyreLast = new Map<number, [number, number]>();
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
    super();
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
    this.disconnect();
    this.area = 0;
  }
  dispose() {
    this.texture.dispose();
  }
  material() {
    return snowMaterial({
      marks: this.marks,
      grid: this.grid,
      detail: this.detail,
      tankTreads: this.tankTreads,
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
    if (i < 0) return depth;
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
    const last = this.tyreLast.get(id);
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
          if (snowy && this.detail.value > 0 && edge < lip) {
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
    this.tyreLast.set(id, [x, d]);
  }
  protected cut(r: Run, x: number, d: number) {
    const i = this.index(x, d);
    if (i < 0) return 0;
    const a = this.data[i + 3],
      bank = this.data[i + 1];
    if (a === 255 && !bank) return 0;
    const kind = r.track.surface(x, d);
    if (kind === 4 || kind === 3 || kind === 6) return 0;
    const fresh = snowDepth(r.track, x, d, kind) * (1 - a / 255);
    if (!fresh && !bank) return 0;
    if (!a && fresh > 0.04 && kind !== 5)
      this.area += r.track.metric(d) / this.grid.value.z ** 2;
    const mass = fresh * (1 - (0.55 * this.data[i]) / 255) + bank / 255;
    this.index(x, d, true);
    this.data[i + 3] = 255;
    this.data[i] = this.data[i + 1] = this.data[i + 2] = 0;
    return mass;
  }
  protected pile(x: number, d: number, height: number) {
    const i = this.index(x, d, true);
    if (i >= 0)
      this.data[i + 1] = Math.min(
        255,
        Math.round(this.data[i + 1] + height * 255),
      );
  }
  trail(r: Run, lane: Track) {
    const tow = r.tow;
    if (!tow || tow.lane !== lane || tow.air || r.recover) {
      this.tyreLast.delete(8);
      this.tyreLast.delete(9);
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
      else this.tyreLast.delete(id);
    }
  }
  readonly tankTreads = { value: false };
  private belts = new TankSnow();
  disconnect() {
    this.belts.reset();
    super.disconnect();
    this.tyreLast.clear();
  }
  step(r: Run) {
    this.tankTreads.value = r.vehicle === tankId;
    this.spray.fill(0);
    this.tyreSnow.fill(0);
    if (r.air || r.recover || r.track.gap(r.d)) {
      this.disconnect();
      this.trail(r, r.track);
      this.flush();
      return;
    }
    const scale = chassis[r.vehicle].scale,
      c = Math.cos(r.yaw) * scale,
      h = Math.sin(r.yaw) * scale,
      metric = r.track.metric(r.d);
    this.sweep(r, this.grid.value.z);
    for (let i = 0; i < 4; i++) {
      if (!r.wheels[i].contact) {
        this.tyreLast.delete(i);
        this.tyreLast.delete(i + 4);
        continue;
      }
      const side = i < 2 ? -1 : 1,
        choice = r.running.pair[i % 2],
        z = (i % 2 ? -1 : 1) * (r.vehicle === tankId ? 1.64 : axle.halfLength);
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
          this.tyreLast.delete(id);
          continue;
        }
        if (r.vehicle === tankId) continue;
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
    if (r.vehicle === tankId) {
      this.belts.stamp(r, this.grid.value.z, (x, d, pressure, bar) => {
        const i = this.index(x, d);
        if (i < 0 || (this.data[i + 3] === 255 && !this.data[i + 1])) return;
        if (this.data[i] > pressure) return;
        if (!this.data[i + 1] && !this.data[i]) {
          const kind = r.track.surface(x, d);
          if (kind !== 3 && kind !== 4 && !snowDepth(r.track, x, d, kind))
            return;
        }
        if (
          this.data[i] === pressure &&
          this.data[i + 2] === bar &&
          !this.data[i + 1]
        )
          return;
        this.index(x, d, true);
        this.data[i] = pressure;
        this.data[i + 1] *= 0.24;
        this.data[i + 2] = bar;
      });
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
    "grid" | "detail" | "beam" | "reach" | "spindrift" | "tankTreads"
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
    shader.uniforms.tankTreads = inputs.tankTreads;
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
 vec4 tracks=imprint(roadUV.xy);
 float lift=relief(tracks,cover);
 #ifdef VALLEY
 lift*=1.-smoothstep(12.,17.8,length(terrainPos.xz-beam.xy));
 #endif
 transformed.y+=lift;`,
      );
    shader.fragmentShader =
      shared +
      "uniform float reach;uniform sampler2D grainMap;uniform vec3 spindrift;\n" +
      shader.fragmentShader
        .replace("#include <color_fragment>", colour)
        .replace("#include <normal_fragment_maps>", normals)
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
 if(abs(kind-3.)<.5)roughnessFactor=.18;else if(mud>.5)roughnessFactor=mix(.68,.16,poolWater);
 roughnessFactor=mix(roughnessFactor,.88,powder)-tr.r*.095;
 roughnessFactor=max(.11,roughnessFactor-(.28+.14*noiseTile.b)*tr.a*(1.-powder));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 // Soft, grazing sky reflection on the wet road beneath broken slush.
 float wet=tr.a*(1.-powder)*(1.-tr.g)*(1.-smoothstep(1.,2.,kind));
 float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 outgoingLight+=wet*grazing*grazing*(.5+noiseTile.b)*vec3(.047,.063,.078);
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
