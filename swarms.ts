import type { Obstacle, Track } from "./rally.ts";

type Formation = "patrol" | "parade" | "ambush" | "escort" | "mega";
type Wave = [station: number, formation: Formation, count: number];
export type Swarm = {
  at: number;
  formation: Formation;
  side: number;
  corridor: number;
  members: Obstacle[];
  wake: number;
  forest?: {
    warning: number;
    entry: number;
    start: number;
    pace: number;
    paired: boolean;
  };
};
export type Member = {
  group: Swarm;
  index: number;
  min: number;
  max: number;
  entrance?: { side: number; origin: number; edge: number; delay: number };
};

// Authored centres in route coordinates. Leave the jump runs, junctions,
// event spaces, recovery points and compulsory pickups unobstructed.
// prettier-ignore
const waves: Wave[][] = [
  [[144,"patrol",4],[815,"parade",5]],
  [[482,"parade",5],[962,"patrol",5]],
  [[149,"patrol",4],[565,"ambush",5],[885,"parade",5]],
  [[230,"parade",6],[690,"escort",6]],
  [[81,"patrol",5],[488,"parade",7],[895,"ambush",6]],
  [[222,"patrol",4],[681,"escort",6],[1025,"parade",6]],
  [[208,"ambush",5],[782,"parade",6],[1210,"patrol",5]],
  [[276,"parade",6],[618,"patrol",5],[889,"ambush",5],[1302,"escort",6]],
  [[198,"parade",6],[697,"escort",6],[1161,"ambush",6]],
  [[85,"mega",12],[274,"ambush",7],[480,"mega",10],[613,"escort",7],[813,"mega",10],[896,"mega",13]],
  [[264,"patrol",5],[583,"parade",6],[895,"ambush",5],[1095,"escort",6]],
  [[86,"patrol",5],[562,"parade",7],[1240,"escort",6]],
  [[206,"parade",6],[478,"ambush",6],[1220,"escort",6]],
  [[82,"patrol",5],[492,"escort",6],[772,"ambush",5],[1228,"parade",6]],
  [[214,"patrol",4],[560,"parade",5],[1083,"ambush",5],[1295,"mega",10]],
  [[80,"patrol",5],[249,"parade",6],[608,"ambush",6],[818,"escort",6],[1082,"parade",7]],
];
const shortcuts = [
  616, 648, 687, 0, 656, 691, 0, 847, 0, 636, 731, 0, 0, 0, 0, 0,
];

export function createSwarms(lane: Track, custom?: Wave[]): Swarm[] {
  const alt = shortcuts[lane.id];
  const layout: Wave[] = lane.practice
    ? lane.fast
      ? []
      : [[133, "patrol", 4]]
    : lane.fast
      ? alt
        ? [[alt, "patrol", 4]]
        : []
      : waves[lane.id];
  return (custom ?? layout).map(([at, formation, count], number) => {
    const side = lane.cliff(at) ? 1 : (number + lane.id) % 2 ? -1 : 1;
    const final = lane.id === 15;
    const group: Swarm = {
      at,
      formation,
      side,
      members: [],
      wake: Infinity,
      corridor: final ? 0 : -side * (lane.fast ? 2.15 : 2.92),
    };
    // The last clearing in Northern Lights has room for paired ranks.
    const clearing =
      !lane.fast &&
      !lane.practice &&
      lane.forest(at) &&
      [
        [2, 565],
        [6, 208],
        [12, 478],
        [13, 772],
        [14, 1083],
        [14, 1295],
      ].some(([stage, d]) => stage === lane.id && at === d);
    const paired =
      clearing &&
      lane.id >= 12 &&
      count >= 6 &&
      [-8, 0, 8].every((d) => lane.width(at + d) > 5.32 && !lane.cliff(at + d));
    if (clearing) {
      group.forest = {
        paired,
        warning: lane.id < 5 ? 3 : lane.id < 10 ? 2.7 : 2.4,
        entry: lane.id < 5 ? 1.6 : lane.id < 10 ? 1.4 : 1.2,
        start: Infinity,
        pace: 1,
      };
      if (paired) group.corridor = 0;
    }
    for (let i = 0; i < count; i++) {
      const giant = i === 0 && formation === "escort";
      const r = giant ? 1.38 : 1;
      const column = i % 2;
      const pair = formation === "mega";
      // Mega waves have shoulder-to-shoulder pairs with a gap between ranks.
      const offset = pair
        ? Math.floor(i / 2) * 2.65 +
          Math.floor(i / 6) * 1.25 +
          0.22 * column -
          (Math.floor((count - 1) / 2) * 2.65 +
            Math.floor((count - 1) / 6) * 1.25) /
            2
        : (i - (count - 1) * 0.5) * (lane.fast ? 2.45 : 2.86);
      const d = at + offset / lane.metric(at);
      const outer = lane.width(d) - r - 0.1;
      const inner =
        final || paired ? r + 2.35 : lane.fast ? 1.24 : giant ? 0.82 : 0.34;
      const base = final
        ? inner + 0.16 + column * 0.66
        : pair
          ? 0.46 + column * 2.35 + (Math.floor(i / 2) % 3) * 0.51
          : formation === "parade"
            ? 0.68 + column * 1.35
            : formation === "patrol"
              ? (lane.fast ? 1.67 : 1.04) + column * 0.76
              : formation === "escort"
                ? giant
                  ? 1.35
                  : 0.71 + column * 1.84
                : 0.74 + column * 1.62;
      const flank = paired && column ? -side : side;
      const entrance = clearing
        ? {
            side: flank,
            origin: 0,
            edge: lane.width(d),
            delay: i * (paired ? 0.056 : 0.114) + (i >= 6 ? 0.14 : 0),
          }
        : undefined;
      group.members.push({
        type: "snowman",
        d,
        x:
          flank *
          Math.min(
            outer,
            Math.max(inner, paired ? inner + 0.29 + (i % 3) * 0.24 : base),
          ),
        r,
        swing: 0,
        kind: giant
          ? "giant"
          : i % 3 === 1 || formation === "ambush"
            ? "naughty"
            : "sleepy",
        member: { group, index: i, min: inner, max: outer, entrance },
      });
    }
    if (group.forest) fitEntrances(lane, group);
    return group;
  });
}

