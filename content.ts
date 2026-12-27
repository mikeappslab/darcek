// Shared by the chassis, wheel contacts and suspension solver.
export const tankId = 6;
export const bladeOffset = (vehicle: number) => (vehicle === tankId ? 0.9 : 0);
export const chassis = [
  { scale: 0.94, mass: 0.92, spring: 15, damping: 0.61 },
  { scale: 1.02, mass: 1.04, spring: 17, damping: 0.75 },
  { scale: 1.04, mass: 1.1, spring: 19, damping: 0.86 },
  { scale: 0.97, mass: 0.98, spring: 22, damping: 0.78 },
  { scale: 1.11, mass: 1.23, spring: 18, damping: 0.81 },
  { scale: 1.16, mass: 1.36, spring: 17, damping: 0.88 },
  { scale: 1.18, mass: 3.25, spring: 21, damping: 0.81 },
];
export const axle = {
  halfWidth: 1.14,
  halfLength: 1.175,
  front: 0.663,
  rear: 0.94,
};
export const replayDistance = 11;
export const jumpGoals = [12, 14];
export const transportRatio = 0.72;
export const fleet = [
  {
    name: "Hrdzavček|Little Rusty",
    cost: 0,
    speed: 19,
    power: 8,
    grip: 1,
    brake: 14,
    stability: 1,
    tough: 1,
    detail: "Ľahký a obratný v zákrutách.|Light and nimble on winding roads.",
  },
  {
    name: "Zelený obor|Big Green",
    cost: 280,
    speed: 22,
    power: 11,
    grip: 1.13,
    brake: 16,
    stability: 1.16,
    tough: 1.26,
    detail:
      "Silný motor do blata a kopcov.|Pulls hard through mud and up hills.",
  },
  {
    name: "Snežná beštia|Snow Beast",
    cost: 480,
    speed: 20,
    power: 10,
    grip: 1.46,
    brake: 19,
    stability: 1.46,
    tough: 1.55,
    detail:
      "Pásy držia aj na ľade. Výborné brzdy.|Tracks bite into ice. Excellent brakes.",
  },
  {
    name: "Turbo traktor 9000|Turbo Tractor 9000",
    cost: 720,
    speed: 29,
    power: 14,
    grip: 1.05,
    brake: 17,
    stability: 1.08,
    tough: 1.08,
    detail:
      "Pretekársky stroj. Brzdi pred zákrutou!|Race tuned. Brake before corners!",
  },
  {
    name: "Kráľ hôr|Mountain King",
    cost: 950,
    speed: 24,
    power: 17,
    grip: 1.26,
    brake: 21,
    stability: 1.42,
    tough: 1.7,
    detail: "Veľké kolesá a sila do kopcov.|Big wheels and mountain torque.",
  },
  {
    name: "Polárny titán|Arctic Titan",
    cost: 1300,
    speed: 23,
    power: 21,
    grip: 1.44,
    brake: 22,
    stability: 1.7,
    tough: 2.1,
    detail: "Kĺbový obor s dvojmontážou.|Articulated giant with twin wheels.",
  },
  {
    name: "Rys 55|Lynx 55",
    cost: 1800,
    speed: 22,
    power: 23,
    grip: 1.65,
    brake: 27,
    stability: 2.4,
    tough: 3.2,
    detail:
      "Stredný tank • Otáča sa na mieste. Bez prívesu.|Medium tank • Pivot turns, ploughs, no trailers.",
  },
];
export const upgrades: [string, string, number][] = [
  [
    "Snehové reťaze|Snow chains",
    "Menej šmyku na ľade a preklzu v blate a snehu.|Less sliding on ice and less wheelspin in mud and snow.",
    90,
  ],
  [
    "Zimné pneumatiky|Winter tyres",
    "Lepšie riadenie a záber na snehu.|Sharper steering and less wheelspin on snow.",
    110,
  ],
  [
    "Silnejší motor|Engine",
    "Rýchlejší rozjazd a výjazd do kopca.|Quicker starts and stronger climbs.",
    140,
  ],
  [
    "Kotúčové brzdy|Disc brakes",
    "Kratšia brzdná dráha.|Stop in less distance.",
    100,
  ],
  [
    "Odpruženie|Suspension",
    "Mäkšie dopady a stabilita v zákrutách.|Softer landings and steadier turns.",
    120,
  ],
  [
    "Pohon 4×4|All-wheel drive",
    "Viac sily v blate a hlbokom snehu.|Push through mud and deep snow.",
    150,
  ],
  [
    "Ochranný rám|Roll cage",
    "Menšie poškodenie pri náraze.|Take less damage in a crash.",
    140,
  ],
  [
    "Diaľkové svetlá|High beams",
    "Ďalej dovidíš v noci a vo víchrici.|See farther at night and in storms.",
    80,
  ],
];
// Upgrade IDs are shared across the garage and persisted in saves.
export const tankUpgrades = new Set([2, 3, 4, 7]); // Engine, brakes, suspension, high beams
export function fittedUpgrades(vehicle: number, kit: number[]) {
  return vehicle === tankId ? kit.filter((id) => tankUpgrades.has(id)) : kit;
}
export const finishes = [
  "Modrý lak|Blue paint",
  "Ružový lak|Pink paint",
  "Zlaté disky|Gold rims",
  "Svetielka|Fairy lights",
  "Ľadové svetlá|Ice headlights",
  "Kačací klaksón|Duck horn",
  "Hviezdny lak|Starlight paint",
  "Zlatý lak|Golden paint",
];
export const surfaces = [
  "Asfalt|Asphalt",
  "Sneh|Snow",
  "Štrk|Gravel",
  "Ľad|Ice",
  "Blato|Mud",
  "Hlboký sneh|Deep snow",
  "Most|Bridge",
];
// Attachment IDs are persisted in existing garages. Widths are half spans
// in model units, scaled with the tractor in both modes.
const blades = [
  { id: 0, span: 1.8, sweep: 0.24, reach: 1.52, impact: 0.25, loss: 0.12 },
  { id: 3, span: 2.33, sweep: 0.24, reach: 1.85, impact: 0.07, loss: 0.05 },
  { id: 6, span: 1.45, sweep: 0, reach: 1.3, impact: 0.36, loss: 0.17 },
  { id: 7, span: 2.65, sweep: 0, reach: 2.06, impact: 0.18, loss: 0.1 },
];
export function bladeFor(gear: number[]) {
  return blades.find((b) => gear.includes(b.id));
}
export const attachments: [string, string, number, string][] = [
  [
    "Pluh do V|V-plough",
    "Odhrň sneh a strať menej rýchlosti.|Clear snow and lose less speed on impact.",
    160,
    "front",
  ],
  [
    "Raketové turbo|Rocket booster",
    "Shift • +55 % rýchlosti na 5 s|Shift • +55% speed for 5 s",
    260,
    "rocket",
  ],
  [
    "Pevný nárazník|Reinforced bumper",
    "O 40 % menšie škody|40% less impact damage",
    180,
    "front",
  ],
  [
    "Ťažký pluh|Heavy snow plough",
    "Odhrň širší pás a preraz snehové steny.|Clear a wider path and smash snow walls.",
    360,
    "front",
  ],
  [
    "Dvojité kolesá|Dual rear wheels",
    "O 18 % viac priľnavosti|18% more traction",
    300,
    "axle",
  ],
  [
    "Expedičné svetlá|Expedition lights",
    "Ďalších 32 m v hmle|32 m more visibility in fog",
    220,
    "roof",
  ],
  [
    "Malá rovná radlica|Compact straight blade",
    "Úzka radlica na dedinské uličky.|A narrow blade for village lanes.",
    95,
    "front",
  ],
  [
    "Široký boxový pluh|Wide box plough",
    "Najširší záber na veľké záveje.|Widest clearing path for large drifts.",
    440,
    "front",
  ],
];
function stage(
  name: string,
  story: string,
  sky: number,
  base: number,
  width: number,
  peak: number,
  storm: number,
  shortcut: string,
) {
  return { name, story, sky, base, width, peak, storm, shortcut };
}
export const stages = [
  stage(
    "Vianočná dedinka|Christmas Village",
    "Čarovné iskry prebudili snežných zombíkov! Rozbi ich alebo obíď.|Magic sparks woke the snow zombies! Smash them or drive around.",
    3,
    0,
    7,
    10,
    0.22,
    "Ulička|Alley",
  ),
  stage(
    "Zamrznutá farma|Frozen Farm",
    "Preraz seno a nájdi cestu cez stodolu.|Bash the bales and find the barn passage.",
    1,
    2,
    7,
    24,
    0.28,
    "Stodola|Barn",
  ),
  stage(
    "Šepkajúci les|Whispering Forest",
    "Medzi jedľami sa skrýva sob. Pozor na ľad!|Find the reindeer among the firs. Watch for ice!",
    2,
    1,
    6.6,
    39,
    0.57,
    "Lesný chodník|Fir trail",
  ),
  stage(
    "Orlí štít|Eagle’s Peak",
    "Vyjdi na hrebeň a preskoč priepasť.|Scale the ridge and leap across the ravine.",
    0,
    2,
    6,
    50,
    0.45,
    "Hrebeň|Ridge",
  ),
  stage(
    "Zamrznuté jazero|Frozen Lake",
    "Zombíci sa šmýkajú po jazere! Zatoč včas.|Zombies are skating on the lake! Steer early on the ice.",
    2,
    3,
    9,
    5,
    0.54,
    "Tenký ľad|Thin ice",
  ),
  stage(
    "Dolina drevorubačov|Lumberjack Valley",
    "Prejdi blatom pomedzi klady.|Climb muddy bends between the logs.",
    1,
    4,
    6.5,
    42,
    0.48,
    "Píla|Sawmill",
  ),
  stage(
    "Alpský expres|Alpine Express",
    "Pri priecestí zastav. Potom naber rýchlosť na skok.|Stop at the crossing. Then build speed for the jump.",
    0,
    2,
    6,
    46,
    0.42,
    "Starý most|Old bridge",
  ),
  stage(
    "Vianočná diaľnica|Christmas Highway",
    "Skús turbo na rovinke, pred výjazdom brzdi.|Try turbo on the straight. Brake before the exit.",
    3,
    0,
    7.6,
    14,
    0.32,
    "Stavenisko|Roadworks",
  ),
  stage(
    "Opustený lom|Abandoned Quarry",
    "Zíď špirálou do lomu a vyletíš ponad stroje.|Spiral down into the quarry and fly over the machinery.",
    1,
    2,
    6.4,
    47,
    0.37,
    "Horná rampa|High ramp",
  ),
  stage(
    "Údolie snežných zombíkov|Snow Zombie Valley",
    "Zelené oči prezradia zombíkov. Za obra máš dvojnásobnú odmenu!|Look for green eyes. Giants are worth double!",
    0,
    1,
    7,
    34,
    0.6,
    "Závej|Snow wall",
  ),
  stage(
    "Spiaca továreň|Sleeping Toy Factory",
    "Nájdi darčeky, ktoré zombíci ukryli medzi pásmi.|Find the gifts the zombies hid between the conveyors.",
    3,
    0,
    6.3,
    18,
    0.35,
    "Sklad|Warehouse",
  ),
  stage(
    "Hromová hora|Thunder Mountain",
    "Za búrky zapni svetlá a sleduj šípky.|Switch on the lights and follow the arrows in the storm.",
    4,
    1,
    6.2,
    56,
    0.93,
    "Horský tunel|Summit tunnel",
  ),
  stage(
    "Ľadový kaňon|Canyon of Ice",
    "Brzdi pred ľadom. Na rampe drž rovný smer!|Brake before the ice. Keep straight on the ramp!",
    2,
    1,
    5.9,
    48,
    0.62,
    "Ľadový most|Ice bridge",
  ),
  stage(
    "Snehová víchrica|Blizzard Pass",
    "Vyšliapni najstrmší kopec. Pozor na lavínu!|Conquer the steepest climb. Watch for the avalanche!",
    4,
    1,
    6,
    65,
    1,
    "Ľadovec|Glacier",
  ),
  stage(
    "Polárna žiara|Northern Lights",
    "Sleduj zlaté svetielka cez čarovný les.|Follow the golden lights through the enchanted woods.",
    3,
    1,
    6.7,
    50,
    0.56,
    "Hviezdna brána|Star gate",
  ),
  stage(
    "Stratená vianočná hviezda|The Lost Christmas Star",
    "Zachráň Santu a vráť snehuliakom úsmev!|Rescue Santa and make the snowmen smile again!",
    3,
    1,
    6.4,
    59,
    0.89,
    "Zlatý priesmyk|Golden pass",
  ),
];
export const finale = stages.length - 1;
export const card =
  "Veselé Vianoce, Jurko! 🎄\n\nTáto hra bola vytvorená špeciálne pre teba.\nPrajem ti veľa zábavy, dobrodružstiev a nekonečne veľa najazdených kilometrov na traktore!\nNech sa ti na novom počítači splnia všetky tvoje herné sny.\n\nTvoj strýko ❤️|Merry Christmas, Jurko! 🎄\n\nThis game was made especially for you.\nWishing you lots of fun, adventures and endless miles behind the wheel of your tractor!\nMay all your gaming dreams come true on your new computer.\n\nYour uncle ❤️";
