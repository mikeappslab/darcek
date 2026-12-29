import { rangeScene } from "./rangeScene";
import {
  ranges,
  RangeRound,
  firingLine,
  shotsPerRound,
  secondsPerRound,
  type RangeBests,
} from "./ranges";
import { cannon } from "./cannon";
import {
  tankHud,
  drivingPad,
  hudIcon,
  utilityMenu,
  ploughButton,
  touchHud,
} from "./drivingHud";
import { coinHTML } from "./currency";
import { clearingGoal } from "./plough";
import { bladeFor, tankId } from "./content.ts";
import { RoadSpray } from "./roadSpray";
import { EnvironmentSystem } from "./environment";
import { snowfall } from "./weather";
import { CameraController } from "./camera";
import { stepSeconds } from "./motion";
import { surfaces } from "./content";
import * as T from "three";
import { machine, type Equipment } from "./vehicle";
import { wagon } from "./wagon";
import {
  equipment,
  trailers,
  blendTow,
  towPose,
  type Locker,
} from "./trailers";
import {
  cannonSound,
  theme,
  tone,
  motor,
  hydraulic,
  clearChime,
} from "./sound";
import { village } from "./village";
import { group, ball, peak, gold } from "./models";
import {
  height,
  route,
  dist,
  stops,
  jobs,
  drifts,
  surface,
  Driver,
  objective,
  destination,
  completeLeg,
  canTransfer,
  type Ride,
  type Point,
} from "./trails";
import { drawMap } from "./rideMap";
import type { RenderPipeline } from "./graphics";
import {
  discoveries,
  discoveryState,
  discoveryCoins,
  startDiscovery,
  finishDiscovery,
} from "./discoveries";
import type { Book } from "./learning";
import type { Preferences } from "./profiles";
const { abs, sin, cos, min, max, PI, atan2 } = Math;
type Settings = Equipment &
  Preferences & {
    gear: number[];
    learning: Book;
    rangeBests?: RangeBests;
    money: number;
    haul: Locker;
    reduced: boolean;
  };
