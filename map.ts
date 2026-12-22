import { missions, remaining, type Book } from "./learning";
import { landmarks } from "./journey";
import { stages } from "./content";
import wheel from "./assets/levels/wheel.png?url";
import wheat from "./assets/levels/wheat.png?url";
import deer from "./assets/levels/deer.png?url";
import eagle from "./assets/levels/eagle.png?url";
import gift from "./assets/levels/gift.png?url";
import snowman from "./assets/levels/snowman.png?url";
import route from "./assets/levels/route.svg?url";

// Positions follow the illustrated route in its 750 × 600 coordinate system.
const chapterNodes = [
  [140, 450], [362, 500], [605, 435], [625, 175], [367, 160], [141, 142],
];
const stageArt = [wheel, wheat, deer, eagle];
const missionArt: Record<number, string> = { 0: gift, 1: deer, 2: snowman };

export function chapterNavigation(level: number, chapter: number, t: (s: string) => string) {
  return `<nav class="chapterNav" aria-label="${t("Kapitoly|Chapters")}">${[0, 1, 2, 3].map((i) =>
    `<button data-id="chapter${i}" aria-label="${t("Kapitola|Chapter")} ${i + 1}" class="${chapter === i ? "gold" : ""}" ${chapter === i ? 'aria-current="true"' : ""} ${level < i * 4 ? "disabled" : ""}>${["I", "II", "III", "IV"][i]}</button>`,
  ).join("")}</nav>`;
}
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
    ? [...chapterNodes.slice(0, 3), [620, 175], [450, 138], [290, 142], [120, 142]]
    : chapterNodes;
  const finaleRoute = '<svg class="atlas" viewBox="0 0 750 600" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M140 450 Q225 555 362 500 T605 435 Q730 368 620 175 Q540 125 450 138 T290 142 H120" stroke="white" stroke-width="14"/><path d="M140 450 Q225 555 362 500 T605 435 Q730 368 620 175 Q540 125 450 138 T290 142 H120" stroke="#174e90" stroke-width="7" stroke-dasharray="6 14"/></g></svg>';
  return (
    `<div class="stages routeMap" data-chapter="${chapter}">` +
    (hasFinale ? finaleRoute : `<img class="atlas" src="${route}" alt="" draggable="false">`) +
    nodes
      .map(([x, y], j) => {
        const race = chapter * 4 + [0, 0, 1, 2, 2, 3, 4][j];
        const isFinale = race === stages.length;
        const isMission = j === 1 || j === 4;
        if (isMission && trial) return "";
        const m = race / 2;
        const locked = isMission ? level <= race : race > level;
        const art = isMission ? missionArt[m] : stageArt[race];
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
          x / 7.5 +
          "%;top:" +
          y / 6 +
          '%" class="' +
          (active ? "current " : "") +
          (isMission ? "missionPin" : "") +
          '" ' +
          (locked ? "disabled" : "") +
          "><span>" +
          (art ? `<img src="${art}" alt="" draggable="false">` : isFinale ? "🎅" : isMission ? missions[m][0] : landmarks[race]) +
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
    "</div>"
  );
}
