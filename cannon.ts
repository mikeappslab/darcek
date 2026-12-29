import * as T from "three";
import { chassis, tankId } from "./content.ts";
import { obstacleX, type Run } from "./rally.ts";
import { entranceTime } from "./swarms.ts";
import type { VehicleRig } from "./vehicle.ts";
import type { cameraLook } from "./cameraLook.ts";

const gravity = 9.81,
  launchSpeed = 56,
  reload = 2.6;
const scale = chassis[tankId].scale;
type Impact = "snow" | "timber" | "solid";
type Look = ReturnType<typeof cameraLook>;

// The same bore transform drives the projectile, range marks and gunner view.
export function bore(
  r: Run,
  yaw: number,
  pitch: number,
  origin: T.Vector3,
  dir: T.Vector3,
) {
  const pt = r.track.point(r.x, r.d);
  const rot = new T.Euler(r.pitch, -pt.a - r.yaw, r.roll, "YXZ");
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw);
  dir
    .set(sn * Math.cos(pitch), Math.sin(pitch), -cs * Math.cos(pitch))
    .applyEuler(rot);
  origin
    .set(0.87 * sn, 1.725, -0.24 - 0.87 * cs)
    .multiplyScalar(scale)
    .applyEuler(rot);
  origin.x += pt.x;
  origin.y += r.y - r.land;
  origin.z += pt.z;
}

export function campaignHit(
  r: Run,
  p: T.Vector3,
  v: T.Vector3,
): Impact | undefined {
  const tr = r.track;
  const { x, d, a } = tr.project(p, r.d, false);
  if (!tr.gap(d) && p.y <= tr.ground(x, d)) return "snow";
  for (const o of tr.obstaclesAt(d)) {
    if (o.broken || Math.abs(d - o.d) * tr.metric(d) > o.r + 0.22) continue;
    const time = r.time * r.profile.pace;
    if (o.member?.entrance && entranceTime(o.member, time) < 0) continue;
    const ox = obstacleX(o, time);
    if (Math.hypot(x - ox, (d - o.d) * tr.metric(d)) > o.r + 0.18) continue;
    const h = p.y - tr.ground(ox, o.d);
    const top =
      o.type === "house" || o.type === "pine"
        ? 7
        : o.kind === "giant"
          ? 4.4
          : o.kind
            ? 3.2
            : 2.1;
    if (h < -0.1 || h > top) continue;
    if (o.type !== "snowman") return "solid";
    r.shellHit(
      o,
      ox,
      (v.x * Math.cos(a) + v.z * Math.sin(a)) * 0.3,
      (v.x * Math.sin(a) - v.z * Math.cos(a)) * 0.3,
    );
    return "snow";
  }
}

