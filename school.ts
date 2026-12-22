import { coinHTML, setCoinText } from "./currency";
import type { Preferences } from "./profiles";
import {
  type Book,
  lessons,
  missions,
  remaining,
  solveTask,
  answerCoins,
  finishCoins,
  taskFor,
  advanceLesson,
  words,
} from "./learning";
import { discoveries, discoveryState } from "./discoveries";
import { effect, theme } from "./sound";
type Translate = (s: string) => string;
export function journal(book: Book, t: Translate, level: number) {
  const { math, logic, english } = book.stats;
  const badges = [
    ["🧮", "Malý matematik|Little Mathematician", math.solo >= 20],
    ["🇬🇧", "Anglický prieskumník|English Explorer", book.known.length >= 25],
    ["🧩", "Majster hlavolamov|Puzzle Master", logic.solo >= 10],
    ["🪙", "Šikovný obchodník|Clever Merchant", book.done.includes(4)],
    [
      "🔧",
      "Mladý technik|Young Engineer",
      book.done.includes(2) && book.done.includes(5),
    ],
    ["⭐", "Vianočný učenec|Christmas Scholar", book.done.length === 8],
  ] as const;
  return (
    '<div class="diary"><h3>' +
    t("Výpravy|Missions") +
    " · " +
    book.done.length +
    '/8</h3><progress max="8" value="' +
    book.done.length +
    '"></progress><section>' +
    missions
      .map(
        ([icon, name], i) =>
          '<button data-id="learn' +
          i +
          '" ' +
          (level <= i * 2 ? "disabled" : "") +
          ">" +
          icon +
          " " +
          t(name) +
          (book.done.includes(i)
            ? " ✓"
            : level <= i * 2
              ? " 🔒"
              : " · +" + remaining(book, i) + " 🪙") +
          "</button>",
      )
      .join("") +
    "</section>" +
    [math, english, logic]
      .map(
        (s, i) =>
          "<p>" +
          t(["Matematika|Maths", "Angličtina|English", "Logika|Logic"][i]) +
          " · " +
          s.total +
          " " +
          t("úloh|tasks") +
          " · " +
          s.solo +
          " " +
          t("samostatne|independent") +
          (s.total > s.solo
            ? " · " + t("Precvič si ešte raz|Try another round")
            : "") +
          "</p>",
      )
      .join("") +
    (book.practice.length
      ? "<p>" +
        t("Na precvičenie|Practise next") +
        " · " +
        missions
          .filter((_, i) => lessons[i].some((id) => book.practice.includes(id)))
          .map(([icon, name]) => icon + " " + t(name))
          .join(" · ") +
        "</p>"
      : "") +
    "<details><summary>" +
    t("Slovíčka|Words") +
    " · " +
    book.known.length +
    " / " +
    book.seen.length +
    "</summary>" +
    words
      .filter(([en]) => book.seen.includes(en))
      .map(
        ([en, sk, pic]) =>
          "<p>" +
          pic +
          " " +
          en +
          " — " +
          sk +
          (book.known.includes(en) ? " ✓" : "") +
          "</p>",
      )
      .join("") +
    "</details><section>" +
    discoveryState(book)
      .completed.map((id) => discoveries[id])
      .filter(Boolean)
      .map((d) => "<span>" + d.icon + " " + t(d.name) + " ✓</span>")
      .join("") +
    badges
      .map(
        ([icon, name, ok]) =>
          "<span>" + (ok ? icon : "🔒") + " " + t(name) + "</span>",
      )
      .join("") +
    "</section></div>"
  );
}
export function school(
  ui: HTMLElement,
  book: Book,
  m: number,
  t: Translate,
  reduced: boolean,
  preferences: Preferences,
  sound: boolean,
  save: () => void,
  credit: (cash: number, done: boolean) => void,
) {
  theme("woods");
  const [icon, name, intro, clue] = missions[m];
  book.sessions[m] ??= taskFor(book, m, 0);
  save();
  ui.innerHTML = coinHTML(
    '<div class="shade classroom lesson' +
    m +
    '"><main><aside><button data-id="leave">← ' +
    t("Späť na mapu|Back to map") +
    "</button><h2>" +
    icon +
    " " +
    t(name) +
    '</h2><div class="diorama"></div><p></p></aside><article></article></main></div>',
  );
  const article = ui.querySelector("article")!,
    scene = ui.querySelector<HTMLElement>(".diorama")!;
  let stop = () => {},
    generation = 0,
    ended = false,
    solved = false;
  function stage(step: number, done = false) {
    stop();
    const g = ++generation;
    scene.dataset.pose = done ? "happy" : "";
    scene.innerHTML = "<canvas></canvas>";
    Promise.all([
      import("./workshop"),
      import("./assets").then(({ assets }) => assets.prepare()),
    ])
      .then(([{ workshop }]) => {
        if (g === generation)
          stop = workshop(
            scene.querySelector("canvas")!,
            m,
            step,
            done,
            reduced,
            preferences,
          );
      })
      .catch(() => {
        if (g === generation) setCoinText(scene, icon);
      });
    ui.querySelector("aside p")!.textContent = t(done ? clue : intro);
  }
  const voices = () =>
    window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && v.lang.startsWith("en"));
  let earned = 0,
    input = "",
    picked = -1,
    placed: string[] = [],
    tiles: string[] = [],
    shown: number[] = [],
    found: number[] = [],
    notice = "",
    preview = false;
  const btn = (id: string, label: string, cl = "") =>
    '<button type="button" class="' +
    cl +
    '" data-act="' +
    id +
    '">' +
    label +
    "</button>";
  function reset() {
    const r = book.sessions[m];
    solved = !!r.solved;
    earned = 0;
    notice = "";
    input = "";
    picked = -1;
    placed = r.task.answers.map(() => "");
    tiles = r.task.options.slice();
    shown = [];
    found = [];
    preview = r.task.kind === "repeat";
    stage(r.step);
    draw();
  }
  function draw() {
    const r = book.sessions[m],
      q = r.task,
      k = q.kind,
      a = q.answers,
      help = r.help || r.mistakes >= 3;
    const next = placed.indexOf("");
    const cue = t(q.hint);
    const show = (v: string) =>
      k === "clock"
        ? cue
        : k === "coins"
          ? Number(v) < 100
            ? v + " c"
            : Number(v) / 100 + " €"
          : v;
    let body = "",
      tip = "";
    if (k === "number" || k === "clock" || k === "coins" || k === "load") {
      const value = Number(input);
      const number =
        k === "clock"
          ? '<div class="dial"><i style="transform:rotate(' +
            value / 2 +
            'deg)"></i><b style="transform:rotate(' +
            value * 6 +
            'deg)"></b></div>' +
            (Math.floor(value / 60) || 12) +
            ":" +
            String(value % 60).padStart(2, "0")
          : k === "coins"
            ? (value / 100).toFixed(2) + " €"
            : k === "load"
              ? "🚜 " + ("🎁".repeat(value) || "—")
              : input || "?";
      const pads =
        k === "number"
          ? "1234567890".split("")
          : k === "clock"
            ? ["60", "15"]
            : k === "coins"
              ? ["200", "100", "50", "20"]
              : ["1"];
      const diff = +a[0] - value;
      let guide =
        k === "number"
          ? a[0].startsWith(input)
            ? a[0][input.length]
            : "clear"
          : k === "clock"
            ? diff < 0
              ? "clear"
              : diff >= 60
                ? "60"
                : "15"
            : diff < 0
              ? "clear"
              : pads.find((p) => +p <= diff);
      if (k === "coins" && diff > 0) {
        const possible = (c: number) =>
          c >= 0 && (c % 20 === 0 || (c >= 50 && (c - 50) % 20 === 0));
        guide = pads.find((p) => possible(diff - Number(p))) ?? "clear";
      }
      body =
        (k !== "number" || cue.includes("•") || r.mistakes > 0 || r.help
          ? '<div class="formula">' + cue + "</div>"
          : "") +
        '<div class="answer">' +
        number +
        '</div><div class="keys ' +
        k +
        '">' +
        pads
          .map((v) =>
            btn(
              "n" + v,
              k === "load"
                ? "+ 🎁"
                : k === "coins"
                  ? show(v)
                  : k === "clock"
                    ? v === "60"
                      ? "+ 1 h"
                      : "+ 15 min"
                    : v,
              help && guide === v && diff ? "guide" : "",
            ),
          )
          .join("") +
        btn("clear", "↺", help && guide === "clear" ? "guide" : "") +
        btn("ok", "✓", help && !diff ? "guide" : "gold") +
        "</div>";
      tip =
        k === "load"
          ? t("Spočítaj darčeky po jednom.|Count one gift at a time.")
          : k === "clock"
            ? t(
                "Najprv nastav hodiny, potom minúty.|Set hours first, then minutes.",
              )
            : k === "coins"
              ? t("Začni dvoj­eurovými mincami.|Start with two-euro coins.")
              : cue.includes("•")
                ? t("Porovnaj prvé dve čísla.|Compare the first two numbers.")
                : "💡 " + cue;
    } else if (k === "memory") {
      body =
        '<div class="cards">' +
        tiles
          .map((v, i) =>
            btn(
              "p" + i,
              help || found.includes(i) || shown.includes(i) ? v : "❄",
              found.includes(i) ? "matched" : shown.includes(i) ? "guide" : "",
            ),
          )
          .join("") +
        "</div>";
      tip = cue;
    } else if (k === "pipe") {
      const down = a[0] === "┐";
      body =
        '<div class="pipes">' +
        tiles
          .map(
            (v, i) =>
              '<div style="grid-column:' +
              [1, 1, 2, 2][i] +
              ";grid-row:" +
              (down ? [1, 2, 2, 3] : [3, 2, 2, 1])[i] +
              '">' +
              btn("p" + i, v, help && a[i] !== v ? "guide" : "") +
              "</div>",
          )
          .join("") +
        "</div>" +
        btn("ok", "✓", "gold");
      tip = cue;
    } else {
      const order = k === "repeat";
      if (order && preview)
        body =
          '<div class="formula">' +
          a.join(" ") +
          "</div>" +
          btn("hide", t("Pamätám si!|Ready!"), "gold");
      else {
        if (k === "choice" && (q.topic !== "math" || r.mistakes || r.help))
          body = '<div class="formula">' + cue + "</div>";
        if (order) body += btn("show", "↺");
        if (k === "star")
          body +=
            '<svg class="pieces" viewBox="-52 -52 104 104">' +
            placed
              .map(
                (v, i) =>
                  '<path d="M0 0 L-12 -17 L0 -49 L12 -17 Z" transform="rotate(' +
                  72 * i +
                  ')" fill="' +
                  (v ? "#ffdb47" : "#32598a") +
                  '" stroke="#bceaff"/>',
              )
              .join("") +
            "</svg>";
        body +=
          '<div class="cards">' +
          tiles
            .map((v, i) =>
              btn(
                "p" + i,
                v,
                (picked === i
                  ? "picked "
                  : !order && placed.includes(v)
                    ? "matched "
                    : "") + (help && v === a[Math.max(0, next)] ? "guide" : ""),
              ),
            )
            .join("") +
          "</div>";
        if (k !== "choice")
          body +=
            '<div class="slots">' +
            placed
              .map((v, i) =>
                btn(
                  "s" + i,
                  (q.slots?.[i] ?? String(i + 1)) + " " + (v || "▢"),
                  help && i === next ? "guide" : "",
                ),
              )
              .join("") +
            "</div>";
      }
      tip =
        q.topic === "english"
          ? words
              .filter(([w]) => q.word?.split(",").includes(w))
              .map(([w, sk, pic]) => pic + " " + w + " · " + sk)
              .join("   ")
          : cue;
    }
    const progress = lessons[m]
      .map((_, i) =>
        i < r.step || (solved && i === r.step) ? "★" : i === r.step ? "◉" : "○",
      )
      .join("  ");
    const explain = solved
      ? q.topic === "english"
        ? tip
        : k === "number"
          ? cue + " = " + a[0]
          : ""
      : help
        ? "💡 " + (k === "memory" ? cue : a.map(show).join(" → "))
        : r.mistakes >= 1
          ? "💡 " + tip
          : "";
    const prev = (document.activeElement as HTMLElement)?.dataset.act;
    article.innerHTML = coinHTML(
      "<header>" +
      progress +
      (book.done.includes(m)
        ? " ✓"
        : solved
          ? ""
          : " · +" +
            answerCoins +
            " 🪙" +
            (r.step + 1 === lessons[m].length
              ? " +" + finishCoins + " 🏁"
              : "")) +
      " " +
      (sound && q.voice && voices() ? btn("listen", "🔊") : "") +
      "</header><h3>" +
      t(q.title) +
      "</h3>" +
      (solved
        ? '<div class="bravo">🌟 ' +
          t(
            [
              "Výborne, Jurko!|Great job, Jurko!",
              "Presne tak!|Exactly right!",
              "Skvelá práca!|Nice work!",
            ][r.step % 3],
          ) +
          (earned ? '<span class="coinPop"> +' + earned + " 🪙</span>" : "") +
          "</div>" +
          btn("next", t("Ďalej →|Next →"), "gold")
        : body) +
      '<footer aria-live="polite">' +
      notice +
      " " +
      explain +
      "</footer>" +
      (!solved && !help ? btn("help", t("Pomôž mi|Help me"), "assist") : ""),
    );
    for (const el of article.querySelectorAll<HTMLButtonElement>(".matched"))
      el.disabled = true;
    article
      .querySelector<HTMLButtonElement>(
        solved ? "[data-act=next]" : '[data-act="' + prev + '"]:enabled',
      )
      ?.focus({ preventScroll: true });
  }
  function wrong() {
    const r = book.sessions[m];
    r.mistakes++;
    notice = t("Skús to ešte raz.|Try again.");
    picked = -1;
    if (r.task.kind === "repeat") placed.fill("");
    save();
    draw();
  }
  function correct() {
    if (solved) return;
    earned = solveTask(book, m);
    solved = true;
    scene.dataset.pose = "happy";
    credit(earned, false);
    notice = "";
    effect("gift");
    draw();
  }
  function act(action: string) {
    if (ended) return;
    const r = book.sessions[m],
      q = r.task,
      a = q.answers,
      k = q.kind,
      i = +action.slice(1);
    notice = "";
    if (action === "listen" && q.voice) {
      const voice = voices();
      if (!voice) return;
      const say = new SpeechSynthesisUtterance(q.voice);
      say.voice = voice;
      say.lang = voice.lang;
      say.rate = 0.82;
      speechSynthesis.cancel();
      speechSynthesis.speak(say);
      return;
    }
    if (solved) {
      if (action !== "next") return;
      const first = !book.done.includes(m);
      advanceLesson(book, m);
      if (book.sessions[m]) {
        save();
        reset();
        return;
      }
      ended = true;
      credit(0, true);
      stage(lessons[m].length, true);
      effect("bells", 0.46);
      article.innerHTML = coinHTML(
        '<div class="bravo">🏅 ' +
        t("Hotovo!|Mission complete!") +
        "</div><h3>" +
        t(clue) +
        "</h3><p>" +
        (first
          ? t("Získané mince|Coins earned") +
            " · " +
            (lessons[m].length * answerCoins + finishCoins) +
            " 🪙"
          : "✓") +
        (m === 7 ? " · " + t("Zlatý lak|Golden paint") : "") +
        '</p><button class="gold" data-id="leave">' +
        t("Na mapu →|To the map →") +
        "</button>",
      );
      return;
    }
    if (action === "help") {
      r.help = true;
      scene.dataset.pose = "help";
      save();
    }
    if (action === "hide" || action === "show") preview = action === "show";
    if (action === "clear") input = "";
    if (action.startsWith("n"))
      input =
        k === "number"
          ? (input + i).slice(0, 3)
          : String(
              k === "clock"
                ? (Number(input) + i) % 720
                : Math.min(k === "load" ? 10 : 999, Number(input) + i),
            );
    if (action === "ok") {
      if (
        k === "pipe"
          ? tiles.every((v, j) => v === a[j])
          : (k === "clock" || input !== "") && Number(input) === +a[0]
      )
        return correct();
      input = "";
      return wrong();
    }
    if (action.startsWith("p")) {
      if (k === "choice") return tiles[i] === a[0] ? correct() : wrong();
      if (k === "memory") {
        if (shown.length === 2) shown = [];
        if (!shown.includes(i)) shown.push(i);
        if (shown.length === 2) {
          if (tiles[shown[0]] !== tiles[i]) return wrong();
          found.push(...shown);
          shown = [];
          if (found.length === tiles.length) return correct();
        }
      } else if (k === "pipe") {
        const shapes = ["┌", "┐", "┘", "└"];
        tiles[i] = shapes[(shapes.indexOf(tiles[i]) + 1) % 4];
      } else if (k === "repeat") {
        const j = placed.indexOf("");
        if (tiles[i] !== a[j]) return wrong();
        placed[j] = tiles[i];
        if (placed.every(Boolean)) return correct();
      } else picked = i;
    }
    if (action.startsWith("s") && picked >= 0) {
      if (tiles[picked] !== a[i]) return wrong();
      placed[i] = tiles[picked];
      picked = -1;
      if (placed.every(Boolean)) return correct();
    }
    draw();
  }
  const keyboard = (e: KeyboardEvent) => {
    if (ended || solved || book.sessions[m].task.kind !== "number") return;
    if (/^[0-9]$/.test(e.key)) act("n" + e.key);
    if (e.key === "Backspace") {
      input = input.slice(0, -1);
      draw();
    }
  };
  window.addEventListener("keydown", keyboard);
  article.onclick = (e) => {
    const action = (e.target as HTMLElement).closest("button")?.dataset.act;
    if (action) act(action);
  };
  article.onpointerdown = (e) => {
    const b = (e.target as HTMLElement).closest("button"),
      id = b?.dataset.act;
    if (
      !b ||
      !id?.startsWith("p") ||
      !article.querySelector(".slots") ||
      book.sessions[m]?.task.kind === "repeat"
    )
      return;
    b.setPointerCapture(e.pointerId);
    b.onpointermove = (ev) => {
      b.style.transform =
        "translate(" +
        (ev.clientX - e.clientX) +
        "px," +
        (ev.clientY - e.clientY) +
        "px)";
      b.style.zIndex = "3";
    };
    b.onpointerup = (ev) => {
      b.style.transform = "";
      b.style.zIndex = "";
      b.onpointermove = null;
      const dest = document
        .elementFromPoint(ev.clientX, ev.clientY)
        ?.closest("button")?.dataset.act;
      if (dest?.startsWith("s")) {
        picked = +id.slice(1);
        act(dest);
      }
    };
    b.onpointercancel = () => {
      b.style.transform = "";
      b.onpointermove = null;
    };
  };
  reset();
  return () => {
    window.removeEventListener("keydown", keyboard);
    ++generation;
    stop();
    window.speechSynthesis?.cancel();
  };
}
