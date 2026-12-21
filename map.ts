import { missions, remaining, type Book } from "./learning";
import { landmarks } from "./journey";
import { stages } from "./content";
// Coordinates in the painted map are shared by the road and accessible HTML stage buttons.
const chapterNodes = [
  [90, 390],
  [292, 375],
  [502, 350],
  [488, 126],
  [290, 102],
  [90, 90],
];
export function mapView(
  level: number,
  index: number,
  t: (s: string) => string,
  bells: number[],
  stars: number[],
  chapter: number,
  stop: number,
  done: number[],
  trial: boolean,
  book: Book,
  kykulaDone: boolean,
) {
  const hasFinale = chapter === 3 && !trial;
  const nodes = hasFinale
    ? [...chapterNodes.slice(0, 3), [510, 126], [365, 102], [220, 90], [75, 90]]
    : chapterNodes;

  const road = nodes
    .map(([x, y], i) =>
      i === 0
        ? "M" + x + " " + y
        : "Q" +
          (x + nodes[i - 1][0]) / 2 +
          " " +
          (y + (i % 2 ? 34 : -34)) +
          " " +
          x +
          " " +
          y,
    )
    .join(" ");
  let art =
    '<svg class="atlas" viewBox="0 0 600 480" preserveAspectRatio="none"><defs><linearGradient id="snow" x2="0" y2="1"><stop stop-color="#b3daff"/><stop offset="1" stop-color="#7eb6dc"/></linearGradient><g id="tree"><ellipse rx="11" ry="4" fill="#598bc0"/><path d="M-3 0V-10H3V0" fill="#693b34"/><path d="M0 -39L-13 -6H13Z" fill="#165468"/><path d="M0 -40L-11 -15L-3 -18L3 -13L5 -18L11 -14Z" fill="white"/></g><g id="mount"><path d="M-68 0L0 -107L65 0Z" fill="#6788ba"/><path d="M-68 0L0 -107L-10 -8Z" fill="#91abcf"/><path d="M0 -109L-35 -53L-13 -64L-6 -48L7 -73L31 -58Z" fill="white"/></g><g id="hut"><path fill="#90423a" d="M-16 0V-21L0 -34L16 -21V0Z"/><path stroke="white" fill="none" stroke-width="7" d="M-21 -18L0 -36L21 -18"/><path fill="#203254" d="M-10 -16H-3V-8H-10ZM4 -16H11V-8H4Z"/></g></defs><rect width="600" height="480" fill="url(#snow)"/><path d="M-20 177Q84 98 230 172T620 161V500H-20" fill="#b9ddf8"/><path d="M-30 321Q117 249 202 301T395 319T630 323V500H-30" fill="#e1f4ff"/><path d="M307 510C181 385 407 347 340 297S418 159 500 203S587 160 635 98" fill="none" stroke="#4cabdc" stroke-width="33"/><ellipse cx="371" cy="248" rx="97" ry="46" fill="#56b1dd" stroke="#f4fbff" stroke-width="5"/>';
  for (let [x, y, z] of [
    [4, 109, 0.9],
    [78, 88, 1.3],
    [256, 51, 0.7],
    [539, 133, 1.5],
    [594, 105, 0.9],
    [450, 181, 0.52],
    [474, 340, 0.72],
    [557, 317, 0.92],
  ])
    art +=
      '<use href="#mount" transform="translate(' +
      x +
      " " +
      y +
      ") scale(" +
      z +
      ')"/>';
  for (let i = 0; i < 136; i++) {
    let x = (i * 157) % 601,
      y = 42 + ((i * 79) % 439);
    if (
      nodes.some(([a, b]) => Math.hypot(a - x, b - y) < 49) ||
      Math.hypot(x - 370, y - 248) < 70
    )
      continue;
    art +=
      '<use href="#tree" transform="translate(' +
      x +
      " " +
      y +
      ") scale(" +
      (0.52 + (i % 6) * 0.08) +
      ')"/>';
  }
  for (let [x, y] of [
    [36, 359],
    [77, 344],
    [139, 384],
    [241, 328],
    [282, 346],
    [62, 243],
    [147, 196],
    [350, 60],
    [470, 47],
    [499, 72],
  ])
    art += '<use href="#hut" x="' + x + '" y="' + y + '"/>';
  for (let [stroke, width, dash] of [
    ["#8bb2d3", 24, ""],
    ["white", 18, ""],
    ["#507ebb", 6, "6 11"],
  ])
    art +=
      '<path stroke-linecap="round" fill="none" stroke="' +
      stroke +
      '" stroke-width="' +
      width +
      '" stroke-dasharray="' +
      dash +
      '" d="' +
      road +
      '"/>';
  art = art.replace(
    "#b3daff",
    ["#b3daff", "#96e2ed", "#b7b3e8", "#608ac8"][chapter],
  );
  if (chapter === 1)
    art +=
      '<g fill="none"><path stroke="#633c35" stroke-width="18" stroke-dasharray="4 6" d="M0 275 Q150 202 315 264 T600 270"/><path stroke="#1e334b" stroke-width="9" d="M0 275 Q150 202 315 264 T600 270"/></g>';
  if (chapter === 3)
    art +=
      '<path d="M0 38 Q90 2 179 28 T337 17 T595 15" stroke="#92ffdd" stroke-width="16" fill="none" opacity=".53"/>';
  const [tx, ty] = nodes[[0, 2, 3, 5][index % 4]];
  art +=
    '<g transform="translate(' +
    tx +
    " " +
    (ty - 59) +
    ')" stroke="#182d50" stroke-width="2.5"><ellipse cy="14" rx="33" ry="6" fill="#5887b9" stroke="none"/><path d="M-23 4V-15H-7V-7H22V6Z" fill="#e73136"/><path d="M15-8V-22" stroke-width="4"/><circle cx="-16" cy="5" r="13" fill="#203047"/><circle cx="-16" cy="5" r="7" fill="#ffb02c"/><circle cx="18" cy="8" r="9" fill="#203047"/><circle cx="18" cy="8" r="5" fill="#ffb02c"/><circle cx="-15" cy="-21" r="7" fill="#ffd7a3"/><path d="M-25-24L-16-36L-7-24Z" fill="#ed253e"/></g>';
  if (!trial)
    art +=
      '<g transform="translate(477 235) rotate(9)"><ellipse rx="39" ry="9" cy="27" fill="#6997bf"/><circle r="30" fill="#fff"/><path fill="#423164" d="M-36 -16H36V-24H21V-49H-21V-24H-36Z"/><path stroke="#acf777" stroke-width="6" d="M-21 -31H21"/><g stroke="#203556" stroke-width="5" fill="#acff5c"><circle cx="-11" cy="-2" r="8"/><circle cx="11" cy="-2" r="8"/></g><path fill="#ff8527" d="M-4 3L-24 13L4 10Z"/><path d="M-10 15Q0 24 11 14" stroke="#1b3257" fill="none" stroke-width="4"/></g>';
  return (
    '<div class="stages routeMap">' +
    art +
    "</svg>" +
    nodes
      .map(([x, y], j) => {
        const race = chapter * 4 + [0, 0, 1, 2, 2, 3, 4][j];
        const isFinale = race === stages.length;
        const isMission = j === 1 || j === 4;
        if (isMission && trial) return "";
        const m = race / 2;
        const locked = isMission ? level <= race : race > level;
        const name = isFinale
          ? "17 · Kykula"
          : t(isMission ? missions[m][1] : stages[race].name);
        const active = isMission ? stop === m : stop < 0 && index === race;
        return (
          '<button data-id="' +
          (isMission ? "stop" + m : "track" + race) +
          '" aria-label="' +
          name +
          '" title="' +
          name +
          '" style="left:' +
          x / 6 +
          "%;top:" +
          y / 4.8 +
          '%" class="' +
          (active ? "current " : "") +
          (isMission ? "missionPin" : "") +
          '" ' +
          (locked ? "disabled" : "") +
          "><span>" +
          (isFinale ? "🎅" : isMission ? missions[m][0] : landmarks[race]) +
          "</span><b>" +
          (locked
            ? "🔒"
            : isMission
              ? done.includes(m)
                ? "✓"
                : "+" + remaining(book, m)
              : race + 1) +
          "</b><small>" +
          (isMission
            ? ""
            : isFinale
              ? kykulaDone
                ? "✓"
                : ""
              : (bells.includes(race) ? "🔔" : "") +
                "★".repeat(stars[race] || 0)) +
          "</small></button>"
        );
      })
      .join("") +
    "<nav>" +
    [0, 1, 2, 3]
      .map(
        (i) =>
          '<button data-id="chapter' +
          i +
          '" class="' +
          (chapter === i ? "gold" : "") +
          '" ' +
          (level < i * 4 ? "disabled" : "") +
          ">" +
          ["I", "II", "III", "IV"][i] +
          "</button>",
      )
      .join("") +
    "</nav></div>"
  );
}
