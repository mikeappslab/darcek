import * as T from "three";
import { axle, chassis } from "./content.ts";
import type { Run, Track } from "./rally.ts";
import type { SnowSystem } from "./snow.ts";

type SpraySource = Pick<
  SnowSystem,
  "detail" | "spray" | "tyreSnow" | "flow" | "roll" | "bankHeight"
>;
const { abs, min, max, sin, cos } = Math;
const maxParticles = 640,
  moundLimit = 540;
const clod = new T.IcosahedronGeometry(1, 1),
  chunkMat = new T.MeshStandardMaterial({ roughness: 0.83 });
const pointMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `
    attribute float radius;
    attribute float opacity;
    varying float alpha;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(radius*projectionMatrix[1][1]*660./max(1.,-view.z),1.,106.);
      alpha=opacity*smoothstep(1.6,4.,-view.z);
    }`,
  fragmentShader: `
    varying float alpha;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float t=max(0.,1.-dot(p,p));
      gl_FragColor=vec4(.8,.9,1.,alpha*t*t);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
type Drop = {
  lane: Track | null;
  x: number;
  d: number;
  y: number;
  vx: number;
  vy: number;
  vd: number;
  life: number;
  duration: number;
  size: number;
  mist: boolean;
  color: number;
};
const empty = (): Drop => ({
  lane: null,
  x: 0,
  d: 0,
  y: 0,
  vx: 0,
  vy: 0,
  vd: 0,
  life: 0,
  duration: 1,
  size: 0,
  mist: false,
  color: 0,
});
export class RoadSpray {
  private drops = Array.from({ length: maxParticles }, empty);
  private mounds = Array.from({ length: moundLimit }, empty);
  private cursor = 0;
  private bank = 0;
  private seed = 43;
  private carry = [0, 0, 0, 0];
  private last = [-100, -100];
  private chunks = new T.InstancedMesh(
    clod,
    chunkMat,
    maxParticles + moundLimit + 36,
  );
  private geo = new T.BufferGeometry();
  private mist = new T.Points(this.geo, pointMat);
  private pos = new T.BufferAttribute(new Float32Array(maxParticles * 3), 3);
  private radius = new T.BufferAttribute(new Float32Array(maxParticles), 1);
  private opacity = new T.BufferAttribute(new Float32Array(maxParticles), 1);
  private obj = new T.Object3D();
  private tint = new T.Color();
  constructor(root: T.Group) {
    this.geo
      .setAttribute("position", this.pos)
      .setAttribute("radius", this.radius)
      .setAttribute("opacity", this.opacity);
    this.chunks.frustumCulled = this.mist.frustumCulled = false;
    this.chunks.count = 0;
    this.geo.setDrawRange(0, 0);
    this.chunks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(this.chunks, this.mist);
  }
  reset() {
    this.cursor = this.bank = 0;
    this.seed = 43;
    this.carry.fill(0);
    this.last.fill(-100);
    for (const p of this.drops) p.life = 0;
    for (const p of this.mounds) p.life = 0;
  }
  dispose() {
    this.geo.dispose();
  }
  private random() {
    return (
      (this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0) /
      4294967296
    );
  }
  step(r: Run, mask: SpraySource, reduced: boolean) {
    const tr = r.track,
      speed = min(35, abs(r.travelSpeed)),
      scale = chassis[r.vehicle].scale;
    const wind = tr.weather(r.d) * 4,
      dt = 1 / 60;
    const budget = reduced
      ? 48
      : [126, 310, 480, maxParticles][mask.detail.value];
    for (const p of this.drops) {
      if (p.life <= 0 || !p.lane) continue;
      p.life -= dt;
      p.vx += (wind - p.vx) * dt * (p.mist ? 3 : 0.82);
      p.vd *= p.mist ? 0.944 : 0.983;
      p.vy -= dt * (p.mist ? 2 : 12);
      p.x += p.vx * dt;
      p.d += (p.vd * dt) / p.lane.metric(p.d);
      p.y += p.vy * dt;
      const floor = p.lane.ground(p.x, p.d) + 0.032;
      if (p.y < floor) {
        if (p.mist || p.vy > -1.9) {
          p.life = 0;
          continue;
        }
        p.y = floor;
        p.vy *= -0.23;
        p.vx *= 0.43;
        p.vd *= 0.37;
        p.life = min(0.22, p.life);
      }
    }
    if (
      r.air ||
      r.recover ||
      (speed < 0.35 && r.wheelspin < 0.35) ||
      r.outcome ||
      tr.gap(r.d)
    )
      return;
    const h = sin(r.yaw),
      c = cos(r.yaw),
      metric = tr.metric(r.d),
      tool = r.blade,
      heavy = tool?.id === 3;
    for (let i = 0; i < 4; i++) {
      const blade = i < 2,
        side = i % 2 ? 1 : -1;
      const depth = blade ? mask.spray[i] : mask.tyreSnow[i - 2];
      const wheel = r.wheels[side < 0 ? 1 : 3];
      if (!blade && !wheel.contact) continue;
      const mud = !blade && wheel.surface === 4,
        rock = !blade && wheel.surface === 2 && depth < 0.04;
      const spin = blade ? 0 : wheel.spinSpeed;
      if (depth < 0.02 && !mud && !rock) continue;
      const width = (blade ? (tool?.span ?? 0) : axle.halfWidth) * scale;
      const forward = blade
        ? 3.36 * scale - width * (tool?.sweep ?? 0)
        : -scale * (axle.halfLength + 0.23);
      const ox = r.x + side * width * c + forward * h,
        od = r.d + (forward * c - side * width * h) / metric;
      if (blade && abs(od - this.last[i]) > 0.29) {
        const p = this.mounds[this.bank++ % moundLimit];
        this.last[i] = od;
        p.lane = tr;
        p.life = 1;
        p.x = ox + side * (0.14 + this.random() * 0.23);
        p.d = od;
        p.size =
          (0.14 + this.random() * 0.18) *
          min(1.2, Math.sqrt(depth) * (heavy ? 1.26 : 1));
        p.y = tr.ground(p.x, p.d) + p.size * 0.22;
      }
      const rate = blade
        ? depth * speed * (heavy ? 19 : 14)
        : (0.75 * speed + min(r.slip, 6) * 1.5 + abs(spin) * 2) *
          (mud ? 4 : rock ? 1.2 : depth * 5);
      this.carry[i] +=
        rate * dt * (reduced ? 0.11 : [0.42, 0.78, 1, 1.22][mask.detail.value]);
      while (this.carry[i] >= 1) {
        this.carry[i]--;
        const p = this.drops[this.cursor++ % budget];
        p.lane = tr;
        p.x = ox + side * (this.random() - 0.37) * 0.38;
        p.d = od;
        p.y = tr.ground(p.x, p.d) + (blade ? 0.22 : 0.09);
        p.mist = !mud && !rock && this.random() < 0.54;
        p.size = p.mist
          ? 0.12 + this.random() * 0.43
          : (0.023 + this.random() ** 2 * 0.084) *
            (blade ? 1 : mud ? 0.84 : 0.58);
        p.duration = p.life = (p.mist ? 0.57 : 0.42) + this.random() * 0.43;
        const out =
            side * (0.6 + this.random() * speed * (blade ? 0.55 : 0.23)),
          along = blade
            ? r.travelSpeed * (0.43 + 0.58 * this.random())
            : -r.travelSpeed * (0.07 + 0.3 * this.random()) - spin * 0.57;
        p.vx = c * out + h * along + r.vx * 0.31;
        p.vd = c * along - h * out;
        p.vy =
          0.5 +
          this.random() * (blade ? 1.69 : 1) +
          (speed + abs(spin)) * this.random() * (blade ? 0.184 : 0.15);
        p.color = mud
          ? this.random() < 0.5
            ? 0x532d1b
            : 0x805034
          : rock
            ? 0xa38b72
            : this.random() < 0.4
              ? 0xc2def6
              : 0xf1fbff;
      }
    }
  }
  private put(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    spin: number,
    yaw: number,
    colour: number,
  ) {
    const m = this.obj;
    m.position.set(x, y, z);
    m.scale.set(w, h, l);
    m.rotation.set(spin, -yaw, 0, "YXZ");
    m.updateMatrix();
    this.chunks.setMatrixAt(this.chunks.count, m.matrix);
    this.chunks.setColorAt(this.chunks.count++, this.tint.setHex(colour));
  }
  draw(
    r: Run,
    mask: SpraySource,
    d: number,
    replay: boolean,
    reduced: boolean,
  ) {
    this.chunks.count = 0;
    let count = 0;
    for (const p of this.mounds) {
      if (!p.life || abs(p.d - d) > 39 || !p.lane || p.lane !== r.track)
        continue;
      const bank = mask.bankHeight(p.x, p.d);
      if (bank < 0.04) continue;
      const q = p.lane.point(p.x, p.d);
      this.put(
        q.x,
        p.y,
        q.z,
        p.size * 1.18,
        p.size * 0.72 * Math.min(1, bank * 2),
        p.size * 2.08,
        0.12 * sin(p.d * 13),
        q.a,
        0xe4f3ff,
      );
    }
    if (!replay)
      for (const p of this.drops) {
        if (p.life <= 0 || !p.lane || p.lane !== r.track || abs(p.d - d) > 26)
          continue;
        const pt = p.lane.point(p.x, p.d),
          u = p.life / p.duration;
        if (p.mist) {
          this.pos.setXYZ(count, pt.x, p.y, pt.z);
          this.radius.setX(count, p.size * (1.8 - u));
          this.opacity.setX(
            count++,
            u * (p.lane.spec.sky === 3 ? 0.115 : 0.31),
          );
        } else {
          const size = p.size * min(1, u * 5);
          this.put(
            pt.x,
            p.y,
            pt.z,
            size,
            size * 0.84,
            size * 1.35,
            p.life * 11,
            pt.a,
            p.color,
          );
        }
      }
    if (
      !replay &&
      mask.flow > 0.025 &&
      !r.air &&
      !r.recover &&
      r.travelSpeed > 0.2
    ) {
      const size = chassis[r.vehicle].scale,
        tool = r.blade,
        w = (tool?.span ?? 0) * size;
      const yaw = r.yaw,
        phase = reduced ? 0 : r.track.openWorld ? r.time * 6 : r.d * 0.65;
      for (let j = 0; j < 32; j++) {
        const side = j % 2 ? 1 : -1,
          u = ((j * 0.5) / 16 + phase * 0.57) % 1;
        const load = mask.roll[j % 2];
        if (load < 0.018) continue;
        const x = side * w * u,
          z =
            (3.57 + 0.09 * sin(j * 137 + phase * 2)) * size -
            abs(x) * (tool?.sweep ?? 0);
        const offset = r.x + x * cos(yaw) + z * sin(yaw),
          at = d + (z * cos(yaw) - x * sin(yaw)) / r.track.metric(d);
        const pt = r.track.point(offset, at);
        const radius =
          (0.15 + 0.174 * sin(j * 2.37 + phase) ** 2) *
          min(1.32, Math.sqrt(load) * 1.16) *
          size;
        this.put(
          pt.x,
          r.track.ground(offset, at) +
            radius * (0.6 + 0.64 * u + 0.24 * sin(j * 11 - phase)),
          pt.z,
          radius * 1.65,
          radius,
          radius * 1.18,
          j * 7 - phase * 3,
          pt.a + yaw,
          0xe5f4ff,
        );
      }
    }
    this.geo.setDrawRange(0, count);
    if (count)
      this.pos.needsUpdate =
        this.radius.needsUpdate =
        this.opacity.needsUpdate =
          true;
    if (this.chunks.count) {
      this.chunks.instanceMatrix.needsUpdate = true;
      this.chunks.instanceColor!.needsUpdate = true;
    }
  }
}
