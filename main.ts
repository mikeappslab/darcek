import {
  tankHud,
  drivingPad,
  hudIcon,
  utilityMenu,
  ploughButton,
  touchHud,
} from "./drivingHud";
import { coinHTML, setCoinText } from "./currency";
import { routes, rocketShortcut } from "./routes";
import { jobs, restore, type Ride } from "./trails";
import {
  qualityNames,
  options,
  preset,
  type Preferences,
  type Quality,
} from "./profiles";
import {
  tyres,
  sizes,
  tracks,
  runningGear,
  factory,
  type Setup,
} from "./runningGear";
import {
  notebook,
  missions,
  remaining,
  creditLegacyProgress,
  answerCoins,
  finishCoins,
} from "./learning";
import { school, journal } from "./school";
import { chapterNavigation, mapView } from "./map";
import {
  challenges,
  cashPrize,
  modes,
  events,
  tasks,
  badges,
  lengths,
  chapters,
} from "./journey";
import "@fontsource/lilita-one";
import "@fontsource/nunito/900.css";
import "@fontsource/nunito/700.css";
import "./style.css";
import { showGift } from "./gift";
import menuGarage from "./assets/menu/garage.png?url";
import menuRecords from "./assets/menu/records.png?url";
import menuJournal from "./assets/menu/journal.png?url";
import levelJournal from "./assets/levels/journal.png?url";
import levelTractor from "./assets/levels/tractor.png?url";
import tankIcon from "./assets/garage/tank.svg?url";
import garageTractor from "./assets/garage/tractor.png?url";
import garageParts from "./assets/garage/parts.png?url";
import garagePaint from "./assets/garage/paint.png?url";
import garagePlough from "./assets/garage/plough.png?url";
import garageWheel from "./assets/garage/wheel.png?url";
import garageTrailer from "./assets/garage/trailer.png?url";
import {
  fleet,
  tankId,
  tankUpgrades,
  fittedUpgrades,
  bladeFor,
  transportRatio,
  chassis,
  upgrades,
  finishes,
  stages,
  card,
  attachments,
  finale,
} from "./content";
import { audio, tone, theme } from "./sound";
import type { Game } from "./game";
import {
  trailers,
  locker,
  paints,
  equipment,
  claimDelivery,
  type Tow,
} from "./trailers.ts";
import type { Run } from "./rally";
type RecordTime = { score: number; time: number; stars: number; gifts: number };
let s = {
  en: false,
  version: 7,
  haul: locker(),
  ride: undefined as Ride | undefined,
  quality: "auto" as Quality,
  cockpit: false,
  visual: {} as Preferences["visual"],
  learning: notebook(),

  previousRoutes: undefined as
    undefined | { boards: RecordTime[][]; laps: number[][] },
  gear: [] as number[],
  equipment: [] as number[],
  fragments: [] as number[],
  archive: undefined as
    undefined | { boards: RecordTime[][]; laps: number[][]; bells: number[] },
  mode: 1,
  trial: false,
  seen: false,
  music: 0.55,
  effects: 0.8,
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  bells: [] as number[],
  won: [] as number[],
  legacy: [] as RecordTime[],
  boards: [[], [], []] as RecordTime[][],
  laps: [[], [], []] as number[][],
  low: matchMedia("(pointer:coarse)").matches,
  sound: true,
  hat: true,
  vehicle: 0,
  money: 0,
  level: 0,
  unlockAllMaps: false,
  kykulaDone: false,
  pendingRescue: 0,
  garage: [0],
  tyres: [0, 1],
  setups: {} as Record<number, Setup>,
  kit: [] as number[],
  owned: [] as number[],
  mods: [] as number[],
  records: [] as RecordTime[],
};
try {
  let current = localStorage.getItem("jurko-rally");
  if (current) {
    const old = JSON.parse(current);
    delete old.required;
    Object.assign(s, old);
    if (old.kykulaDone === undefined && old.level === stages.length)
      s.kykulaDone = true;
    if (old.version !== 7 && typeof old.low === "boolean")
      s.quality = old.low ? "low" : "high";
    if (
      typeof s.quality !== "string" ||
      !Object.hasOwn(qualityNames, s.quality)
    )
      s.quality = "auto";
    s.visual ??= {};
    if (old.version === 5) s.money += creditLegacyProgress(s.learning);
    if (old.version === 3) {
      s.previousRoutes = { boards: s.boards, laps: s.laps };
      s.legacy = [...s.legacy, ...s.boards.flat().filter(Boolean)];
      s.boards = [[], [], []];
      s.laps = [[], [], []];
      s.version = 7;
    } else if (
      old.version !== 4 &&
      old.version !== 5 &&
      old.version !== 6 &&
      old.version !== 7
    ) {
      s.archive = { boards: s.boards, laps: s.laps, bells: s.bells };
      s.legacy =
        old.version === 2
          ? [...s.legacy, ...s.boards.flat().filter(Boolean)]
          : old.records || [];
      s.version = 7;
      s.level = Math.min(stages.length, s.level * 2);
      s.boards = [[], [], []];
      s.laps = [[], [], []];
      s.bells = s.bells.map((i) => i * 2);
      s.seen = false;
    }
  } else {
    const old = JSON.parse(localStorage.getItem("jurko1") || "null");
    if (old) {
      for (let key of [
        "en",
        "sound",
        "low",
        "hat",
        "money",
        "vehicle",
        "owned",
        "mods",
      ] as const)
        if (key in old) Object.assign(s, { [key]: old[key] });
      if (typeof old.low === "boolean") s.quality = old.low ? "low" : "high";
      if (old.level >= 3) s.garage.push(1);
      if (old.level >= 4) s.garage.push(2);
      if (old.found?.length === 15) s.garage.push(3);
      if (!s.garage.includes(s.vehicle)) s.garage.push(s.vehicle);
    }
  }
} catch {}
s.version = 7;
s.haul = locker(s.haul);
s.low = preset(s.quality, matchMedia("(pointer:coarse)").matches).rank === 0;
s.trial = false;
s.unlockAllMaps = s.unlockAllMaps === true;
const accessibleLevel = () => (s.unlockAllMaps ? stages.length : s.level);
s.records = s.boards[s.mode];
if (s.kykulaDone) medal(0);
if (fleet.slice(0, tankId).every((_, i) => s.garage.includes(i))) medal(5);
function medal(i: number) {
  if (!s.won.includes(i)) s.won.push(i);
}
export function save() {
  try {
    localStorage.setItem(
      "jurko-rally",
      JSON.stringify({ ...s, records: undefined }),
    );
  } catch {
    notify("Ukladanie nie je dostupné|Saving unavailable");
  }
}
export function t(str: string) {
  return str.split("|")[+s.en] ?? str;
}
const el = (id: string) => document.getElementById(id)!;
const ui = el("ui"),
  cover = el("cover"),
  snow = el("flakes") as HTMLCanvasElement;
let timer = 0;
export function notify(str: string) {
  setCoinText(el("toast"), t(str));
  clearTimeout(timer);
  timer = window.setTimeout(() => (el("toast").textContent = ""), 2400);
}
const icons: Record<string, string> = {
  play: '<path fill="currentColor" d="M5 3Q5 1 7 2L22 11Q23 12 22 13L7 22Q5 23 5 21Z"/>',
  garage: '<path d="M2 21V8L12 2L22 8V21H18V10H6V21Z M7 14H17 M7 18H17"/>',
  trophy:
    '<path d="M6 3H18V9C18 18 6 18 6 9Z M6 5H2Q2 12 7 12 M18 5H22Q22 12 17 12 M12 16V21M7 22H17"/>',
  gear: '<path d="M10 2H14L15 5L18 6L21 6L23 10L20 12L21 16L18 20L15 19L13 22H10L9 19L5 20L2 16L4 13L1 10L3 6L7 6L9 5Z"/><circle cx="12" cy="12" r="3.5"/>',
  sound:
    '<path d="M3 9H7L13 4V20L7 15H3Z M16 9Q19 12 16 15 M19 5Q25 12 19 19"/>',
  mute: '<path d="M3 9H7L13 4V20L7 15H3Z M17 9L23 15M23 9L17 15"/>',
  full: '<path d="M3 9V3H9 M15 3H21V9 M3 15V21H9 M15 21H21V15"/>',
  pause: '<path stroke-width="5" d="M8 4V20 M16 4V20"/>',
};
function icon(k: string) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
    icons[k] +
    "</svg>"
  );
}
function b(id: string, str: string, cl = "") {
  return (
    '<button data-id="' + id + '" class="' + cl + '">' + t(str) + "</button>"
  );
}
let game: Game,
  screen = "home",
  inGame = false,
  previous = "home",
  last = "home",
  busy = false,
  selected = Math.min(finale, s.level),
  view = s.vehicle,
  tab = 0,
  fromGarage = "home";
