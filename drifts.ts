import type { Track } from "./rally.ts";

// Wind deposits on otherwise bare roads. Stations are route coordinates.
// The road and wheel solver keep their original surface classifications.
const drifts: Record<number, number[][]> = {
  0: [
    [54, 145],
    [299, 335],
    [754, 828],
  ],
  1: [
    [28, 81],
    [350, 371],
    [990, 1027],
  ],
  2: [
    [153, 216],
    [898, 919],
  ],
  3: [
    [232, 343],
    [699, 803],
  ],
  5: [
    [48, 82],
    [903, 978],
  ],
  6: [
    [77, 154],
    [311, 384],
    [761, 846],
  ],
  7: [
    [118, 199],
    [302, 370],
    [456, 519],
    [1069, 1158],
    [1325, 1416],
  ],
  8: [
    [94, 185],
    [426, 493],
    [995, 1014],
  ],
  10: [
    [33, 84],
    [304, 411],
    [600, 677],
    [1060, 1164],
  ],
  11: [[491, 530]],
  13: [
    [292, 323],
    [944, 978],
  ],
  14: [[93, 136]],
  15: [[565, 609]],
};
export const smooth = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
export function snowDepth(
  lane: Track,
  x: number,
  d: number,
  kind = lane.road(d),
) {
  if (kind === 5) return 1;
  if (lane.adventure && d >= lane.climbStart - 24)
    return 0.28 + 0.72 * smooth((d - lane.climbStart + 24) / 24);
  if (kind === 1)
    return (
      0.65 +
      0.12 * Math.sin(0.28 * d + 0.76 * x) +
      0.07 * Math.sin(0.76 * d - 0.37 * x)
    );
  if (kind !== 0 && kind !== 2) return 0;
  let amount = 0;
  if (lane.drive)
    amount =
      smooth((d - 150) / 30) *
      smooth((lane.length - 250 - d) / 40) *
      smooth(0.45 + Math.sin(d * 0.041) + 0.25 * Math.cos(d * 0.17));
  else if (lane.practice) amount = smooth((d - 6) / 8) * smooth((49 - d) / 9);
  else if (lane.fast) {
    const u = (d - lane.fork) / (lane.merge - lane.fork);
    amount = smooth((u - 0.35) * 17) * smooth((0.62 - u) * 17);
  } else {
    for (const [a, b] of drifts[lane.id] ?? []) {
      if (d < a - 6 || d > b + 6) continue;
      const u = d + Math.sin(0.64 * x + d * 0.13) * 2.1 + x * 0.51;
      amount = Math.max(amount, smooth((u - a) / 10) * smooth((b - u) / 14));
    }
  }
  if (!amount) return 0;
  return (
    amount *
    (0.64 +
      0.17 * Math.sin(d * 0.27 + x * 0.91) +
      0.1 * Math.sin(d * 0.71 - x * 1.21))
  );
}

export function startsInSnow(lane: Track, d: number) {
  let n = 0;
  for (let i = 0; i < 25; i++) if (snowDepth(lane, 0, d + i) > 0.1) n++;
  return n >= 5;
}
