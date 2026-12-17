import { director } from "./film";
import { challenges, cashPrize, events } from "./journey";
type Options = Equipment & {
  low: boolean;
  mode: number;
  trial: boolean;
  reduced: boolean;
};
import * as T from "three";
import { landscape } from "./world";
import { machine, type Equipment } from "./vehicle";
import { motor, effect, tone, theme, touchdown } from "./sound";
import { Track, Run } from "./rally";
import {
  surfaces,
  finale as finalStage,
  axle,
  chassis,
  replayDistance,
} from "./content";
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
export function create(
  done: (run: Run) => void,
  t: (s: string) => string,
  ready: () => void,
  finale: () => void,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.1, 410),
    rig = machine(scene);
  const film = director(scene, rig, camera);
  let movie = "",
    filmTime = 0,
    garageCanvas: HTMLCanvasElement | undefined,
    spinStart = 0,
    rotatePreview = false;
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
 float veil=smoothstep(.04,.44,n.y)*night;float fold=sin(n.x*8.+sin(n.z*5.)*1.6)*.13+.39;
 c+=vec3(.02,.44,.24)*veil*exp(-abs(n.y-fold)*9.)*(.75+.22*sin(n.x*188.));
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
    smoke: false,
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
  function spray(origin: T.Vector3, celebrate = false, smoke = false) {
    let i = cursor++ % parts.length,
      p = parts[i];
    p.p.copy(origin);
    p.smoke = smoke;
    p.life = smoke ? 0.68 : celebrate ? 1.64 : 0.48;
    let size = celebrate ? 17 : 5;
    p.v.set(
      (Math.random() - 0.5) * size,
      Math.random() * size,
      (Math.random() - 0.5) * size,
    );
    if (smoke) p.v.set(0.35, 2.2 + run.load * 1.35, 0.12);
    dust.setColorAt(
      i,
      new T.Color(
        smoke
          ? run.load > 0.38
            ? 0x465063
            : 0xd5e5f1
          : celebrate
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
    settings: Options;
  type Pose = {
    position: T.Vector3;
    rotation: T.Euler;
    eye: T.Vector3;
    target: T.Vector3;
    time: number;
    wheels: { y: number; rotation: T.Euler }[];
    pivot: number;
    fov: number;
    jets: boolean;
    trackOffset: number;
  };
  let approach: Pose[] = [],
    postRoll = 0;
  let poses: Pose[] = [],
    replay = -1,
    offer = 0,
    flash = 0;
  function toggleReplay() {
    if (!offer || !poses.length || paused) return;
    replay = replay < 0 ? 0 : -1;
    clear();
    motor(-1);
  }
  window.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).id === "replayJump") toggleReplay();
  });
  // Queue one-shot input even if it is released between physics steps.
  let boostRequested = false;
  let keys = new Set<string>(),
    pointers = new Map<number, string>();
  let held = (...codes: string[]) =>
    codes.some((c) => keys.has(c) || Array.from(pointers.values()).includes(c));
  function clear() {
    boostRequested = false;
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
    if (!paused && movie === "end" && ["KeyW", "ArrowUp"].includes(e.code)) {
      keys.add(e.code);
      e.preventDefault();
      return;
    }
    if (paused || movie || run.outcome) return;
    if (e.code === "KeyV" && !e.repeat) {
      toggleReplay();
      return;
    }
    if (replay >= 0) {
      replay = -1;
      instant = true;
    }
    if (
      ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight", "Space"].includes(
        e.code,
      )
    )
      e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight")
      boostRequested = true;
    if (e.code === "KeyL") lamps = !lamps;
    if (e.code === "KeyH")
      tone(settings.mods.includes(5) ? 412 : 195, 0.33, 0.23, "sawtooth");
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("pointerdown", (e) => {
    if (paused || movie === "intro") return;
    let a = (e.target as HTMLElement).closest<HTMLElement>("[data-key]");
    if (a) {
      e.preventDefault();
      if (a.dataset.key === "ShiftLeft") boostRequested = true;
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
  function paintPreview(canvas: HTMLCanvasElement) {
    renderer.render(scene, camera);
    const ctx = canvas.getContext("2d")!;
    // Transparent pixels must replace the last pose as well.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(renderer.domElement, 0, 0);
  }
  function display(
    s: Equipment & { reduced: boolean; low: boolean },
    canvas: HTMLCanvasElement,
  ) {
    spinStart = performance.now();
    rotatePreview = !s.reduced;
    preview = true;
    garageCanvas = canvas;
    film.hide();
    renderer.domElement.hidden = true;
    rig.configure(s);
    car.a.position.set(0, 0, 0);
    car.a.rotation.set(0, 0.17, 0);
    driver.head.rotation.y = 0;
    car.tracks.position.y = 0;
    car.braking.visible = false;
    car.wheels.forEach((wheel, i) => {
      wheel.position.y = i % 2 ? 0.94 : 0.663;
      wheel.rotation.set(0, 0, 0);
      const chain = car.chains.children[i];
      chain.position.copy(wheel.position);
      chain.rotation.copy(wheel.rotation);
    });
    car.lights.visible = true;
    lamp.visible = false;
    driver.arms.forEach((a) => (a.rotation.x = 1.36));
    sun.position.set(-3, 6, -5);
    sun.target.position.set(0, 0, 0);
    sun.color.setHex(0xffecc4);
    sun.intensity = 2.85;
    hemi.intensity = 1.94;
    scene.fog = null;
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(1);
    const scale = s.low ? 1 : 1.5;
    canvas.width = 520 * scale;
    canvas.height = 312 * scale;
    renderer.setSize(canvas.width, canvas.height, false);
    camera.aspect = 520 / 312;
    camera.fov = s.vehicle >= 4 ? 42 : car.plough.visible ? 39 : 35;
    camera.updateProjectionMatrix();
    camera.position.set(-5.65, 4.36, -6.47);
    camera.lookAt(0, s.vehicle >= 4 ? 2 : 1.58, 0);
    if (level) level.root.visible = false;
    dome.visible = dust.visible = lines.visible = snow.visible = false;
    paintPreview(canvas);
  }
  let eye = new V(),
    target = new V(),
    focus = new V(),
    instant = true,
    sky = 0;
  function start(id: number, s: Options, intro = false) {
    movie = intro ? "intro" : "";
    filmTime = 0;
    film.hide();
    driver.arms.forEach((a) => (a.rotation.x = 1.36));
    driver.head.rotation.y = 0;
    theme(
      intro
        ? "intro"
        : id === 2 || id === 4
          ? "woods"
          : id >= 3
            ? "peak"
            : "road",
    );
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
    } else tr = run.track.main;
    run = new Run(tr, s.vehicle, s.kit, s.mode, s.trial, s.gear);
    replay = -1;
    poses = [];
    approach = [];
    postRoll = 0;
    offer = 0;
    flash = 0;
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
  function skip() {
    if (!movie) return;
    const final = movie === "end";
    movie = "";
    film.hide();
    clear();
    motor(-1);
    instant = true;
    snow.visible = true;
    if (final) {
      notified = true;
      done(run);
    } else {
      level.root.visible = true;
      theme("road");
      lamps = true;
      draw(0);
      ready();
    }
  }
  function playFilm(dt: number) {
    const final = movie === "end";
    const pulling = held("KeyW", "ArrowUp");
    if (final && filmTime >= 3 && filmTime < 10) {
      motor(pulling ? 8 : -1, 1, 0, 1, run.vehicle);
      dt = pulling ? dt * 2 : 0;
    }
    filmTime += dt;
    const sub = document.getElementById("subtitle"),
      tow = document.getElementById("tow");
    if (tow) tow.hidden = !(final && filmTime >= 3 && filmTime < 10);
    if (sub)
      sub.textContent = final
        ? filmTime < 3
          ? t(
              "Santa havaroval! Pomôž mu vytiahnuť sane.|Santa crashed! Help him free the sleigh.",
            )
          : filmTime < 10
            ? t("Drž W alebo ↑ • Ťahaj!|Hold W or ↑ • Pull!") +
              " " +
              Math.floor(((filmTime - 3) / 7) * 100) +
              "%"
            : filmTime >= 25
              ? t("Svetlá sa vracajú!|The lights are coming back!")
              : filmTime < 17
                ? t("Hviezda znova žiari!|The star shines again!")
                : t(
                    "Ďakujem, Jurko! Veselé Vianoce!|Thank you, Jurko! Merry Christmas!",
                  )
        : filmTime < 6
          ? t(
              "Štedrý večer. Prečo zhasli všetky svetlá?|Christmas Eve. Why did the lights go out?",
            )
          : filmTime < 15
            ? t("Čo to spadlo pod okno?|What landed by the window?")
            : filmTime < 25
              ? t(
                  "Jurko, niečo sa stalo. Choď po zlatej stope. Vianoce závisia od teba!|Jurko, something has happened. Follow the golden trail. Christmas depends on you!",
                )
              : filmTime < 34
                ? t("Idem na to!|I’m on my way!")
                : "";
    if (filmTime >= (final ? 34 : 42)) {
      skip();
      return;
    }
    level.root.visible = !final && filmTime >= 25;
    snow.visible = !film.frame(filmTime, final, run, settings.reduced);
    dome.position.copy(camera.position);
    snow.position.copy(camera.position);
    for (let i = 1; i < dots.length; i += 3) {
      dots[i] -= dt * 3.35;
      if (dots[i] < -32) dots[i] += 64;
    }

    snowGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function advance(dt: number) {
    if (run.outcome) {
      if (run.outcome === "win" && run.track.id === finalStage && !run.trial) {
        movie = "end";
        filmTime = 0;
        car.flames.visible = false;
        dust.visible = false;
        lamp.visible = false;
        level.root.visible = false;
        lines.visible = false;
        clear();
        finale();
        return;
      }
      ending += dt;
      if (
        !notified &&
        ending > (run.outcome === "win" ? (run.trial ? 0.48 : 1.95) : 1.13)
      ) {
        notified = true;
        done(run);
      }
      return;
    }
    const gear = run.driveGear,
      stars = run.stars,
      gifts = run.gifts;
    let hits = run.hits,
      before = run.coins + run.gifts + run.stars + Number(run.bell);
    const boosting = run.boost,
      broken = run.smashes,
      air = run.air,
      recover = run.recover;
    let event = run.eventTime;
    run.step(
      {
        gas: +held("KeyW", "ArrowUp") - +held("KeyS", "ArrowDown"),
        turn: +held("KeyD", "ArrowRight") - +held("KeyA", "ArrowLeft"),
        brake: held("Space"),
        boost: boostRequested,
      },
      dt,
    );
    boostRequested = false;
    if (gear !== run.driveGear) effect("shift", 0.25);
    if (!boosting && run.boost) effect("ignition");
    if (boosting && !run.boost) effect("cutoff");
    if (broken !== run.smashes) {
      effect(
        ["snowman", "wall"].includes(run.lastBreak!.type) ? "snowman" : "wood",
      );
      for (let j = 0; j < 20; j++)
        spray(car.a.position.clone().add(new V(0, 1.4, 0)));
    }
    if (recover && !run.recover) {
      instant = true;
      lines.count = tire = 0;
      trail.set(0, 0, 0);
    }
    if (!air && run.air) {
      effect("takeoff", 0.42);
      poses = approach;
      approach = [];
      postRoll = 0;
      offer = 0;
    }
    if (run.recover) {
      approach = [];
      postRoll = offer = 0;
    }
    if (air && !run.air && !run.recover && !run.outcome) {
      touchdown(run.impact, chassis[run.vehicle].mass);
      if (!settings.reduced) {
        for (const wheel of car.wheels) {
          const pt = wheel.getWorldPosition(new V());
          pt.y = run.y + 0.1;
          for (let i = 0; i < Math.min(10, run.impact); i++) spray(pt);
        }
        if (run.landing >= replayDistance && !run.trial) postRoll = 0.42;
      }
    }
    offer = Math.max(0, offer - dt);
    if (run.hits !== hits) {
      effect("crash", 0.85);
      document
        .getElementById("damage")
        ?.animate([{ opacity: 1 }, { opacity: 0 }], 400);
    }
    if (event < 0 && run.eventTime >= 0) {
      tone(run.track.id === 6 ? 223 : 987, 0.66);
      setTimeout(() => tone(658, 0.5), 290);
      if (run.track.id === 11) setTimeout(() => tone(880, 0.36), 580);
    }
    if (run.coins + run.gifts + run.stars + Number(run.bell) > before) {
      document.getElementById("loot")?.animate(
        [
          { transform: "scale(1.13)", color: "#ffdc4a" },
          { transform: "scale(1)", color: "#fff" },
        ],
        300,
      );
      for (let i = 0; i < 9; i++)
        spray(car.a.position.clone().add(new V(0, 1.55, 0)), true);
      effect(
        stars !== run.stars ? "star" : gifts !== run.gifts ? "gift" : "coin",
        0.32,
      );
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
    const pt = tr.point(r.x, r.d),
      worldYaw = h + pt.a;
    level.update(r, r.time + ending);
    const body = car.a;
    const motion = settings.reduced || r.air ? 0 : 1;
    const vibration =
      motion *
      (0.006 + r.load * 0.014) *
      sin(performance.now() * 0.001 * (55 + r.rpm * 0.013));
    body.position.set(
      pt.x,
      r.y -
        r.land +
        vibration +
        motion * (r.road === 2 ? 0.04 : 0.012) * sin(r.d * 3) * min(1, v / 8),
      pt.z,
    );
    body.rotation.set(r.pitch, -worldYaw, r.roll, "YXZ");
    if (r.outcome === "fall") {
      body.position.y -= ending ** 2 * 9;
    }
    if (r.outcome === "crash") body.rotation.x += 0.26 * sin(ending * 12);

    car.tracks.position.y = r.land / chassis[r.vehicle].scale;
    car.wheels.forEach((q, i) => {
      q.rotation.order = "YXZ";
      q.rotation.y =
        i % 2 || r.vehicle === 2
          ? 0
          : -r.turn *
            (r.vehicle === 5 ? 0.15 : 0.41) *
            (1 + (i < 2 ? -1 : 1) * r.turn * 0.12);
      q.rotation.x = -r.wheels[i].spin;
      q.position.y = (i % 2 ? axle.rear : axle.front) + r.wheels[i].compression;
      let a = car.chains.children[i];
      a.position.copy(q.position);
      a.rotation.copy(q.rotation);
    });
    driver.head.rotation.y = win ? 0.53 * sin(ending * 5) : -r.turn * 0.43;
    driver.head.rotation.x = motion * (r.transfer * 0.17 + r.land * 0.37);
    driver.arms.forEach(
      (o, i) =>
        (o.rotation.x = win
          ? 2.54 + 0.45 * sin(ending * 11 + i)
          : 1.36 + 0.19 * r.turn * (i ? 1 : -1)),
    );
    car.lights.visible = lamp.visible = lamps;
    car.braking.visible = held("Space", "ArrowDown", "KeyS");
    car.steering.rotation.y = -r.turn * 1.9;
    car.shaft.rotation.z = -r.wheels[1].spin * 2;
    car.pivot.rotation.y = r.vehicle === 5 ? r.turn * 0.26 : 0;
    car.flames.visible = r.boost > 0;
    car.flames.children.forEach(
      (o, i) => (o.scale.z = 0.98 + sin(34 * r.time + i) * 0.22),
    );
    const fog = scene.fog as T.Fog,
      storm = tr.weather(r.d);
    snowGeo.setDrawRange(
      0,
      Math.floor((430 + storm * 2260) * (low ? 0.55 : 1)),
    );
    const lightning = tr.id === 11 && storm > 0.37 && r.time % 11 < 0.19;
    if (lightning && !flash) tone(54, 0.97, 0.34, "triangle");
    flash = lightning ? 1 : 0;
    hemi.intensity = palette[sky][4] + (!settings.reduced ? flash * 1.15 : 0);
    const forkView = max(
      0,
      min(
        1,
        (tr.branchDistance(r.d) + 99) / 33,
        (tr.junctionLength + 26 - tr.branchDistance(r.d)) / 20,
      ),
    );
    const reach = max(
      138 * forkView,
      (sky === 3 ? 171 : 208) * (1 - 0.69 * storm),
    );
    fog.far =
      max(65, reach) +
      (lamps ? (car.lamps.visible ? 38 : 0) + (car.roof.visible ? 32 : 0) : 0);
    fog.near = fog.far * 0.22;
    sun.target.position.copy(body.position).round();
    sun.position.copy(sun.target.position).add(new V(-48, 68, 31));
    if (!r.outcome) motor(v, r.road, r.slip, r.load, r.vehicle, r);
    if (
      !low &&
      !settings.reduced &&
      !r.outcome &&
      Math.random() < dt * (3 + 18 * r.load)
    )
      spray(car.a.localToWorld(new V(0.58, 3.15, -0.66)), false, true);
    if (!r.outcome && v > 1 && !r.air) {
      let mark = trail.distanceTo(body.position) > 0.63;
      if (mark) trail.copy(body.position);
      for (let i of [-1, 1]) {
        if (!r.wheels[i < 0 ? 1 : 3].contact) continue;
        const scale = chassis[r.vehicle].scale;
        let x =
            r.x +
            scale * (cos(h) * i * axle.halfWidth - sin(h) * axle.halfLength),
          d =
            r.d -
            (scale * (sin(h) * i * axle.halfWidth + cos(h) * axle.halfLength)) /
              tr.metric(r.d);
        let at = tr.point(x, d),
          pt = new V(at.x, tr.ground(x, d) + 0.067, at.z);
        if (mark && ![0, 6].includes(r.road)) {
          dummy.position.copy(pt);
          dummy.rotation.set(r.pitch, -worldYaw, r.roll, "YXZ");
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          lines.setMatrixAt(tire++ % 250, dummy.matrix);
          lines.count = min(tire, 250);
          lines.instanceMatrix.needsUpdate = true;
        }
        if (
          (r.road !== 0 || tr.forest(d)) &&
          r.road !== 6 &&
          Math.random() <
            dt * (v * 0.76 + r.slip * 8) * (settings.reduced ? 0.15 : 1)
        )
          spray(pt);
      }
    }
    if (ending && Math.random() < dt * 11) {
      const q = body.position.clone();
      if (win)
        q.add(new V((Math.random() - 0.5) * 19, 2 + Math.random() * 5, -7));
      for (let i = 0; i < 22; i++) spray(q, win);
    }
    let count = 0;
    parts.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt;
        p.p.addScaledVector(p.v, dt);
        if (!p.smoke) p.v.y -= dt * 16;
        dummy.scale.setScalar(min(1.7, max(0.1, p.life * 3)));
        dummy.position.copy(p.p);
        count = i + 1;
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    });
    dust.count = count;
    dust.instanceMatrix.needsUpdate = true;
    // Look over the lip before the tyres leave it. Ease back to the
    // normal perspective by distance, independent of the contact frame.
    let rampView = 0;
    for (const ramp of tr.ramps) {
      const offset = (r.d - ramp.at) * tr.metric(ramp.at);
      rampView = max(
        rampView,
        min(1, (offset + 38) / 26, (ramp.gap + 32 - offset) / 24),
      );
    }
    const lift =
      (settings.reduced ? 0.6 : 1) * max(rampView * 1.65, forkView * 1.35);
    let dist =
        9.55 + lift * 0.54 + (r.vehicle >= 4 ? 1.35 : 0) + min(2, v * 0.083),
      look = worldYaw + (win && tr.id !== finalStage ? ending * 1.45 : 0);
    // Follow the long slope, ignoring ruts and the height of the jump.
    // Look farther over the lip of a descent without losing sight of the hood.
    const facing = cos(h) / tr.metric(r.d);
    const behind = r.d - dist * facing;
    const rise = (tr.elevationAt(r.d + 18 * facing) - tr.elevationAt(r.d)) / 18;
    const crest = max(0, tr.grade(behind) * facing - rise);
    const y =
      max(
        r.y + 1.35,
        tr.elevationAt(behind) + 4.95,
        r.y + 5.23 - dist * rise * 0.83,
      ) +
      min(1.7, crest * 3) +
      lift;
    eye.set(pt.x - dist * sin(look), y, pt.z + dist * cos(look));
    for (const o of tr.obstaclesAt(r.d)) {
      if (abs(o.d - r.d) > 20 || (o.type !== "pine" && o.type !== "house"))
        continue;
      const center = tr.point(o.x, o.d),
        along = (center.x - pt.x) * -sin(look) + (center.z - pt.z) * cos(look);
      if (
        along > 1.8 &&
        along < dist + o.r &&
        abs((center.x - pt.x) * cos(look) + (center.z - pt.z) * sin(look)) <
          o.r + 1.6
      ) {
        eye.lerp(body.position, 0.65);
        eye.y = r.y + 10;
        break;
      }
    }
    if (!settings.reduced)
      eye.y += r.shake * sin(r.time * 96) - r.transfer * 0.66 - r.land * 0.48;
    focus.set(
      pt.x + sin(worldYaw) * 4,
      r.y +
        1.53 +
        rise * 4.65 -
        min(0.8, max(0, r.y - tr.elevationAt(r.d)) * 0.26),
      pt.z - cos(worldYaw) * 4,
    );
    let smooth = instant ? 1 : 1 - Math.exp(-dt * 9.5);
    camera.position.lerp(eye, smooth);
    target.lerp(focus, smooth);
    instant = false;
    camera.lookAt(target);
    camera.fov =
      58 +
      (r.boost && !settings.reduced ? min(10, r.boost * 12) : 0) +
      min(10, v * (settings.reduced ? 0 : 0.39)) +
      (innerWidth < innerHeight ? 13 : 0);
    camera.updateProjectionMatrix();
    dome.position.copy(camera.position);
    snow.position.copy(camera.position);
    for (let i = 0; i < dots.length; i += 3) {
      dots[i] -= dt * (1.5 + storm * 12);
      if (dots[i] < -32) dots[i] += 64;
      dots[i + 1] -= dt * (3 + storm * 6);
      if (dots[i + 1] < -32) dots[i + 1] += 64;
      dots[i + 2] += r.vd * dt;
      if (dots[i + 2] > 32) dots[i + 2] -= 64;
      if (dots[i + 2] < -32) dots[i + 2] += 64;
    }
    if (
      !settings.reduced &&
      !r.trial &&
      !r.recover &&
      (rampView > 0 || r.air || postRoll > 0)
    ) {
      const sample: Pose = {
        position: body.position.clone(),
        rotation: body.rotation.clone(),
        eye: camera.position.clone(),
        time: r.time,
        target: target.clone(),
        fov: camera.fov,
        pivot: car.pivot.rotation.y,
        jets: car.flames.visible,
        trackOffset: car.tracks.position.y,
        wheels: car.wheels.map((w) => ({
          y: w.position.y,
          rotation: w.rotation.clone(),
        })),
      };
      if (r.air || postRoll > 0) {
        if (poses.length < 600) poses.push(sample);
        if (postRoll > 0) {
          postRoll = max(0, postRoll - dt);
          if (!postRoll) offer = 4;
        }
      } else {
        while (approach.length && r.time - approach[0].time > 0.72)
          approach.shift();
        approach.push(sample);
      }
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
    el("gearbox").textContent =
      (r.driveGear < 0 ? "R" : r.driveGear || "L") +
      " · " +
      Math.round(r.rpm / 50) * 50 +
      " RPM";
    const goal = el("challenge");
    if (goal) {
      const state = r.challenge;
      goal.textContent =
        (state.failed ? "✕ " : state.ok ? "✓ " : "🎯 ") +
        t(challenges[tr.id][1]) +
        " " +
        state.progress +
        (state.failed ? " · " : " · +") +
        (state.failed ? 0 : cashPrize(tr.id)) +
        " 🪙";
      goal.style.color = state.failed
        ? "#ffadaa"
        : state.ok
          ? "#80ffd4"
          : "#ffe585";
    }
    const grade = Math.round(tr.grade(r.d) * cos(r.yaw) * 100);
    el("surface").textContent =
      t(surfaces[r.road]) +
      (abs(grade) >= 10 ? (grade > 0 ? " ↗ " : " ↘ ") + abs(grade) + "%" : "");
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
    const turbo = el("boost");
    if (turbo) {
      turbo.textContent =
        "🚀 " +
        (r.boost
          ? r.boost.toFixed(1) + " s"
          : r.recharge
            ? Math.ceil(r.recharge) + " s"
            : matchMedia("(pointer:coarse)").matches
              ? "Turbo"
              : "Shift");
      turbo.style.setProperty(
        "--charge",
        100 * (r.boost ? r.boost / 5 : 1 - r.recharge / 20) + "%",
      );
    }
    el("burst").classList.toggle("fire", r.boost > 0 && !settings.reduced);
    el("replayJump").hidden = !offer || !!r.outcome || r.recover > 0;
    el("feat").textContent = r.recover
      ? t("Návrat|Recovery") + " +" + r.penalty + " s"
      : r.air
        ? "✈ " + r.flight.toFixed(1) + " m"
        : r.messageTime > 0
          ? t(r.message)
          : "";
    let turn =
      tr.slope(r.d + max(36, r.speed * 2.35) * r.profile.warn) - tr.slope(r.d);
    let hint = el("hint");
    let warning =
      cos(r.yaw) < -0.15 || dist < 0
        ? "↶ " + t("Otoč sa|Turn around")
        : tr.deck(tr.bridge) &&
            tr.bridge - r.d > 12 &&
            tr.bridge - r.d < 79 * r.profile.warn
          ? "⚠ " + t(surfaces[6])
          : abs(turn) > 0.29
            ? turn > 0
              ? "↱"
              : "↰"
            : "";
    if (r.eventTime >= 0 && r.eventTime < 5 && !r.trial)
      warning = t(events[tr.id][0]);
    if (r.train) warning = t(events[6][0]);
    if (
      tr.id === 13 &&
      r.d > tr.event - 33 &&
      r.d < tr.event + 63 &&
      r.eventTime > 6
    )
      warning = t("↖ Lavína! Drž sa vľavo.|↖ Avalanche! Keep left.");
    const split = tr.fork - r.d;
    if (
      r.d < tr.bridge &&
      tr.branchDistance(r.d) >= -86 &&
      tr.branchDistance(r.d) < tr.junctionLength &&
      !r.train
    ) {
      const main = t("Hlavná|Main");
      const fast =
        t("Skratka|Shortcut") +
        (tr.main.shortcut!.ramps.some((j) => j.rocket) ? " 🚀" : " 🔔");
      warning =
        "↖ " +
        (tr.side > 0 ? main + "   •   " + fast : fast + "   •   " + main) +
        " ↗";
    }
    const ramp = tr.ramps.find(
      (j) => j.at > r.d && (j.at - r.d) * tr.metric(r.d) < 71,
    );
    hint.style.color = "";
    if (ramp) {
      const danger = r.vd < ramp.minSpeed - 2;
      const align = abs(r.x + (r.vx * ramp.gap) / max(1, r.vd)) > 2.65;
      const fast = r.vd > ramp.minSpeed + 3.5;
      hint.style.color = danger
        ? "#ff938c"
        : align || fast || r.vd < ramp.minSpeed
          ? "#ffd766"
          : "#7fffc1";
      warning =
        (ramp.rocket ? "🚀 " : "↗ ") +
        ramp.gap +
        " m · " +
        Math.ceil(ramp.minSpeed * 3.6) +
        " km/h · " +
        t(
          align
            ? "Zarovnaj sa|Line up"
            : fast
              ? "Pribrzdi|Ease off"
              : r.vd < ramp.minSpeed
                ? "Pridaj|Speed up"
                : "Drž rýchlosť|Hold speed",
        );
    }
    if (!ramp && !r.train && split > 78 && abs(turn) > 0.6 && r.speed > 11)
      warning = (turn > 0 ? "↱ " : "↰ ") + t("Brzdi!|Brake!");
    if (!ramp && r.d > tr.merge && abs(turn) > 0.55 && r.speed > 11)
      warning = (turn > 0 ? "↱ " : "↰ ") + t("Brzdi!|Brake!");
    if (tr.fast)
      el("meters").textContent =
        "↯ " +
        Math.ceil((tr.merge - r.d) * tr.scale + tr.length - tr.merge) +
        " m";
    if (tr.road(r.d + 48) === 3 && r.road !== 3 && !warning)
      warning = "❄ " + t(surfaces[3]);
    if (r.track.id === 0 && r.time > 4 && r.time < 9)
      warning = t("Spomaľ pred zákrutou • ↓|Brake before the turn • ↓");
    if (r.bell) el("loot").textContent += " 🔔";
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
    let dtReal = (ms - time) * 0.001,
      dt = min(0.099, dtReal);
    time = ms;
    if (preview) {
      if (rotatePreview && garageCanvas?.isConnected && !document.hidden) {
        car.a.rotation.y = 0.17 + (ms - spinStart) * ((2 * PI) / 15000);
        paintPreview(garageCanvas);
      }
      return;
    }
    if (paused) return;
    if (movie) {
      if (!document.hidden) playFilm(min(0.97, dtReal));
      return;
    }
    if (replay >= 0 && poses.length) {
      const pose = poses[Math.floor(replay)];
      car.a.position.copy(pose.position);
      car.a.rotation.copy(pose.rotation);
      car.pivot.rotation.y = pose.pivot;
      car.flames.visible = pose.jets;
      car.tracks.position.y = pose.trackOffset;
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
      car.wheels.forEach((w, i) => {
        w.position.y = pose.wheels[i].y;
        w.rotation.copy(pose.wheels[i].rotation);
        car.chains.children[i].position.copy(w.position);
        car.chains.children[i].rotation.copy(w.rotation);
      });
      camera.position.copy(pose.eye);
      camera.lookAt(pose.target);
      renderer.render(scene, camera);
      document.getElementById("feat")!.textContent = t(
        "Spomalený záber • V|Slow motion • V",
      );
      const next = poses[Math.floor(replay) + 1];
      replay += min(
        1,
        (dt * 0.48) /
          max(1 / 240, (next?.time ?? pose.time + 1 / 60) - pose.time),
      );
      if (replay >= poses.length) {
        replay = -1;
        instant = true;
        offer = 0;
      }
      return;
    }
    acc += dt;
    while (acc >= 1 / 60 && !paused && !movie) {
      acc -= 1 / 60;
      advance(1 / 60);
    }
    if (paused || movie) return;
    draw(dt);
    if (ms - last > 65) {
      last = ms;
      hud();
    }
  }
  requestAnimationFrame(frame);
  return {
    start,
    skip,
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