const back = () => b("back", "← Späť|← Back");
function panel(title: string, html: string) {
  ui.innerHTML = coinHTML(
    '<div class="shade"><section class="panel"><h2>' +
    t(title) +
    "</h2>" +
    html +
    "</section></div>",
  );
}
function language() {
  return `<button data-id="lang" aria-label="${t("Zmeniť jazyk|Change language")}" title="${t("Zmeniť jazyk|Change language")}">${s.en ? "🇬🇧 EN ⌄" : "🇸🇰 SK ⌄"}</button>`;
}
let quitSchool: (() => void) | undefined;
let stopIndex = -1,
  chapter = 0;
function render(page: string) {
  quitSchool?.();
  quitSchool = undefined;
  if (page === "play" || page === "trophy") {
    if (accessibleLevel() < stages.length) s.trial = false;
    selected = Math.min(selected, finale, accessibleLevel());
    if (stopIndex >= 0 && accessibleLevel() <= stopIndex * 2) stopIndex = -1;
  }
  if (page === "play" && stopIndex < 0) chapter = Math.floor(selected / 4);
  screen = page;

  document.documentElement.lang = s.en ? "en" : "sk";
  document.title = t("Jurko zachraňuje Vianoce|Jurko Saves Christmas");
  inGame =
    [
      "free",
      "drive",
      "movie",
      "pause",
      "result",
      "fail",
      "card",
      "delivered",
    ].includes(page) ||
    (["graphics", "gear", "lang"].includes(page) && inGame);
  cover.hidden = snow.hidden = inGame;
  cover.classList.toggle("winterSky", page === "home");
  cover.classList.toggle("levelSky", page === "play" || page === "garage");
  ui.className = page + (s.reduced ? " reduced" : "");
  game?.pause(page !== "drive" && page !== "movie");
  if (page === "home" && !matchMedia("(pointer:coarse)").matches)
    window.requestIdleCallback?.(
      () =>
        void import("./assets").then(({ assets }) =>
          assets.prepare(s.vehicle, s.quality),
        ),
    );
  if (page === "lesson") {
    quitSchool = school(
      ui,
      s.learning,
      stopIndex,
      t,
      s.reduced,
      s,
      s.sound,
      save,
      (cash, done) => {
        s.money += cash;
        if (
          (done || cash > answerCoins) &&
          stopIndex === 7 &&
          !s.owned.includes(7)
        )
          s.owned.push(7);
        save();
      },
    );
    return;
  }
  if (page === "journal") {
    panel(
      "Jurkov denník|Jurko’s Journal",
      journal(s.learning, t, accessibleLevel()) +
        b("play", "Mapa|Map") +
        b("home", "Menu"),
    );
    return;
  }
  if (page === "home") theme("village");
  if (page === "movie") {
    ui.innerHTML =
      '<div class="letter"></div><div id="subtitle"></div><button hidden id="tow" data-key="KeyW">' +
      t("Drž a ťahaj!|Hold to tow!") +
      "</button>" +
      b("skip", "Preskočiť ›|Skip ›");
    return;
  }
  if (page === "home") {
    const nextStage = s.seen ? Math.min(s.level, finale) : 0;
    const menuCards = [
      { id: "garage", art: menuGarage, label: "Garáž|Garage" },
      { id: "trophy", art: menuRecords, label: "Rekordy|Records" },
      { id: "journal", art: menuJournal, label: "Denník|Journal" },
    ];
    const tool = (id: string, symbol: string, label: string) =>
      `<button data-id="${id}" aria-label="${t(label)}" title="${t(label)}">${icon(symbol)}</button>`;
    ui.innerHTML =
      '<div class="tools">' +
      tool("audio", s.sound ? "sound" : "mute", s.sound ? "Vypnúť zvuk|Mute sound" : "Zapnúť zvuk|Unmute sound") +
      tool("full", "full", "Celá obrazovka|Fullscreen") +
      tool("gear", "gear", "Nastavenia|Settings") +
      language() +
      '</div><main class="menu"><h1><div>JURKO</div><div>' +
      t("ZACHRAŇUJE|SAVES") +
      "</div><div>" +
      t("VIANOCE|CHRISTMAS") +
      '</div><i class="star" aria-hidden="true">✦</i><i class="star" aria-hidden="true">✦</i></h1>' +
      '<div class="episode">' +
      t("Čaro snežných zombíkov|The Snow Zombie Spell") +
      "</div>" +
      b(
        "play",
        icon("play") + `<span>${s.level ? t("Pokračovať|Continue") : t("Hrať|Play")}</span>`,
        "gold",
      ) +
      '<div class="menuProgress">' +
      t("Kapitola|Chapter") + " " + (Math.floor(nextStage / 4) + 1) +
      " · " + t(stages[nextStage].name) +
      '</div>' +
      b("free", "❄ Voľná jazda|❄ Free Ride", "freeBtn") +
      '<div class="row menuCards">' +
      menuCards.map(({ id, art, label }) =>
        b(id, `<img src="${art}" alt="" draggable="false"><span>${t(label)}</span>`),
      ).join("") +
      "</div></main>";
  } else if (page === "lang")
    panel(
      "Jazyk / Language",
      '<div class="row">' +
        b("sk", "🇸🇰 Slovenčina") +
        b("en", "🇬🇧 English") +
        "</div>" +
        back(),
    );
  else if (page === "graphics") {
    const q = preset(s.quality, matchMedia("(pointer:coarse)").matches);
    panel(
      "Grafika|Graphics",
      '<div class="row">' +
        (Object.keys(qualityNames) as Quality[])
          .map((k) =>
            b("quality-" + k, qualityNames[k], s.quality === k ? "gold" : ""),
          )
          .join("") +
        "</div><p>" +
        t("Rozlíšenie do |Resolution up to ") +
        q.height +
        "p · " +
        q.particles +
        t(" častíc| particles") +
        '</p><div class="row">' +
        (Object.keys(options) as (keyof typeof options)[])
          .map((k) =>
            b("fx-" + k, t(options[k]) + (s.visual[k] === false ? " ×" : " ✓")),
          )
          .join("") +
        "</div><p>" +
        t(
          "Efekty závisia od kvality a nastavenia pohybu.|Effects depend on quality and motion settings.",
        ) +
        "</p>" +
        back(),
    );
  } else if (page === "gear")
    panel(
      "Nastavenia|Settings",
      '<div class="row">' +
        language() +
        b("audio", t("Zvuk|Sound") + (s.sound ? " ✓" : " ×")) +
        b(
          "graphics",
          t("Grafika|Graphics") + " · " + t(qualityNames[s.quality]),
        ) +
        b(
          "reduced",
          t("Menej pohybu|Reduced motion") + (s.reduced ? " ✓" : " ×"),
        ) +
        b(
          "unlockMaps",
          t("Odomknúť všetky trate|Unlock all maps") +
            (s.unlockAllMaps ? " ✓" : " ×"),
          s.unlockAllMaps ? "active" : "",
        ) +
        b("hat", t("Čiapka|Hat") + (s.hat ? " ✓" : " ×")) +
        b("full", "Celá obrazovka|Fullscreen") +
        '</div><div class="mix">' +
        ["music", "effects"]
          .map(
            (key, i) =>
              "<label>" +
              t(i ? "Efekty|Effects" : "Hudba|Music") +
              ' <input type="range" min="0" max="1" step=".05" data-volume="' +
              key +
              '" value="' +
              (i ? s.effects : s.music) +
              '"></label>',
          )
          .join("") +
        "</div><p>" +
        t(
          touchHud()
            ? "Modré šípky riadia, zelený pedál pridáva plyn a červený brzdí alebo cúva. Ďalšie ovládanie je v ponuke nástrojov. Zelená cesta je hlavná, červená je skratka.|Blue arrows steer, the green pedal accelerates and the red pedal brakes or reverses. More controls are in the tools menu. Green follows the main route, red takes the shortcut."
            : "W / ↑ • plyn　S / ↓ • brzda a cúvanie<br>A D / ← → • riadenie　Medzerník • brzda　Shift • turbo<br>C • kamera　L • svetlá　H • klaksón　Esc • pauza<br>P • radlica　E • náklad<br>R • nová jazda　V • záznam<br>Zatoč na cestu podľa svojho výberu. Zelená je hlavná cesta, červená je skratka.|W / ↑ • gas　S / ↓ • brake and reverse<br>A D / ← → • steer　Space • brake　Shift • turbo<br>C • camera　L • lights　H • horn　Esc • pause<br>P • plough　E • load or unload<br>R • restart　V • replay<br>Steer onto either road. Green follows the main route, red takes the shortcut.",
        ) +
        "</p><small>" +
        t(
          "Na dotykovej obrazovke drž šípky a pedále. Vylepšenia sa prenášajú na všetky traktory.|On a touchscreen hold the arrows and pedals. Upgrades carry over to every tractor.",
        ) +
        "</small>" +
        back(),
    );
  else if (page === "play" || page === "trophy") routePage(page === "trophy");
  else if (page === "garage") garagePage();
  else if (page === "job" || page === "delivered") {
    const i = trailers.findIndex((j) => j.stage === selected),
      spec = trailers[i],
      done = page === "delivered";
    const reward = done ? paid : s.haul.claimed.includes(i) ? 0 : spec.reward;
    panel(
      spec.icon + " " + t(done ? "Doručené!|Delivered!" : spec.job),
      '<div class="dispatch"><div class="big">' +
        t(spec.origin) +
        "  →  " +
        t(spec.destination) +
        "</div><p>" +
        (spec.to - spec.from - 12) +
        " m · " +
        t(spec.cargo) +
        " · " +
        t(spec.name) +
        " · " +
        t(
          s.haul.owned.includes(i)
            ? "Vlastný príves|Your trailer"
            : "Bezplatná výpožička|Free loan",
        ) +
        "</p><strong>" +
        (reward
          ? "+" +
            reward +
            " 🪙 " +
            t(
              done
                ? "za doručenie|earned"
                : "za prvé doručenie|on first delivery",
            )
          : t("✓ Odmena získaná|✓ Reward collected")) +
        "</strong><p>" +
        t(
          done
            ? "Ďakujeme za pomoc, Jurko!|Thanks for helping, Jurko!"
            : "Jazdi bez časového limitu. Zastav pri zlatej šípke a stlač E alebo ťukni na tlačidlo pre náklad.|Take your time. Stop by each gold arrow and press E or tap the cargo button to load or unload.",
        ) +
        '</p><div class="row">' +
        b("play", "← Trate|← Tracks", done ? "gold" : "") +
        b(
          "dispatch",
          done ? "Znova|Again" : "Vyraziť|Start delivery",
          done ? "" : "gold",
        ) +
        "</div></div>",
    );
  } else if (page === "drive") {
    const tr = game.run.track;
    const stage = tr.drive
      ? "17 · " + tr.spec.name
      : game.run.job
        ? t(game.run.job.spec.job)
        : tr.practice
          ? t("Skúšobná jazda|Test drive")
          : selected + 1 + " · " + t(tr.spec.name);
    const tools =
      b("camera", `<span class="utilityIcon">${s.cockpit ? "🚜" : "📷"}</span><span class="utilityLabel">${t("Kamera|Camera")}</span>`) +
      b("recenter", `↺ <span class="utilityLabel">${t("Vycentrovať|Recenter")}</span>`) + b("lights", `☀ <span class="utilityLabel">${t("Svetlá|Lights")}</span>`) +
      b("start", "↻ " + t("Od štartu|Restart"), "mobileUtility") +
      '<button id="replayJump" hidden>▶ ' + t(touchHud() ? "Záznam|Replay" : "Záznam • V|Replay • V") + '</button>' +
      '<div class="utilityStatus"><span id="utilityTerrain"></span><span id="utilityWeather"></span><span id="utilityGearbox"></span></div>';
    ui.innerHTML = coinHTML(`<div id="damage"></div><div id="burst"></div>
      <div class="hudHeader"><div class="driveHeader">
        <div class="ribbon"><div class="stageCard"><div class="stageName">${stage}</div><div class="bar"><i id="progress"></i></div><div class="split"><span id="clock">0 s</span><span id="meters">${tr.length} m</span></div><div id="loot" class="pickupSummary">🪙 0　🎁 0　⭐ 0</div></div>${tr.drive || game.run.trial || game.run.job ? "" : '<div id="challenge"></div>'}</div>
        <div class="raceTools"><div class="points"><span class="scoreLabel">${t("Body|Score")}</span><span class="scoreStar" aria-hidden="true">★</span><span id="total">0</span></div>${tr.practice ? b("endTest", icon("garage")) : ""}${b("pause", hudIcon("pause"))}${b("horn", hudIcon("horn"), "hudHorn")}${utilityMenu(t, tools)}</div>
      </div><div class="driveNotices"><div id="hint"></div><div id="feat"></div><div id="combo"></div></div></div>
      ${game.run.equippedBlade ? `<div id="ploughTools"><button id="blade" data-id="blade">${ploughButton()}</button><button id="angle" data-id="angle"></button><div class="clearing" id="clearArea" hidden></div></div>` : ""}
      ${game.run.job ? '<button id="transfer" data-id="transfer" class="gold" hidden></button>' : ""}
      ${game.run.gear.includes(1) ? '<button id="boost" data-key="ShiftLeft" aria-label="Turbo">🚀 Turbo</button>' : ""}
      <div class="meter"><div class="speedReadout"><strong id="km">0</strong> km/h</div><div id="gearbox"></div><div id="surface"></div><div class="healthReadout"><div id="health">♥ <span id="healthValue">100%</span></div><div class="bar" role="progressbar" aria-label="${t("Zdravie|Health")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i id="condition"></i></div></div></div>
      ${game.run.vehicle === tankId ? tankHud(t) : ""}${drivingPad(t)}`);
  } else if (page === "pause")
    panel(
      "Prestávka|Paused",
      '<div class="row">' +
        b("resume", "Pokračovať|Continue", "gold") +
        b("start", "Od štartu|Restart") +
        (game.run.track.practice
          ? b("endTest", "Garáž|Garage")
          : b("gear", "Nastavenia|Settings") +
            b("play", "Trate|Tracks") +
            b("home", "Hlavné menu|Main menu")) +
        "</div>",
    );
  else if (page === "result" || page === "fail") results(game.run);
  else if (page === "card")
    panel(
      "🎄 " + t("Vianoce sú zachránené!|Christmas is saved!"),
      "<p>" + t(card) + "</p>" + b("home", "Hlavné menu|Main menu", "gold"),
    );
  const labels: Record<string, string> = {
    audio: "Zvuk|Sound",
    full: "Celá obrazovka|Fullscreen",
    pause: "Pauza|Pause",
    lang: "Jazyk|Language",
    horn: "Klaksón|Horn",
    camera: "Prepnúť kameru|Switch camera",
    lights: "Svetlá|Lights",
    recenter: "Vycentrovať kameru|Recenter camera",
    endTest: "Späť do garáže|Return to garage",
    prev: "Predchádzajúci traktor|Previous tractor",
    forward: "Ďalší traktor|Next tractor",
  };
  ui.querySelectorAll<HTMLButtonElement>("button").forEach((button) => {
    if (labels[button.dataset.id!])
      button.ariaLabel = t(labels[button.dataset.id!]);
  });
}
const starRow = (n: number) =>
  '<span class="rating">' +
  "★".repeat(n) +
  "<em>" +
  "★".repeat(3 - n) +
  "</em></span>";
