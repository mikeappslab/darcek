import ploughArt from "./assets/garage/plough.png?url";

type Translate = (value: string) => string;
export const touchHud = () =>
  matchMedia("(any-pointer: coarse), (max-width: 760px)").matches;

const symbols = {
  left: '<path d="m15 4-8 8 8 8"/>',
  right: '<path d="m9 4 8 8-8 8"/>',
  down: '<path d="m4 9 8 8 8-8"/>',
  up: '<path d="m4 15 8-8 8 8"/>',
  horn: '<path fill="currentColor" stroke="none" d="M3 9h5l10-5v16L8 15H3a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2Z"/><path stroke-width="2" d="M6 15v2a3 3 0 0 0 6 0v-.3M21 7q4 5 0 10"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  more: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
} as const;
export function hudIcon(name: keyof typeof symbols) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
}
export function drivingPad(t: Translate) {
  const key = (code: string, icon: keyof typeof symbols, label: string) =>
    `<button data-key="${code}" aria-label="${t(label)}">${hudIcon(icon)}</button>`;
  return `<div class="pad left">${key("ArrowLeft", "left", "Vľavo|Steer left")}${key("ArrowRight", "right", "Vpravo|Steer right")}</div><div class="pad right">${key("ArrowDown", "down", "Brzda a spiatočka|Brake and reverse")}${key("ArrowUp", "up", "Plyn|Accelerate")}</div>`;
}
export function utilityMenu(t: Translate, items: string) {
  return `<div class="hudUtilities"><button class="utilityToggle" type="button" aria-label="${t("Nástroje|Driving tools")}" aria-expanded="false" aria-controls="driveUtilityMenu">${hudIcon("more")}</button><div class="utilityMenu" id="driveUtilityMenu">${items}</div></div>`;
}
export function ploughButton() {
  return `<img class="hudPloughArt" src="${ploughArt}" alt=""><span class="bladeLabel"></span>`;
}

export function tankHud(t: Translate) {
  const fire = t("Páľ|Fire");
  return `<button id="tankFire" data-key="KeyF" aria-label="${fire}" data-ready="${fire}">
  <svg viewBox="0 0 32 32" width="28" height="28" stroke="currentColor" stroke-width="2.8" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="10"/><path d="M16 1v9m0 12v9M1 16h9m12 0h9"/><circle cx="16" cy="16" r="1"/></svg>
  <span>${fire}</span></button>
  <div class="aimHint">${t(touchHud() ? "Mier potiahnutím|Drag to aim" : "Potiahni na mierenie · F páli · X vycentruje|Drag to aim · F fire · X center")}</div>
  ${[0, 1, 2].map((i) => '<i class="rangeDot" id="bore' + i + '"></i>').join("")}`;
}
