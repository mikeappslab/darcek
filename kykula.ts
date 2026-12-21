import { line, junctions } from "./kykulaData.ts";
import type { Track } from "./rally.ts";
import { createSwarms, type Swarm } from "./swarms.ts";
export type Drive = "quiet" | "festive";
const end = line.at(-1)![0];
export const landmarks = [0, 1540, 3220, 8880, end];
// Piecewise station mapping. Both approaches retain their actual distances.
function mapping(full: boolean) {
  const anchors = [
    [0, 0],
    [205, 205],
    [1480, 510],
    [1610, 640],
    [3150, 890],
    [3290, 1030],
    [8810, 2170],
    [8950, 2310],
    [end - 260, 2850],
    [end, 3110],
  ];
  return (d: number) => {
    if (full) return d;
    const i = anchors.findIndex((a) => a[0] >= d);
    if (i <= 0) return i === 0 ? d : 3110 + d - end;
    const [x, y] = anchors[i - 1],
      [u, v] = anchors[i];
    return y + ((v - y) * (d - x)) / (u - x);
  };
}
export function buildDrive(t: Track, full: boolean, style: Drive) {
  const station = mapping(full),
    length = station(end);
  const source = new Float64Array(length + 1),
    forest = new Uint8Array(length + 1);
  const headings: number[] = [],
    heights: number[] = [];
  let last = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [d, x, z, h, bits] = line[i],
      [e, u, v, y] = line[i + 1];
    let a = Math.atan2(u - x, z - v);
    a = last + Math.atan2(Math.sin(a - last), Math.cos(a - last));
    last = a;
    for (let k = Math.ceil(station(d)); k <= station(e); k++) {
      const f = (k - station(d)) / (station(e) - station(d));
      source[k] = d + f * (e - d);
      forest[k] = bits;
      headings[k] = a;
      heights[k] = h + f * (y - h);
    }
  }
  const limit = (d: number) => Math.min(length, Math.max(0, d));
  function average(seq: number[], at: number, r: number) {
    let s = 0;
    for (let i = -r; i <= r; i++) s += seq[limit(at + i)];
    return s / (2 * r + 1);
  }
  let x = 0,
    z = 0;
  const elevation = new Float64Array(length + 1);
  for (let d = 0; d <= length; d++) {
    const a = average(headings, d, 13);
    t.frames.push({ x, z, a });
    x += Math.sin(a);
    z -= Math.cos(a);
    if (d) {
      const grade =
        (average(heights, d, 30) - average(heights, d - 1, 30)) *
        (full ? 1 : Math.min(1, 1.35 / (source[d] - source[d - 1])));
      elevation[d] = elevation[d - 1] + Math.min(0.155, Math.max(-0.12, grade));
    }
  }
  t.length = length;
  t.elevation = elevation;
  t.woods = forest;
  t.event = t.fork = t.bridge = t.merge = t.jump = length + 500;
  t.spec = {
    ...t.spec,
    name: "Chocholná → Kykula",
    base: 0,
    width: 4.7,
    sky: 1,
    storm: 0.23,
  };
  t.shortcut = t; // Single lane, no branch in the playable interval.
  const turns = junctions.map(([s]) => station(s));
  const clear = (d: number) =>
    turns.every((v) => Math.abs(v - d) > 27) &&
    [-12, 0, 12].every((i) => Math.abs(t.bend(d + i)) < 0.021);
  for (let d = 190; d < length - 260; d += 230) {
    while (d < length - 260 && !clear(d)) d++;
    if (d < length - 260) t.checkpoints.push(d);
  }
  if (style === "festive") {
    const waves: [number, Swarm["formation"], number][] = [];
    for (let d = 258, i = 0; d < length - 295; d += full ? 340 : 186, i++) {
      while (
        d < length - 295 &&
        (!clear(d) || t.checkpoints.some((c) => Math.abs(c - d) < 26))
      )
        d++;
      if (d >= length - 295) break;
      const side = i % 2 ? 1 : -1;
      if (i % 3 === 0)
        t.hazards.push({
          d,
          x: side * 2.7,
          r: 1,
          type: i % 2 ? "hay" : "crate",
          swing: 0,
        });
      else waves.push([d, i % 2 ? "patrol" : "parade", i % 2 ? 4 : 5]);
      for (let j = 0; j < 3; j++)
        t.prizes.push({
          d: d - 33 + 6 * j,
          x: -side * 1.6,
          type: j === 1 ? [1, 2, 4, 5][i % 4] : 0,
          taken: false,
        });
    }
    t.swarms = createSwarms(t, waves);
    for (const g of t.swarms) t.hazards.push(...g.members);
  }
  t.indexHazards();
  function shoulder(d: number, x: number) {
    const s = source[limit(Math.round(d))],
      i = Math.floor(s / 5);
    const edge = Math.max(0, Math.abs(x) - 8);
    const rise = line[i][x < 0 ? 5 : 6];
    const blend = Math.min(
      1,
      Math.max(0, (s - 1650) / 250),
      Math.max(0, (end - s - 220) / 140),
    );
    return (
      edge * Math.min(0.43, Math.max(-0.25, rise / 36)) * blend +
      Math.max(0, edge - 22) * 0.25
    );
  }
  return { station, source, style, full, shoulder };
}

