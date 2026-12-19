import * as T from "three";
import { type Obj } from "./models";
import { axle } from "./content";
import type { machine } from "./vehicle";
import { clamp, type Run, type Impact, type Track } from "./rally";
import { tone, effect, snowHiss } from "./sound";
const { sin, cos, min, max, abs, random } = Math;
export function powder(scene: T.Scene, rig: ReturnType<typeof machine>) {
  const { car, suspension, pods } = rig;
  const patches: {
    parent: Obj;
    size: T.Vector3;
    origin: T.Vector3;
    threshold: number;
    slide: number;
  }[] = [];
  const snowMaterial = new T.MeshStandardMaterial({
    color: 0xf5fbff,
    roughness: 1,
  });
  const patch = (
    parent: Obj,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    slide = 0,
  ) => {
    patches.push({
      parent,
      size: new T.Vector3(w, h, d),
      origin: new T.Vector3(x, y, z),
      threshold: random() * 0.55,
      slide,
    });
  };
  // Layer thin deposits and small irregular ridges on the moving local surfaces.
  for (let i = 0; i < 15; i++) {
    const x = (random() - 0.5) * 1.13;
    patch(
      suspension,
      x,
      1.994,
      -1.75 + random() * 1.5,
      0.22 + random() * 0.19,
      0.04 + random() * 0.085,
      0.29,
    );
    if (i < 7)
      patch(
        suspension,
        x,
        1.75 - random() * 0.52,
        -2.085,
        0.18,
        0.21,
        0.077,
        0.35,
      );
    for (const roof of [car.canopy, car.variants[4], car.variants[5]])
      patch(
        roof,
        x * 1.35,
        roof === car.canopy ? 3.85 : 4.03,
        random() * 1.65 - 0.1,
        0.31,
        0.105,
        0.35,
      );
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      patch(
        car.back,
        sign * (1.14 + 0.38 * (random() - 0.5)),
        2.07,
        0.39 + i * 0.16,
        0.27,
        0.067 + random() * 0.085,
        0.26,
      );
      const x = sign * (0.1 + i * 0.2);
      patch(
        car.plough,
        x,
        1.41,
        -3.04 + (abs(x) - 0.89) * 0.24,
        0.24,
        0.17,
        0.24,
        0.2,
      );
      patch(
        car.plough,
        x,
        1.12,
        -3.18 + (abs(x) - 0.89) * 0.24,
        0.245,
        0.38,
        0.15,
        0.4,
      );
    }
    for (let i = 0; i < 4; i++)
      patch(
        car.back,
        sign * 1.51,
        1.97,
        0.37 + i * 0.41,
        0.087,
        0.18,
        0.25,
        0.18,
      );
  }
  car.wheels.forEach((wheel, i) => {
    const r = i % 2 ? axle.rear : axle.front;
    for (let j = 0; j < 9; j++) {
      const a = j * 2.39;
      patch(
        wheel,
        (i < 2 ? -1 : 1) * 0.33,
        cos(a) * r * 0.89,
        sin(a) * r * 0.89,
        0.095,
        0.138,
        0.145,
      );
      patch(
        pods[i].pod,
        random() * 0.48 - 0.24,
        0.457,
        random() * 1.2 - 0.6,
        0.19,
        0.085,
        0.21,
      );
    }
  });
  // One draw for all deposits, including the ones rotating with the wheels.
  const deposits = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 5),
    snowMaterial,
    patches.length,
  );
  const local = new T.Matrix4(),
    position = new T.Vector3(),
    scale = new T.Vector3(),
    rotation = new T.Quaternion();
  deposits.frustumCulled = false;
  scene.add(deposits);
  let coat = 0,
    age = 0;
  function paint(value: number) {
    deposits.visible = value > 0;
    if (!value) return;
    car.a.updateMatrixWorld(true);
    let count = 0;
    for (const { parent, threshold, size, origin, slide } of patches) {
      if (!parent.visible) continue;
      const f = clamp((value - threshold) * 3, 0, 1);
      if (f) {
        position.copy(origin);
        position.y -= slide * (1 - f);
        scale.copy(size).multiplyScalar(Math.sqrt(f));
        local
          .compose(position, rotation, scale)
          .premultiply(parent.matrixWorld);
        deposits.setMatrixAt(count++, local);
      }
    }
    deposits.count = count;
    deposits.instanceMatrix.needsUpdate = true;
  }
  const cap = 1200;
  const positions = new T.BufferAttribute(new Float32Array(cap * 3), 3);
  const attrs = new T.BufferAttribute(new Float32Array(cap * 3), 3);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", positions);
  geo.setAttribute("style", attrs);
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { height: { value: 600 }, light: { value: 1 } },
    vertexShader: `
    attribute vec3 style;
    uniform float height;
    varying vec3 v;
    void main(){
      v=style;
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(style.x*height*projectionMatrix[1][1]/max(.5,-p.z),1.,230.);
    }`,
    fragmentShader: `
    uniform float light;
    varying vec3 v;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float d=dot(uv,uv);
      float rim=1.-smoothstep(v.z==0.?0.:.25,1.,d);
      vec3 tint=mix(vec3(.59,.79,1.),vec3(1.),.64-.32*uv.y)*light;
      if(v.z>1.5) tint=vec3(1.,.72,.12);
      gl_FragColor=vec4(tint,rim*v.y);
      #include <colorspace_fragment>
    }`,
  });
  const sprites = new T.Points(geo, shader);
  const chunks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    snowMaterial,
    cap,
  );
  const dummy = new T.Object3D();
  chunks.frustumCulled = sprites.frustumCulled = false;
  scene.add(sprites, chunks);
  const particles = Array.from({ length: cap }, () => ({
    pos: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
    duration: 0,
    size: 0,
    kind: 0,
    floor: 0,
    d: 0,
    x: 0,
    road: null as Track | null,
  }));
  let cursor = 0;
  function emit(r: Run, hit: Impact, low: boolean, reduced: boolean) {
    const tr = r.track,
      o = hit.o,
      soft = o.kind === "friend",
      magic = !!o.kind && !soft;
    const power =
      (soft ? 0.21 : o.kind === "giant" ? 1.35 : 1) *
      (hit.rocket ? 1.45 : clamp(0.16 + hit.speed / 20, 0.19, 1.2));
    const org = tr.point(hit.x, o.d),
      ground = tr.ground(hit.x, o.d);
    coat = min(
      1,
      coat * 0.85 + min(0.88, 0.2 + power * 0.65) * (soft ? 0.52 : 1),
    );
    age = 0;
    effect("snowman", min(0.78, 0.18 + power * 0.53));
    if (!soft) effect("land", 0.15 * power);
    snowHiss(power);
    if (magic) tone(o.kind === "giant" ? 784 : 1175, 0.47, 0.12);
    const n = Math.ceil(
      (low ? 160 : 370) * min(1.7, power + 0.16) * (reduced ? 0.18 : 1),
    );
    for (let j = 0; j < n; j++) {
      const p = particles[cursor++ % (low ? 350 : cap)];
      const kind = (p.kind =
        j % 8 === 0 ? 0 : j % 11 === 1 ? 3 : magic && j % 9 === 2 ? 2 : 1);
      const k = random(),
        side = hit.plough
          ? (j % 2 ? 1 : -1) * (3 + k * 7)
          : (k - 0.5) * 13 - hit.side * 3;
      const across = side * power + hit.vx * 0.3;
      const forward =
        hit.vd * (0.12 + random() * 0.72) + (random() - 0.47) * 8 * power;
      p.pos.set(
        org.x + random() - 0.5,
        ground + 0.48 + random() * 1.9,
        org.z + random() - 0.5,
      );
      p.v.set(
        cos(org.a) * across + sin(org.a) * forward,
        (1 + random() * 9) * power,
        sin(org.a) * across - cos(org.a) * forward,
      );
      p.floor = ground;
      p.road = tr;
      p.d = o.d;
      p.x = hit.x;
      p.life = p.duration =
        (reduced ? 0.48 : 1) *
        [1.2 + k * 0.65, 2 + random() * 2, 1.1, 2.1 + k][kind];
      p.size = [
        0.65 + power * 0.52,
        0.023 + k * 0.054,
        0.075,
        0.085 + k * 0.18,
      ][kind];
    }
  }
  function reset() {
    for (const p of particles) p.life = 0;
    coat = age = cursor = 0;
    paint(0);
    sprites.visible = chunks.visible = false;
  }
  reset();
  let lastSpeed = 0;
  function update(
    r: Run,
    dt: number,
    low: boolean,
    reduced: boolean,
    height: number,
    light: number,
  ) {
    shader.uniforms.height.value = height;
    shader.uniforms.light.value = min(1, light * 0.45 + 0.3);
    if (coat) {
      const shake =
        (r.boost ? 3 : 0) +
        abs(r.turn) * r.speed * 0.06 +
        abs(r.land) * 6 +
        (r.air ? 1 : 0) +
        min(1, abs(lastSpeed - r.speed));
      age += dt * (1 + shake);
      if (age >= 5.6) coat = 0;
      paint(coat * min(1, max(0, (5.6 - age) / 3.3)));
      if (!reduced && coat && r.speed > 1 && random() < dt * (7 + shake * 42)) {
        const p = particles[cursor++ % (low ? 350 : cap)];
        const i = Math.floor(random() * 4);
        const w = car.wheels[i];
        (w.visible ? w : pods[i].pod).getWorldPosition(p.pos);
        if (shake > 0.5 && random() < 0.65) {
          p.pos.set(i < 2 ? -1.12 : 1.12, 2.13, 1.42);
          car.back.localToWorld(p.pos);
        }
        const a = r.track.heading(r.d) + r.yaw;
        const v = min(19, r.speed * (r.boost ? 0.76 : 0.36));
        p.v.set(-sin(a) * v + random() - 0.5, 1.5 + random() * 2.2, cos(a) * v);
        p.floor = r.y;
        p.road = null;
        p.life = p.duration = 0.63;
        p.kind = 3;
        p.size = 0.043 + random() * 0.06;
      }
    }
    lastSpeed = r.speed;
    let s = 0,
      c = 0;
    for (let i = 0; i < cap; i++) {
      const p = particles[i];
      if (low && i >= 350) p.life = 0;
      if (p.life <= 0 || (p.life -= dt) <= 0) continue;
      const f = p.life / p.duration,
        k = p.kind,
        v = p.v;
      v.multiplyScalar(Math.exp(-dt * (k === 3 ? 0.82 : 2.5)));
      v.y -= dt * (k === 3 ? 9.81 : k === 0 ? 1.6 : 4.7);
      if (k !== 3) v.x += dt * 1.8;
      p.pos.addScaledVector(v, dt);
      if (k === 3) {
        if (p.road) {
          const a = p.road.heading(p.d);
          p.x += (v.x * cos(a) + v.z * sin(a)) * dt;
          p.d += ((v.x * sin(a) - v.z * cos(a)) * dt) / p.road.metric(p.d);
          p.floor = p.road.ground(p.x, p.d);
        }
        if (p.pos.y < p.floor + p.size * 0.6) {
          p.pos.y = p.floor + p.size * 0.6;
          v.y = abs(v.y) * 0.29;
          v.x *= 0.86;
          v.z *= 0.86;
        }
        dummy.position.copy(p.pos);
        dummy.rotation.set(i + p.life * 4, f * 8, i);
        dummy.scale.set(1, 0.72, 0.84).multiplyScalar(p.size * min(1, 4 * f));
        dummy.updateMatrix();
        chunks.setMatrixAt(c++, dummy.matrix);
      } else if (p.pos.y >= p.floor) {
        positions.setXYZ(s, p.pos.x, p.pos.y, p.pos.z);
        attrs.setXYZ(
          s++,
          p.size * (k === 0 ? 1 + 2.6 * (1 - f) : 1),
          k === 0 ? 0.46 * f * f : min(1, 2 * f),
          k,
        );
      }
    }
    sprites.visible = s > 0;
    chunks.visible = c > 0;
    if (s) {
      geo.setDrawRange(0, s);
      positions.needsUpdate = attrs.needsUpdate = true;
    }
    if (c) {
      chunks.count = c;
      chunks.instanceMatrix.needsUpdate = true;
    }
  }
  return {
    emit,
    update,
    reset,
    paint,
    get coverage() {
      return coat * min(1, max(0, (5.6 - age) / 3.3));
    },
    replay(value: number) {
      sprites.visible = chunks.visible = false;
      paint(value);
    },
  };
}
