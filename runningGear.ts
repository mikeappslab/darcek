import { axle, fleet, tankId } from "./content.ts";

export type AxleChoice = { tyre: number; size: number };
export type Setup = [AxleChoice, AxleChoice];
export const sizes = [0.85, 1, 1.2];
export const tracks = 6;
export const tyres = [
  ["Klasické|Classic", "Vyvážená jazda|Balanced handling", 0],
  ["Športové|Sport", "Rýchle riadenie na asfalte|Quick steering on asphalt", 0],
  ["Do blata|Mud", "Záber v blate a závejoch|Grip in mud and deep snow", 120],
  ["S hrotmi|Studded", "Istota na ľade|Bite into ice", 180],
  ["Balónové|Balloon", "Široké a stabilné|Wide and stable", 220],
  [
    "Monster|Monster",
    "Väčšia svetlá výška|More clearance and less recoil",
    320,
  ],
  [
    "Tankové pásy|Tank tracks",
    "Výborný záber, pomalšie otáčanie|High traction, slower turns",
    420,
  ],
] as const;
export function factory(v: number): Setup {
  const part = () => ({ tyre: v === 2 || v === tankId ? tracks : 0, size: 1 });
  return [part(), part()];
}
export function geometry(a: AxleChoice, rear: boolean) {
  return (
    (rear ? axle.rear : axle.front) * sizes[a.size] * (a.tyre === 5 ? 1.075 : 1)
  );
}
export function traction(tyre: number, surface: number) {
  switch (tyre) {
    case 1:
      return surface === 0 ? 1.15 : 0.98;
    case 2:
      return surface === 4 || surface === 5 ? 1.45 : 1;
    case 3:
      return surface === 3 ? 1.52 : 1.02;
    case 4:
      return surface === 5 ? 1.35 : 1.09;
    case 5:
      return surface === 4 || surface === 5 ? 1.36 : 1.05;
    case 6:
      return [0, 6].includes(surface) ? 1.05 : 1.32;
    default:
      return 1;
  }
}
export function runningGear(
  v: number,
  gear: number[],
  pair: Setup = factory(v),
) {
  const base = fleet[v];
  if (v === tankId) pair = factory(v);
  const dual = pair[1].tyre !== tracks && (gear.includes(4) || v === 5);
  const average = (f: (a: AxleChoice) => number) =>
    (f(pair[0]) + f(pair[1])) / 2;
  const speed = average(
    (a) =>
      [1, 1.04, 0.985, 0.99, 0.98, 0.97, 0.95][a.tyre] + (a.size - 1) * 0.012,
  );
  const steering = average(
    (a) => [1, 1.1, 1, 1, 0.97, 0.95, 0.89][a.tyre] - (a.size - 1) * 0.04,
  );
  const grip = dual && gear.includes(4) ? 1.18 : 1;
  const radii = pair.map((a, i) => geometry(a, !!i));
  return {
    pair,
    dual,
    steering,
    grip,
    radii,
    speed: base.speed * speed,
    resistance: average(
      (a) => (a.tyre === 5 || a.tyre === 6 ? 0.76 : 1) - (a.size - 1) * 0.08,
    ),
    surfaceGrip: (surface: number) =>
      grip * base.grip * average((a) => traction(a.tyre, surface)),
    lift: Math.max(radii[1] - axle.rear, radii[0] - axle.front) * 1.84,
  };
}

// Called at the same fixed 60 Hz as the ground imprints, before a wheel
// compresses the snow. A parked tractor keeps its coating.
export function soilTyre(
  w: { velocity: number; contact: boolean; snow: number; mud: number },
  surface: number,
  depth: number,
) {
  if (!w.contact) return;
  const travel = Math.min(1, Math.abs(w.velocity) / 3);
  if (!travel) return;
  const mud = surface === 4;
  const snow = mud ? 0 : Math.min(1, Math.max(0, depth) * 1.3);
  const clean = travel / 60;
  w.snow =
    snow > 0.04
      ? w.snow + (snow - w.snow) * travel * 0.085
      : Math.max(0, w.snow - clean * (mud ? 1.2 : 0.36));
  w.mud = mud
    ? w.mud + (1 - w.mud) * travel * 0.065
    : Math.max(0, w.mud - clean * (snow > 0.1 ? 0.65 : 0.25));
}