type Text = (s: string) => string;
export function freeRide(
  pipeline: RenderPipeline,
  t: Text,
  held: (...codes: string[]) => boolean,
  clear: () => void,
  renderer: T.WebGLRenderer,
  lookInput: ReturnType<typeof import("./cameraLook").cameraLook>,
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(63, 1, 0.12, 500),
    rig = machine(scene),
    viewpoint = new CameraController(camera, rig, scene),
    eye = new T.Vector3(),
    target = new T.Vector3(),
    focus = new T.Vector3();
  let accumulator = 0,
    instant = true,
    previousView = "";
  const sky = new T.Color(0xb7d9ed),
    fog = new T.Fog(sky, 80, 224);
  scene.background = sky;
  scene.fog = fog;
  const sun = new T.DirectionalLight(0xffecc9, 2.1);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.045;
  Object.assign(sun.shadow.camera, {
    left: -36,
    right: 36,
    top: 36,
    bottom: -36,
    near: 1,
    far: 130,
  });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(new T.HemisphereLight(0xe4f6ff, 0xaecaf1, 1.56), sun, sun.target);
  const environment = new EnvironmentSystem(),
    { dome, uniforms } = environment;
  uniforms.high.value.setHex(0x2172c5);
  uniforms.low.value.setHex(0xffefe0);
  uniforms.mist.value.copy(sky);
  scene.add(dome);
  const shade = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.27,
      color: 0x213452,
      depthWrite: false,
    }),
  );
  shade.scale.set(1.95, 3.1, 1);
  scene.add(shade);
  const world = village(scene, t),
    spray = new RoadSpray(group(scene));
  const targets = rangeScene(scene);
  let round: RangeRound | undefined;
  const gun = cannon(
    scene,
    rig,
    lookInput,
    held,
    cannonSound,
    (_, p) => {
      const site = targets.strike(p);
      if (site < 0) return world.strike(p);
      round?.hit(site);
      tone(1160, 0.22, 0.18);
      notify("Zásah!|Hit!");
      hud = 0;
      return "solid";
    },
    () => round?.fired(),
  );
  const ring = new T.Mesh(
    new T.RingGeometry(5.65, 6, 40),
    new T.MeshBasicMaterial({ color: 0xffbd30, side: T.DoubleSide }),
  );
  scene.add(ring);
  const arrow = group(scene);
  peak(arrow, -gold, 0, 0, 0, 0.84, 1.6).rotation.x = PI;
  const crumbs = Array.from({ length: 14 }, () =>
    ball(scene, -gold, 0, 0, 0, 0.21),
  );
  function badgeTexture(completed: boolean, icon = "?") {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = completed ? "#237d57" : "#235d9a";
    ctx.strokeStyle = "#ffe278";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(64, 64, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 65px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(completed ? "✓" : icon, 64, 65);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }
  const completeBadge = badgeTexture(true);
  const badgeMaps = discoveries.map((d) => badgeTexture(false, d.icon));
  const challengeSprites = discoveries.map((d) => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map: badgeMaps[d.id], depthWrite: false }),
    );
    sprite.position.set(d.x, height(d.x, d.z) + 3.8, d.z);
    sprite.scale.set(3.2, 3.2, 1);
    scene.add(sprite);
    return sprite;
  });
  let nearbyChallenge = -1,
    activeChallenge = -1;
  const snow = snowfall();
  scene.add(snow.points);
  let s: Settings,
    r: Ride,
    driver: Driver,
    tow: ReturnType<typeof wagon> | undefined,
    save: () => void,
    notify: (v: string) => void,
    exit: (garage: boolean) => void;
  let open = "",
    waypoint = -1,
    clock = 0,
    signal = 0,
    stamp = 0,
    hud = 0,
    path: Point[] = [],
    lamps = false;
  const el = (id: string) => document.getElementById(id)!;
  function button(id: string, label: string, cl = "") {
    return (
      '<button class="' +
      cl +
      '" data-free="' +
      id +
      '">' +
      t(label) +
      "</button>"
    );
  }
  function attach() {
    world.snow.disconnect();
    tow?.dispose();
    tow = r.tow ? wagon(scene, r.tow) : undefined;
    const selected =
      r.vehicle === tankId ? s.gear.filter((i) => !!bladeFor([i])) : s.gear;
    const gear =
      r.trip?.id === 5 && !bladeFor(s.gear)
        ? [...selected.filter((i) => i !== 2), 0]
        : selected;
    rig.configure({ ...s, vehicle: r.vehicle, gear });
    driver.run.gear = gear;
    driver.run.lowering = driver.run.equippedBlade;
    driver.run.bladeLift = driver.run.lowering ? 0 : 1;
    driver.sample();
    instant = true;
    accumulator = 0;
    if (driver.collision(r.x, r.z, r.yaw, r.tail)) driver.recover(false);
  }
  function start(
    state: Settings,
    ride: Ride,
    persist: () => void,
    message: (v: string) => void,
    leave: (garage: boolean) => void,
  ) {
    lookInput.reset();
    s = state;
    r = ride;
    save = persist;
    notify = message;
    exit = leave;
    gun.reset();
    targets.reset();
    round = undefined;
    world.training(r.vehicle === tankId);
    driver = new Driver(r, s.gear, s.kit, s.setups?.[r.vehicle], world.blocked);
    pipeline.configure(s, scene, sun);
    pipeline.resize(innerWidth, innerHeight);
    spray.reset();
    world.refreshSign();
    attach();
    open = "";
    nearbyChallenge = activeChallenge = -1;
    discoveryState(s.learning);
    waypoint = -1;
    hud = stamp = signal = 0;
    theme("woods");
    const tools = button("jobs", "📋 Úlohy|📋 Jobs") + button("camera", `📷 <span class="utilityLabel">${t("Kamera|Camera")}</span>`) +
      button("recenter", `↺ <span class="utilityLabel">${t("Vycentrovať|Recenter")}</span>`) +
      button("lights", `☀ <span class="utilityLabel">${t("Svetlá|Lights")}</span>`, "mobileUtility") +
      button("recover", `↻ ${t("Návrat na cestu|Recover")}`, "mobileUtility") +
      '<div class="utilityStatus"><span id="rideTerrain"></span><span id="rideWeather"></span></div>';
    el("ui").innerHTML = coinHTML(`<div class="hudHeader"><div class="rideHeader">
      <div class="rideBar">${button("map", '<canvas id="mini" width="360" height="360"></canvas><small class="keyboardHint">M</small>', "mini")}<div id="trip"></div></div>
      <div class="rideTools"><div class="points rideBalance">🪙 <span id="rideWallet"></span></div>${button("pause", hudIcon("pause"))}${button("horn", hudIcon("horn"), "hudHorn")}${utilityMenu(t, tools)}</div>
    </div></div><div class="freePlough"><button data-free="blade">${ploughButton()}</button><button data-free="angle"></button><div class="clearing" id="freeClearArea" hidden></div></div>
    <div id="rideBottom"><div id="rideSpeed"><div class="speedReadout"><strong id="rideVelocity">0</strong> km/h</div><div id="rideSurface"></div><div class="healthReadout"><div class="rideHealth">♥ <span id="rideHealthValue">100%</span></div><div class="bar" role="progressbar" aria-label="${t("Zdravie|Health")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i id="rideCondition"></i></div></div></div>${button("act", "E", "gold")}</div>
    ${r.vehicle === tankId ? tankHud(t) : ""}${drivingPad(t)}<div id="rideOverlay" hidden></div>`);
    for (const [id, label] of [
      ["map", "Mapa|Map"],
      ["pause", "Pauza|Pause"],
      ["horn", "Klaksón|Horn"],
      ["camera", "Prepnúť kameru|Switch camera"],
      ["recenter", "Vycentrovať kameru|Recenter camera"],
    ])
      el("ui")
        .querySelector(`[data-free="${id}"]`)
        ?.setAttribute("aria-label", t(label));
    updateHud();
    save();
  }
  function menu(id = "", result = "") {
    el("ui").querySelector(".utilityToggle")?.setAttribute("aria-expanded", "false");
    open = id;
    clear();
    motor(-1);
    save();
    const box = el("rideOverlay");
    box.hidden = !id;
    if (!id) {
      box.innerHTML = "";
      hud = 0;
      return;
    }
    const a = r.trip;
    let content = "";
    if (id === "range") {
      const site = firingLine(r);
      const best = (mode: "accuracy" | "timed") =>
        s.rangeBests?.[site + "-" + mode] ?? 0;
      const bestLabel = t("Rekord|Best");
      const distances = ranges[site].distances.join(" / ");
      const accuracy =
        t("Presnosť|Accuracy") + " · " + shotsPerRound + t(" striel| shots");
      const timed = t("Na čas|Timed") + " · " + secondsPerRound + " s";
      content = `<h2>◎ ${t(ranges[site].name)}</h2>
        ${result ? '<strong class="rangeResult">' + result + "</strong>" : ""}
        <p>${t("Zostaň v kruhu. Čas sa spustí prvým výstrelom. Terče sa vrátia po 4 sekundách.|Stay inside the ring. The timer starts on your first shot. Targets reset after 4 seconds.")}</p>
        <div class="rangeOptions">
          ${button("practice", t("Voľný tréning|Free practice") + "<small>" + distances + " m</small>", "gold")}
          ${button("accuracy", accuracy + "<small>" + bestLabel + " " + best("accuracy") + "/" + shotsPerRound + "</small>")}
          ${button("timed", timed + "<small>" + bestLabel + " " + best("timed") + "</small>")}
        </div>`;
    } else if (id === "discovery" || id === "challenge") {
      const d = discoveries[activeChallenge];
      const data = discoveryState(s.learning);
      const completed = data.completed.includes(d.id);
      content = "<h2>" + d.icon + " " + t(d.name) + "</h2>";
      if (id === "discovery") {
        content +=
          "<p>" +
          t(
            completed
              ? "Už splnené! Chceš novú úlohu?|Completed! Try a fresh challenge?"
              : "Objavil si vzdelávaciu úlohu. Chceš si ju vyskúšať?|You found a learning challenge. Want to try it?",
          ) +
          "</p>" +
          button("beginChallenge", "Začať|Start challenge", "gold") +
          button("close", "Neskôr|Later");
      } else {
        const run = data.sessions[d.id];
        if (run.solved)
          content +=
            '<div class="bravo">🏅 ' +
            t("Výborne!|Great job!") +
            " +" +
            discoveryCoins +
            " 🪙</div><p>" +
            t("Objav splnený.|Discovery completed.") +
            "</p>" +
            button("close", "Pokračovať v jazde|Continue driving", "gold");
        else
          content +=
            "<h3>" +
            t(run.task.title) +
            '</h3><div class="challengeOptions">' +
            run.task.options
              .map((option, i) => button("answerChallenge" + i, option))
              .join("") +
            "</div>" +
            button("close", "Neskôr|Later");
      }
    } else if (id === "map") {
      updateHud();
      content =
        '<canvas id="bigMap" width="1050" height="1050"></canvas><div class="rideList">' +
        (a
          ? "<strong>" +
            t(jobs[a.id].name) +
            "</strong>" +
            jobs[a.id].via
              .map(
                (n, i) =>
                  "<div>" +
                  (i < a.leg ? "✓ " : i === a.leg ? "➤ " : "") +
                  (n === 10 && !r.found.includes(2) ? "?" : t(stops[n].name)) +
                  "</div>",
              )
              .join("") +
            "<p>" +
            t(jobs[a.id].task) +
            "</p>"
          : (r.vehicle === tankId
              ? ranges
                  .map((site, i) =>
                    button(
                      "to" + (stops.length + i),
                      "◎ " + t(site.name),
                      "gold",
                    ),
                  )
                  .join("")
              : "") +
            stops
              .map((p, i) =>
                p.secret && !r.found.includes(p.secret)
                  ? ""
                  : button("to" + i, p.name),
              )
              .join("") +
            button("to-1", "Vypnúť GPS|Clear GPS")) +
        "</div>";
    } else if (id === "jobs") {
      content =
        "<h2>" +
        t("Zimné zákazky|Winter jobs") +
        "</h2><p>" +
        t(
          "Výplata je istá. Až +35 % za stav, +25 % za čas od štartu úlohy. Výbavu požičiame.|Base pay guaranteed. Up to +35% for condition, +25% for time from pickup. Equipment supplied.",
        ) +
        '</p><div class="jobList">' +
        jobs
          .map((j, i) => {
            if ((r.vehicle === tankId && j.load >= 0) || (a && a.id !== i))
              return "";
            const spec = trailers[j.load];
            return (
              "<article><strong>" +
              (spec?.icon ?? "❄") +
              " " +
              t(j.name) +
              "</strong><div>" +
              j.via
                .map((n) =>
                  n === 10 && !r.found.includes(2) ? "?" : t(stops[n].name),
                )
                .join(" → ") +
              "</div><p>" +
              t(j.task) +
              "</p><div>" +
              t(
                spec?.cargo ??
                  (i === 5 ? "Radlica|Plough" : "Bez prívesu|No trailer"),
              ) +
              " · " +
              j.pay +
              " 🪙 · " +
              j.seconds +
              " s</div>" +
              (a
                ? button("cancel", "Zrušiť úlohu|Cancel job")
                : button("take" + i, "Prijať|Accept", "gold")) +
              "</article>"
            );
          })
          .join("") +
        "</div>";
    } else
      content =
        "<h2>" +
        t("Voľná jazda|Free Ride") +
        "</h2><p>" +
        t(
          touchHud()
            ? "Drž šípky a pedále. Ostatné ovládanie nájdeš v nástrojoch.|Hold the steering arrows and pedals. More controls are in the tools menu."
            : "WASD / šípky · medzerník brzdí · E akcia · M mapa · J úlohy · C kamera · H klaksón · L svetlá · R návrat na cestu|WASD / arrows · Space brakes · E interact · M map · J jobs · C camera · H horn · L lights · R recover",
        ) +
        '</p><div class="rideList">' +
        `<p>🏅 ${discoveryState(s.learning).completed.length} / ${discoveries.length} ${t("objavov|discoveries")}</p>` +
        button("recover", "Späť na cestu|Recover to road") +
        button("lights", "Svetlá|Lights") +
        button("home", "Uložiť a skončiť|Save and exit") +
        "</div>";
    box.innerHTML = coinHTML(
      '<section class="ridePanel ' +
      id +
      '">' +
      button("close", "✕", "closeRide") +
      content +
      "</section>",
    );
    if (id === "map")
      drawMap(el("bigMap") as HTMLCanvasElement, r, path, t, true);
  }
  function resetTow() {
    r.tow = r.vehicle === tankId ? undefined : equipment(s.haul);
    r.tail = r.yaw;
    attach();
  }
  function nearbyDiscovery() {
    return discoveries.find((d) => dist(d, r) < 7);
  }
  function replayDiscovery() {
    const discovery = nearbyDiscovery();
    return discovery &&
      (nearbyChallenge === discovery.id ||
        discoveryState(s.learning).completed.includes(discovery.id))
      ? discovery
      : undefined;
  }
  function action(id: string) {
    const a = r.trip;
    if (
      open === "range" &&
      (id === "practice" || id === "accuracy" || id === "timed")
    ) {
      const site = firingLine(r);
      if (site < 0 || r.vehicle !== tankId || a) return;
      round = new RangeRound(site, id);
      targets.reset();
      waypoint = -1;
      lookInput.faceRange(r.yaw);
      menu();
      return;
    }
    if (id === "beginChallenge" && open === "discovery") {
      startDiscovery(s.learning, activeChallenge);
      menu("challenge");
      return;
    }
    if (id.startsWith("answerChallenge") && open === "challenge") {
      const run = discoveryState(s.learning).sessions[activeChallenge];
      if (!run || run.solved) return;
      const option =
        run.task.options[Number(id.slice("answerChallenge".length))];
      if (option === run.task.answers[0]) {
        s.money += finishDiscovery(s.learning, activeChallenge);
        tone(990, 0.3, 0.15);
      } else {
        delete discoveryState(s.learning).sessions[activeChallenge];
        menu();
        notify("Nesprávna odpoveď. Skús novú úlohu.|Wrong answer. Reopen for a new question.");
        return;
      }
      menu("challenge");
      return;
    }
    if ((open === "discovery" || open === "challenge") && id !== "close")
      return;
    if (id === "close" || id === open) {
      menu();
      return;
    }
    if (id === "home") {
      save();
      exit(false);
      return;
    }
    if (id === "pause" || id === "map" || id === "jobs") {
      menu(id);
      return;
    }
    if (id.startsWith("to")) {
      waypoint = +id.slice(2);
      menu();
      return;
    }
    if (id === "cancel") {
      delete r.trip;
      resetTow();
      menu();
      return;
    }
    if (id.startsWith("take") && !a) {
      const i = +id.slice(4);
      if (r.vehicle === tankId && jobs[i].load >= 0) return;
      round = undefined;
      r.trip = {
        id: i,
        leg: 0,
        condition: 100,
        left: jobs[i].seconds,
        phase: 0,
        elapsed: 0,
        cleared: [],
      };
      r.tow = undefined;
      waypoint = -1;
      attach();
      menu();
      return;
    }
    if (id === "recover" && !a?.phase && (!open || open === "pause")) {
      driver.recover();
      instant = true;
      menu();
      return;
    }
    if (id === "lights") {
      lamps = !lamps;
      menu();
      return;
    }
    if (open) return;
    if (id === "recenter") lookInput.reset();
    if (id === "camera") {
      s.cockpit = !s.cockpit;
      save();
    }
    if (id === "blade" && driver.run.equippedBlade) {
      driver.run.toggleBlade();
      hydraulic(!driver.run.lowering);
    }
    if (id === "angle" && driver.run.equippedBlade && !a?.phase) {
      driver.run.cycleAngle();
      hydraulic();
      hud = 0;
    }
    if (id === "horn") {
      signal = 1;
      tone(195, 0.35, 0.21, "sawtooth");
    }
    if (id !== "act") return;
    if (a?.phase) {
      a.elapsed = 3.6;
      return;
    }
    if (abs(driver.v) > 1) return;
    if (a && canTransfer(r)) {
      driver.v = 0;
      const j = jobs[a.id];
      if (j.load >= 0) {
        if (!a.leg) {
          r.tow = equipment(s.haul, j.load);
          r.tail = r.yaw;
          if (driver.collision(r.x, r.z, r.yaw, r.tail)) {
            r.tow = undefined;
            notify(
              "Nechaj za traktorom voľné miesto|Leave room behind the tractor",
            );
            return;
          }
          attach();
        }
        a.phase = a.leg ? 2 : 1;
        hydraulic(!a.leg);
      } else a.phase = 3;
      save();
      clear();
      hud = 0;
    } else if (!a && r.vehicle === tankId && firingLine(r) >= 0) {
      round = undefined;
      menu("range");
    } else if (dist(r, stops[0]) < 13) {
      save();
      exit(true);
    } else {
      const discovery = replayDiscovery();
      if (discovery) {
        activeChallenge = discovery.id;
        menu("discovery");
      }
    }
  }
  function key(code: string) {
    const keys: Record<string, string> = {
      KeyE: "act",
      KeyJ: "jobs",
      KeyM: "map",
      KeyR: "recover",
      KeyH: "horn",
      KeyP: "blade",
      KeyB: "angle",
      KeyC: "camera",
      KeyX: "recenter",
      KeyL: "lights",
      Escape: open ? "close" : "pause",
    };
    if (keys[code]) action(keys[code]);
  }
  function updateHud() {
    const mobile = touchHud();
    const a = r.trip,
      j = a && jobs[a.id],
      site = !a && waypoint >= stops.length ? ranges[waypoint - stops.length] : undefined,
      p = a ? objective(r) : site ?? stops[waypoint],
      id = a ? destination(r) : waypoint;
    const hidden = id === 10 && !r.found.includes(2);
    const drift = p && drifts.includes(p);
    path = site ? [site] : p ? route(r, hidden ? 7 : id, r.found, r.tow) : [];
    if (drift) {
      const end = path.indexOf(p);
      path = end >= 0 ? path.slice(0, end + 1) : [p];
    }
    const next = path.find((q) => dist(q, r) > 13) ?? p;
    const angle = next ? atan2(next.x - r.x, r.z - next.z) - r.yaw : 0;
    const km = path.reduce(
      (sum, q, i) => sum + dist(q, i ? path[i - 1] : r),
      0,
    );
    const guidance = p
      ? '<span style="transform:rotate(' +
        angle +
        'rad)">➤</span> ' +
        (drift
          ? t("Závej|Drift") +
            " " +
            (a!.cleared.length + 1) +
            "/" +
            drifts.length
          : t((site ?? stops[hidden ? 7 : id]).name)) +
        " · " +
        Math.round(km) +
        " m"
      : "";
    const near = a && dist(r, stops[id]) < 11;
    const hint = a?.phase
      ? t(
          a.phase === 1
            ? "Nakladáme…|Loading…"
            : a.phase === 2
              ? "Vykladáme…|Unloading…"
              : "Pomáhaš…|Helping…",
        )
      : hidden && dist(r, stops[7]) < 90
        ? t("Hľadaj chodník na západ|Find the trail west")
        : near && !drift
          ? t(
              r.tow
                ? "Zastav s prívesom v kruhu|Stop with rig inside circle"
                : "Zastav v kruhu|Stop inside circle",
            )
          : guidance;
    const line = !a && r.vehicle === tankId ? firingLine(r) : -1;
    const atRange = line >= 0;
    let status = guidance;
    if (round) {
      const counter =
        round.mode === "timed"
          ? "◷ " + Math.ceil(round.left) + " s"
          : t("Strely|Shots") +
            " " +
            round.shots +
            (round.mode === "accuracy" ? "/" + shotsPerRound : "");
      status = `<strong>◎ ${t("Zásahy|Hits")} ${round.hits}</strong><br>${counter}`;
    } else if (atRange) {
      status = t(
        abs(driver.v) > 1
          ? "Zastav v kruhu|Stop in the ring"
          : ranges[line].name,
      );
    } else if (a && j) {
      status = `<strong>${t(j.name)}</strong><br>${hint}<br>♡ ${Math.round(a.condition)}%　◷ ${Math.ceil(a.left)} s`;
    } else if (!guidance) {
      status =
        t("Voľná jazda|Free Ride") +
        (mobile
          ? ""
          : " · 🪙 " + s.money.toLocaleString(document.documentElement.lang));
    }
    el("trip").innerHTML = coinHTML(status);
    const blade =
      el("ui").querySelector<HTMLButtonElement>("[data-free=blade]")!;
    const direction =
      el("ui").querySelector<HTMLButtonElement>("[data-free=angle]")!;
    direction.hidden = blade.hidden = !driver.run.equippedBlade;
    direction.textContent = (mobile ? "" : "B ") + driver.run.bladeArrow;
    direction.title = t("Smer snehu|Snow direction");
    direction.setAttribute(
      "aria-label",
      direction.title + " " + driver.run.bladeArrow,
    );
    blade.title = t(
      driver.run.lowering
        ? "Zdvihnúť radlicu|Raise plough"
        : "Spustiť radlicu|Lower plough",
    );
    blade.setAttribute("aria-label", blade.title);
    const clearArea = el("freeClearArea");
    clearArea.hidden = !driver.run.workingBlade;
    clearArea.textContent = "❄ " + Math.floor(world.snow.area % clearingGoal) + " / " + clearingGoal + " m²";
    blade.setAttribute("aria-pressed", String(driver.run.lowering));
    blade.querySelector(".bladeLabel")!.textContent = (mobile ? "" : "P · ") + t("Radlica|Plough") + (driver.run.lowering ? " ↑" : " ↓");
    const button = el("rideBottom").querySelector("button")!;
    const ready = a && canTransfer(r);
    const garageNearby = dist(r, stops[0]) < 13;
    const replay = !ready && !garageNearby && replayDiscovery();
    button.classList.toggle("rangeAction", atRange);
    button.hidden =
      !a?.phase &&
      ((!ready && !garageNearby && !replay && !atRange) || abs(driver.v) > 1);
    button.textContent =
      (mobile ? "" : "E · ") +
      t(
        a?.phase
          ? "Preskočiť|Skip"
          : atRange
            ? round
              ? "Ukončiť|End round"
              : "Strelnica|Range"
            : replay
              ? "Zopakovať úlohu|Replay challenge"
              : !ready
                ? "Garáž|Garage"
                : j!.load < 0
                  ? "Pomôcť|Assist"
                  : a!.leg
                    ? "Vyložiť|Unload"
                    : "Naložiť|Load",
      );
    const k = surface(r.x, r.z).kind;
    const terrain = t(surfaces[k]) + (driver.run.wheelspin > 2.4 ? t(" · Preklz| · Wheelspin") : "");
    el("rideVelocity").textContent = (driver.v < 0 ? "R " : "") + Math.round(abs(driver.v) * 3.6);
    el("rideSurface").textContent = terrain;
    el("rideTerrain").textContent = t("Povrch|Surface") + " · " + terrain;
    el("rideWeather").textContent = t("Počasie|Weather") + " · " + t(r.z < -220 ? "Sneženie|Snowfall" : "Zimné počasie|Winter weather");
    el("rideWallet").textContent = s.money.toLocaleString(document.documentElement.lang);
    el("rideHealthValue").textContent = Math.round(driver.run.health) + "%";
    el("rideCondition").parentElement!.setAttribute("aria-valuenow", String(Math.round(driver.run.health)));
    el("rideCondition").style.width = driver.run.health + "%";
    el("rideCondition").style.background = driver.run.health > 44 ? (mobile ? "#2be34c" : "#58eda2") : "#ff6752";
    drawMap(el("mini") as HTMLCanvasElement, r, path, t);
    ring.visible = arrow.visible = !!p && !hidden && !atRange && dist(p, r) < 110;
    if (p) {
      ring.position.set(p.x, height(p.x, p.z) + 0.16, p.z);
      ring.rotation.set(
        -PI / 2 + Math.atan((height(p.x, p.z - 1) - height(p.x, p.z + 1)) / 2),
        0,
        Math.atan((height(p.x + 1, p.z) - height(p.x - 1, p.z)) / 2),
        "ZXY",
      );
      arrow.position.copy(ring.position);
      arrow.position.y += 5;
    }
    const visible = path.filter((q) => dist(q, r) > 7 && dist(q, r) < 100);
    crumbs.forEach((m, i) => {
      const q = visible[i];
      m.visible = !!q;
      if (q) m.position.set(q.x, height(q.x, q.z) + 0.34, q.z);
    });
  }
  function smash(p: T.Vector3) {
    gun.burst(p, "snow", s.reduced);
    cannonSound("snow");
  }
  function step(dt: number) {
    const a = r.trip;
    if (a?.phase) {
      a.elapsed += dt;
      if (a.elapsed >= (a.phase === 3 ? 1.2 : 3.6)) {
        const pay = completeLeg(r);
        if (pay) {
          s.money += pay;
          resetTow();
          notify(t("Hotovo!|Complete!") + " +" + pay + " 🪙");
          tone(990, 0.32, 0.14);
        }
        save();
        hud = 0;
      }
      return;
    }
    const gas = +held("ArrowUp", "KeyW") - +held("ArrowDown", "KeyS"),
      turn = +held("ArrowRight", "KeyD") - +held("ArrowLeft", "KeyA");
    driver.step(dt, gas, turn, held("Space"), held("ShiftLeft", "ShiftRight"));
    targets.step(dt, r, s.reduced);
    if (r.vehicle === tankId) {
      if (round && firingLine(r) !== round.site) {
        round = undefined;
        notify("Opustil si strelnicu.|Left the firing line.");
      }
      lookInput.step(dt, held);
      gun.step(driver.run, dt, s.reduced);
      if (round?.step(dt, gun.inFlight)) {
        const record = round.finish((s.rangeBests ??= {}));
        const result =
          t("Zásahy|Hits") +
          " · " +
          round.hits +
          " / " +
          round.shots +
          (record ? " · " + t("Nový rekord!|New record!") : "");
        round = undefined;
        updateHud();
        menu("range", result);
        return;
      }
    } else if (gun.fx.visible) gun.updateParticles(dt);
    world.debris(dt, r);
    world.practice.collide(driver.run, smash);
    world.snow.prepareDrifts(a);
    const before = world.snow.area;
    world.snow.stamp(driver.run);
    if (a) world.snow.area = before;
    if (
      !a &&
      Math.floor(before / clearingGoal) <
        Math.floor(world.snow.area / clearingGoal)
    ) {
      s.money += 5;
      clearChime();
      notify("Cesta odhrnutá! +5 🪙|Road cleared! +5 🪙");
      save();
      hud = 0;
    }
    spray.step(driver.run, world.snow, s.reduced);
    if (a?.leg) {
      a.left = max(0, a.left - dt);
      if (a.id === 5 && driver.run.workingBlade)
        drifts.forEach((p, i) => {
          if (!a.cleared.includes(i) && world.snow.clearedDrift(i)) {
            a.cleared.push(i);
            clearChime();
            notify("Závej odhrnutý!|Drift cleared!");
            hud = 0;
            save();
          }
        });
    }
    const k = surface(r.x, r.z);
    if (
      k.secret &&
      k.distance < 3 &&
      !r.found.includes(k.secret) &&
      stops.every((p) => dist(p, r) > 18 || p.secret)
    ) {
      r.found.push(k.secret);
      save();
      hud = 0;
      tone(880, 0.2, 0.11);
      notify(
        k.secret === 1
          ? "Objav! Ľadová cesta|Discovered the ice crossing"
          : "Objav! Lesná skratka|Discovered the forest trail",
      );
    }
  }
  const pin = new T.Vector3(),
    pose = towPose();
  function frame(dt: number) {
    if (open || document.hidden) return;
    pipeline.measure(dt * 1000);
    clock += dt;
    signal -= dt;
    hud -= dt;
    stamp -= dt;
    accumulator += dt;
    while (accumulator + 1e-9 >= stepSeconds) {
      accumulator = max(0, accumulator - stepSeconds);
      if (r.trip?.phase) driver.motion.capture();
      step(stepSeconds);
      if (open) {
        accumulator = 0;
        return;
      }
    }
    const nearest = nearbyDiscovery();
    if (nearbyChallenge >= 0 && dist(discoveries[nearbyChallenge], r) > 14)
      nearbyChallenge = -1;
    if (
      nearest &&
      !discoveryState(s.learning).completed.includes(nearest.id) &&
      nearbyChallenge !== nearest.id &&
      !r.trip?.phase &&
      !(r.trip && canTransfer(r)) &&
      dist(r, stops[0]) > 13
    ) {
      nearbyChallenge = activeChallenge = nearest.id;
      menu("discovery");
      return;
    }
    if (hud <= 0) {
      const completed = discoveryState(s.learning).completed;
      challengeSprites.forEach((sprite, i) => {
        const d = discoveries[i];
        sprite.visible = dist(d, r) < 110;
        sprite.material.map = completed.includes(i)
          ? completeBadge
          : badgeMaps[i];
        sprite.position.y =
          height(d.x, d.z) + 3.8 + (s.reduced ? 0 : 0.25 * sin(clock * 2 + i));
      });
      updateHud();
      hud = 0.12;
    }
    if (stamp <= 0) {
      save();
      stamp = 2;
    }
    const trip = r.trip;
    const alpha = instant || trip?.phase ? 1 : accumulator / stepSeconds;
    const state = driver.motion.sample(alpha);
    const { x, y, yaw, pitch, roll, turn } = state,
      z = -state.d,
      v = state.speed,
      car = rig.car;
    const rank = pipeline.profile.rank;
    world.update(r, clock, dt, rank, signal > 0, s.reduced);
    const vibration = s.reduced
      ? 0
      : (0.006 + state.load * 0.014) * sin(state.time * 56);
    car.a.position.set(x, y - state.land + 0.4 * vibration, z);
    car.a.rotation.set(pitch, -yaw, roll, "YXZ");
    rig.poseWheels(state);
    rig.suspension.rotation.z =
      s.reduced || state.air ? 0 : state.bodyLean * (s.cockpit ? 0.18 : 1);
    car.pivot.rotation.y = r.vehicle === 5 ? turn * 0.26 : 0;
    car.steering.rotation.y = -turn * 1.9;
    car.shaft.rotation.z = -state.wheels[1].spin * 2;
    rig.driver.head.rotation.y = -turn * 0.43;
    rig.driver.head.rotation.x = s.reduced ? 0 : state.transfer * 0.17;
    rig.driver.arms.forEach(
      (a, i) => (a.rotation.x = 1.36 + 0.19 * turn * (i ? 1 : -1)),
    );
    rig.wheels();
    rig.animate(
      clock,
      state.rpm,
      state.travelSpeed,
      state.land,
      !s.reduced,
      dt,
      vibration * 0.6,
    );
    if (state.equippedBlade)
      rig.liftBlade(0.72 * state.bladeLift, state.bladeAngle);
    world.snow.update(state, rank, lamps, clock);
    spray.draw(state, world.snow, state.d, false, s.reduced);
    rig.headlights(lamps, rank, false, turn, 0, pitch, state.road);
    car.braking.visible = held("Space", "ArrowDown", "KeyS");
    if (tow && r.tow && state.tow) {
      blendTow(pose, state.tow.prev, state.tow.current, alpha);
      car.pivot.localToWorld(pin.set(0, 0.76, 2.31));
      pose.x = pin.x;
      pose.y = pin.y;
      pose.z = pin.z;
      const drops = trip ? jobs[trip.id].via.length - 1 : 1;
      const delivered = trip ? max(0, trip.leg - 1) / drops : 0;
      tow.draw(
        pose,
        r.tow.loaded,
        trip?.phase,
        (trip?.elapsed ?? 0) / 3.6,
        false,
        delivered,
        1 / drops,
      );
    }
    const cab = r.vehicle !== tankId && s.cockpit && !trip?.phase,
      transfer = tow && trip?.phase && !s.reduced;
    if (eye.distanceTo(car.a.position) > 40) instant = true;
    const mode = cab ? "cab" : transfer ? "transfer" : "chase";
    instant ||= mode !== previousView;
    previousView = mode;
    camera.aspect = innerWidth / innerHeight;
    const behind = transfer
      ? 6
      : 9.55 +
        (tow ? 6.75 : 0) +
        (r.vehicle >= 4 ? 1.35 : 0) +
        min(2, v * 0.083);
    const side = transfer
      ? 10
      : tow
        ? min(3.35, 2.4 * camera.aspect)
        : state.equippedBlade
          ? min(3.72, 2.4 * camera.aspect)
          : 0;
    const sn = sin(yaw),
      cs = cos(yaw);
    if (r.vehicle !== tankId) lookInput.step(dt);
    const bearing = yaw + (transfer || cab ? 0 : lookInput.yaw);
    const X = x - sin(bearing) * behind + cos(bearing) * side,
      Z = z + cos(bearing) * behind + sin(bearing) * side;
    const rise = (height(x + sn * 18, z - cs * 18) - height(x, z)) / 18;
    eye.set(
      X,
      transfer
        ? y + 4.7
        : max(
            y + 1.35,
            height(X, Z) + 4.95 + lookInput.pitch * 5,
            y + 5.23 + lookInput.pitch * 5 - behind * rise * 0.83,
          ) +
            (tow ? 3 : state.equippedBlade ? 1.12 : 0) -
            (s.reduced ? 0 : state.transfer * 0.66),
      Z,
    );
    if (!cab && !transfer) {
      for (let i = 2; i <= behind; i += 1.5) {
        const f = i / behind;
        if (world.blocked(x + (X - x) * f, z + (Z - z) * f, 1.25)) {
          eye.lerp(car.a.position, tow ? 0.22 : 0.65);
          eye.y = y + (tow ? 13 : 10);
          break;
        }
      }
    }
    const ahead = transfer ? -4 : (tow ? 1 : 4) * Math.cos(lookInput.yaw * 0.5);
    focus.set(
      x + sn * ahead,
      y + (tow ? 0.93 : 1.53) + rise * (tow ? 1.65 : 4.65),
      z - cs * ahead,
    );
    viewpoint.follow(eye, target, car.a.position, dt, instant);
    target.lerp(focus, instant ? 1 : 1 - Math.exp(-dt * 14));
    camera.lookAt(target);
    camera.fov =
      58 + (s.reduced ? 0 : min(10, v * 0.39)) + (camera.aspect < 1 ? 13 : 0);
    if (cab)
      viewpoint.drive(
        state,
        renderer,
        scene,
        rank,
        s.reduced,
        dt,
        instant,
        false,
      );
    else viewpoint.set(false);
    if (cab) {
      camera.rotateY(-lookInput.yaw * 0.66);
      camera.rotateX(lookInput.pitch);
    }
    if (r.vehicle === tankId) gun.view(state, camera, s.cockpit, s.reduced);
    camera.updateProjectionMatrix();
    instant = false;
    sun.position.set(x - 32, y + 51, z + 20);
    sun.target.position.set(x, y, z);
    const storm = min(1, max(0, (-z - 220) / 135));
    dome.position.copy(camera.position);
    environment.update(state, storm, sun, 2.1, s.reduced);
    uniforms.whiteout.value = storm * 0.85;
    shade.position.set(x, y + 0.13, z);
    shade.quaternion.copy(car.a.quaternion);
    shade.rotateX(-PI / 2);
    // A tile change can leave 192 m (Low/Medium) or 288 m (High/Ultra)
    // of ground ahead. Allow for the chase camera and the streaming strip.
    fog.far = min(rank < 2 ? 172 : 266, 199 + rank * 29 - storm * 112);
    fog.near = 68 - storm * 46;
    snow.uniforms.height.value = renderer.domElement.height;
    snow.update(
      dt,
      clock,
      0.23 + storm * 0.77,
      storm,
      0.52 + 0.31 * sin(clock * 0.91),
      y,
      rank,
      s.reduced,
      false,
      lamps ? world.snow.beam.value : undefined,
    );
    motor(
      abs(v),
      surface(x, z).kind,
      abs(driver.slip),
      state.load,
      r.vehicle,
      state,
      cab,
      world.snow.flow,
      (world.snow.tyreSnow[0] + world.snow.tyreSnow[1]) * 0.5,
    );
    pipeline.render(scene, camera, transfer ? behind : 0);
  }
  return {
    start,
    frame,
    key,
    action,
    pause: () => {
      if (!open) menu("pause");
    },
  };
}
