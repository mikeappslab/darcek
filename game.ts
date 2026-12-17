import * as T from "three";
import { landscape } from "./world";
import { machine, type Equipment } from "./vehicle";
import { motor, tone } from "./sound";
import { Track, Run } from "./rally";
import { surfaces } from "./content";
const { abs, min, max, sin, cos, PI } = Math,
  V = T.Vector3;
const palette = [
  [0x2172c5, 0xffefe0, 0xffddaa, 2.25, 1.66],
  [0x765fae, 0xffbd9a, 0xffab5b, 2.09, 1.36],
  [0x145884, 0xace0fb, 0xffe6c6, 1.46, 1.64],
  [0x06123f, 0x5666a4, 0xaac7ff, 0.84, 0.97],
  [0x375d84, 0xc3e0ee, 0xc2dcff, 0.94, 1.66],
];
export type Game = ReturnType<typeof create>;
export function create(done: (run: Run) => void, t: (s: string) => string) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.1, 410),
    rig = machine(scene);
  document.body.prepend(renderer.domElement);
  let sun = new T.DirectionalLight(),
    hemi = new T.HemisphereLight(0xfffaff, 0x9ba5ec);
  scene.add(sun, sun.target, hemi);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -50,
    right: 50,
    top: 50,
    bottom: -50,
    near: 0.5,
    far: 220,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.044;
  sun.shadow.bias = -0.0003;
  renderer.shadowMap.type = T.PCFShadowMap;
  const uniforms = {
    high: { value: new T.Color() },
    low: { value: new T.Color() },
    night: { value: 0 },
  };
  let dome = new T.Mesh(
    new T.SphereGeometry(325, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform vec3 high,low;uniform float night;
 void main(){vec3 n=normalize(v);float glow=distance(n,normalize(vec3(.48,.38,-1.)));
 vec3 c=mix(low,high,smoothstep(.02,.66,n.y));
 float stars=step(.994,fract(sin(dot(floor(n.xy*260.),vec2(613.,54.)))*4321.));
 c+=vec3(1.,.75,.41)*(.21*exp(-glow*6.)+1.-smoothstep(.056,.061,glow))+stars*night*.7;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  dome.renderOrder = -5;
  scene.add(dome);
  let snowGeo = new T.BufferGeometry(),
    dots = new Float32Array(8100);
  for (let i = 0; i < dots.length; i++) dots[i] = Math.random() * 65 - 32.5;
  snowGeo.setAttribute("position", new T.BufferAttribute(dots, 3));
  let snow = new T.Points(
    snowGeo,
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.083,
      transparent: true,
      opacity: 0.83,
    }),
  );
  scene.add(snow);
  let dust = new T.InstancedMesh(
      new T.IcosahedronGeometry(0.095, 0),
      new T.MeshBasicMaterial(),
      240,
    ),
    dummy = new T.Object3D();
  let parts = Array.from({ length: 240 }, () => ({
    p: new V(),
    v: new V(),
    life: 0,
  }));
  let lines = new T.InstancedMesh(
    new T.BoxGeometry(0.59, 0.012, 0.88),
    new T.MeshBasicMaterial({
      color: 0x6984a6,
      transparent: true,
      opacity: 0.49,
    }),
    250,
  );
  let trail = new V(),
    cursor = 0,
    tire = 0;
  dust.frustumCulled = lines.frustumCulled = false;
  scene.add(dust, lines);
  function spray(origin: T.Vector3, celebrate = false) {
    let i = cursor++ % parts.length,
      p = parts[i];
    p.p.copy(origin);
    p.life = celebrate ? 1.64 : 0.48;
    let size = celebrate ? 17 : 5;
    p.v.set(
      (Math.random() - 0.5) * size,
      Math.random() * size,
      (Math.random() - 0.5) * size,
    );
    dust.setColorAt(
      i,
      new T.Color(
        celebrate
          ? [0xff3345, 0xffcc00, 0x69ffdf, 0xef79ff][i % 4]
          : run.road === 4
            ? 0x825035
            : 0xffffff,
      ),
    );
    dust.instanceColor!.needsUpdate = true;
  }
  let level: ReturnType<typeof landscape>,
    run: Run,
    low = false,
    paused = true,
    preview = false,
    lamps = false,
    ending = 0,
    notified = false,
    settings: Equipment;
  let keys = new Set<string>(),
    pointers = new Map<number, string>();
  let held = (...codes: string[]) =>
    codes.some((c) => keys.has(c) || Array.from(pointers.values()).includes(c));
  function clear() {
    keys.clear();
    pointers.clear();
    document
      .querySelectorAll(".held")
      .forEach((e) => e.classList.remove("held"));
  }
  function refresh(s: Equipment & { low: boolean }) {
    low = s.low;
    rig.configure(s);
    resize();
    renderer.shadowMap.enabled = !low;
  }
  function pause(value: boolean) {
    paused = value;
    clear();
    motor(-1);
  }
  window.addEventListener("keydown", (e) => {
    if (paused || run.outcome) return;
    if (
      ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight", "Space"].includes(
        e.code,
      )
    )
      e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === "KeyL") lamps = !lamps;
    if (e.code === "KeyH")
      tone(settings.mods.includes(5) ? 412 : 195, 0.33, 0.23, "sawtooth");
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("pointerdown", (e) => {
    if (paused) return;
    let a = (e.target as HTMLElement).closest<HTMLElement>("[data-key]");
    if (a) {
      e.preventDefault();
      a.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, a.dataset.key!);
      a.classList.add("held");
    }
  });
  for (let name of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    window.addEventListener(name, (e) => {
      let key = pointers.get(e.pointerId);
      pointers.delete(e.pointerId);
      if (key && !held(key))
        document
          .querySelector('[data-key="' + key + '"]')
          ?.classList.remove("held");
    });
  const resize = () => {
    if (preview) return;
    renderer.setPixelRatio(min(devicePixelRatio, low ? 1 : 1.55));
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", resize);
  const { car, lamp, driver } = rig;
  function display(s: Equipment, canvas: HTMLCanvasElement) {
    preview = true;
    renderer.domElement.hidden = true;
    rig.configure(s);
    car.a.position.set(0, 0, 0);
    car.a.rotation.set(0, 0.17, 0);
    car.lights.visible = true;
    lamp.visible = false;
    driver.arms.forEach((a) => (a.rotation.x = 1.36));
    sun.position.set(-4, 7, -4);
    sun.target.position.set(0, 0, 0);
    sun.color.setHex(0xffecc4);
    sun.intensity = 2.6;
    hemi.intensity = 2.23;
    scene.fog = null;
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(1);
    renderer.setSize(520, 312, false);
    camera.aspect = 520 / 312;
    camera.fov = 36;
    camera.updateProjectionMatrix();
    camera.position.set(-5.65, 4.36, -6.47);
    camera.lookAt(0, 1.7, 0);
    if (level) level.root.visible = false;
    dome.visible = dust.visible = lines.visible = snow.visible = false;
    renderer.render(scene, camera);
    canvas.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
  }
  let eye = new V(),
    target = new V(),
    focus = new V(),
    instant = true,
    sky = 0;
  function start(id: number, s: Equipment & { low: boolean }) {
    preview = false;
    renderer.domElement.hidden = false;
    settings = s;
    low = s.low;
    rig.configure(s);
    let tr: Track;
    if (!level || run.track.id !== id) {
      level?.dispose();
      tr = new Track(id);
      level = landscape(tr);
      scene.add(level.root);
    } else tr = run.track;
    run = new Run(tr, s.vehicle, s.kit);
    level.root.visible = true;
    instant = true;
    ending = 0;
    notified = false;
    for (let p of parts) p.life = 0;
    trail.set(0, 0, 0);
    tire = 0;
    lines.count = 0;
    dome.visible = dust.visible = lines.visible = snow.visible = true;
    resize();
    renderer.shadowMap.enabled = !low;
    sky = tr.spec.sky;
    lamps = sky >= 2;
    const [high, horizon, c, intensity, ambient] = palette[sky];
    uniforms.high.value.setHex(high);
    uniforms.low.value.setHex(horizon);
    uniforms.night.value = sky === 3 ? 1 : 0;
    scene.fog = new T.Fog(horizon, 42, 188);
    sun.color.setHex(c);
    sun.intensity = intensity;
    hemi.intensity = ambient;
    snowGeo.setDrawRange(0, (sky === 4 ? 2700 : 990) * (low ? 0.6 : 1));
    pause(false);
    draw(0);
  }
  function advance(dt: number) {
    if (run.outcome) {
      ending += dt;
      if (
        !notified &&
        ending >
          (run.outcome === "win" ? (run.track.id === 7 ? 4.7 : 1.95) : 1.13)
      ) {
        notified = true;
        done(run);
      }
      return;
    }
    let hits = run.hits,
      before = run.coins + run.gifts + run.stars;
    run.step(
      {
        gas: +held("KeyW", "ArrowUp") - +held("KeyS", "ArrowDown"),
        turn: +held("KeyD", "ArrowRight") - +held("KeyA", "ArrowLeft"),
        brake: held("Space"),
      },
      dt,
    );
    if (run.hits !== hits) {
      tone(85, 0.24, 0.31, "triangle");
      document
        .getElementById("damage")
        ?.animate([{ opacity: 1 }, { opacity: 0 }], 400);
    }
    if (run.coins + run.gifts + run.stars > before) {
      tone(890, 0.16);
      setTimeout(() => tone(1190, 0.24), 65);
    }
    if (run.outcome) {
      motor(-1);
      clear();
      const win = run.outcome === "win";
      (win ? [523, 659, 784, 1046] : [440, 330, 247]).forEach((f, i) =>
        setTimeout(() => tone(f, 0.38), i * 115),
      );
    }
  }
  function draw(dt: number) {
    let r = run,
      tr = r.track,
      v = r.speed,
      win = r.outcome === "win",
      h = r.yaw;
    level.update(r.d, r.time + ending, win ? ending : 0);
    const body = car.a,
      fade = min(1, ending);
    body.position.set(
      r.x,
      r.y -
        r.land * 0.58 +
        (r.road === 2 ? 0.04 : 0.012) * sin(r.d * 3) * min(1, v / 8),
      -r.d,
    );
    body.rotation.set(r.pitch, -h, r.roll, "YXZ");
    if (r.outcome === "fall") {
      body.position.y -= ending ** 2 * 9;
      body.rotation.z += ending * 2;
    }
    if (r.outcome === "flip") {
      body.position.y += 1.46 * fade;
      body.rotation.z = fade * PI;
    }
    if (r.outcome === "crash") body.rotation.x += 0.26 * sin(ending * 12);
    let rev = r.vd * cos(h) + r.vx * sin(h);
    car.wheels.forEach((q, i) => {
      let spin = (dt * (rev + Math.sign(rev) * r.slip)) / (i % 2 ? 0.94 : 0.66);
      q.rotation.order = "YXZ";
      q.rotation.y = i % 2 ? 0 : -r.turn * 0.41;
      q.rotation.x -= r.outcome ? 0 : spin;
      q.position.y =
        (i % 2 ? 0.94 : 0.66) +
        r.land * 0.5 +
        sin(r.d * 1.7 + i) * min(0.045, v * 0.002);
      let a = car.chains.children[i];
      a.position.copy(q.position);
      a.rotation.copy(q.rotation);
    });
    driver.head.rotation.y = win ? 0.53 * sin(ending * 5) : -r.turn * 0.43;
    driver.arms.forEach(
      (o, i) =>
        (o.rotation.x = win
          ? 2.54 + 0.45 * sin(ending * 11 + i)
          : 1.36 + 0.19 * r.turn * (i ? 1 : -1)),
    );
    car.lights.visible = lamp.visible = lamps;
    const fog = scene.fog as T.Fog,
      storm = sky === 4;
    let reach = storm ? 93 + 24 * sin(r.d * 0.024) : sky === 3 ? 147 : 201;
    fog.far = reach + (lamps && car.lamps.visible ? 38 : 0);
    fog.near = fog.far * 0.22;
    sun.target.position.copy(body.position).round();
    sun.position.copy(sun.target.position).add(new V(-48, 68, 31));
    if (!r.outcome) motor(v);
    if (!r.outcome && v > 1 && !r.air) {
      let mark = trail.distanceTo(body.position) > 0.63;
      if (mark) trail.copy(body.position);
      for (let i of [-1, 1]) {
        let x = r.x + cos(h) * i * 1.16 - sin(h) * 1.21,
          d = r.d - sin(h) * i * 1.16 - cos(h) * 1.21;
        let pt = new V(x, tr.ground(x, d) + 0.067, -d);
        if (mark && ![0, 6].includes(r.road)) {
          dummy.position.copy(pt);
          dummy.rotation.set(r.pitch, -h, 0, "YXZ");
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          lines.setMatrixAt(tire++ % 250, dummy.matrix);
          lines.count = min(tire, 250);
          lines.instanceMatrix.needsUpdate = true;
        }
        if (
          r.road !== 0 &&
          r.road !== 6 &&
          Math.random() < dt * (v + r.slip * 5)
        )
          spray(pt);
      }
    }
    if (ending && Math.random() < dt * 11) {
      let q =
        tr.id === 7 && win
          ? level.santa.position.clone()
          : body.position.clone();
      if (win)
        q.add(new V((Math.random() - 0.5) * 19, 2 + Math.random() * 5, -7));
      for (let i = 0; i < 22; i++) spray(q, win);
    }
    let count = 0;
    parts.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt;
        p.p.addScaledVector(p.v, dt);
        p.v.y -= dt * 16;
        dummy.scale.setScalar(min(1.7, max(0.1, p.life * 3)));
        dummy.position.copy(p.p);
        count = i + 1;
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    });
    dust.count = count;
    dust.instanceMatrix.needsUpdate = true;
    let dist = 9.55 + min(2, v * 0.083),
      look = h + (win && tr.id !== 7 ? ending * 1.45 : 0);
    let ahead = r.d + cos(h) * 9;
    let behind = r.d - dist * cos(look);
    let y = max(
      r.y + 4.4,
      tr.height(behind) + 4.6,
      r.y + 5.23 - (tr.height(ahead) - r.y) * 0.71,
    );
    eye.set(r.x - dist * sin(look), y, -behind);
    focus.set(
      r.x + sin(h) * 4,
      r.y + 1.53 + (tr.height(ahead) - r.y) * 0.41,
      -r.d - cos(h) * 4,
    );
    if (win && tr.id === 7)
      focus.lerp(level.santa.position.clone().add(new V(0, 2, 0)), fade);
    let smooth = instant ? 1 : 1 - Math.exp(-dt * 9.5);
    camera.position.lerp(eye, smooth);
    target.lerp(focus, smooth);
    instant = false;
    camera.lookAt(target);
    camera.fov = 58 + min(10, v * 0.39) + (innerWidth < innerHeight ? 13 : 0);
    camera.updateProjectionMatrix();
    dome.position.copy(camera.position);
    snow.position.copy(camera.position);
    for (let i = 0; i < dots.length; i += 3) {
      dots[i] -= dt * (storm ? 9 : 1.5);
      if (dots[i] < -32) dots[i] += 64;
      dots[i + 1] -= dt * (storm ? 8 : 3.3);
      if (dots[i + 1] < -32) dots[i + 1] += 64;
      dots[i + 2] += r.vd * dt;
      if (dots[i + 2] > 32) dots[i + 2] -= 64;
      if (dots[i + 2] < -32) dots[i + 2] += 64;
    }
    snowGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function hud() {
    const el = (id: string) => document.getElementById(id)!;
    if (!el("km")) return;
    let r = run,
      tr = r.track,
      dist = tr.length - r.d;
    el("km").textContent = String(Math.round(r.speed * 3.6));
    el("surface").textContent = t(surfaces[r.road]);
    el("health").textContent = "♥ " + Math.round(r.health) + "%";
    el("condition").style.width = r.health + "%";
    el("condition").style.background = r.health > 44 ? "#58eda2" : "#ff6752";
    el("progress").style.width =
      min(100, max(0, (r.d / tr.length) * 100)) + "%";
    el("meters").textContent = Math.round(max(0, dist)) + " m";
    el("clock").textContent = r.time.toFixed(1) + " s";
    el("total").textContent = String(r.score);
    el("loot").textContent =
      "🪙 " + r.coins + "   🎁 " + r.gifts + "   ⭐ " + r.stars;
    let turn = tr.slope(r.d + 32) - tr.slope(r.d);
    let hint = el("hint");
    let warning =
      cos(r.yaw) < -0.15 || dist < 0
        ? "↶ " + t("Otoč sa|Turn around")
        : tr.bridge - r.d > 12 && tr.bridge - r.d < 64
          ? "⚠ " + t(surfaces[6])
          : abs(turn) > 0.54
            ? turn > 0
              ? "↱"
              : "↰"
            : "";
    hint.textContent =
      r.outcome === "win"
        ? t("Cieľ!|Finish!")
        : r.outcome
          ? "❄"
          : r.stuck > 1
            ? t("Cúvaj!|Reverse!")
            : warning ||
              (!r.time && !matchMedia("(pointer:coarse)").matches
                ? t(
                    "↑ Plyn    ↓ Brzda    ← → Riadenie|↑ Gas    ↓ Brake    ← → Steer",
                  )
                : "");
  }
  let time = 0,
    acc = 0,
    last = 0;
  function frame(ms: number) {
    requestAnimationFrame(frame);
    let dt = min(0.099, (ms - time) * 0.001);
    time = ms;
    if (paused) return;
    acc += dt;
    while (acc >= 1 / 60 && !paused) {
      acc -= 1 / 60;
      advance(1 / 60);
    }
    if (paused) return;
    draw(dt);
    if (ms - last > 65) {
      last = ms;
      hud();
    }
  }
  requestAnimationFrame(frame);
  return {
    start,
    pause,
    refresh,
    display,
    lights() {
      lamps = !lamps;
    },
    get run() {
      return run;
    },
  };
}
