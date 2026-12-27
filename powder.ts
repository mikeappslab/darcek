import * as T from "three";
import { type Obj } from "./models.ts";
import { axle } from "./content.ts";
import type { machine } from "./vehicle.ts";
import { clamp, type Run, type Impact, type Track } from "./rally.ts";

const { sin, cos, min, max, abs } = Math;
export function powder(scene: T.Scene, rig: ReturnType<typeof machine>) {
  let seed = 341;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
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
        x * 0.84,
        1.72 - random() * 0.42,
        -2.055,
        0.18,
        0.21,
        0.118,
        0.28,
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
        rig.guards[sign < 0 ? 1 : 3].snow[i],
        sign * 0.38 * (random() - 0.5),
        0,
        0,
        0.27,
        0.067 + random() * 0.085,
        0.26,
      );
    }
    for (let i = 0; i < 4; i++)
      patch(
        rig.guards[sign < 0 ? 1 : 3].snow[i * 2],
        sign * 0.49,
        -0.06,
        0,
        0.087,
        0.18,
        0.25,
        0.18,
      );
  }
  // Blade panels are unit boxes. Anchor each ridge on the lip or front
  // face in mesh coordinates, including the two extra heavy-plough wings.
  for (const panel of car.bladePanels) {
    const { x: width, y: height, z: depth } = panel.scale;
    const columns = Math.ceil(width / 0.21);
    for (let i = 0; i < columns; i++) {
      const x = (i + 0.5) / columns - 0.5;
      const ridge = 0.5 + 0.5 * sin(i * 0.81 + width);
      patch(
        panel,
        x,
        0.49,
        -0.12,
        (0.17 + random() * 0.1) / width,
        (0.044 + 0.055 * ridge + random() * 0.03) / height,
        0.115 / depth,
      );
      patch(
        panel,
        x,
        0.08 + 0.18 * ridge + random() * 0.1,
        -0.49,
        (0.13 + random() * 0.17) / width,
        (0.08 + 0.09 * ridge + random() * 0.1) / height,
        (0.048 + random() * 0.055) / depth,
        0.32 / height,
      );
    }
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
    rig.finish.coat.value.x = value;
    rig.finish.coat.value.y = sideHit;
    deposits.visible = value > 0;
    if (!value) return;
    car.a.updateMatrixWorld(true);
    let count = 0;
    // Instanced snow lives in the scene, outside the tractor hierarchy.
    // Inherit visibility explicitly, including hidden attachments and tracks.
    patchLoop: for (const {
      parent,
      threshold,
      size,
      origin,
      slide,
    } of patches) {
      for (let part: Obj | null = parent; part; part = part.parent)
        if (!part.visible) continue patchLoop;
      const lateral =
        parent instanceof T.Mesh
          ? parent.position.x +
            (parent.parent?.position.x ?? 0) +
            origin.x * parent.scale.x
          : origin.x + parent.position.x + (parent.userData.guardSide ?? 0);
      const f =
        clamp((value - threshold) * 3, 0, 1) *
        clamp(0.85 + sideHit * lateral * 0.56, 0.17, 1);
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
  const cap = 5000;
  let budget = 800,
    sideHit = 0;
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
  let cursor = 0,
    lastEmit = -Infinity;
  let allowance = 0;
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
    if (!hit.shell) {
      const overlap = coat > 0 && age < 0.35;
      coat = min(
        1,
        coat * 0.85 + min(0.88, 0.2 + power * 0.65) * (soft ? 0.52 : 1),
      );
      sideHit = overlap ? sideHit * 0.5 - hit.side * 0.5 : -hit.side;
      age = 0;
    }
    // A burst shares a rolling allowance with nearby hits. Keep a little
    // powder for every contact even when several hats fly off at once.
    allowance = min(budget, allowance + (hit.time - lastEmit) * budget * 1.7);
    lastEmit = hit.time;
    const n = Math.min(
      Math.max(
        Math.ceil(budget * (reduced ? 0.008 : 0.04)),
        Math.floor(allowance),
      ),
      Math.ceil(
        budget *
          (o.member ? 0.19 : 0.49) *
          min(1.7, power + 0.16) *
          (reduced ? 0.18 : 1),
      ),
    );
    allowance = max(0, allowance - n);
    for (let j = 0; j < n; j++) {
      const p = particles[cursor++ % budget];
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
    seed = 914;
    lastEmit = -Infinity;
    for (const p of particles) p.life = 0;
    rig.finish.coat.value.set(0, 0, 0, 0);
    sideHit = 0;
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
    wheelSnow = 0,
    flow = 0,
  ) {
    const coatMask = rig.finish.coat.value;
    const travel = r.air ? 0 : dt * Math.min(1, Math.abs(r.speed) * 0.11);
    const shed =
      travel *
      (r.boost ? 2 : r.road === 0 && wheelSnow + flow < 0.05 ? 0.34 : 0.017);
    coatMask.z = clamp(
      coatMask.z +
        travel * (r.road === 3 ? 0.036 : wheelSnow * 0.15 + flow * 0.092) -
        shed,
      0,
      0.62,
    );
    coatMask.w = clamp(
      coatMask.w + travel * (r.road === 4 ? 0.38 : 0) - shed,
      0,
      0.77,
    );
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
        const p = particles[cursor++ % budget];
        const i = Math.floor(random() * 4);
        const w = car.wheels[i];
        (w.visible ? w : pods[i].pod).getWorldPosition(p.pos);
        if (shake > 0.5 && random() < 0.65) {
          rig.guards[i | 1].snow[5].getWorldPosition(p.pos);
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
    const wind = 1.8 - 7 * r.track.weather(r.d);
    let s = 0,
      c = 0;
    for (let i = 0; i < budget; i++) {
      const p = particles[i];

      if (p.life <= 0 || (p.life -= dt) <= 0) continue;
      const f = p.life / p.duration,
        k = p.kind,
        v = p.v;
      v.multiplyScalar(Math.exp(-dt * (k === 3 ? 0.82 : 2.5)));
      v.y -= dt * (k === 3 ? 9.81 : k === 0 ? 1.6 : 4.7);
      if (k !== 3) v.x += dt * wind;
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
        if (p.pos.y <= p.floor + p.size * 0.62 && abs(v.y) < 0.8) {
          dummy.rotation.set(0, i, 0);
          dummy.position.y = p.floor + 0.026;
          dummy.scale.set(1.42, 0.24, 1.34);
        } else dummy.scale.set(1, 0.72, 0.84);
        dummy.scale.multiplyScalar(p.size * min(1, 4 * f));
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
    setBudget(n: number) {
      for (let i = n; i < budget; i++) particles[i].life = 0;
      budget = Math.min(n, cap);
    },
    emit,
    update,
    reset,
    paint,
    get surprise() {
      return coat > 0 && age < 0.21;
    },
    get coverage() {
      return coat * min(1, max(0, (5.6 - age) / 3.3));
    },
    // Keep a small sample per pose. Playback only writes render buffers.
    snapshot(frame: SnowFrame = emptySnowFrame()) {
      const n = sprites.visible ? min(260, geo.drawRange.count) * 3 : 0;
      const k = chunks.visible ? min(32, chunks.count) * 16 : 0;
      frame.n = n;
      frame.k = k;
      frame.side = sideHit;
      for (let i = 0; i < n; i++) {
        frame.points[i] = positions.array[i];
        frame.style[i] = attrs.array[i];
      }
      for (let i = 0; i < k; i++)
        frame.pieces[i] = chunks.instanceMatrix.array[i];
      return frame;
    },
    replay(value: number, frame: SnowFrame) {
      const live = sideHit;
      sideHit = frame.side;
      paint(value);
      sideHit = live;
      sprites.visible = frame.n > 0;
      chunks.visible = frame.k > 0;
      if (sprites.visible) {
        positions.array.set(frame.points);
        attrs.array.set(frame.style);
        geo.setDrawRange(0, frame.n / 3);
        positions.needsUpdate = attrs.needsUpdate = true;
      }
      if (chunks.visible) {
        chunks.instanceMatrix.array.set(frame.pieces);
        chunks.count = frame.k / 16;
        chunks.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

function emptySnowFrame() {
  return {
    points: new Float32Array(780),
    style: new Float32Array(780),
    pieces: new Float32Array(512),
    n: 0,
    k: 0,
    side: 0,
  };
}
type SnowFrame = ReturnType<typeof emptySnowFrame>;
