import { landmarks } from "./journey";
import { stages } from "./content";
// Coordinates in the painted map are shared by the road and accessible HTML stage buttons.
const nodes = [
  [55, 404],
  [211, 378],
  [356, 415],
  [520, 381],
  [537, 264],
  [387, 292],
  [223, 254],
  [71, 282],
  [61, 160],
  [199, 129],
  [337, 173],
  [508, 147],
  [541, 48],
  [392, 63],
  [248, 42],
  [104, 55],
];
export function mapView(
  level: number,
  index: number,
  t: (s: string) => string,
  bells: number[],
  stars: number[],
) {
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
  return (
    '<div class="stages routeMap">' +
    art +
    "</svg>" +
    nodes
      .map(
        ([x, y], i) =>
          '<button data-id="track' +
          i +
          '" title="' +
          t(stages[i].name) +
          '" aria-label="' +
          t(stages[i].name) +
          '" style="left:' +
          x / 6 +
          "%;top:" +
          y / 4.8 +
          '%" class="' +
          (index === i ? "current" : "") +
          '" ' +
          (i > level ? "disabled" : "") +
          "><span>" +
          landmarks[i] +
          "</span><b>" +
          (i > level ? "🔒" : i + 1) +
          "</b><small>" +
          (bells.includes(i) ? "🔔" : "") +
          "★".repeat(stars[i] || 0) +
          "</small></button>",
      )
      .join("") +
    "</div>"
  );
}
