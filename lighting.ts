// The grid is local to each scene. A replay always starts in the blackout.
export const blackout = { glass: 0x233349, metal: 0x344354, bulb: 0x415169 };
export function powerAt(
  scene: "race" | "intro" | "rescue",
  seconds: number,
  delay = 0,
) {
  if (scene === "race") return false;
  if (scene === "intro") return seconds < 6;
  return seconds >= 25.6 + delay;
}