export function cannon(
  scene: T.Scene,
  rig: VehicleRig,
  look: Look,
  held: (...keys: string[]) => boolean,
  sound: (cue: Impact | "reload" | "fire") => void,
  hit: (r: Run, p: T.Vector3, v: T.Vector3) => Impact | undefined = campaignHit,
  onFire?: () => void,
) {
  const fx = new T.Group();
  scene.add(fx);
  const origin = new T.Vector3(),
    dir = new T.Vector3(),
    velocity = new T.Vector3(),
    mark = new T.Vector3();
  const shell = new T.Mesh(
    new T.SphereGeometry(0.116, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffcc43 }),
  );
  const flash = new T.Mesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffec94 }),
  );
  const particles = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshLambertMaterial(),
    100,
  );
  particles.frustumCulled = false;
  particles.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Soft smoke and dust share a small dynamic point buffer. Only the
  // solid splinters and snow chunks need actual faces.
  const smokeGeo = new T.BufferGeometry();
  const centers = new T.BufferAttribute(new Float32Array(300), 3);
  const sizes = new T.BufferAttribute(new Float32Array(100), 1);
  const colors = new T.BufferAttribute(new Float32Array(300), 3);
  smokeGeo.setAttribute("position", centers);
  smokeGeo.setAttribute("radius", sizes);
  smokeGeo.setAttribute("tint", colors);
  const smoke = new T.Points(
    smokeGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
    attribute float radius;
    attribute vec3 tint;
    varying vec3 color;
    void main(){
      color=tint;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(radius*projectionMatrix[1][1]*780./max(1.,-mv.z),1.,112.);
    }`,
      fragmentShader: `
    varying vec3 color;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float a=max(0.,1.-dot(uv,uv));
      gl_FragColor=vec4(color,.39*a*a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  smoke.frustumCulled = false;
  fx.add(shell, flash, particles, smoke);
  const puff = Array.from({ length: particles.count }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    color: new T.Color(),
    size: 0,
    age: 0,
    life: 0,
    smoke: false,
  }));
  let cursor = 0,
    cool = 0,
    flight = 0,
    yaw = 0,
    pitch = 0;
  const pose = new T.Object3D(),
    aim = new T.Vector3();
  function reset() {
    cool = flight = yaw = pitch = 0;
    fx.visible = shell.visible = flash.visible = false;
    particles.count = 0;
    for (const f of puff) f.life = 0;
  }
  reset();
  function burst(p: T.Vector3, kind: Impact | "muzzle", reduced: boolean) {
    fx.visible = true;
    const muzzle = kind === "muzzle",
      wood = kind === "timber";
    const count = reduced ? 10 : muzzle ? 18 : wood ? 65 : 46;
    for (let i = 0; i < count; i++) {
      const f = puff[cursor++ % puff.length];
      f.p.copy(p);
      f.age = 0;
      f.smoke = muzzle || i % 4 === 0;
      const speed = f.smoke ? 3 : 12;
      f.v
        .set(Math.random() - 0.5, Math.random() * 0.85, Math.random() - 0.5)
        .multiplyScalar(speed);
      if (muzzle) f.v.addScaledVector(dir, 2 + Math.random() * 5);
      f.life = f.smoke ? 1.26 : 0.45 + Math.random() * 0.56;
      f.size = (0.4 + Math.random() * 0.7) * (f.smoke ? 0.64 : 0.13);
      f.color.setHex(
        muzzle
          ? 0x8995a1
          : wood
            ? f.smoke
              ? 0xd4b698
              : 0x9e5933
            : kind === "snow"
              ? 0xfaffff
              : 0x756658,
      );
    }
  }
  function step(r: Run, dt: number, reduced: boolean) {
    if (r.vehicle !== tankId || r.outcome) return;
    fx.visible = true;
    const fire = look.consumeFire() || held("KeyF");
    if (cool > 0) {
      cool = Math.max(0, cool - dt);
      if (!cool) sound("reload");
    }
    yaw = look.yaw;
    // Keep the gun above the raised blade and its hydraulic crossbeam.
    const clearance = T.MathUtils.smoothstep(Math.cos(yaw), 0.54, 0.81);
    const minPitch = r.equippedBlade
      ? -0.121 + clearance * (0.067 + 0.25 * r.bladeLift)
      : -0.121;
    pitch = Math.max(minPitch, look.pitch);
    if (fire && !cool && !r.recover) {
      if (!r.time) r.time = dt;
      bore(r, yaw, pitch, origin, dir);
      flash.position.copy(origin).addScaledVector(dir, 4 * scale);
      shell.position.copy(origin);
      velocity.copy(dir).multiplyScalar(launchSpeed);
      cool = reload;
      flight = 0;
      shell.visible = true;
      onFire?.();
      sound("fire");
      const heading = r.track.heading(r.d);
      r.vx -= 0.29 * (dir.x * Math.cos(heading) + dir.z * Math.sin(heading));
      r.vd -= 0.29 * (dir.x * Math.sin(heading) - dir.z * Math.cos(heading));
      burst(flash.position, "muzzle", reduced);
      // Sweep from the trunnion so a barrel touching a wall cannot shoot through it.
      for (let i = 1; i <= 16; i++) {
        shell.position.copy(origin).addScaledVector(dir, (scale * i) / 4);
        if (impact(r, reduced)) break;
      }
    }
    flash.visible = cool > reload - 0.095 && !reduced;
    flash.scale.setScalar(Math.max(0, 1 - (reload - cool) * 9));
    if (shell.visible) {
      const n = Math.ceil((velocity.length() * dt) / 0.32),
        h = dt / n;
      for (let i = 0; i < n; i++) {
        shell.position.addScaledVector(velocity, h);
        shell.position.y -= gravity * h * h * 0.5;
        velocity.y -= gravity * h;
        flight += h;
        if (impact(r, reduced) || flight > 2.55) {
          shell.visible = false;
          break;
        }
      }
    }
    updateParticles(dt);
  }
  function updateParticles(dt: number) {
    let count = 0,
      mists = 0;
    for (const f of puff) {
      if (f.age >= f.life) continue;
      f.age += dt;
      const t = Math.min(1, f.age / f.life);
      f.p.addScaledVector(f.v, dt);
      if (f.smoke) f.v.multiplyScalar(Math.exp(-dt * 1.65));
      else f.v.y -= 14 * dt;
      if (f.smoke) {
        centers.setXYZ(mists, f.p.x, f.p.y, f.p.z);
        colors.setXYZ(mists, f.color.r, f.color.g, f.color.b);
        sizes.setX(mists++, f.size * (1 - t) * (0.7 + 6 * t));
        continue;
      }
      pose.position.copy(f.p);
      pose.scale.setScalar(f.size * (1 - t));
      pose.updateMatrix();
      particles.setMatrixAt(count, pose.matrix);
      particles.setColorAt(count++, f.color);
    }
    smokeGeo.setDrawRange(0, mists);
    if (mists)
      centers.needsUpdate = colors.needsUpdate = sizes.needsUpdate = true;
    particles.count = count;
    if (count) {
      particles.instanceMatrix.needsUpdate = true;
      particles.instanceColor!.needsUpdate = true;
    }
  }
  function impact(r: Run, reduced: boolean) {
    const kind = hit(r, shell.position, velocity);
    if (!kind) return false;
    shell.visible = false;
    burst(shell.position, kind, reduced);
    sound(kind);
    return true;
  }
  function view(
    r: Run,
    camera: T.PerspectiveCamera,
    scope: boolean,
    reduced: boolean,
  ) {
    const age = reload - cool;
    const recoil =
      Math.min(1, age * 24) * Math.exp(-Math.max(0, age - 0.05) * 6);
    aim.set(yaw, pitch, recoil);
    rig.tank?.aim(yaw, pitch, recoil);
    bore(r, yaw, pitch, origin, dir);
    if (scope) {
      camera.position.copy(origin).addScaledVector(dir, 0.62);
      camera.position.y += 0.39;
      camera.fov = 36;
    }
    if (!reduced) camera.position.addScaledVector(dir, -0.26 * recoil);
    mark.copy(origin).addScaledVector(dir, 36);
    if (!scope) mark.y -= 5.4;
    camera.lookAt(mark);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const button = document.getElementById("tankFire");
    if (!button) return;
    const label = cool ? cool.toFixed(1) + " s" : button.dataset.ready!;
    const span = button.querySelector("span")!;
    if (span.textContent !== label) span.textContent = label;
    button.classList.toggle("loading", cool > 0);
    button.style.setProperty("--charge", String(1 - cool / reload));
    // The chase reticle is zeroed at 25 m. Scope dots add near and far holds.
    for (let i = 0; i < 3; i++) {
      const distance = [12, 25, 61][i];
      mark.copy(origin).addScaledVector(dir, 4 * scale + distance);
      mark.y -= 0.5 * gravity * (distance / launchSpeed) ** 2;
      mark.project(camera);
      const el = document.getElementById("bore" + i)!;
      el.hidden = i !== 1 && !scope;
      el.style.transform =
        "translate3d(" + mark.x * 50 + "vw," + -mark.y * 50 + "vh,0)";
    }
  }
  return {
    reset,
    step,
    view,
    fx,
    burst,
    aim,
    updateParticles,
    get inFlight() {
      return shell.visible;
    },
  };
}