// Each ribbon points toward the open side of the next obstacle. Leave
// the fork, landing and final approach clear for the full trailer train.
export function adventureObjects(t: Track) {
  function ribbon(d: number, x: number, reward: number) {
    for (let i = 0; i < 5; i++)
      t.prizes.push({
        d: d + i * 5,
        x: x * Math.sin((i * Math.PI) / 6),
        type: i === 3 ? reward : 0,
        taken: false,
      });
  }
  if (t.fast) {
    const lip = t.ramps[0];
    ribbon(t.bridge - 104, 0, 5);
    for (let i = 1; i <= 5; i++)
      t.prizes.push({
        d: lip.at + (lip.gap * i) / 5 / t.metric(lip.at),
        x: 0,
        type: i === 3 ? 2 : i % 2 ? 1 : 0,
        taken: false,
      });
    ribbon(t.bridge + 72, 0, 4);
  } else {
    t.checkpoints = [
      185,
      402,
      675,
      900,
      1110,
      t.fork - 55,
      t.merge + 20,
      2020,
      2250,
      2460,
      2650,
      2840,
      3020,
    ];
    const waves: [number, Swarm["formation"], number][] = [
      [259, "parade", 4],
      [520, "patrol", 4],
      [706, "parade", 5],
      [982, "patrol", 4],
      [1180, "parade", 5],
      [1900, "patrol", 4],
      [2188, "parade", 5],
      [2608, "patrol", 4],
      [2810, "parade", 5],
    ];
    t.swarms = createSwarms(t, waves);
    for (const g of t.swarms) {
      t.hazards.push(...g.members);
      ribbon(g.at - 46, g.corridor, 1);
    }
    for (const [i, d] of [
      158, 360, 600, 860, 1070, 1410, 1645, 2070, 2370, 2520, 2710, 2948,
    ].entries()) {
      const side = i % 2 ? 1 : -1;
      const log = i === 3 || i === 7;
      t.hazards.push({
        d,
        x: side * 3.1,
        r: 1,
        type: log ? "log" : i % 2 ? "hay" : "crate",
        swing: log ? 1.35 : 0,
      });
      ribbon(d - 32, -side * 2.35, i % 3 ? 2 : 5);
    }
    for (const d of [38, 423, 756, 1210, t.bridge - 10, 1810, 2290, 2870, 3010])
      ribbon(d, 0, d === 38 || d === 3010 ? 1 : 4);
  }
  t.indexHazards();
}