function routePage(records: boolean) {
  const job = trailers.findIndex((j) => j.stage === selected);
  const spec = stages[selected];
  chapter = Math.floor((stopIndex >= 0 ? stopIndex * 2 : selected) / 4);
  const modesHTML =
    '<div class="row difficulties">' +
    modes
      .map((m, i) => b("mode" + i, m, s.mode === i ? "active" : ""))
      .join("") +
    "</div>";
  let summary = s.records[selected];
  let details =
    '<div class="brief"><small class="chapter">' +
    t(chapters[Math.floor(selected / 4)]) +
    '</small><div class="big">' +
    (selected + 1) +
    " · " +
    t(spec.name) +
    "</div><small class=\"levelMeta\">" +
    lengths[selected].toLocaleString(s.en ? "en-GB" : "sk-SK") +
    " m • " +
    t(
      [
        "Slnko|Sunshine",
        "Súmrak|Sunset",
        "Mráz|Frost",
        "Noc|Night",
        "Víchrica|Blizzard",
      ][spec.sky],
    ) +
    " • " + t(spec.shortcut) +
    (summary ? " • 🏆 " + summary.score : "") +
    (routes[selected] && rocketShortcut(routes[selected])
      ? " • 🚀 " + t("Použi turbo|Use rockets")
      : "") +
    '</small><p>' + t(spec.story) + '</p><div class="levelObjectives"><div class="goal">★ ' +
    t(tasks[selected]) +
    "</div>" +
    (s.trial
      ? ""
      : '<div class="cashTask">' +
        t(challenges[selected][0]) +
        " <b>+" +
        cashPrize(selected) +
        " 🪙</b></div>") +
    "</div>" +
    b(
      "garage",
      `<img src="${s.vehicle === tankId ? tankIcon : levelTractor}" alt="" draggable="false"><span>${t(fleet[s.vehicle].name)} ›</span>`,
      "levelVehicle",
    ) +
    b(
      "start",
      s.trial ? "Časovka|Time trial" : "Štart|Start",
      "gold",
    ) +
    (job >= 0 && !records && !s.trial && selected <= accessibleLevel()
      ? b(
          "job",
          trailers[job].icon +
            " " +
            t(trailers[job].job) +
            (s.haul.claimed.includes(job)
              ? " ✓"
              : " · +" + trailers[job].reward + " 🪙"),
          "haulJob",
        )
      : "") +
    "</div>";
  if (stopIndex >= 0 && !records && !s.trial) {
    const [icon, name, intro] = missions[stopIndex];
    details =
      '<div class="brief"><small>' +
      t(chapters[chapter]) +
      '</small><div class="big">' +
      icon +
      " " +
      t(name) +
      "</div><p>" +
      t(intro) +
      "</p>" +
      (s.learning.done.includes(stopIndex)
        ? "✓ "
        : !remaining(s.learning, stopIndex)
          ? t("Odmena vyplatená ✓|Reward collected ✓")
          : '<div class="extra"><strong>🪙 ' +
            t("Získaj ešte|Earn up to") +
            " " +
            remaining(s.learning, stopIndex) +
            " " +
            t("mincí navyše|extra coins") +
            "</strong><small>" +
            t("Správna odpoveď|Correct answer") +
            " +" +
            answerCoins +
            " • " +
            t("Dokončenie|Finish") +
            " +" +
            finishCoins +
            "</small></div>") +
      b(
        "learn" + stopIndex,
        s.learning.done.includes(stopIndex)
          ? "Precvičiť|Practise"
          : s.learning.sessions[stopIndex]
            ? "Pokračovať|Resume"
            : "🎁 Hrať o mince|🎁 Play for coins",
        "gold",
      ) +
      b("leave", "Pokračovať bez úloh →|Skip and continue →", "continueRace") +
      "</div>";
  }
  const list =
    '<div class="stages resultsList">' +
    stages
      .map(({ name }, i) => {
        let r = s.records[i],
          trial = s.laps[s.mode][i];
        return (
          '<button data-id="track' +
          i +
          '" ' +
          (i > accessibleLevel() ? "disabled" : "") +
          "><i>" +
          (i + 1) +
          "</i><span>" +
          t(name) +
          (s.fragments.includes(i) ? " ✦" : "") +
          (s.bells.includes(i) ? " 🔔" : "") +
          (r
            ? "<small>" +
              r.time.toFixed(1) +
              " s　·　" +
              r.score +
              "　·　🎁 " +
              r.gifts +
              "</small>"
            : "") +
          (trial ? "<small>⏱ " + trial.toFixed(1) + " s</small>" : "") +
          "</span>" +
          (i > accessibleLevel() ? "🔒" : starRow(r?.stars || 0)) +
          "</button>"
        );
      })
      .join("") +
    "</div>";
  const achievements =
    '<div class="badges">' +
    badges
      .map(
        (a, i) =>
          "<div>" + (s.won.includes(i) ? "🏅" : "🔒") + " " + t(a) + "</div>",
      )
      .join("") +
    (s.legacy.length
      ? "<details><summary>" +
        t("Pôvodné rekordy|Previous tracks") +
        "</summary>" +
        s.legacy
          .map((r, i) =>
            r
              ? "#" +
                (i + 1) +
                " • " +
                r.time.toFixed(1) +
                " s • " +
                r.score +
                "<br>"
              : "",
          )
          .join("") +
        "</details>"
      : "") +
    "</div>";
  const progress = `<span class="levelProgress"><span title="${t("Úlomky hviezdy|Star fragments")}">✦ ${s.fragments.length}</span> <span title="${t("Dokončené úrovne|Completed levels")}">★ ${s.level}/${stages.length}</span> <span title="${t("Zvončeky|Bells")}">🔔 ${s.bells.length}/${stages.length}</span> <span title="${t("Mince|Coins")}">🪙 ${s.money.toLocaleString(s.en ? "en-GB" : "sk-SK")}</span></span>`;
  if (records) {
    panel("Rekordy a medaily|Records & medals", modesHTML +
      '<div class="planner">' + list + achievements + '</div><div class="row bottom">' +
      b("home", "← Menu") + (s.kykulaDone ? b("card", "💌") : "") + progress + "</div>");
    return;
  }
  const canTrial = accessibleLevel() === stages.length;
  const trialLabel = t("Časovka|Time trial");
  ui.innerHTML = coinHTML(`<main class="levelScreen">
    <header class="levelHeader"><h2>${t("Čaro snežných zombíkov|The Snow Zombie Spell")}</h2>${modesHTML}</header>
    <div class="planner">${mapView(accessibleLevel(), selected, t, s.bells, s.records.map((r) => r?.stars), chapter, stopIndex, s.learning.done, s.trial, s.learning, s.kykulaDone)}${details}</div>
    <footer class="levelFooter bottom">
      <div class="levelLinks">${b("home", "← Menu")}${b("journal", `<img src="${levelJournal}" alt="" draggable="false">${t("Denník|Journal")}`)}</div>
      ${chapterNavigation(accessibleLevel(), chapter, t)}
      <div class="levelModes">${b(s.trial ? "story" : "replay", "Príbeh|Story", s.trial ? "" : "storyActive")}${canTrial ? b("trial", trialLabel, s.trial ? "storyActive" : "") : `<button data-id="trial" disabled title="${t("Dokonči príbeh a odomkni časovku|Complete the story to unlock time trial")}">${trialLabel}</button>`}</div>
      ${progress}
    </footer></main>`);

}
let axleIndex = 0,
  draft: Setup | undefined,
  previewPart = "";