// Repeat after dressing the road, since scenery can add solid outcrops.
export function fitEntrances(lane: Track, g: Swarm) {
  for (const o of g.members) {
    const e = o.member?.entrance;
    if (!e) continue;
    let x = e.edge + 3.45;
    for (const tree of lane.hazards) {
      if (tree.member || tree.x * e.side < 0) continue;
      const dz = Math.abs(tree.d - o.d) * lane.metric(o.d),
        gap = tree.r + o.r + 0.13;
      if (dz < gap)
        x = Math.min(x, Math.abs(tree.x) - Math.sqrt(gap * gap - dz * dz));
    }
    e.origin = x;
  }
}
export function approachForest(
  group: Swarm,
  metres: number,
  speed: number,
  now: number,
  pace: number,
) {
  const f = group.forest!;
  if (speed <= 0.15 || f.start !== Infinity || metres < -3) return;
  const eta = metres / speed;
  if (group.wake === Infinity && eta <= f.warning) {
    group.wake = now * pace;
    f.pace = pace;
  }
  // Wait at the tree line when the driver slows down after the warning.
  if (eta <= f.entry + 0.54) f.start = now * pace;
}
const smooth = (u: number) => {
  const a = Math.max(0, Math.min(1, u));
  return a * a * (3 - 2 * a);
};
export function entranceTime(m: Member, t: number) {
  const f = m.group.forest!;
  return (t - f.start) / f.pace - m.entrance!.delay;
}
// The renderer, the collision solver and the replay share this clock and path.
export function memberX(o: Obstacle, t: number) {
  const { group, index, min, max } = o.member!;
  const { formation, at, wake } = group;
  const entrance = o.member!.entrance,
    side = entrance?.side ?? group.side;
  const phase =
    t * 2.7 + at * 0.31 - index * (formation === "parade" ? 0.64 : 0.13);
  const amplitude =
    formation === "patrol" ? 0.68 : formation === "mega" ? 0.25 : 0.35;
  let x = side * o.x + amplitude * Math.sin(phase) + (o.dodge ?? 0) * side;
  if (entrance) {
    const u = entranceTime(o.member!, t);
    const { edge, origin } = entrance;
    const goal = Math.min(max, Math.max(min, x));
    if (u < 0.54) return side * (origin + (edge - origin) * smooth(u / 0.54));
    return (
      side *
      (edge + (goal - edge) * smooth((u - 0.54) / (group.forest!.entry * 0.75)))
    );
  }
  if (formation === "ambush") {
    const u = Math.max(0, Math.min(1, (t - wake - index * 0.075) / 1.1));
    x = max + (x - max) * u * u * (3 - 2 * u);
  }
  return side * Math.min(max, Math.max(min, x));
}

export const milestones = [
  [3, 5, "Snežné kombo!|Snow Combo!"],
  [5, 10, "Snehová búrka!|Snowstorm!"],
  [8, 15, "Lavína!|Avalanche!"],
  [10, 20, "Zombícka víchrica!|Zombie Blizzard!"],
] as const;

export class Combo {
  hits = 0;
  coins = 0;
  last = -Infinity;
  celebration = "";
  celebrated = -Infinity;
  award = 0;
  hit(t: number) {
    if (t - this.last > 2.5) this.hits = 0;
    this.last = t;
    this.hits++;
    const milestone = milestones.find(([n]) => n === this.hits);
    if (!milestone) return 0;
    this.celebration = milestone[2];
    this.celebrated = t;
    this.award = Math.min(50 - this.coins, milestone[1]);
    this.coins += this.award;
    return this.award;
  }
}

// Track multiplicative loss, independent of acceleration, terrain and braking.
export class SnowResistance {
  private losses: { at: number; retained: number }[] = [];
  limit(time: number, loss: number, cap: number) {
    while (this.losses.length && time - this.losses[0].at >= 0.6 - 1e-9)
      this.losses.shift();
    let retained = 1;
    for (const entry of this.losses) retained *= entry.retained;
    const allowed = Math.max(0, Math.min(loss, 1 - (1 - cap) / retained));
    if (allowed > 1e-8) this.losses.push({ at: time, retained: 1 - allowed });
    return allowed;
  }
}
