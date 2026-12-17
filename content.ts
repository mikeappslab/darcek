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
      "Raketová rýchlosť! Brzdi pred zákrutou.|Rocket speed! Brake before corners.",
  },
];
export const upgrades: [string, string, number][] = [
  [
    "Snehové reťaze|Snow chains",
    "Menší šmyk na snehu a ľade.|Less sliding on snow and ice.",
    90,
  ],
  [
    "Zimné pneumatiky|Winter tyres",
    "Presnejšie zatáčanie na každom povrchu.|Sharper steering on all surfaces.",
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
export const finishes = [
  "Modrý lak|Blue paint",
  "Ružový lak|Pink paint",
  "Zlaté disky|Gold rims",
  "Svetielka|Fairy lights",
  "Ľadové svetlá|Ice headlights",
  "Kačací klaksón|Duck horn",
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
export const stages = [
  {
    name: "Vianočná dedinka|Christmas Village",
    story:
      "Jurko, havaroval som v horách! Prejdi cez dedinu k mlynu a hľadaj moje stratené darčeky.|Jurko, I crashed in the mountains! Drive past the village to the mill and look for my lost presents.",
    path: [0, 0, 23, 48, 20, -7, 11, 45, 33, 0, 0],
    hills: [0, 1, 6, 9, 3, 0, 4, 9, 2, 0, 0],
    base: 0,
    width: 8.8,
    span: 88,
    bridge: 6,
    jump: 4,
    sky: 0,
  },
  {
    name: "Zasnežené polia|Snowy Meadows",
    story:
      "Soby bežali k lesu! V blate pridaj plyn a pred skokom vyrovnaj traktor.|The reindeer ran toward the woods! Power through mud and straighten up before the jump.",
    path: [0, 0, -34, -48, -3, 44, 50, 5, -45, -18, 24, 0, 0],
    hills: [0, 3, 12, 4, 0, 8, 16, 6, 2, 9, 18, 8, 7],
    base: 2,
    width: 8,
    span: 84,
    bridge: 8,
    jump: 5,
    sky: 1,
  },
  {
    name: "Mrazivý les|Frozen Forest",
    story:
      "Medzi stromami vidím tvoje svetlá! Pozor na spadnuté kmene a ľad.|I see your lights through the trees! Watch for fallen logs and black ice.",
    path: [0, 0, 34, 10, -32, -5, 35, -6, -43, -21, 25, -8, -17, -17],
    hills: [0, 4, 10, 3, -4, -1, 7, 12, 5, 0, 7, 14, 9, 9],
    base: 1,
    width: 7.2,
    span: 76,
    bridge: 4,
    jump: 10,
    sky: 2,
  },
  {
    name: "Horská cesta|High Ridge",
    story:
      "Ponoril som sane do záveja. Vyjdi na hrebeň a pred zjazdom pribrzdi!|My sleigh is buried in a drift. Climb the ridge and brake before the descent!",
    path: [0, 0, -49, -8, 57, 38, -28, -44, 7, 62, 18, -41, 18, 42, 42],
    hills: [0, 7, 22, 32, 28, 44, 57, 64, 46, 26, 12, 24, 42, 49, 49],
    base: 2,
    width: 7,
    span: 82,
    bridge: 7,
    jump: 9,
    sky: 0,
  },
  {
    name: "Ľadové jazero|Glass Lake",
    story:
      "Na ľade zatáčaj jemne. Modré praskliny za okrajom trate sú nebezpečné!|Steer gently on the ice. Watch for open water beyond the blue cracks!",
    path: [0, 0, 39, 73, 28, -14, -44, -18, 26, 68, 31, -12, -68, -35, 7, 7],
    hills: [9, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7],
    base: 3,
    width: 8.6,
    span: 90,
    bridge: 12,
    jump: 2,
    sky: 1,
  },
  {
    name: "Tiché mestečko|Silent Town",
    story:
      "V mestečku zhasli lampy. Rozsvieť svetlá a vyhni sa kotúľajúcim sa snehovým guliam.|The town went dark. Switch on your lights and dodge rolling snowballs.",
    path: [0, 0, -40, -55, 0, 45, -6, -51, -20, 42, 54, -8, -57, -23, 34, 9, 9],
    hills: [0, 1, -7, -13, 1, 14, 4, -5, 0, 9, 15, 4, -8, -3, 5, 7, 7],
    base: 0,
    width: 6.8,
    span: 77,
    bridge: 10,
    jump: 6,
    sky: 3,
  },
  {
    name: "Snehová víchrica|Blizzard Pass",
    story:
      "Víchrica zosilnieva! Sleduj červené stĺpiky a drž sa stredu poškodeného mosta.|The storm is getting stronger! Follow the red poles and stay near the middle of the broken bridge.",
    path: [
      0, 0, 37, -12, -58, 7, 57, 19, -47, -30, 37, -17, -49, 12, 63, 12, -27,
      -27,
    ],
    hills: [
      0, 5, 21, 34, 28, 42, 56, 48, 34, 16, 11, 24, 42, 56, 41, 26, 35, 35,
    ],
    base: 1,
    width: 6.9,
    span: 85,
    bridge: 9,
    jump: 13,
    sky: 4,
  },
  {
    name: "Záchrana Santu|Santa’s Rescue",
    story:
      "Už počujem tvoj motor! Prejdi posledným priesmykom až k saniam. Zachráňme Vianoce!|I hear your engine! Cross the last pass and reach my sleigh. Let’s save Christmas!",
    path: [
      0, 0, -42, 17, 68, 12, -57, 0, 56, 17, -43, -12, 56, -7, -61, -6, 57, 32,
      0, 0,
    ],
    hills: [
      0, 6, 17, 4, -8, 5, 23, 40, 52, 36, 21, 9, 17, 35, 47, 33, 25, 14, 8, 8,
    ],
    base: 1,
    width: 7.2,
    span: 85,
    bridge: 14,
    jump: 8,
    sky: 3,
  },
];
export const card =
  "Veselé Vianoce, Jurko! 🎄\n\nTáto hra bola vytvorená špeciálne pre teba.\nPrajem ti veľa zábavy, dobrodružstiev a nekonečne veľa najazdených kilometrov na traktore!\nNech sa ti na novom počítači splnia všetky tvoje herné sny.\n\nTvoj strýko ❤️|Merry Christmas, Jurko! 🎄\n\nThis game was made especially for you.\nWishing you lots of fun, adventures and endless miles behind the wheel of your tractor!\nMay all your gaming dreams come true on your new computer.\n\nYour uncle ❤️";
