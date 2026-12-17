import "@fontsource/lilita-one";
import "@fontsource/nunito/900.css";
import "./style.css";
import { fleet, upgrades, finishes, stages, card } from "./content";
import { audio, tone } from "./sound";
import type { Game } from "./game";
import type { Run } from "./rally";
type RecordTime = { score: number; time: number; stars: number; gifts: number };
let s = {
  en: false,
  low: matchMedia("(pointer:coarse)").matches,
  sound: true,
  hat: true,
  vehicle: 0,
  money: 0,
  level: 0,
  garage: [0],
  kit: [] as number[],
  owned: [] as number[],
  mods: [] as number[],
  records: [] as RecordTime[],
};
try {
  let current = localStorage.getItem("jurko-rally");
  if (current) Object.assign(s, JSON.parse(current));
  else {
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
      if (old.level >= 3) s.garage.push(1);
      if (old.level >= 4) s.garage.push(2);
      if (old.found?.length === 15) s.garage.push(3);
      if (!s.garage.includes(s.vehicle)) s.garage.push(s.vehicle);
    }
  }
} catch {}
export function save() {
  try {
    localStorage.setItem("jurko-rally", JSON.stringify(s));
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
  el("toast").textContent = t(str);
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
  selected = Math.min(7, s.level),
  view = s.vehicle,
  tab = 0,
  fromGarage = "home";
const back = () => b("back", "← Späť|← Back");
function panel(title: string, html: string) {
  ui.innerHTML =
    '<div class="shade"><section class="panel"><h2>' +
    t(title) +
    "</h2>" +
    html +
    "</section></div>";
}
function language() {
  return b("lang", s.en ? "🇬🇧 EN ⌄" : "🇸🇰 SK ⌄");
}
function render(page: string) {
  screen = page;
  document.documentElement.lang = s.en ? "en" : "sk";
  document.title = t("Jurko zachraňuje Vianoce|Jurko Saves Christmas");
  inGame =
    ["drive", "pause", "result", "fail", "card"].includes(page) ||
    (["gear", "lang"].includes(page) && inGame);
  cover.hidden = snow.hidden = inGame;
  ui.className = page;
  game?.pause(page !== "drive");
  if (page === "home") {
    ui.innerHTML =
      '<div class="tools">' +
      b("audio", icon(s.sound ? "sound" : "mute")) +
      b("full", icon("full")) +
      language() +
      '</div><main class="menu"><h1><div>JURKO</div><div>' +
      t("ZACHRAŇUJE|SAVES") +
      "</div><div>" +
      t("VIANOCE|CHRISTMAS") +
      '</div><i class="star">✦</i><i class="star">✦</i></h1>' +
      b(
        "play",
        icon("play") + (s.level ? t("Pokračovať|Continue") : t("Hrať|Play")),
        "gold",
      ) +
      '<div class="row">' +
      ["garage", "trophy", "gear"]
        .map((k, i) =>
          b(
            k,
            icon(k) +
              "<span>" +
              t(["Garáž|Garage", "Rekordy|Records", "Nastavenia|Settings"][i]) +
              "</span>",
          ),
        )
        .join("") +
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
  else if (page === "gear")
    panel(
      "Nastavenia|Settings",
      '<div class="row">' +
        language() +
        b("audio", t("Zvuk|Sound") + (s.sound ? " ✓" : " ×")) +
        b(
          "low",
          s.low
            ? "Grafika • Nízka|Graphics • Low"
            : "Grafika • Vysoká|Graphics • High",
        ) +
        b("hat", t("Čiapka|Hat") + (s.hat ? " ✓" : " ×")) +
        b("full", "Celá obrazovka|Fullscreen") +
        "</div><p>" +
        t(
          "W / ↑ • plyn　S / ↓ • brzda a cúvanie<br>A D / ← → • riadenie　Medzerník • brzda<br>L • svetlá　H • klaksón　Esc • pauza<br>R • nová jazda od štartu|W / ↑ • gas　S / ↓ • brake and reverse<br>A D / ← → • steer　Space • brake<br>L • lights　H • horn　Esc • pause<br>R • restart from the start line",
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
  else if (page === "drive") {
    const tr = game.run.track;
    ui.innerHTML =
      '<div id="damage"></div><div class="ribbon"><div class="stageName">' +
      (selected + 1) +
      " · " +
      t(tr.spec.name) +
      '<span id="clock">0 s</span></div><div class="bar"><i id="progress"></i></div><div class="split"><span id="loot">🪙 0　🎁 0　⭐ 0</span><span id="meters">' +
      tr.length +
      ' m</span></div></div><div class="raceTools">' +
      b("lights", "☀") +
      b("pause", icon("pause")) +
      '</div><div id="hint"></div><div class="meter"><div><strong id="km">0</strong> km/h</div><div id="surface"></div><div id="health">♥ 100%</div><div class="bar"><i id="condition"></i></div></div><div class="points">' +
      t("Body|Score") +
      ' <span id="total">0</span></div><div class="pad left"><button data-key="ArrowLeft">◀</button><button data-key="ArrowRight">▶</button></div><div class="pad right"><button data-key="ArrowDown">▼</button><button data-key="ArrowUp">▲</button></div>';
  } else if (page === "pause")
    panel(
      "Prestávka|Paused",
      '<div class="row">' +
        b("resume", "Pokračovať|Continue", "gold") +
        b("start", "Od štartu|Restart") +
        b("gear", "Nastavenia|Settings") +
        b("play", "Trate|Tracks") +
        b("home", "Hlavné menu|Main menu") +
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
    lights: "Svetlá|Lights",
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
  let spec = stages[selected];
  let stagesHTML = stages
    .map(({ name }, i) => {
      let r = s.records[i];
      return (
        '<button data-id="track' +
        i +
        '" ' +
        (i > s.level ? "disabled" : "") +
        ' class="' +
        (selected === i && !records ? "chosen" : "") +
        '"><i>' +
        (i + 1) +
        "</i><span>" +
        t(name) +
        (records && r
          ? "<small>" +
            r.time.toFixed(1) +
            " s　·　" +
            r.score +
            "　·　🎁 " +
            r.gifts +
            "</small>"
          : "") +
        "</span>" +
        (i > s.level ? "🔒" : starRow(r?.stars || 0)) +
        "</button>"
      );
    })
    .join("");
  let summary = s.records[selected];
  panel(
    records
      ? t("Osobné rekordy|Personal records")
      : t("Cesta za Santom|Road to Santa"),
    '<div class="planner"><div class="stages">' +
      stagesHTML +
      "</div>" +
      (records
        ? ""
        : '<div class="brief"><div class="big">' +
          t(spec.name) +
          "</div><small>" +
          spec.span * (spec.path.length - 1) +
          " m　•　" +
          t(
            [
              "Slnko|Sunshine",
              "Súmrak|Sunset",
              "Mráz|Frost",
              "Noc|Night",
              "Víchrica|Blizzard",
            ][spec.sky],
          ) +
          (summary ? "　•　🏆 " + summary.score : "") +
          "</small><p>🎅 " +
          t(spec.story) +
          "</p>" +
          b("garage", icon("garage") + t(fleet[s.vehicle].name) + "　›") +
          b("start", icon("play") + t("Štart|Start"), "gold") +
          "</div>") +
      '</div><div class="row">' +
      b("home", "← Menu") +
      (records && s.level === 8
        ? b("card", "💌")
        : records
          ? b("garage", "Garáž|Garage")
          : "") +
      "<span>🪙 " +
      s.money +
      "</span></div>",
  );
}
function garagePage() {
  const m = fleet[view],
    own = s.garage.includes(view);
  let stats = [
    ["Rýchlosť|Speed", Math.round(m.speed * 3.6), 105],
    ["Výkon|Power", m.power, 14],
    ["Priľnavosť|Grip", Math.round(m.grip * 100), 150],
    ["Brzdy|Braking", m.brake, 20],
    ["Odolnosť|Durability", Math.round(m.tough * 100), 155],
  ] as const;
  let rows =
    tab === 0
      ? stats
          .map(
            ([n, v, cap]) =>
              '<div class="stat">' +
              t(n) +
              '<div class="bar"><i style="width:' +
              (v * 100) / cap +
              '%"></i></div>' +
              v +
              "</div>",
          )
          .join("")
      : "";
  if (tab)
    rows = (
      tab === 1
        ? upgrades
        : finishes.map((x) => [x, "", 50] as [string, string, number])
    )
      .map(([name, detail, cost], i) => {
        let active = (tab === 1 ? s.kit : s.mods).includes(i);
        let price = active
          ? "✓"
          : tab === 2 && s.owned.includes(i)
            ? "+"
            : "🪙 " + cost;
        return b(
          (tab === 1 ? "u" : "m") + i,
          "<span>" +
            t(name) +
            "<small>" +
            t(detail) +
            "</small></span><strong>" +
            price +
            "</strong>",
          active ? "active" : "",
        );
      })
      .join("");
  panel(
    t("Moja garáž|My garage") + "　🪙 " + s.money,
    '<div class="workshop"><div class="showroom"><canvas id="preview" width="520" height="312"></canvas><div class="model">' +
      b("prev", "‹") +
      '<span class="big">' +
      t(m.name) +
      "</span>" +
      b("forward", "›") +
      "</div><small>" +
      t(m.detail) +
      "</small>" +
      b(
        "buy",
        !own
          ? t("Kúpiť|Buy") + " · 🪙 " + m.cost
          : view === s.vehicle
            ? t("Vybrané ✓|Selected ✓")
            : t("Vybrať|Select"),
        view === s.vehicle ? "active" : "gold",
      ) +
      '</div><div><div class="tabs">' +
      ["Traktor|Tractor", "Diely|Upgrades", "Štýl|Style"]
        .map((name, i) => b("tab" + i, name, tab === i ? "active" : ""))
        .join("") +
      '</div><div class="stock">' +
      rows +
      "</div><small>" +
      t(
        tab === 1
          ? "Diely platia pre všetky traktory.|Parts work on every tractor."
          : tab === 0
            ? "Základné vlastnosti|Base performance"
            : "",
      ) +
      '</small></div></div><div class="row">' +
      back() +
      b("play", "Trate →|Tracks →", "gold") +
      "</div>",
  );
  game.display({ ...s, vehicle: view }, el("preview") as HTMLCanvasElement);
}
let best = false;
function finish(r: Run) {
  if (r.outcome !== "win") {
    render("fail");
    return;
  }
  let old = s.records[selected];
  best = !old || old.score < r.score;
  s.records[selected] = {
    score: Math.max(old?.score || 0, r.score),
    time: Math.min(old?.time ?? Infinity, r.time),
    stars: Math.max(old?.stars || 0, r.rating),
    gifts: Math.max(old?.gifts || 0, r.gifts),
  };
  s.level = Math.max(s.level, selected + 1);
  s.money += r.reward;
  save();
  render("result");
}
function results(r: Run) {
  const win = r.outcome === "win";
  let reason: Record<string, string> = {
    fall: "Mimo trate! Drž sa medzi červenými stĺpikmi.|Off the trail! Stay between the red poles.",
    crash:
      "Traktor potrebuje opravu. Skús pred prekážkou pribrzdiť.|Time for repairs. Try braking before obstacles.",
    flip: "Kotúľ! Pred zákrutou spomaľ.|Whoops, a rollover! Slow down before turns.",
    stuck:
      "Zapadol si. Skús nabudúce cúvnuť.|Stuck in the snow. Try reversing next time.",
  };
  panel(
    win
      ? t(
          selected === 7
            ? "Santa je v bezpečí!|Santa is safe!"
            : "V cieli!|Finish!",
        )
      : t("Skús to znova!|Try again!"),
    (win
      ? '<div class="medals">' +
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
        ' s</p><div class="big">+ ' +
        r.reward +
        " 🪙</div>"
      : "<p>" + t(reason[r.outcome]) + "</p>") +
      '<div class="row">' +
      (win
        ? selected === 7
          ? b("card", "💌 " + t("Pre Jurka|For Jurko"), "gold")
          : b("next", "Ďalšia trať|Next stage", "gold")
        : "") +
      b("start", "Znova|Retry", win ? "" : "gold") +
      b("garage", "Garáž|Garage") +
      b("play", "Trate|Tracks") +
      "</div>",
  );
}
function money(n: number) {
  if (s.money < n) {
    notify("Chýbajú mince. Zopakuj si trať!|Need more coins? Replay a stage!");
    return false;
  }
  s.money -= n;
  tone(1080, 0.4);
  return true;
}
async function click(id: string) {
  if (busy) return;
  audio(s.sound);
  tone(660, 0.09, 0.07);
  if (id === "pause" && game.run.outcome) return;
  if (id === "garage" || id === "start") {
    busy = true;
    try {
      if (!game) {
        panel("Jurko", "❄ " + t("Načítavam…|Loading…"));
        game = (await import("./game")).create(finish, t);
      }
      if (id === "start") {
        game.start(selected, s);
        render("drive");
      } else {
        fromGarage = screen === "home" ? "home" : "play";
        view = s.vehicle;
        tab = 0;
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
  if (["audio", "low", "hat"].includes(id)) {
    let key = id as "sound" | "low" | "hat";
    s[key] = !s[key];
    audio(s.sound);
  } else if (id === "lights") {
    game.lights();
    return;
  } else if (id === "resume") {
    game.refresh(s);
    render("drive");
    return;
  } else if (id === "next") {
    selected++;
    render("play");
    return;
  } else if (id.startsWith("track")) {
    let i = Number(id.slice(5));
    if (i <= s.level) selected = i;
    render("play");
    return;
  } else if (id.startsWith("tab")) tab = +id[3];
  else if (id === "prev" || id === "forward")
    view = (view + (id === "prev" ? 3 : 1)) % 4;
  else if (id === "buy") {
    if (!s.garage.includes(view)) {
      if (!money(fleet[view].cost)) return;
      s.garage.push(view);
    }
    s.vehicle = view;
  } else if (/^u\d/.test(id)) {
    let i = +id[1];
    if (s.kit.includes(i) || !money(upgrades[i][2])) return;
    s.kit.push(i);
  } else if (/^m\d/.test(id)) {
    let i = +id[1];
    if (!s.owned.includes(i)) {
      if (!money(50)) return;
      s.owned.push(i);
    }
    if (s.mods.includes(i)) s.mods = s.mods.filter((x) => x !== i);
    else {
      if (i < 2) s.mods = s.mods.filter((x) => x > 1);
      s.mods.push(i);
    }
  } else {
    if (id === "play" && screen === "home") selected = Math.min(s.level, 7);
    previous = screen;
    render(id);
    return;
  }
  let scroll = ui.querySelector(".stock")?.scrollTop || 0;
  save();
  render(screen);
  let stock = ui.querySelector(".stock");
  if (stock) stock.scrollTop = scroll;
}
ui.onclick = (e) => {
  let id = (e.target as HTMLElement).closest("button")?.dataset.id;
  if (id) void click(id);
};
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Escape") {
    if (screen === "drive" && !game.run.outcome) click("pause");
    else if (screen === "pause") click("resume");
    else if (["gear", "garage", "lang"].includes(screen)) click("back");
    else if (["play", "trophy"].includes(screen)) click("home");
  } else if (
    e.code === "KeyR" &&
    ["fail", "drive", "pause"].includes(screen) &&
    game.run.outcome !== "win"
  )
    click("start");
});
window.addEventListener("blur", () => {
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
  if (inGame) return;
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
