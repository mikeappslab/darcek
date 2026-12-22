import { bladeFor } from "./content.ts";
// Distances in world metres along and across the interpolated tractor.
// Pure visual mask, reversible on a miss, also valid on curved split roads.
const radii = [0.76, 1.16, 1.16, 1.01, 1.13, 0.78, 0.94];
function ease(v: number) {
  const u = Math.max(0, Math.min(1, v));
  return u * u * (3 - 2 * u);
}
export function pickupScale(
  forward: number,
  lateral: number,
  type: number,
  scale: number,
  seat: number,
  gear: number[],
) {
  const blade = bladeFor(gear);
  const nose = scale * (blade ? 3.22 : 2.26);
  const width = scale * (blade ? (blade.id === 3 ? 2.23 : blade.span + 0.16) : 1.03);
  const radius = radii[type];
  const away = ease((Math.abs(lateral) - width - 0.18) / radius);
  const ahead = ease((forward - nose - 0.13) / (radius + 0.49));
  const eye = ease(
    (Math.hypot(forward + seat * scale, lateral) - radius - 0.12) / 0.65,
  );
  return Math.min(eye, away + (1 - away) * ahead);
}