function tankSupports(id: string) {
  const i = Number(id.slice(1));
  if (id.startsWith("u")) return tankUpgrades.has(i);
  if (id.startsWith("a")) return !!bladeFor([i]);
  return id.startsWith("m") && [0, 1, 4, 5, 6, 7].includes(i);
}
function fitPart(state: typeof s, id: string) {
  const i = +id.slice(1);
  if (id[0] === "a") {
    const adding = !state.gear.includes(i);
    state.gear = state.gear.filter(
      (j) => attachments[j][3] !== attachments[i][3],
    );
    if (adding) state.gear.push(i);
  } else if (id[0] === "u") {
    if (!state.kit.includes(i)) state.kit.push(i);
  } else if (state.mods.includes(i))
    state.mods = state.mods.filter((x) => x !== i);
  else {
    if (i < 2 || i >= 6) state.mods = state.mods.filter((x) => x > 1 && x < 6);
    state.mods.push(i);
  }
}
let draftTow: Tow | undefined,
  paid = 0;
function previewTow(index: number, loaded: boolean) {
  return { index, loaded, style: { ...s.haul.styles[index] } };
}
function previewState() {
  const state = {
    ...s,
    vehicle: view,
    trial: false,
    tow: view === tankId ? undefined : tab === 5 ? draftTow : equipment(s.haul),
    kit: [...s.kit],
    gear: [...s.gear],
    mods: [...s.mods],
    setups: { ...s.setups, [view]: draft ?? s.setups[view] ?? factory(view) },
  };
  if (previewPart) fitPart(state, previewPart);
  return state;
}
function purchase(pair: Setup) {
  const add = [...new Set(pair.map((a) => a.tyre))].filter(
    (i) => !s.tyres.includes(i) && !(view === 2 && i === tracks),
  );
  return { add, cost: add.reduce((n, i) => n + tyres[i][2], 0) };
}
function garagePage() {
  const panelScroll = ui.querySelector<HTMLElement>(".garagePanel")?.scrollTop ?? 0;
  const m = fleet[view],
    own = s.garage.includes(view);
  const state = previewState(),
    pair = state.setups[view];
  const fit = runningGear(view, state.gear, pair);
  const stock = runningGear(s.vehicle, s.gear, s.setups[s.vehicle]);
  function values(v: number, g: typeof fit, ownedKit: number[]) {
    const kit = fittedUpgrades(v, ownedKit);
    const car = fleet[v];
    return [
      Math.round(g.speed * transportRatio * 3.6),
      Math.round(car.power * (kit.includes(2) ? 1.35 : 1)),
      Math.round(
        Math.min(
          1.85,
          g.surfaceGrip(1) *
            0.72 *
            (kit.includes(1) ? 1.26 : 1) *
            (kit.includes(0) ? 1.65 : 1),
        ) * 100,
      ),
      Math.round(car.brake * (kit.includes(3) ? 1.35 : 1)),
      Math.round(car.tough * 100 * (kit.includes(6) ? 1.65 : 1)),
      Math.round(g.steering * 100),
    ];
  }
  const baseline = values(s.vehicle, stock, s.kit),
    actual = values(view, fit, state.kit);
  const stats = [
    "Rýchlosť|Speed",
    "Výkon|Power",
    "Záber na snehu|Snow grip",
    "Brzdy|Braking",
    "Odolnosť|Durability",
    "Riadenie|Steering",
  ].map((n, i) => [n, actual[i], [110, 21, 250, 22, 210, 120][i]] as const);
  let rows =
    tab === 0
      ? stats
          .map(
            ([n, v, cap], i) =>
              '<div class="stat"><span class="statLabel">' +
              t(n) +
              '</span><div class="bar"><i style="width:' +
              Math.min(100, (v * 100) / cap) +
              '%"></i></div><span class="statValue">' +
              v +
              (s.vehicle !== view
                ? " <small>(" + (v > baseline[i] ? "+" : "") + (v - baseline[i]) + ")</small>"
                : "") +
              "</span></div>",
          )
          .join("")
      : "";
  if (tab && tab < 4) {
    const parts =
      tab === 1
        ? upgrades
        : tab === 3
          ? attachments
          : finishes.map((x) => [x, "", 50] as [string, string, number]);
    // Group blades by clearing width without renumbering saved gear.
    const order = parts.map((_, i) => i);
    if (tab === 3)
      order.sort(
        (a, b) => (bladeFor([a])?.span ?? 10) - (bladeFor([b])?.span ?? 10),
      );
    rows = order
      .map((i) => {
        const [name, detail, cost] = parts[i];
        const id = (tab === 1 ? "u" : tab === 3 ? "a" : "m") + i;
        if (view === tankId && !tankSupports(id)) return "";
        if (tab === 2 && i >= 6 && !s.owned.includes(i)) return "";
        let active = (tab === 1 ? s.kit : tab === 3 ? s.gear : s.mods).includes(
          i,
        );
        let price = active
          ? "✓"
          : (tab === 2 && s.owned.includes(i)) ||
              (tab === 3 && s.equipment.includes(i))
            ? "+"
            : "🪙 " + cost;
        const blade = tab === 3 && bladeFor([i]);
        const width = blade
          ? (2 * blade.span * chassis[view].scale).toLocaleString(
              s.en ? "en" : "sk",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 },
            ) + " m · "
          : "";
        const blocked = tab === 3 && i === 4 && pair[1].tyre === tracks;
        return (
          '<div class="partRow">' +
          b(
            "try" + id,
            previewPart === id ? "↶" : t("Skús|Try"),
            previewPart === id ? "active" : "tryPart",
          ) +
          b(
            id,
            "<span>" +
              t(name) +
              "<small>" +
              (blocked
                ? t(
                    "S pásmi sa dvojmontáž vypne|Twin wheels pause on rear tracks",
                  )
                : width + t(detail)) +
              "</small></span><strong>" +
              price +
              "</strong>",
            active ? "active" : "",
          ) +
          "</div>"
        );
      })
      .join("");
  }
  let editor = "",
    checkout = "";
  if (tab === 4) {
    const part = pair[axleIndex];
    const owned = (i: number) =>
      s.tyres.includes(i) || (i === tracks && view === 2);
    const { cost } = purchase(pair);
    editor =
      '<div class="fitControls">' +
      ["Predné|Front", "Zadné|Rear"]
        .map((n, i) =>
          b(
            "axle" + i,
            t(n) + " · " + Math.round(sizes[pair[i].size] * 100) + "%",
            i === axleIndex ? "active" : "",
          ),
        )
        .join("") +
      '</div><div class="fitControls">' +
      sizes
        .map((n, i) =>
          b(
            "size" + i,
            Math.round(100 * n) + "%",
            part.size === i ? "active" : "",
          ),
        )
        .join("") +
      "</div>";
    rows = tyres
      .map(([name, detail, price], i) =>
        b(
          "tyre" + i,
          "<span>" +
            t(name) +
            "<small>" +
            t(detail) +
            "</small></span><strong>" +
            (owned(i)
              ? part.tyre === i
                ? "✓"
                : t("Voľné|Free")
              : "🪙 " + price) +
            "</strong>",
          part.tyre === i ? "active" : "",
        ),
      )
      .join("");
    checkout =
      '<div class="fitControls">' +
      b("factory", "Pôvodné|Factory") +
      b(
        "install",
        cost
          ? t("Kúpiť a nasadiť|Buy & fit") + " · 🪙 " + cost
          : "Nasadiť ✓|Fit ✓",
        "gold",
      ) +
      "</div>";
  }
  if (tab === 5 && draftTow) {
    const { index, loaded, style } = draftTow,
      spec = trailers[index],
      mine = s.haul.owned.includes(index);
    const colors = [
      "Červená|Red",
      "Modrá|Blue",
      "Zelená|Green",
      "Oranžová|Orange",
      "Fialová|Purple",
      "Biela|White",
    ];
    rows =
      '<div class="haulOptions"><div class="haulFleet">' +
      trailers
        .map((j, i) =>
          b(
            "wagon" + i,
            j.icon +
              " " +
              t(j.name) +
              "<small>" +
              (s.haul.selected === i
                ? t("Pripojený ✓|Hitched ✓")
                : s.haul.owned.includes(i)
                  ? t("Vlastný|Owned")
                  : j.price + " 🪙") +
              "</small>",
            i === index ? "active" : "",
          ),
        )
        .join("") +
      '</div><div class="swatches">' +
      paints
        .map(
          (n, i) =>
            '<button data-id="paint' +
            i +
            '" aria-label="' +
            t(colors[i]) +
            '" aria-pressed="' +
            (i === style.paint) +
            '" style="--finish:#' +
            n.toString(16).padStart(6, "0") +
            '">' +
            (i === style.paint ? "✓" : "") +
            "</button>",
        )
        .join("") +
      '</div><div class="fitControls">' +
      b("rim", t("Disky|Rims") + " · " + (style.rim + 1)) +
      b("festive", "🎄 " + t("Ozdoby|Trim"), style.festive ? "active" : "") +
      b("lamps", "💡 " + t("Svetlá|Lights"), style.lights ? "active" : "") +
      "</div>" +
      b(
        "loadout",
        (loaded ? "✓ " : "○ ") +
          t(spec.cargo) +
          " · " +
          t(loaded ? "Vyprázdniť|Empty trailer" : "Naložiť|Load"),
        "cargo",
      ) +
      "</div>";
    checkout =
      '<div class="fitControls">' +
      (s.haul.selected >= 0 ? b("park", "Odpojiť|Detach") : "") +
      b(
        "hitch",
        mine
          ? "Uložiť a pripojiť|Save and hitch"
          : t("Kúpiť a pripojiť|Buy and hitch") + " · " + spec.price + " 🪙",
        "gold",
      ) +
      "</div>";
  }
  const views = [
    ["front", "Spredu|Front"],
    ["side", "Zboku|Side"],
    ["rear", "Zozadu|Rear"],
    ["close", "Motor|Engine"],
    ["wheel", "Kolesá|Wheels"],
    ["seat", "Kabína|Cab"],
    ["tool", "Radlica|Blade"],
    ["out", "−"],
    ["in", "+"],
    ["spin", "↻"],
  ];
  const cameraButtons = views
    .filter(([id]) => id !== "spin" || !s.reduced)
    .map(
      ([id, label]) =>
        '<button data-view="' +
        id +
        '" aria-label="' +
        t(
          id === "spin"
            ? "Otáčanie|Toggle spin"
            : id === "in"
              ? "Priblížiť|Zoom in"
              : id === "out"
                ? "Oddialiť|Zoom out"
                : label,
        ) +
        '">' +
        t(label) +
        "</button>",
    )
    .join("");
  const diff = (n: number) =>
    n === 0 ? "" : " (" + (n > 0 ? "+" : "") + n + ")";
  const compare =
    '<div class="compare">' +
    (tab === 1 ? [1, 3, 4] : [0, 2, 5])
      .map(
        (i) =>
          (i === 0 ? "⚡" : t(stats[i][0]) + " ") +
          actual[i] +
          (i === 0 ? " km/h" : "") +
          diff(actual[i] - baseline[i]),
      )
      .join("　") +
    "</div>";
  const shelves = [
    [
      view === tankId ? "Tank|Tank" : "Traktor|Tractor",
      view === tankId ? tankIcon : garageTractor,
    ],
    ["Diely|Parts", garageParts],
    ["Štýl|Style", garagePaint],
    ["Výbava|Gear", garagePlough],
    ["Kolesá|Wheels", garageWheel],
    ["Prívesy|Trailers", garageTrailer],
  ];
  if (view === tankId) shelves.splice(4);
  const shelfNote = t(
    tab === 5
      ? "Na rozvoz požičiame príves zadarmo. V časovke ostane v garáži.|Free loans on deliveries. Trailers stay parked for time trials."
      : tab === 1
        ? "Diely platia pre všetky kompatibilné vozidlá.|Parts work on all compatible vehicles."
        : tab === 3
          ? "✓ nasadené • + nasadiť|✓ fitted • + fit part"
          : "",
  );
  ui.innerHTML = coinHTML(`<div class="shade garageShade"><section class="panel garagePanel">
    <header class="garageHeader">
      ${back()}
      <h2>${t("Moja garáž|My garage")}</h2>
      <div class="garageBalance" aria-label="${t("Mince|Coins")}">🪙 ${s.money.toLocaleString(s.en ? "en-GB" : "sk-SK")}</div>
    </header>
    <div class="workshop">
      <div class="showroom">
        <div class="displayBay"><canvas id="preview" tabindex="0" aria-label="${t("Potiahni a otáčaj|Drag to rotate")}"></canvas><div class="views">${cameraButtons}</div></div>
        <div class="model">${b("prev", "‹")}<div class="modelCaption"><span class="big">${t(m.name)}</span><small>${t(m.detail)}</small></div>${b("forward", "›")}</div>
      </div>
      <div class="shelf">
        <div class="tabs">${shelves.map(([name, art], i) => b("tab" + i, `<img src="${art}" alt="" draggable="false"><span>${t(name)}</span>`, tab === i ? "active" : "")).join("")}</div>
        ${tab === 0 ? `<h3>${t(view === tankId ? "Vlastnosti tanku|Tank stats" : "Vlastnosti traktora|Tractor stats")}</h3>` : ""}
        ${editor}
        <div class="stock${tab === 0 ? " tractorStats" : ""}">${rows}</div>
        ${checkout}
        ${tab === 0 ? "" : compare}
        ${shelfNote ? `<small>${shelfNote}</small>` : ""}
      </div>
    </div>
    <footer class="garageFooter">
      <div class="garageActions">
        ${b("buy", !own ? t("Kúpiť|Buy") + " · 🪙 " + m.cost : view === s.vehicle ? t("✓ Vybrané|✓ Selected") : t("Vybrať|Select"), view === s.vehicle ? "active" : "gold")}
        ${b("testDrive", "Skúšobná jazda|Test drive")}
        ${own && view !== 0 ? b("sell", t("Predať|Sell") + " · 🪙 " + m.cost / 2) : ""}
      </div>
      ${fromGarage === "free" ? b("free", "Voľná jazda →|Free Ride →", "gold") : b("play", "Trate →|Tracks →", "gold")}
    </footer>
  </section></div>`);
  ui.querySelector<HTMLElement>(".garagePanel")!.scrollTop = panelScroll;
  game.display(state, el("preview") as HTMLCanvasElement);
}
let best = false;
function finish(r: Run) {
  if (r.job && r.outcome === "win") {
    paid = claimDelivery(s.haul, r.job.index);
    s.money += paid;
    save();
    render("delivered");
    return;
  }
  if (r.track.practice) {
    render("garage");
    return;
  }
  if (r.outcome !== "win") {
    render("fail");
    return;
  }
  if (r.track.drive) {
    s.pendingRescue = 0;
    s.kykulaDone = true;
    medal(0);
    save();
    render("card");
    return;
  }
  if (r.trial) {
    const times = s.laps[s.mode];
    best = !times[selected] || r.time < times[selected];
    if (best) times[selected] = r.time;
    save();
    render("result");
    return;
  }
  if (r.bell && !s.bells.includes(selected)) {
    s.bells.push(selected);
    if (s.bells.length === stages.length && !s.owned.includes(6)) {
      medal(2);
      s.owned.push(6);
      s.mods.push(6);
    }
  }
  if (r.fragment && !s.fragments.includes(selected)) s.fragments.push(selected);
  if (!r.recoveries && !r.hits) medal(1);
  if (r.drift >= 3) medal(3);
  if (r.bestJump >= 5) medal(4);
  let old = s.records[selected];
  best = !old || old.score < r.score;
  s.records[selected] = {
    score: Math.max(old?.score || 0, r.score),
    time: Math.min(old?.time ?? Infinity, r.time),
    stars: Math.max(old?.stars || 0, r.rating),
    gifts: Math.max(old?.gifts || 0, r.gifts),
  };
  // Advance ordinary story progress only through completed stages.
  while (s.level < stages.length && s.boards.some((board) => board[s.level]))
    s.level++;
  if (s.kykulaDone) medal(0);
  if (s.mode === 2 && s.records.filter(Boolean).length === stages.length)
    medal(6);
  s.money += r.claim();
  save();
  render("result");
}
function results(r: Run) {
  const win = r.outcome === "win";
  let reason: Record<string, string> = {
    fall: "Mimo trate! Pred zákrutou pribrzdi a na rampe pridaj.|Off the trail! Brake for corners and accelerate on ramps.",
    crash:
      "Traktor potrebuje opravu. Skús pred prekážkou pribrzdiť.|Time for repairs. Try braking before obstacles.",
    stuck:
      "Zapadol si. Skús nabudúce cúvnuť.|Stuck in the snow. Try reversing next time.",
  };
  panel(
    win
      ? t(
          selected === finale && !r.trial
            ? "Posledná cesta na Kykulu!|One last drive to Kykula!"
            : "V cieli!|Finish!",
        )
      : t("Skús to znova!|Try again!"),
    (win
      ? r.trial
        ? "<p>⏱ " +
          r.time.toFixed(2) +
          " s　🏆 " +
          s.laps[s.mode][selected].toFixed(2) +
          " s</p>"
        : '<p class="discovery">✦ ' +
          t(events[selected][1]) +
          '</p><div class="medals">' +
          starRow(r.rating) +
          '</div><div class="big">' +
          (best ? "🏆 " + t("Nový rekord|New record") + " · " : "") +
          r.score +
          "</div><p>🎁 " +
          r.gifts +
          "　⭐ " +
          r.stars +
          "　🛡 " +
          Math.round(r.health) +
          "%　⏱ " +
          r.time.toFixed(1) +
          ' s</p><div class="payout"><span>' +
          t("Trať a zbierka|Stage and pickups") +
          "</span><b>+" +
          (r.stageReward - r.ratingReward) +
          "</b><span>★ " +
          t("Hodnotenie|Rating") +
          "</span><b>+" +
          r.ratingReward +
          "</b><span>🎯 " +
          t(challenges[selected][1]) +
          "</span><b>+" +
          r.cashBonus +
          (r.snowReward
            ? "</b><span>⛄ " +
              t("Zlomené čará|Spells broken") +
              "</span><b>+" +
              r.snowReward
            : "") +
          '</b></div><div class="big">' +
          t("Spolu|Total") +
          " + " +
          r.reward +
          " 🪙</div><small>" +
          (r.objective ? "✓ " : "○ ") +
          t(tasks[selected]) +
          "　·　" +
          t("Cieľ|Target") +
          " " +
          r.target +
          (r.fragment ? "　✦" : "") +
          (r.bell ? "　🔔" : "") +
          "</small>"
      : "<p>" + t(reason[r.outcome]) + "</p>") +
      '<div class="row">' +
      (win && !r.trial
        ? selected === finale
          ? b("track" + stages.length, "17 · Kykula →", "gold")
          : b("next", "Ďalšia trať|Next stage", "gold")
        : "") +
      b("start", "Znova|Retry", win ? "" : "gold") +
      b("garage", "Garáž|Garage") +
      b("play", "Trate|Tracks") +
      "</div>",
  );
}
// Keep the preview and draft intact until the native dialog closes.
async function money(n: number, item: string, sale = false) {
  if (!n) return true;
  if (!sale && s.money < n) {
    notify("Chýbajú mince. Zopakuj si trať!|Need more coins? Replay a stage!");
    return false;
  }
  const dialog = document.createElement("dialog");
  dialog.className = "checkoutDialog";
  dialog.setAttribute("aria-labelledby", "purchaseTitle");
  dialog.innerHTML = coinHTML(`<form method="dialog">
    <h2 id="purchaseTitle">${t(sale ? "Potvrdiť predaj?|Confirm sale?" : "Potvrdiť nákup?|Confirm purchase?")}</h2>
    <p>${item}</p>
    ${sale && view === s.vehicle ? "<small>" + t("Po predaji presadneš do traktora Hrdzavček.|You’ll switch to Little Rusty.") + "</small>" : ""}
    <div>🪙 ${sale ? "+" : ""}${n}</div>
    <small>${t(sale ? "Po predaji budeš mať|Balance after sale" : "Po nákupe ti zostane|Balance after purchase")} · 🪙 ${s.money + (sale ? n : -n)}</small>
    <footer><button autofocus value="cancel" data-id="cancelBuy">${t("Zrušiť|Cancel")}</button>
    <button class="gold" value="confirm" data-id="${sale ? "confirmSell" : "confirmBuy"}">${t(sale ? "Predať|Sell" : "Kúpiť|Buy")}</button></footer>
  </form>`);
  document.body.append(dialog);
  const closed = new Promise<void>(
    (resolve) => (dialog.onclose = () => resolve()),
  );
  dialog.showModal();
  await closed;
  dialog.remove();
  if (
    dialog.returnValue !== "confirm" ||
    screen !== "garage" ||
    (!sale && s.money < n)
  )
    return false;
  s.money += sale ? n : -n;
  tone(1080, 0.4);
  return true;
}
async function click(id: string) {
  if (ui.inert || busy || document.querySelector(".checkoutDialog")) return;
  if (screen === "garage" && view === tankId) {
    const part = id.replace(/^try/, "");
    if (/^[uam]\d/.test(part) && !tankSupports(part)) return;
    if (["tab4", "tab5", "install", "hitch"].includes(id)) return;
  }
  if (screen === "garage" && fromGarage === "free" && id === "back")
    id = "free";
  audio(s.sound, s.music, s.effects);
  tone(660, 0.09, 0.07);
  if (
    screen === "drive" &&
    (id === "angle" || id === "blade" || id === "transfer" || id === "horn")
  ) {
    game[id]();
    return;
  }
  if (id === "skip") {
    game.skip();
    return;
  }
  if (id === "leave") {
    stopIndex = -1;
    render("play");
    return;
  }
  if (id.startsWith("learn")) {
    const m = +id.slice(5);
    if (!s.trial && accessibleLevel() > 2 * m && missions[m]) {
      stopIndex = m;
      chapter = Math.floor(m / 2);
      render("lesson");
    }
    return;
  }
  if (id.startsWith("stop")) {
    stopIndex = +id.slice(4);
    selected = stopIndex * 2 + 1;
    render("play");
    return;
  }
  if (id.startsWith("chapter")) {
    chapter = +id.slice(7);
    selected = Math.min(accessibleLevel(), chapter * 4);
    stopIndex = -1;

    render("play");
    return;
  }
  if (id === "journal") s.trial = false;
  if (id === "play" && screen !== "garage") {
    stopIndex = -1;
  }
  if (id.startsWith("mode")) {
    s.mode = +id[4];
    s.records = s.boards[s.mode];
    save();
    render(screen);
    return;
  }
  if (id === "trial" || id === "story") {
    stopIndex = -1;
    s.trial = id === "trial" && !s.trial;
    render("play");
    return;
  }
  if (id === "replay") {
    stopIndex = -1;
    selected = 0;
    s.trial = false;
  }
  const restart = id === "start" && ["drive", "pause", "fail"].includes(screen);
  const finaleSelected = id === "track" + stages.length;
  const resume =
    s.pendingRescue !== 0 &&
    (finaleSelected || (id === "play" && screen === "home"));
  if (finaleSelected && (s.trial || accessibleLevel() !== stages.length))
    return;
  const drive =
    finaleSelected || resume || (restart && game.run.track.drive)
      ? "festive"
      : undefined;
  if (id === "endTest") {
    render("garage");
    return;
  }
  if (
    id === "testDrive" ||
    (id === "start" &&
      ["pause", "drive"].includes(screen) &&
      game.run.track.practice)
  ) {
    game.start(1, previewState(), false, true, -1);
    render("drive");
    return;
  }
  if (id === "pause" && game.run.outcome) return;
  if (
    drive ||
    id === "free" ||
    id === "garage" ||
    id === "start" ||
    id === "replay" ||
    id === "dispatch"
  ) {
    const job =
      id === "dispatch"
        ? trailers.findIndex(
            (j) => j.stage === selected && selected <= accessibleLevel(),
          )
        : id === "start" && ["drive", "pause"].includes(screen)
          ? (game.run.job?.index ?? -1)
          : -1;
    if (id === "dispatch" && (job < 0 || s.trial)) return;
    if (job >= 0 && s.vehicle === tankId)
      return notify("Na rozvoz vyber traktor|Select a tractor for deliveries");
    busy = true;
    try {
      if (!game) {
        panel("Jurko", "❄ " + t("Načítavam…|Loading…"));
        const module = await import("./game");
        await module.assets.prepare(s.vehicle, s.quality);
        game = module.create(
          finish,
          t,
          () => {
            s.seen = true;
            save();
            render("drive");
          },
          () => {
            if (!s.pendingRescue) {
              s.money += game.run.claim();
              s.pendingRescue = 1;
              save();
            }
            render("movie");
          },
        );
      } else if (!game.assets.ready(s.vehicle, s.quality))
        await game.assets.prepare(s.vehicle, s.quality);
      if (id === "free") {
        const ride = (s.ride = restore(s.ride, s.vehicle, equipment(s.haul)));
        if (
          (screen === "garage" &&
            !(
              s.vehicle === tankId &&
              ride.trip &&
              jobs[ride.trip.id].load >= 0
            )) ||
          !s.garage.includes(ride.vehicle)
        ) {
          ride.vehicle = s.vehicle;
          if (!ride.trip) ride.tow = equipment(s.haul);
        }
        if (ride.vehicle === tankId) ride.tow = undefined;
        if (!game.assets.ready(ride.vehicle, s.quality))
          await game.assets.prepare(ride.vehicle, s.quality);
        render("free");
        game.explore(s, ride, save, notify, (garage) => {
          game.leaveRide();
          if (garage) {
            s.vehicle = ride.vehicle;
            void click("garage");
          } else render("home");
        });
      } else if (id !== "garage") {
        const intro =
          job < 0 && selected === 0 && !s.trial && (!s.seen || id === "replay");
        if (drive) {
          selected = finale;
          game.start(
            2,
            {
              ...s,
              trial: false,
              tow: s.vehicle === tankId ? undefined : equipment(s.haul),
            },
            false,
            false,
            -1,
            drive,
          );
          if (resume) game.run.outcome = "win";
        } else if (job >= 0)
          game.start(
            trailers[job].map,
            {
              ...s,
              mode: 0,
              trial: false,
              gear: s.gear.filter((i) => i !== 1),
              tow: equipment(s.haul, job),
            },
            false,
            false,
            job,
          );
        else
          game.start(
            selected,
            {
              ...s,
              tow:
                s.trial || s.vehicle === tankId ? undefined : equipment(s.haul),
            },
            intro,
          );
        render(!drive && intro ? "movie" : "drive");
      } else {
        fromGarage =
          screen === "free" ? "free" : screen === "home" ? "home" : "play";
        view = s.vehicle;
        tab = 0;
        draft = undefined;
        previewPart = "";
        axleIndex = 0;
        render("garage");
      }
    } catch (e) {
      console.error(e);
      render("home");
      notify("Skontroluj WebGL 2 a obnov stránku|Check WebGL 2 and reload");
    } finally {
      busy = false;
    }
    return;
  }
  if (id === "lang") {
    last = screen;
    render("lang");
    return;
  }
  if (id === "sk" || id === "en") {
    s.en = id === "en";
    save();
    render(last);
    return;
  }
  if (id === "recenter" && screen === "drive") {
    game.recenterCamera();
    return;
  }
  if (id === "camera" && screen === "drive") {
    s.cockpit = !s.cockpit;
    game.perspective(s.cockpit);
    save();
    const btn = ui.querySelector('[data-id="camera"]')!;
    btn.querySelector(".utilityIcon")!.textContent = s.cockpit ? "🚜" : "📷";
    return;
  }
  if (id === "graphics") {
    render("graphics");
    return;
  }
  if (screen === "graphics" && id === "back") {
    render("gear");
    return;
  }
  if (id === "back") {
    render(
      screen === "lang" ? last : screen === "garage" ? fromGarage : previous,
    );
    return;
  }
  if (id === "full") {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify("F11");
    }
    return;
  }
  if (id === "unlockMaps") {
    s.unlockAllMaps = !s.unlockAllMaps;
  } else if (id.startsWith("quality-")) {
    s.quality = id.slice(8) as Quality;
    s.low =
      preset(s.quality, matchMedia("(pointer:coarse)").matches).rank === 0;
  } else if (id.startsWith("fx-")) {
    const key = id.slice(3) as keyof typeof options;
    s.visual[key] = s.visual[key] === false;
  } else if (["audio", "hat", "reduced"].includes(id)) {
    let key = (id === "audio" ? "sound" : id) as "sound" | "hat" | "reduced";
    s[key] = !s[key];
    audio(s.sound, s.music, s.effects);
  } else if (id === "lights") {
    game.lights();
    return;
  } else if (id === "resume") {
    busy = true;
    try {
      if (!game.assets.ready(game.run.vehicle, s.quality))
        await game.assets.prepare(game.run.vehicle, s.quality);
    } finally {
      busy = false;
    }
    game.refresh(game.run.track.practice ? previewState() : s);
    render("drive");
    return;
  } else if (id === "next") {
    selected++;
    stopIndex =
      selected % 2 === 1 && !s.learning.done.includes((selected - 1) / 2)
        ? (selected - 1) / 2
        : -1;
    render("play");
    return;
  } else if (id.startsWith("track")) {
    let i = Number(id.slice(5));
    if (i <= accessibleLevel()) {
      selected = i;
      stopIndex = -1;
    }
    render("play");
    return;
  } else if (id.startsWith("tab")) {
    tab = +id[3];
    draftTow =
      tab === 5 ? (equipment(s.haul) ?? previewTow(0, true)) : undefined;
    previewPart = "";
    draft = undefined;
  } else if (
    tab === 5 &&
    draftTow &&
    screen === "garage" &&
    /^(wagon[0-3]|paint[0-5]|rim|festive|lamps|loadout|hitch|park)$/.test(id)
  ) {
    const { index, style, loaded } = draftTow;
    if (id.startsWith("wagon")) draftTow = previewTow(+id[5], loaded);
    else if (id.startsWith("paint")) style.paint = +id[5];
    else if (id === "rim") style.rim = (style.rim + 1) % 3;
    else if (id === "festive") style.festive = !style.festive;
    else if (id === "lamps") style.lights = !style.lights;
    else if (id === "loadout") draftTow.loaded = !loaded;
    else if (id === "park") {
      s.haul.selected = -1;
      draftTow = undefined;
      tab = 0;
    } else {
      if (!s.haul.owned.includes(index)) {
        if (!(await money(trailers[index].price, t(trailers[index].name))))
          return;
        s.haul.owned.push(index);
      }
      s.haul.selected = index;
      s.haul.styles[index] = { ...style };
      s.haul.loaded = loaded;
      notify("Príves pripojený|Trailer hitched");
    }
  } else if (id.startsWith("try")) {
    previewPart = previewPart === id.slice(3) ? "" : id.slice(3);
  } else if (id.startsWith("axle")) axleIndex = +id[4];
  else if (id.startsWith("size") || id.startsWith("tyre")) {
    draft ??= structuredClone(s.setups[view] ?? factory(view));
    draft[axleIndex][id.startsWith("size") ? "size" : "tyre"] = +id[4];
  } else if (id === "factory") draft = factory(view);
  else if (id === "install") {
    if (!draft) return;
    const { add, cost } = purchase(draft);
    if (!(await money(cost, add.map((i) => t(tyres[i][0])).join(" + "))))
      return;
    s.tyres.push(...add);
    s.setups[view] = draft;
    draft = undefined;
  } else if (id === "prev" || id === "forward") {
    view = (view + (id === "prev" ? fleet.length - 1 : 1)) % fleet.length;
    busy = true;
    try {
      if (view === tankId && tab >= 4) tab = 0;
      if (!game.assets.ready(view, s.quality))
        await game.assets.prepare(view, s.quality);
    } finally {
      busy = false;
    }
    draft = undefined;
    previewPart = "";
  } else if (id === "sell") {
    if (screen !== "garage" || !view || !s.garage.includes(view)) return;
    if (s.ride?.trip)
      return notify(
        "Najprv dokonči alebo zruš úlohu.|Finish or cancel the current job before selling.",
      );
    const sold = view;
    if (!(await money(fleet[sold].cost / 2, t(fleet[sold].name), true))) return;
    s.garage = s.garage.filter((v) => v !== sold);
    if (s.vehicle === sold) s.vehicle = 0;
    if (s.ride?.vehicle === sold) {
      s.ride.vehicle = 0;
      s.ride.tow = equipment(s.haul);
      s.ride.tail = s.ride.yaw;
    }
    view = s.vehicle;
    tab = 0;
    draft = undefined;
    previewPart = "";
    save();
    busy = true;
    try {
      if (!game.assets.ready(view, s.quality))
        await game.assets.prepare(view, s.quality);
    } finally {
      busy = false;
    }
  } else if (id === "buy") {
    if (!s.garage.includes(view)) {
      if (!(await money(fleet[view].cost, t(fleet[view].name)))) return;
      s.garage.push(view);
    }
    s.vehicle = view;
    if (
      s.ride &&
      !s.ride.trip &&
      (view === tankId || s.ride.vehicle === tankId)
    ) {
      s.ride.vehicle = view;
      s.ride.tow = view === tankId ? undefined : equipment(s.haul);
    }
    if (fleet.slice(0, tankId).every((_, i) => s.garage.includes(i))) medal(5);
  } else if (/^a[0-9]/.test(id)) {
    const i = Number(id.slice(1));
    if (!s.equipment.includes(i)) {
      if (!(await money(attachments[i][2], t(attachments[i][0])))) return;
      s.equipment.push(i);
    }
    fitPart(s, id);
    previewPart = "";
  } else if (/^u\d/.test(id)) {
    let i = +id[1];
    if (s.kit.includes(i) || !(await money(upgrades[i][2], t(upgrades[i][0]))))
      return;
    fitPart(s, id);
    previewPart = "";
  } else if (/^m\d/.test(id)) {
    let i = +id[1];
    if (!s.owned.includes(i)) {
      if (!(await money(50, t(finishes[i])))) return;
      s.owned.push(i);
    }
    fitPart(s, id);
    previewPart = "";
  } else {
    if (id === "play" && screen === "home")
      selected = s.seen ? Math.min(s.level, finale) : 0;
    previous = screen;
    render(id);
    return;
  }
  let scroll = ui.querySelector(".stock")?.scrollTop || 0;
  save();
  render(screen);
  let stock = ui.querySelector(".stock");
  if (stock) stock.scrollTop = id.startsWith("tab") ? 0 : scroll;
  if (tab === 4 && stock && (id.startsWith("axle") || id === "factory"))
    stock.querySelector(".active")?.scrollIntoView({ block: "nearest" });
  if (screen === "garage" && !s.reduced && /^(install|buy|[amu]\d)/.test(id)) {
    el("preview").classList.add("fitted");
    tone(145, 0.095, 0.18);
    tone(296, 0.13, 0.11);
  }
}
ui.oninput = (e) => {
  let input = e.target as HTMLInputElement;
  const key = input.dataset.volume as "music" | "effects";
  if (key) {
    s[key] = Number(input.value);
    audio(s.sound, s.music, s.effects);
    save();
  }
};
window.addEventListener("pointerdown", (e) => {
  if ((screen === "drive" || screen === "free") && !(e.target as Element).closest(".hudUtilities"))
    ui.querySelector(".utilityToggle")?.setAttribute("aria-expanded", "false");
}, { capture: true });
ui.onclick = (e) => {
  const target = e.target as HTMLElement;
  const toggle = target.closest<HTMLButtonElement>(".utilityToggle");
  if (toggle) {
    toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
    return;
  }
  if (screen === "drive" || screen === "free") {
    ui.querySelector(".utilityToggle")?.setAttribute("aria-expanded", "false");
  }
  if (screen === "free") {
    const id = (e.target as HTMLElement).closest("button")?.dataset.free;
    if (id) game.roam?.action(id);
    return;
  }
  let id = (e.target as HTMLElement).closest("button")?.dataset.id;
  if (id) void click(id);
};
window.addEventListener("keydown", (e) => {
  if (ui.inert || e.repeat || document.querySelector(".checkoutDialog")) return;
  if (screen === "drive" && (e.code === "KeyC" || e.code === "KeyX")) {
    click(e.code === "KeyX" ? "recenter" : "camera");
    return;
  }
  if (screen === "movie" && ["Space", "Escape", "Enter"].includes(e.code)) {
    e.preventDefault();
    click("skip");
    return;
  }
  if (e.code === "Escape") {
    if (screen === "job" || screen === "delivered") click("play");
    else if (screen === "lesson") click("leave");
    else if (screen === "journal") click("play");
    else if (screen === "drive" && !game.run.outcome) click("pause");
    else if (screen === "pause") click("resume");
    else if (["graphics", "gear", "garage", "lang"].includes(screen))
      click("back");
    else if (["play", "trophy"].includes(screen)) click("home");
  } else if (
    e.code === "KeyR" &&
    ["fail", "drive", "pause"].includes(screen) &&
    game.run.outcome !== "win"
  )
    click("start");
});
window.addEventListener("pagehide", () => {
  if (screen === "free") save();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "free") game.roam?.pause();
});
window.addEventListener("blur", () => {
  if (screen === "free") game.roam?.pause();
  if (screen === "drive" && !game.run.outcome) render("pause");
});
let ctx = snow.getContext("2d")!,
  particles = Array.from({ length: 110 }, () => [
    Math.random(),
    Math.random(),
    Math.random() * 2.5 + 0.6,
  ]);
function flakes(ms: number) {
  requestAnimationFrame(flakes);
  if (inGame || ui.inert) return;
  if (s.reduced) {
    ctx.clearRect(0, 0, snow.width, snow.height);
    return;
  }
  if (snow.width !== innerWidth || snow.height !== innerHeight) {
    snow.width = innerWidth;
    snow.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.fillStyle = "#fffe";
  for (let [x, y, r] of particles) {
    ctx.beginPath();
    ctx.arc(
      x * innerWidth + 20 * Math.sin(ms * 0.0005 + y * 19),
      (y * innerHeight + ms * r * 0.022) % innerHeight,
      r,
      0,
      7,
    );
    ctx.fill();
  }
}
requestAnimationFrame(flakes);
render("home");
showGift(ui, s.reduced);
