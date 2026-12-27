import { touchHud } from "./drivingHud";
import { setCoinText } from "./currency";
import { cameraLook } from "./cameraLook";
import { clearingGoal } from "./plough";
import { clearChime } from "./sound";
import { freeRide } from "./freeRide";
import { wagon, loadingBays } from "./wagon.ts";
import {
  towPose,
  blendTow,
  prepareJob,
  trailers,
  type Tow,
} from "./trailers.ts";
import { hydraulic, roadsideSound } from "./sound";
import { snowfall, visibility } from "./weather.ts";
import { RenderPose, Ring, stepSeconds } from "./motion.ts";
import { EnvironmentSystem } from "./environment";
import { RenderPipeline } from "./graphics.ts";
import { CameraController } from "./camera";
import type { Preferences } from "./profiles";
import { assets } from "./assets";
export { assets };
import { garage } from "./garage";
import { powder } from "./powder";
import { director } from "./film";
import { challenges, cashPrize, events } from "./journey";
type Options = Equipment &
  Preferences & {
    low: boolean;
    mode: number;
    trial: boolean;
    reduced: boolean;
  };
import * as T from "three";
import { landscape } from "./world";
import { cannon } from "./cannon";
import { tankId } from "./content.ts";
import { machine, type Equipment } from "./vehicle";
import {
  starter,
  cannonSound,
  contact as contactSound,
  forestCue,
  pickupCue,
  motor,
  effect,
  tone,
  theme,
  touchdown,
} from "./sound";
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
  [0x010419, 0x182446, 0x7198e8, 0.093, 0.108],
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
  const pipeline = new RenderPipeline(renderer),
    viewpoint = new CameraController(camera, rig, scene);
  const lookInput = cameraLook(renderer.domElement);
  const film = director(scene, rig, camera);
  const powderFX = powder(scene, rig);
  let bay: ReturnType<typeof garage> | undefined;
  let trailer: ReturnType<typeof wagon> | undefined,
    bays: ReturnType<typeof loadingBays> | undefined;
  const hitch = towPose(),
    replayHitch = towPose(),
    pin = new V(),
    loadingEye = new V(),
    loadingTarget = new V();
  function hitchSetup(opt?: Tow) {
    trailer?.dispose();
    trailer = opt ? wagon(scene, opt) : undefined;
  }
  let azimuth = 0.17,
    zoom = 1,
    spin = true,
    resizeBay: (() => void) | undefined;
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
  const skySystem = new EnvironmentSystem(),
    { dome, uniforms } = skySystem;
  // Draw the sky after opaque geometry to skip covered sky fragments.
  dome.renderOrder = 20;
  scene.add(dome);
  const snowfallFX = snowfall(),
    snow = snowfallFX.points;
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
  const particleColor = new T.Color();
  let cursor = 0;
  dust.frustumCulled = false;
  scene.add(dust);
  const contact = new T.Mesh(
    new T.CircleGeometry(1, 28),
    new T.MeshBasicMaterial({
      color: 0x182338,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  contact.rotation.x = -Math.PI * 0.5;
  contact.scale.set(1.63, 2.38, 1);
  scene.add(contact);
  contact.visible = false;
  function spray(
    origin: T.Vector3,
    celebrate = false,
    smoke = false,
    sparkle = false,
  ) {
    let i = cursor++ % parts.length,
      p = parts[i];
    p.p.copy(origin);
    p.smoke = smoke;
    p.life = sparkle ? 0.68 : smoke ? 0.68 : celebrate ? 1.64 : 0.48;
    let size = sparkle ? 9 : celebrate ? 17 : 5;
    p.v.set(
      (Math.random() - 0.5) * size,
      Math.random() * size,
      (Math.random() - 0.5) * size,
    );
    if (smoke) p.v.set(0.35, 2.2 + run.load * 1.35, 0.12);
    dust.setColorAt(
      i,
      particleColor.setHex(
        sparkle
          ? i % 2
            ? 0xffc72b
            : 0xfff0a3
          : smoke
            ? run.load > 0.38
              ? 0x465063
              : 0xd5e5f1
            : celebrate
              ? [0xff3345, 0xffcc00, 0x69ffdf, 0xef79ff][i % 4]
              : run.road === 4
                ? 0x825035
                : run.road === 2
                  ? 0xa38e79
                  : 0xffffff,
      ),
    );
    dust.instanceColor!.needsUpdate = true;
  }
  let roam: ReturnType<typeof freeRide> | undefined,
    exploring = false;
  let level: ReturnType<typeof landscape>,
    run: Run,
    low = false,
    paused = true,
    preview = false,
    lamps = false,
    idleTime = 0,
    ending = 0,
    notified = false,
    settings: Options;
  let motionPose: RenderPose;
  const newPose = () => ({
    position: new V(),
    rotation: new T.Euler(),
    time: 0,
    d: 0,
    x: 0,
    wheels: car.wheels.map(() => ({
      y: 0,
      rotation: new T.Euler(),
      film: new T.Vector2(),
    })),
    aim: new V(),
    bogies: new Float32Array(6),
    pivot: 0,
    fov: 0,
    jets: false,
    coating: 0,
    snow: powderFX.snapshot(),
    steering: 0,
    pitch: 0,
    lean: 0,
    damage: 0,
    braking: false,
    plough: 0,
    bladeAngle: 0,
    tow: towPose(),
    towAir: false,
  });
  const approach = new Ring(48, newPose),
    poses = new Ring(600, newPose);
  let impactClip = false,
    postRoll = 0,
    replay = -1,
    offer = 0,
    flash = 0;
  function toggleReplay() {
    if (
      !offer ||
      !poses.length ||
      paused ||
      settings.reduced ||
      settings.visual.replays === false ||
      run.trial
    )
      return;
    replay = replay < 0 ? 0 : -1;
    instant = true;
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
  function held(...codes: string[]) {
    for (const code of codes) if (keys.has(code)) return true;
    for (const code of pointers.values()) if (codes.includes(code)) return true;
    return false;
  }
  const gun = cannon(scene, rig, lookInput, held, cannonSound);
  const glints = new Map<string, Animation>();
  function resetGlints() {
    for (const a of glints.values()) a.cancel();
    glints.clear();
  }
  function clear() {
    resetGlints();
    lookInput.clearFire();
    boostRequested = false;
    keys.clear();
    pointers.clear();
    document
      .querySelectorAll(".held")
      .forEach((e) => e.classList.remove("held"));
  }
  function quality(s: Preferences) {
    pipeline.configure(s, scene, sun);
    low = pipeline.profile.rank === 0;
    powderFX.setBudget(pipeline.profile.particles);
    level?.masks.forEach((m) => (m.detail.value = pipeline.profile.rank));
  }
  function refresh(s: Options) {
    settings = s;
    if (s.reduced || s.visual.replays === false) {
      offer = postRoll = 0;
      replay = -1;
      approach.clear();
      poses.clear();
    }
    const surface = rig.finish.coat.value.clone();
    quality(s);
    if (sky === 3) scene.environmentIntensity = low ? 0 : 0.038;
    rig.configure(s);
    rig.finish.coat.value.copy(surface);
    resize();
    instant = true;
  }
  function pause(value: boolean) {
    paused = value;
    if (!value) {
      instant = true;
      acc = 0;
    }
    clear();
    if (value) motor(-1);
  }
  function horn() {
    if (paused || movie || replay >= 0 || run.outcome || run.job?.phase) return;
    level.life.honk(run.time + idleTime);
    tone(settings.mods.includes(5) ? 412 : 195, 0.33, 0.23, "sawtooth");
  }
  function angle() {
    blade(true);
  }
  function blade(changeAngle = false) {
    if (
      paused ||
      movie ||
      replay >= 0 ||
      !run.equippedBlade ||
      run.outcome ||
      run.recover ||
      run.job?.phase
    )
      return;
    if (changeAngle) run.cycleAngle();
    else run.toggleBlade();
    hydraulic(!run.lowering);
  }
  function transfer() {
    const job = run.job;
    if (
      paused ||
      movie ||
      replay >= 0 ||
      !job ||
      (!job.phase && !job.canPark(run))
    )
      return;
    if (!job.phase) hydraulic(!job.loaded);
    job.action(run);
    clear();
    instant = true;
  }
  window.addEventListener("keydown", (e) => {
    if (
      e.code === "KeyF" &&
      !e.repeat &&
      document.querySelector("#tankFire") &&
      !document.querySelector("#rideOverlay:not([hidden])")
    )
      lookInput.requestFire();
    if (exploring) {
      if (!e.repeat) roam!.key(e.code);
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
      keys.add(e.code);
      return;
    }
    if (!paused && movie === "end" && ["KeyW", "ArrowUp"].includes(e.code)) {
      keys.add(e.code);
      e.preventDefault();
      return;
    }
    if (paused || movie || run.outcome) return;
    if (e.code === "KeyP" || e.code === "KeyB" || e.code === "KeyE") {
      e.preventDefault();
      if (!e.repeat)
        (e.code === "KeyP" ? blade : e.code === "KeyB" ? angle : transfer)();
      return;
    }
    if (run.job?.phase) return;
    if (e.code === "KeyV" && !e.repeat) {
      toggleReplay();
      return;
    }
    if (e.code === "KeyC") return;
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
    if (e.code === "KeyH") horn();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("pointerdown", (e) => {
    if (!exploring && (paused || movie === "intro")) return;
    let a = (e.target as HTMLElement).closest<HTMLElement>("[data-key]");
    if (a) {
      e.preventDefault();
      if (a.dataset.key === "ShiftLeft") boostRequested = true;
      if (a.dataset.key === "KeyF") lookInput.requestFire();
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
    if (preview) {
      if (garageCanvas?.isConnected) resizeBay?.();
      return;
    }
    pipeline.resize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", resize);
  const { car, lamp, driver } = rig;
  function paintPreview(canvas: HTMLCanvasElement) {
    car.a.rotation.y = azimuth;
    const offset = trailer ? 3.22 : rig.tank?.model.visible ? -0.84 : 0;
    car.a.position.set(-sin(azimuth) * offset, 0, -cos(azimuth) * offset);
    bay!.shadow.position.set(car.a.position.x, 0.009, car.a.position.z);
    if (trailer) {
      car.pivot.localToWorld(pin.set(0, 0.76, 2.31));
      trailer.draw(
        { ...towPose(), x: pin.x, y: pin.y, z: pin.z, yaw: -azimuth },
        trailer.option.loaded,
      );
    }
    bay!.animate(rotatePreview ? performance.now() * 0.001 : 0);
    bay!.shadow.rotation.z = azimuth;
    pipeline.render(scene, camera, 8.6);
    const ctx = canvas.getContext("2d")!;
    // Transparent pixels must replace the last pose as well.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(renderer.domElement, 0, 0);
  }
  function display(
    s: Equipment & Preferences & { reduced: boolean; low: boolean },
    canvas: HTMLCanvasElement,
  ) {
    if (!preview) {
      azimuth = 0.17;
      zoom = 1;
      spin = !s.reduced;
    }
    spinStart = performance.now();
    rotatePreview = !s.reduced && spin;
    quality(s);
    viewpoint.set(false);
    contact.visible = false;
    bay ??= garage(scene);
    bay.room.visible = true;
    bay.extend(!!s.tow);
    powderFX.reset();
    gun.reset();
    preview = true;
    garageCanvas = canvas;
    film.hide();
    renderer.domElement.hidden = true;
    rig.configure(s);
    if (s.tow && (!trailer || trailer.option.index !== s.tow.index)) {
      azimuth = -0.55;
      zoom = 1;
    }
    hitchSetup(s.tow);
    car.a.position.set(0, 0, 0);
    car.a.rotation.set(0, 0.17, 0);
    driver.head.rotation.set(0, 0, 0);
    driver.express(1);

    car.braking.visible = false;
    car.lights.visible = true;
    lamp.visible = false;
    driver.arms.forEach((a) => (a.rotation.x = 1.36));
    sun.position.set(-3, 6, -5);
    sun.target.position.set(0, 0, 0);
    hemi.color.setHex(0xfffaff);
    sun.color.setHex(0xffecc4);
    sun.intensity = 2.85;
    scene.environmentIntensity = pipeline.profile.rank ? 0.42 : 0;
    hemi.intensity = 1.94;
    scene.fog = null;

    renderer.setPixelRatio(1);
    const scale = s.low ? 1 : min(2, Math.max(1.4, devicePixelRatio));
    let fov = 40;
    resizeBay = () => {
      const bounds = canvas.getBoundingClientRect();
      const factor = min(
        scale,
        pipeline.profile.height / Math.max(1, bounds.height),
        (pipeline.profile.height * 16) / 9 / Math.max(1, bounds.width),
      );
      canvas.width = Math.max(300, Math.round(bounds.width * factor));
      canvas.height = Math.max(162, Math.round(bounds.height * factor));
      renderer.setSize(canvas.width, canvas.height, false);
      camera.aspect = canvas.width / canvas.height;
      fov =
        (s.vehicle >= 4 ? 46 : car.plough.visible ? 43 : 40) *
        Math.max(1, 1.36 / camera.aspect);
      if (s.setups?.[s.vehicle]?.some((a) => a.size === 2 || a.tyre === 5))
        fov += 3;
      camera.position.set(-5.65, 4.36, -6.47);
      if (s.tow) {
        camera.position.set(-10.2, 6.6, -10.65);
        fov = 42 * max(1, 1.42 / camera.aspect);
      }
      if (s.vehicle === tankId) {
        camera.position.set(-7.35, 4.52, -8.25);
        fov = (car.plough.visible ? 55 : 47) * max(1, 1.36 / camera.aspect);
      }
      camera.lookAt(
        0,
        s.vehicle === tankId
          ? car.plough.visible
            ? 0.8
            : 1.32
          : s.vehicle >= 4
            ? 1.99
            : 1.62,
        0,
      );
      repaint();
    };
    function repaint() {
      camera.fov = Math.min(80, fov / zoom);
      camera.updateProjectionMatrix();
      paintPreview(canvas);
    }
    let drag: number | undefined;
    canvas.onpointerdown = (e) => {
      drag = e.clientX;
      canvas.setPointerCapture(e.pointerId);
      rotatePreview = spin = false;
    };
    canvas.onpointermove = (e) => {
      if (drag === undefined) return;
      azimuth += (e.clientX - drag) * 0.014;
      drag = e.clientX;
      repaint();
    };
    canvas.onpointerup = canvas.onlostpointercapture = () => {
      drag = undefined;
    };
    function angle(cmd: string) {
      if (cmd === "in" || cmd === "out")
        zoom = max(0.78, min(1.8, zoom + (cmd === "in" ? 0.17 : -0.17)));
      else if (cmd === "spin") {
        rotatePreview = spin = !spin && !s.reduced;
        spinStart = performance.now();
      } else {
        rotatePreview = spin = false;
        azimuth =
          (
            {
              front: 0.72,
              side: -0.85,
              rear: 3.86,
              close: -0.22,
              wheel: -0.93,
              seat: 2.41,
              tool: 0.64,
            } as Record<string, number>
          )[cmd] ?? 0.17;
        zoom = ["wheel", "seat", "close", "tool"].includes(cmd) ? 1.43 : 1;
        camera.lookAt(
          0,
          cmd === "seat"
            ? 2.45
            : cmd === "wheel" || cmd === "tool"
              ? 0.92
              : 1.62,
          0,
        );
      }
      repaint();
    }
    canvas.onwheel = (e) => {
      e.preventDefault();
      angle(e.deltaY < 0 ? "in" : "out");
    };
    canvas
      .parentElement!.querySelectorAll<HTMLButtonElement>("[data-view]")
      .forEach((b) => (b.onclick = () => angle(b.dataset.view!)));
    canvas.onkeydown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        rotatePreview = spin = false;
        azimuth += e.key === "ArrowLeft" ? -0.22 : 0.22;
        repaint();
      }
    };
    if (level) level.root.visible = false;
    dome.visible = dust.visible = snow.visible = false;
    resizeBay();
  }
  let eye = new V(),
    target = new V(),
    focus = new V(),
    instant = true,
    sky = 0;
  function start(
    id: number,
    s: Options,
    intro = false,
    practice = false,
    job = -1,
    drive?: import("./kykula").Drive,
  ) {
    if (bay) bay.room.visible = false;
    lookInput.reset();
    powderFX.reset();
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
    resizeBay = undefined;
    garageCanvas = undefined;
    preview = false;
    renderer.domElement.hidden = false;
    settings = s;
    quality(s);
    rig.configure(s);
    let tr: Track;
    if (
      !level ||
      job >= 0 ||
      run.job ||
      run.track.id !== id ||
      run.track.drive?.style !== drive ||
      run.track.practice !== practice ||
      (!practice && run.trial !== s.trial)
    ) {
      level?.dispose();
      tr = new Track(id, undefined, practice, drive);
      tr.layout(s.trial);
      if (job >= 0) prepareJob(tr);
      level = landscape(tr);
      scene.add(level.root);
    } else tr = run.track.main;
    run = new Run(
      tr,
      s.vehicle,
      s.kit,
      practice ? 0 : s.mode,
      practice || s.trial,
      s.gear,
      s.setups?.[s.vehicle],
      s.tow,
      job,
    );
    gun.reset();
    level.life.reset(roadsideSound);
    hitchSetup(run.tow?.config);
    bays = run.job ? loadingBays(level.root, run) : undefined;
    replay = -1;
    motionPose = new RenderPose(run);
    impactClip = false;
    poses.clear();
    approach.clear();
    postRoll = 0;
    offer = 0;
    flash = 0;
    level.root.visible = true;
    instant = true;
    idleTime = 0;
    ending = 0;
    notified = false;
    for (let p of parts) p.life = 0;
    dust.count = parts.length;
    cursor = 0;
    viewpoint.set(false);
    level.spray.reset();
    for (const m of level.masks) {
      m.reset(pipeline.profile.rank);
    }
    contact.visible = false;
    dome.visible = dust.visible = snow.visible = true;
    resize();

    sky = tr.spec.sky;
    lamps = sky >= 2;
    const [high, horizon, c, intensity, ambient] = palette[sky];
    uniforms.high.value.setHex(high);
    uniforms.low.value.setHex(horizon);
    uniforms.night.value = sky === 3 ? 1 : 0;
    scene.environmentIntensity = pipeline.profile.rank
      ? sky === 3
        ? 0.038
        : 0.42
      : 0;

    scene.fog = new T.Fog(horizon, 42, 188);
    hemi.color.setHex(sky === 3 ? 0x9dbeff : 0xfffaff);
    sun.color.setHex(c);
    sun.intensity = intensity;
    hemi.intensity = ambient;
    snowfallFX.uniforms.drift.value.setScalar(0);
    uniforms.whiteout.value = 0;
    pause(false);
    if (!intro) starter(run.vehicle);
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
      if (filmTime < 34.5) starter(run.vehicle);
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
            ? t(touchHud() ? "Drž plyn • Ťahaj!|Hold accelerate • Pull!" : "Drž W alebo ↑ • Ťahaj!|Hold W or ↑ • Pull!") +
              " " +
              Math.floor(((filmTime - 3) / 7) * 100) +
              "%"
            : filmTime >= 25
              ? t(
                  "Svetlá svietia a snehuliaci sa opäť usmievajú!|The lights are back and the snowmen are smiling again!",
                )
              : filmTime < 17
                ? t(
                    "Hviezda žiari! Čaro je zlomené!|The star shines again! The spell is broken!",
                  )
                : t(
                    "Ďakujem, Jurko! Veselé Vianoce!|Thank you, Jurko! Merry Christmas!",
                  )
        : filmTime < 6
          ? t(
              "Štedrý večer. Nad dedinkou žiari Vianočná hviezda.|Christmas Eve. The Christmas Star shines over the village.",
            )
          : filmTime < 12
            ? t(
                "Hviezda sa rozbila a svetlá zhasli!|The star shattered and the lights went out!",
              )
            : filmTime < 24
              ? t(
                  "Jurko, iskry prebudili snežných zombíkov! Ukradli darčeky. Sleduj zlatú stopu!|Jurko, the sparks woke the snow zombies! They took the gifts. Follow the golden trail!",
                )
              : filmTime < 32
                ? t(
                    "Nájdem úlomky a zlomím čaro!|I’ll find the pieces and break the spell!",
                  )
                : "";
    if (filmTime >= (final ? 34 : 42)) {
      skip();
      return;
    }
    level.root.visible = !final && filmTime >= 24;
    uniforms.whiteout.value = 0;
    snow.visible = !film.frame(filmTime, final, run, settings.reduced);
    uniforms.clock.value = settings.reduced ? 0 : filmTime;
    uniforms.aurora.value = final ? 0.98 : 0.23;
    dome.position.copy(camera.position);
    snowfallFX.update(
      dt,
      filmTime,
      0.31,
      0,
      0,
      0,
      pipeline.profile.rank,
      settings.reduced,
      true,
    );
    pipeline.render(scene, camera, filmTime < 15 ? 10 : 6);
  }
  function advance(dt: number) {
    if (run.outcome) {
      gun.fx.visible = false;
      run.impacts.length = 0;
      if (run.outcome === "win" && run.track.drive && !run.trial && !notified) {
        movie = "end";
        if (trailer) trailer.root.visible = false;
        powderFX.reset();
        filmTime = 0;
        car.flames.visible = false;
        dust.visible = false;
        rig.second.visible = lamp.visible = false;
        level.root.visible = false;
        viewpoint.set(false);
        contact.visible = false;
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
      hits = run.hits;
    const boosting = run.boost,
      air = run.air,
      recover = run.recover;
    const transferring = run.job?.phase,
      previousLane = run.track;
    let event = run.eventTime;
    motionPose.capture();
    run.step(
      {
        gas: +held("KeyW", "ArrowUp") - +held("KeyS", "ArrowDown"),
        turn: +held("KeyD", "ArrowRight") - +held("KeyA", "ArrowLeft"),
        brake: held("Space"),
        boost: boostRequested,
      },
      dt,
    );
    if (run.vehicle === tankId) lookInput.step(dt, held);
    gun.step(run, dt, settings.reduced);
    boostRequested = false;
    const terrain = level.masks[Number(run.track.fast)];
    const before = clearedArea();
    if (transferring && run.job?.phase) {
      const count = [3, 2, 3, 1][run.job.index];
      const u = run.job.progress * count;
      if (Math.floor(u + 0.12) !== Math.floor(u + 0.12 - (dt * count) / 3.6))
        effect("shift", 0.36);
    }
    if (transferring && !run.job?.phase) {
      instant = true;
      tone(880, 0.22, 0.11);
      clear();
    }
    for (let i = 0; i < level.masks.length; i++) {
      const mask = level.masks[i],
        lane = i ? run.track.main.shortcut! : run.track.main;
      if (previousLane !== run.track || recover || run.recover)
        mask.disconnect();
      if (
        !transferring &&
        !recover &&
        !run.recover &&
        run.time > 0 &&
        !run.outcome
      )
        mask.age(lane, run.d);
      if (!transferring && !recover && !run.recover) {
        if (mask === terrain) mask.step(run);
        else mask.trail(run, lane);
      }
      mask.flush();
    }
    if (
      Math.floor(before / clearingGoal) <
      Math.floor(clearedArea() / clearingGoal)
    ) {
      run.award("Cesta odhrnutá! +100|Road cleared! +100", 100);
      clearChime();
    }
    level.spray.step(run, terrain, settings.reduced);
    if (gear !== run.driveGear) effect("shift", 0.25);
    if (!boosting && run.boost) effect("ignition");
    if (boosting && !run.boost) effect("cutoff");
    if (run.combo.celebrated === run.time && run.impacts.length) {
      const base = 480 + run.combo.hits * 52;
      tone(base, 0.18, 0.12);
      setTimeout(() => tone(base * 1.25, 0.25, 0.12), 85);
      if (!settings.reduced && !settings.cockpit) {
        const point = trunk.set(
          car.a.position.x,
          run.y + 2.6,
          car.a.position.z,
        );
        for (let i = 0; i < 12; i++) spray(point, true, false, true);
      }
    }
    for (const cue of run.warnings) forestCue(cue.side, cue.step);
    for (const hit of run.contacts) {
      contactSound(hit);
      level.life.hit(hit, run.track, run.time + idleTime);
    }
    for (const hit of run.impacts) {
      if (
        hit.o.kind &&
        hit.o.kind !== "friend" &&
        (hit.speed > 10 ||
          (hit.o.member && run.combo.hits >= 2) ||
          (impactClip && postRoll > 0)) &&
        !run.trial &&
        !settings.reduced &&
        settings.visual.replays !== false
      ) {
        if (!impactClip || !postRoll) poses.take(approach);
        impactClip = true;
        offer = 0;
        postRoll = hit.o.member && hit.speed < 3 ? 2.5 : 1.36;
      }
      if (hit.o.kind || hit.o.type === "wall")
        powderFX.emit(run, hit, low, settings.reduced);
      else {
        const point = run.track.point(hit.x, hit.o.d);
        for (let j = 0; j < 12; j++)
          spray(new V(point.x, run.y + 0.79, point.z));
      }
    }
    if (recover && !run.recover) {
      instant = true;
      viewpoint.set(false);
    }
    if (!air && run.air) {
      effect("takeoff", 0.42);
      poses.take(approach);
      impactClip = false;
      postRoll = 0;
      offer = 0;
    }
    if (run.recover) {
      approach.clear();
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
        if (
          run.landing >= replayDistance &&
          !run.trial &&
          settings.visual.replays !== false
        )
          postRoll = 0.42;
      }
    }
    offer = Math.max(0, offer - dt);
    if (run.hits !== hits) {
      document
        .getElementById("damage")
        ?.animate([{ opacity: 1 }, { opacity: 0 }], 400);
    }
    if (event < 0 && run.eventTime >= 0) {
      tone(run.track.id === 6 ? 223 : 987, 0.66);
      setTimeout(() => tone(658, 0.5), 290);
      if (run.track.id === 11) setTimeout(() => tone(880, 0.36), 580);
    }
    if (run.recover) resetGlints();
    for (const { item, lane, point } of run.collected) {
      const target =
        item.type === 4
          ? "health"
          : item.type === 5 && run.gear.includes(1)
            ? "boost"
            : item.type === 6
              ? "challenge"
              : "loot";
      const hud =
        document.getElementById(target) ?? document.getElementById("loot");
      if (hud) {
        glints.get(target)?.cancel();
        const bright = {
          color: "#fff9cc",
          filter: "drop-shadow(0 0 6px #ffbc29)",
        };
        glints.set(
          target,
          hud.animate(
            settings.reduced
              ? [bright, bright]
              : [
                  bright,
                  { ...bright, transform: "scale(1.09)" },
                  { filter: "none" },
                ],
            settings.reduced ? 180 : 330,
          ),
        );
      }
      if (!settings.cockpit && !settings.reduced) {
        trunk.set(point.x, lane.ground(item.x, item.d) + 1.2, point.z);
        for (let i = 0; i < 9; i++) spray(trunk, true);
      }
      pickupCue(item.type);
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
  const nightFog = new T.Color(0x485a76),
    dayFog = new T.Color(0xc9deec),
    summitFog = new T.Color(0x9eb7d1);
  const trunk = new V(),
    offsetSun = new V(-48, 68, 31);
  function draw(dt: number, alpha = 1) {
    if (instant) motionPose.capture();
    let r = motionPose.sample(alpha),
      tr = r.track,
      v = r.speed,
      win = r.outcome === "win",
      h = r.yaw;
    const pt = tr.point(r.x, r.d),
      worldYaw = h + pt.a;
    const cockpit =
      r.vehicle !== tankId &&
      settings.cockpit &&
      !r.outcome &&
      !movie &&
      !r.job?.phase;
    if (!r.time) idleTime += dt;
    level.update(
      r,
      r.time + ending,
      pipeline.profile.trees,
      settings.reduced,
      false,
      r.d,
      r.x,
      cockpit,
      r.time + idleTime,
    );
    const body = car.a;
    const motion = settings.reduced || r.air ? 0 : 1;
    const vibration = motion * (0.006 + r.load * 0.014) * sin(r.time * 56);
    body.position.set(
      pt.x,
      r.y -
        r.land +
        vibration * 0.4 +
        motion * (r.road === 2 ? 0.04 : 0.012) * sin(r.d * 3) * min(1, v / 8),
      pt.z,
    );
    body.rotation.set(r.pitch, -worldYaw, r.roll, "YXZ");
    if (r.outcome === "fall") {
      body.position.y -= ending ** 2 * 9;
    }
    if (r.outcome === "crash") body.rotation.x += 0.26 * sin(ending * 12);

    rig.poseWheels(r);
    driver.head.rotation.y = win
      ? 0.53 * sin(ending * 5)
      : -r.turn * 0.43 +
        (!r.time && motion ? 0.21 * sin(performance.now() * 0.0015) : 0);
    driver.head.rotation.x = motion * (r.transfer * 0.17 + r.land * 0.37);
    driver.arms.forEach(
      (o, i) =>
        (o.rotation.x = win
          ? 2.54 + 0.45 * sin(ending * 11 + i)
          : 1.36 + 0.19 * r.turn * (i ? 1 : -1)),
    );
    const beamYaw =
      worldYaw +
      rig.headlights(
        lamps,
        pipeline.profile.rank,
        sky === 3,
        r.turn,
        tr.bend(r.d + 9),
        tr.grade(r.d + 11) - Math.tan(r.pitch),
        r.road,
      );
    for (const mask of level.masks) {
      mask.beam.value.set(pt.x, pt.z, sin(beamYaw), -cos(beamYaw));
      mask.reach.value = sky === 3 && lamps ? lamp.distance : 0;
    }
    car.braking.visible = held("Space", "ArrowDown", "KeyS");
    car.steering.rotation.y = -r.turn * 1.9;
    car.shaft.rotation.z = -r.wheels[1].spin * 2;
    car.pivot.rotation.y = r.vehicle === 5 ? r.turn * 0.26 : 0;
    rig.wheels();
    rig.animate(
      r.time,
      r.rpm,
      r.vd,
      r.land,
      !settings.reduced,
      dt,
      vibration * 0.6,
    );

    if (r.equippedBlade)
      rig.liftBlade(0.72 * r.bladeLift + max(0, r.land * 0.35), r.bladeAngle);
    if (trailer && r.tow) {
      const z = r.tow;
      blendTow(hitch, z.prev, z.current, instant || r === run ? 1 : alpha);
      car.pivot.localToWorld(pin.set(0, 0.76, 2.31));
      hitch.x = pin.x;
      hitch.y = pin.y;
      hitch.z = pin.z;
      trailer.root.visible = !movie;
      trailer.draw(
        hitch,
        z.config.loaded,
        r.job?.phase,
        r.job?.progress,
        z.air,
      );
      bays?.(r.time, settings.reduced);
    }
    driver.express(
      r.time,
      r.air || r.boost || win || powderFX.surprise
        ? 1
        : Math.min(1, Math.abs(r.kick) * 5),
      powderFX.surprise,
    );
    driver.a.rotation.z = -r.turn * motion * 0.085;
    driver.a.rotation.x = r.transfer * motion * 0.14;
    contact.visible = !r.air && !r.outcome;
    contact.scale.set(
      r.vehicle === tankId ? 1.94 : 1.63,
      r.vehicle === tankId ? 3.1 : 2.38,
      1,
    );
    contact.position.set(pt.x, tr.ground(r.x, r.d) + 0.053, pt.z);
    contact.rotation.set(r.pitch - Math.PI / 2, -worldYaw, 0, "YXZ");
    const terrain = level.masks[Number(tr.fast)];
    const wheelSnow = (terrain.tyreSnow[0] + terrain.tyreSnow[1]) * 0.5;
    const response = motion * (cockpit ? 0.18 : 1);
    rig.damage(r.dent, response * (r.kick + r.bodyLean), response * r.recoil);
    powderFX.update(
      r,
      dt,
      low,
      settings.reduced,
      renderer.domElement.height,
      hemi.intensity,
      wheelSnow,
      terrain.flow,
    );
    car.flames.visible = r.boost > 0;
    car.flames.children.forEach(
      (o, i) =>
        (o.scale.z =
          (trailer ? 0.62 : 1) * (0.98 + sin(34 * r.time + i) * 0.22)),
    );
    const fog = scene.fog as T.Fog,
      storm = tr.weather(r.d);
    const bonus = lamps
      ? (car.lamps.visible ? 38 : 0) + (car.roof.visible ? 32 : 0)
      : 0;
    const front = visibility(tr, r.d, r.time, settings.reduced, bonus);
    const lightning = tr.id === 11 && storm > 0.37 && r.time % 11 < 0.19;
    if (lightning && !flash) tone(54, 0.97, 0.34, "triangle");
    flash = lightning ? 1 : 0;
    hemi.intensity =
      palette[sky][4] * (tr.adventure ? 1 - front.storm * 0.18 : 1) +
      (!settings.reduced ? flash * 1.15 : 0);
    const forkView = max(
      0,
      min(
        1,
        (tr.branchDistance(r.d) + 99) / 33,
        (tr.junctionLength + 26 - tr.branchDistance(r.d)) / 20,
      ),
    );
    fog.far = front.far;
    fog.near = front.near;
    fog.color
      .copy(uniforms.low.value)
      .lerp(
        sky === 3 ? nightFog : tr.adventure ? summitFog : dayFog,
        front.storm * 0.82,
      );
    uniforms.whiteout.value = front.storm;
    uniforms.mist.value.copy(fog.color);
    for (const mask of level.masks)
      mask.spindrift.value.set(
        settings.reduced ? 0 : r.time,
        front.storm * (sky === 3 ? 0.135 : 1),
        front.gust,
      );
    sun.target.position.copy(body.position).round();
    sun.position.copy(sun.target.position).add(offsetSun);
    skySystem.update(r, storm, sun, palette[sky][3], settings.reduced);
    if (!r.outcome)
      motor(
        v,
        r.road,
        r.slip,
        r.load,
        r.vehicle,
        r,
        cockpit,
        terrain.flow,
        wheelSnow,
      );
    if (
      !low &&
      !settings.reduced &&
      !r.outcome &&
      Math.random() < dt * (3 + 18 * r.load)
    )
      spray(car.exhaust.localToWorld(new V(0, 1.055, 0)), false, true);
    if (ending && Math.random() < dt * 11) {
      const q = body.position.clone();
      if (win)
        q.add(new V((Math.random() - 0.5) * 19, 2 + Math.random() * 5, -7));
      for (let i = 0; i < 22; i++) spray(q, win);
    }
    let count = 0;
    parts.forEach((p, i) => {
      if (p.life <= 0 && i >= dust.count) return;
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
    if (count) {
      dust.instanceMatrix.clearUpdateRanges();
      dust.instanceMatrix.addUpdateRange(0, count * 16);
      dust.instanceMatrix.needsUpdate = true;
    }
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
    if (r.vehicle !== tankId) lookInput.step(dt);
    let dist =
        9.55 +
        (trailer ? 6.75 : 0) +
        lift * 0.54 +
        (r.vehicle >= 4 ? 1.35 : 0) +
        min(2, v * 0.083),
      look =
        worldYaw +
        (cockpit || win ? 0 : lookInput.yaw) +
        (win && !settings.reduced && tr.id !== finalStage ? ending * 1.45 : 0);
    // Follow the long slope, ignoring ruts and the height of the jump.
    // Look farther over the lip of a descent without losing sight of the hood.
    const facing = cos(h + (cockpit ? 0 : lookInput.yaw)) / tr.metric(r.d);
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
    eye.set(
      pt.x - dist * sin(look),
      Math.max(
        r.y + 1.6,
        tr.elevationAt(behind) + 1.4,
        y + lookInput.pitch * 5 + (trailer ? 3.0 : 0),
      ),
      pt.z + dist * cos(look),
    );
    const lateral = trailer ? min(3.35, 2.4 * camera.aspect) : 0;
    eye.x += lateral * cos(look);
    eye.z += lateral * sin(look);
    for (const o of tr.obstaclesAt(r.d)) {
      if (abs(o.d - r.d) > 20 || (o.type !== "pine" && o.type !== "house"))
        continue;
      const center = tr.point(o.x, o.d),
        along = (center.x - pt.x) * -sin(look) + (center.z - pt.z) * cos(look);
      if (
        along > 1.8 &&
        along < dist + o.r &&
        abs(
          (center.x - pt.x) * cos(look) +
            (center.z - pt.z) * sin(look) -
            (lateral * along) / dist,
        ) <
          o.r + 1.6
      ) {
        eye.lerp(body.position, trailer ? 0.22 : 0.65);
        eye.y = r.y + (trailer ? 13 : 10);
        break;
      }
    }
    if (!settings.reduced)
      eye.y += r.shake * sin(r.time * 96) - r.transfer * 0.66 - r.land * 0.48;
    focus.set(
      pt.x +
        sin(worldYaw) * 4 +
        Math.max(-1.3, Math.min(1.3, tr.bend(r.d + 11) * 40)) * cos(worldYaw),
      r.y +
        1.53 +
        rise * 4.65 -
        min(0.8, max(0, r.y - tr.elevationAt(r.d)) * 0.26),
      pt.z - cos(worldYaw) * 4,
    );
    if (trailer) {
      focus.x -= sin(worldYaw) * 3;
      focus.z += cos(worldYaw) * 3;
      focus.y -= rise * 3 + 0.6;
    }
    const smooth = instant ? 1 : 1 - Math.exp(-dt * 14);
    viewpoint.follow(eye, target, body.position, dt, instant);
    if (!cockpit && lookInput.yaw)
      focus.lerp(body.position, Math.min(0.8, Math.abs(lookInput.yaw) * 0.34));
    target.lerp(focus, smooth);
    camera.lookAt(target);
    camera.fov =
      58 +
      (r.boost && !settings.reduced ? min(10, r.boost * 12) : 0) +
      min(10, v * (settings.reduced ? 0 : 0.39)) +
      (innerWidth < innerHeight ? 13 : 0);
    if (cockpit)
      viewpoint.drive(
        r,
        renderer,
        scene,
        pipeline.profile.rank,
        settings.reduced,
        dt,
        instant,
        powderFX.surprise,
      );
    else viewpoint.set(false);
    if (cockpit) {
      camera.rotateY(-lookInput.yaw * 0.66);
      camera.rotateX(lookInput.pitch);
    }
    if (trailer && r.job?.phase && !settings.reduced) {
      const orbit = r.job.progress;
      camera.position.copy(
        trailer.root.localToWorld(
          loadingEye.set(6.7 - orbit * 1.6, 5.25, 12.25 + orbit),
        ),
      );
      camera.lookAt(
        trailer.root.localToWorld(
          loadingTarget.set(1, r.job.index === 2 ? 2.06 : 1.28, 3.8),
        ),
      );
      camera.fov = camera.aspect < 1 ? 79 : 53;
    }
    instant = false;
    if (r.vehicle === tankId && !r.outcome)
      gun.view(r, camera, settings.cockpit, settings.reduced);
    camera.updateProjectionMatrix();
    dome.position.copy(camera.position);
    // Larger near-camera streaks against the pale sky on the last ascent.
    snowfallFX.uniforms.height.value =
      renderer.domElement.height *
      (tr.adventure && !settings.reduced ? 1 + 0.55 * front.storm : 1);
    snowfallFX.update(
      dt,
      r.time,
      storm,
      front.storm,
      front.gust,
      r.y,
      pipeline.profile.rank,
      settings.reduced,
      sky === 3,
      lamps ? terrain.beam.value : undefined,
    );
    if (
      !settings.reduced &&
      !r.trial &&
      !r.job &&
      !r.recover &&
      !r.outcome &&
      dt > 0 &&
      r.time > 0 &&
      settings.visual.replays !== false
    ) {
      const recording = r.air || postRoll > 0;
      const buffer = recording ? poses : approach;
      if (!recording)
        while (approach.length && r.time - approach.at(0).time > 0.72)
          approach.drop();
      // Recording is independent of refresh rate and capped at 60 samples/s.
      if (
        !buffer.length ||
        r.time - buffer.at(buffer.length - 1).time >= stepSeconds - 1e-6
      ) {
        const sample = buffer.next();
        sample.position.copy(body.position);
        sample.rotation.copy(body.rotation);
        sample.time = r.time;
        sample.x = r.x;
        sample.d = r.d;
        sample.fov = camera.fov;
        sample.pivot = car.pivot.rotation.y;
        if (r.vehicle === tankId) sample.aim.copy(gun.aim);
        if (r.bogies) sample.bogies.set(r.bogies);
        sample.jets = car.flames.visible;
        sample.coating = powderFX.coverage;
        powderFX.snapshot(sample.snow);
        sample.steering = car.steering.rotation.y;
        sample.pitch = rig.suspension.rotation.x;
        sample.lean = rig.suspension.rotation.z;
        sample.damage = r.dent;
        sample.braking = car.braking.visible;
        sample.bladeAngle = r.bladeAngle;
        sample.plough = car.plough.position.y;
        if (r.tow) {
          Object.assign(sample.tow, hitch);
          sample.towAir = r.tow.air;
        }
        for (let i = 0; i < 4; i++) {
          sample.wheels[i].film.copy(rig.films[i]);
          sample.wheels[i].y = car.wheels[i].position.y;
          sample.wheels[i].rotation.copy(car.wheels[i].rotation);
        }
      }
      if (postRoll > 0) {
        postRoll = max(0, postRoll - dt);
        if (!postRoll) offer = 4;
      }
    }
    pipeline.render(scene, camera, 0, tr.id);
  }
  function clearedArea() {
    return level.masks.reduce((sum, m) => sum + m.area, 0);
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
    const mobile = touchHud();
    const locale = document.documentElement.lang;
    const replayButton = el("replayJump");
    replayButton.textContent = "▶ " + t(mobile ? "Záznam|Replay" : "Záznam • V|Replay • V");
    const goal = el("challenge");
    if (goal) {
      const state = r.challenge;
      setCoinText(
        goal,
        (state.failed ? "✕ " : state.ok ? "✓ " : tr.id === 1 ? "🌾 " : tr.id === 10 ? "🎁 " : tr.id === 14 ? "⭐ " : "🎯 ") +
        t(challenges[tr.id][1]) +
        " " +
        state.progress +
        (state.failed ? " · " : " · +") +
        (state.failed ? 0 : cashPrize(tr.id)) +
        " 🪙",
      );
      goal.style.color = state.failed
        ? "#ffadaa"
        : state.ok
          ? "#80ffd4"
          : "#ffe585";
    }
    const grade = Math.round(tr.grade(r.d) * cos(r.yaw) * 100);
    el("surface").textContent =
      t(surfaces[r.road]) +
      (r.wheelspin > 2.4 ? t(" · Preklz| · Wheelspin") : "") +
      (abs(grade) >= 10 ? (grade > 0 ? " ↗ " : " ↘ ") + abs(grade) + "%" : "");
    el("utilityTerrain").textContent = t("Povrch|Surface") + " · " + el("surface").textContent;
    el("utilityWeather").textContent = t("Počasie|Weather") + " · " + t(["Slnko|Sunshine", "Súmrak|Sunset", "Mráz|Frost", "Noc|Night", "Víchrica|Blizzard"][tr.spec.sky]);
    el("utilityGearbox").textContent = el("gearbox").textContent;
    el("healthValue").textContent = Math.round(r.health) + "%";
    el("condition").parentElement!.setAttribute("aria-valuenow", String(Math.round(r.health)));
    el("condition").style.width = r.health + "%";
    el("condition").style.background = r.health > 44 ? (mobile ? "#2be34c" : "#58eda2") : "#ff6752";
    el("progress").style.width =
      min(100, max(0, (r.d / tr.length) * 100)) + "%";
    el("meters").textContent = Math.round(max(0, dist)).toLocaleString(locale) + " m";
    el("clock").textContent =
      tr.drive?.style === "quiet" ? "" : r.time.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " s";
    el("total").textContent = r.score.toLocaleString(locale);
    setCoinText(
      el("loot"),
      "🪙 " + r.coins + "   🎁 " + r.gifts + "   ⭐ " + r.stars +
        (!r.trial && r.zombieCoins ? " ⛄ +" + r.zombieCoins + " 🪙" : "") +
        (r.bell ? " 🔔" : ""),
    );
    const turbo = el("boost");
    if (turbo) {
      turbo.textContent =
        "🚀 " +
        (r.boost
          ? r.boost.toFixed(1) + " s"
          : r.recharge
            ? Math.ceil(r.recharge) + " s"
            : mobile
              ? "Turbo"
              : "Shift");
      turbo.style.setProperty(
        "--charge",
        100 * (r.boost ? r.boost / 5 : 1 - r.recharge / 20) + "%",
      );
    }
    el("burst").classList.toggle("fire", r.boost > 0 && !settings.reduced);
    replayButton.hidden = !offer || !!r.outcome || r.recover > 0;
    setCoinText(
      el("feat"),
      r.recover
        ? t("Návrat|Recovery") + " +" + r.penalty + " s"
        : r.air
          ? "✈ " + r.flight.toFixed(1) + " m"
          : r.messageTime > 0
            ? t(r.message)
            : "",
    );
    const combo = el("combo");
    if (combo) {
      const c = r.combo;
      const show =
        !r.trial &&
        !r.outcome &&
        !r.recover &&
        c.hits >= 2 &&
        r.time - c.last <= 2.5;
      const badge =
        show && r.time - c.celebrated < 1.4 && c.last - c.celebrated < 2.5;
      const label = show
        ? "×" +
          c.hits +
          "  " +
          (badge
            ? "✦ " + t(c.celebration) + (c.award ? "  +" + c.award + " 🪙" : "")
            : t("Kombo|Combo"))
        : "";
      setCoinText(combo, label);
      combo.classList.toggle("gold", badge);
    }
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
      warning = tr.adventure
        ? t("Les lampášov|Lantern Woods")
        : t(events[tr.id][0]);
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
      const main = tr.adventure ? t("Most|Bridge") : t("Hlavná|Main");
      const fast = tr.adventure
        ? t("Skok|Jump")
        : t("Skratka|Shortcut") +
          (tr.main.shortcut!.ramps.some((j) => j.rocket) ? " 🚀" : " 🔔");
      warning =
        "↖ " +
        (tr.side > 0 ? main + "   •   " + fast : fast + "   •   " + main) +
        " ↗";
    }
    const ramp = tr.ramps.find(
      (j) => j.at > r.d && (j.at - r.d) * tr.metric(j.at) < max(48, r.vd * 3),
    );
    if (ramp && !r.air && r.vd >= 0 && cos(r.yaw) > 0) {
      const target = Math.ceil(ramp.minSpeed * 3.6);
      const action =
        r.vd >= ramp.minSpeed
          ? t("Drž smer|Hold steady")
          : ramp.rocket && !r.boost
            ? t("Treba turbo|Turbo needed")
            : t("Pridaj|Speed up");
      warning = "↑ " + t("Skok|Jump") + " · " + target + " km/h · " + action;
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
    if (r.track.practice && !tr.drive) {
      if (r.d < 5)
        warning = t("Skús jazdu • Bez odmien|Test drive • No rewards");
      el("meters").textContent = Math.max(0, Math.ceil(226 - r.d)) + " m";
      el("progress").style.width = min(100, max(0, r.d / 2.26)) + "%";
    } else if (!r.time && tr.id === 0)
      warning = t(
        "Zelené oči? Rozbi čaro alebo ich obíď!|Green eyes? Smash the spell or steer around!",
      );
    const bladeButton = el("blade"),
      job = r.job;
    if (bladeButton) {
      const direction = el("angle") as HTMLButtonElement;
      direction.textContent = (mobile ? "" : "B ") + r.bladeArrow;
      direction.title = t("Smer snehu|Snow direction");
      direction.setAttribute(
        "aria-label",
        direction.title + " " + r.bladeArrow,
      );
      el("clearArea").hidden = !r.workingBlade;
      el("clearArea").textContent =
        "❄ " +
        Math.floor(clearedArea() % clearingGoal) +
        " / " +
        clearingGoal +
        " m²";
      bladeButton.querySelector(".bladeLabel")!.textContent =
        (mobile ? "" : "P · ") + t("Radlica|Plough") + (r.lowering ? " ↑" : " ↓");
      bladeButton.classList.toggle("gold", r.workingBlade);
      bladeButton.setAttribute("aria-pressed", String(r.lowering));
      bladeButton.title = t(
        r.lowering
          ? "Zdvihnúť radlicu|Raise plough"
          : "Spustiť radlicu|Lower plough",
      );
      bladeButton.setAttribute("aria-label", bladeButton.title);
      direction.disabled = (bladeButton as HTMLButtonElement).disabled = !!(
        r.recover ||
        r.outcome ||
        job?.phase ||
        replay >= 0
      );
    }
    if (job) {
      const btn = el("transfer"),
        gap = job.stop - r.d;
      btn.hidden = !job.phase && !job.canPark(r);
      btn.textContent =
        (mobile ? "" : "E · ") +
        t(
          job.phase
            ? "Preskočiť|Skip"
            : job.loaded
              ? "Vyložiť|Unload"
              : "Naložiť|Load",
        );
      el("clock").textContent = job.spec.icon;
      el("loot").textContent = t(
        r.tow?.config.loaded ? job.spec.cargo : "Prázdny|Empty",
      );
      el("meters").textContent =
        t(job.loaded ? job.spec.destination : job.spec.origin) +
        " · " +
        Math.ceil(max(0, gap)) +
        " m";
      el("progress").style.width =
        min(
          100,
          max(0, (100 * (r.d - job.spec.from)) / (job.spec.to - job.spec.from)),
        ) + "%";
      warning = job.phase
        ? t(job.loaded ? "Vykladáme…|Unloading…" : "Nakladáme…|Loading…")
        : job.canPark(r)
          ? ""
          : gap < 6
            ? t("Zastav v zóne|Stop inside the bay")
            : gap < max(19, r.speed * 2)
              ? t("Spomaľ pri šípke|Slow down at the arrow")
              : t("Choď k šípke|Drive to the arrow");
    } else if (r.tow)
      setCoinText(el("loot"), el("loot").textContent + " · " + trailers[r.tow.config.index].icon + (r.tow.config.loaded ? " ✓" : " ○"));
    hint.textContent =
      r.outcome === "win"
        ? t("Cieľ!|Finish!")
        : r.outcome
          ? "❄"
          : r.stuck > 1
            ? t("Cúvaj!|Reverse!")
            : warning ||
              (!r.job && !r.time && !mobile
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
    if (exploring) {
      roam!.frame(dt);
      return;
    }
    if (preview) {
      if (
        rotatePreview &&
        garageCanvas?.isConnected &&
        !document.hidden &&
        ms - spinStart > 1000 / 40
      ) {
        azimuth += min(100, ms - spinStart) * ((2 * PI) / 25000);
        spinStart = ms;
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
      gun.fx.visible = false;
      const index = Math.floor(replay),
        pose = poses.at(index);
      const next = poses.at(Math.min(index + 1, poses.length - 1));
      const u = replay - index;
      const mix = (a: number, b: number) => a + (b - a) * u;
      const playTime = mix(
        pose.time,
        next === pose ? pose.time + stepSeconds : next.time,
      );
      contact.visible = false;
      car.a.position.lerpVectors(pose.position, next.position, u);
      car.a.rotation.set(
        mix(pose.rotation.x, next.rotation.x),
        mix(pose.rotation.y, next.rotation.y),
        mix(pose.rotation.z, next.rotation.z),
        "YXZ",
      );
      for (const mask of level.masks) {
        const h = -car.a.rotation.y - rig.beams.rotation.y;
        mask.beam.value.set(
          car.a.position.x,
          car.a.position.z,
          sin(h),
          -cos(h),
        );
      }
      car.pivot.rotation.y = pose.pivot;
      car.flames.visible = pose.jets;

      camera.fov = mix(pose.fov, next.fov);
      camera.updateProjectionMatrix();
      car.wheels.forEach((w, i) => {
        const a = pose.wheels[i],
          b = next.wheels[i];
        rig.films[i].lerpVectors(a.film, b.film, u);
        w.position.y = mix(a.y, b.y);
        w.rotation.copy(a.rotation);
        w.rotation.x = mix(a.rotation.x, b.rotation.x);
        w.rotation.y = mix(a.rotation.y, b.rotation.y);
      });
      if (run.vehicle === tankId && rig.tank) {
        rig.tank.tracks(
          car.wheels.map((w, i) => ({
            spin: -w.rotation.x,
            compression: w.position.y - run.running.radii[i % 2],
          })),
          pose.bogies,
        );
        rig.tank.aim(
          mix(pose.aim.x, next.aim.x),
          mix(pose.aim.y, next.aim.y),
          mix(pose.aim.z, next.aim.z),
        );
      }
      rig.wheels();
      car.steering.rotation.y = pose.steering;
      car.braking.visible = pose.braking;
      rig.liftBlade(
        mix(pose.plough, next.plough),
        mix(pose.bladeAngle, next.bladeAngle),
      );
      if (trailer && run.tow)
        trailer.draw(
          blendTow(replayHitch, pose.tow, next.tow, u),
          run.tow.config.loaded,
          0,
          0,
          pose.towAir,
        );
      rig.damage(pose.damage, mix(pose.lean, next.lean), pose.pitch);
      level.update(
        run,
        playTime,
        pipeline.profile.trees,
        false,
        true,
        mix(pose.d, next.d),
        mix(pose.x, next.x),
      );
      powderFX.replay(pose.coating, pose.snow);
      viewpoint.set(false);
      const travel = replay / poses.length;
      dome.position.copy(car.a.position);
      snowfallFX.uniforms.clock.value = playTime;
      camera.position
        .copy(
          trunk
            .set(
              trailer ? -10 : impactClip ? -8.3 : -6,
              impactClip ? 1.35 + travel * 0.6 : 1.12 + travel * 1.6,
              (trailer ? 3 : 0) +
                (impactClip ? 2.8 - 5.6 * travel : 4 - 4 * travel),
            )
            .applyEuler(car.a.rotation),
        )
        .add(car.a.position);
      camera.lookAt(
        trailer ? replayHitch.x : car.a.position.x,
        car.a.position.y + 1.12,
        trailer ? replayHitch.z : car.a.position.z,
      );
      pipeline.render(scene, camera, 7);
      document.getElementById("feat")!.textContent = t(
        touchHud() ? "Spomalený záber|Slow motion" : "Spomalený záber • V|Slow motion • V",
      );
      const until = playTime + dt * 0.48;
      while (replay < poses.length) {
        const i = Math.floor(replay),
          a = poses.at(i).time;
        const b = i + 1 < poses.length ? poses.at(i + 1).time : a + stepSeconds;
        if (until < b) {
          replay = i + (until - a) / (b - a);
          break;
        }
        replay = i + 1;
      }
      if (replay >= poses.length) {
        replay = -1;
        instant = true;
        offer = 0;
      }
      return;
    }
    pipeline.measure(dtReal * 1000);
    acc += dt;
    while (acc + 1e-9 >= stepSeconds && !paused && !movie) {
      acc = max(0, acc - stepSeconds);
      advance(stepSeconds);
    }
    if (paused || movie) return;
    draw(dt, acc / stepSeconds);
    if (ms - last > 65) {
      last = ms;
      hud();
    }
  }
  requestAnimationFrame(frame);
  return {
    assets,
    explore(...args: Parameters<ReturnType<typeof freeRide>["start"]>) {
      preview = false;
      garageCanvas = undefined;
      resizeBay = undefined;
      renderer.domElement.hidden = false;
      roam ??= freeRide(pipeline, t, held, clear, renderer, lookInput);
      roam.start(...args);
      exploring = true;
    },
    leaveRide() {
      exploring = false;
      clear();
      motor(-1);
    },
    get roam() {
      return roam;
    },
    start,
    blade,
    angle,
    horn,
    transfer,
    skip,
    pause,
    recenterCamera() {
      lookInput.reset();
    },
    perspective(value: boolean) {
      settings.cockpit = value;
      instant = true;
    },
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
