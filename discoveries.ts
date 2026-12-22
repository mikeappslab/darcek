import { roads } from "./trails.ts";
import { shuffle, type Task, type Book, recordLearning } from "./learning.ts";

// Road points are sampled along the existing driveable routes, away from job stops.
const locations = [
  [0, 0.52, "⛽", "Čerpacia stanica|Petrol station", "change"],
  [8, 0.81, "🌉", "Oprava mosta|Bridge repair", "bridge"],
  [13, 0.9, "🚦", "Rázcestie|Road junction", "direction"],
  [11, 0.9, "🔧", "Traktorová dielňa|Tractor workshop", "mechanic"],
  [10, 0.13, "📦", "Sklad zásielok|Delivery warehouse", "capacity"],
  [12, 0.08, "🛒", "Dedinský obchod|Village shop", "budget"],
  [5, 0.87, "🧭", "Horský navigátor|Mountain navigator", "compass"],
  [1, 0.76, "🐄", "Hladné kravy|Hungry cows", "feed"],
  [2, 0.45, "🐔", "Sliepky na výlete|Travelling chickens", "eggs"],
  [3, 0.55, "🐟", "Rybárska hádanka|Fishing puzzle", "fish"],
  [4, 0.5, "🐾", "Stopy v snehu|Tracks in the snow", "tracks"],
  [5, 0.7, "🪵", "Drevorubačova zásoba|Logger's stock", "logs"],
  [6, 0.25, "🚂", "Meškajúci vlak|Late train", "time"],
  [6, 0.73, "🦌", "Sobí sprievodca|Reindeer guide", "direction"],
  [7, 0.5, "🍎", "Ovocná zásielka|Fruit shipment", "fruit"],
  [8, 0.3, "📏", "Meranie dreva|Timber measurement", "measure"],
  [9, 0.68, "🎁", "Roztratené darčeky|Scattered gifts", "gifts"],
  [10, 0.5, "🛞", "Bláznivé kolesá|Funny wheels", "mechanic"],
  [11, 0.25, "🌽", "Farmársky rozpočet|Farm budget", "budget"],
  [12, 0.46, "❄️", "Snehová postupnosť|Snow pattern", "pattern"],
  [12, 0.84, "🚜", "Snehový pluh|Snowplough", "plough"],
  [14, 0.55, "🗺️", "Lesný kompas|Forest compass", "compass"],
  [15, 0.5, "🧊", "Ľadové jazero|Frozen lake", "lake"],
  [17, 0.55, "🦉", "Tajomstvo sovy|Owl's secret", "tracks"],
] as const;
export const discoveries = locations.map(
  ([road, fraction, icon, name, kind], id) => ({
    id,
    icon,
    name,
    kind,
    ...roads[road].points[
      Math.round((roads[road].points.length - 1) * fraction)
    ],
  }),
);
export const discoveryCoins = 25;
const random = (n: number) => 1 + Math.floor(Math.random() * n);
const choose = <T>(a: readonly T[]) => a[random(a.length) - 1];
function choice(
  topic: Task["topic"],
  title: string,
  answer: string,
  others: string[],
  hint: string,
): Task {
  return {
    topic,
    title,
    kind: "choice",
    answers: [answer],
    options: shuffle([...new Set([answer, ...others])]),
    hint,
  };
}
function number(title: string, answer: number, hint: string): Task {
  return choice(
    "math",
    title,
    String(answer),
    [
      answer + 1,
      answer + 3,
      Math.max(0, answer - (answer > 1 ? 2 : 1)),
      answer + 7,
    ]
      .map(String)
      .slice(0, 3),
    hint,
  );
}
export function discoveryTask(
  id: number,
  level: number,
  variant?: number,
): Task {
  const select = <T>(a: readonly T[]) =>
    variant === undefined ? choose(a) : a[variant % a.length];
  const kind = discoveries[id].kind;
  const a = random([12, 45, 95][level]) + 3,
    b = random([9, 30, 70][level]);
  const n = random([4, 7, 9][level]) + 1,
    m = random([4, 7, 9][level]) + 1;
  switch (kind) {
    case "eggs":
      return number(
        `${m} sliepok zorganizovalo raňajky a každá priniesla ${n} vajec. Koľko vajec majú?|${m} chickens arranged breakfast and each brought ${n} eggs. How many eggs do they have?`,
        m * n,
        "Vynásob počet sliepok počtom vajec.|Multiply the chickens by the eggs each brought.",
      );
    case "fish":
      return number(
        `Rybár chytil ${a + b} rýb. ${b} z nich pustil späť, lebo mali smiešne klobúky. Koľko mu zostalo?|A fisherman caught ${a + b} fish. He released ${b} because they wore funny hats. How many remain?`,
        a,
        "Od celkového počtu odčítaj vypustené ryby.|Subtract the fish that were released.",
      );
    case "logs":
      return number(
        `${m} vozov má po ${n} polien. Koľko polien dorazí na pílu?|${m} wagons each contain ${n} logs. How many logs arrive at the sawmill?`,
        m * n,
        "Každý voz má rovnaký počet polien.|Each wagon carries the same number of logs.",
      );
    case "fruit":
      return number(
        `Máme ${n * m} jabĺk a ${m} debničiek. Koľko jabĺk vložíš do každej rovnako?|We have ${n * m} apples and ${m} crates. How many apples go into each equally?`,
        n,
        "Rozdeľ jablká medzi debničky.|Divide apples among the crates.",
      );
    case "measure":
      return number(
        `Doska dlhá ${a + b} cm sa odlomila. Jeden kus má ${a} cm. Koľko meria druhý?|A plank ${a + b} cm long broke. One piece is ${a} cm. How long is the other?`,
        b,
        "Dĺžky oboch kusov spolu tvoria dĺžku celej dosky.|The two lengths add up to the whole plank.",
      );
    case "gifts":
      return number(
        `Škriatok stratil ${b} darčekov z nákladu ${a + b}. Koľko darčekov mu zostalo?|An elf lost ${b} presents from a load of ${a + b}. How many presents are left?`,
        a,
        "Od pôvodného nákladu odčítaj stratené darčeky.|Subtract lost gifts from the original load.",
      );
    case "plough":
      return number(
        `Pluh odhrnul ${a} m cesty ráno a ${b} m popoludní. Koľko metrov odhrnul celkom?|The plough cleared ${a} m this morning and ${b} m this afternoon. How many metres in total?`,
        a + b,
        "Spočítaj dĺžky odhrnutej cesty.|Add the lengths of road cleared.",
      );
    case "lake": {
      const shapes = [
        ["◯", "Ktorý znak nemá rohy?|Which shape has no corners?"],
        ["△", "Ktorý znak má tri strany?|Which shape has three sides?"],
        [
          "▭",
          "Ktorý znak má štyri rohy a dve dlhšie strany?|Which shape has four corners and two longer sides?",
        ],
        [
          "◇",
          "Ktorý znak pripomína diamant?|Which shape looks like a diamond?",
        ],
      ];
      const p = select(shapes);
      return choice(
        "logic",
        p[1],
        p[0],
        shapes.filter((v) => v !== p).map((v) => v[0]),
        "Spočítaj rohy a strany značky na ľade.|Count the corners and sides of the ice marker.",
      );
    }
    case "change":
      return number(
        `Platíš ${a + b} € za palivo a umytie okien pre soba. Stojí to ${a} €. Koľko dostaneš späť?|You pay €${a + b} for fuel and a reindeer window wash. It costs €${a}. How much change?`,
        b,
        `Od zaplatenej sumy odčítaj cenu.|Subtract the price from the amount paid.`,
      );
    case "bridge":
      return number(
        `Treba ${a + b} dosiek. Kozliatko prinieslo ${a}. Koľko ešte chýba?|We need ${a + b} planks. A goat brought ${a}. How many are missing?`,
        b,
        "Od celkového počtu odčítaj dodané dosky.|Subtract the delivered planks from the total.",
      );
    case "capacity":
      if (level && Math.random() < 0.5)
        return number(
          `Do skladu prišlo ${n * m + 1} balíkov. Do prívesu sa zmestí ${n}. Koľko plných prívesov naložíš?|The warehouse has ${n * m + 1} parcels. Each trailer holds ${n}. How many full trailers can you load?`,
          m,
          "Rozdeľ balíky do rovnakých skupín. Zvyšok nechaj na ďalší príves.|Divide into equal groups. Leave any remainder for another trailer.",
        );
      return number(
        `Do každého prívesu sa zmestí ${n} balíkov. Koľko odvezie ${m} prívesov?|Each trailer holds ${n} parcels. How many can ${m} trailers carry?`,
        n * m,
        "Vynásob počet prívesov počtom balíkov v jednom.|Multiply trailers by parcels in each.",
      );
    case "feed":
      return number(
        `${n * m} maškŕt treba rozdeliť rovnako medzi ${m} hladných zvierat. Koľko dostane každé?|Share ${n * m} treats equally among ${m} hungry animals. How many does each get?`,
        n,
        "Rozdeľ maškrty na rovnaké skupiny.|Divide the treats into equal groups.",
      );
    case "budget": {
      if (Math.random() < 0.5) {
        const funds = a + b;
        return choice(
          "math",
          `Máš ${funds} €. Ktorý nákup si môžeš dovoliť? Kúp mrkvu a klobúk.|You have €${funds}. Which basket can you afford? Buy carrots and a hat.`,
          `${a} € + ${b} €`,
          [
            `${a + 2} € + ${b} €`,
            `${a} € + ${b + 3} €`,
            `${a + 1} € + ${b + 5} €`,
          ],
          "Spočítaj ceny v každom košíku. Nesmú prekročiť rozpočet.|Add the prices in each basket. They must fit the budget.",
        );
      }
      const rest = random(10 + level * 10);
      return number(
        `Máš ${a + b + rest} €. Mrkva stojí ${a} € a klobúk pre snehuliaka ${b} €. Koľko ti zostane?|You have €${a + b + rest}. Carrots cost €${a} and a snowman's hat €${b}. How much remains?`,
        rest,
        "Najprv spočítaj ceny, potom ich odčítaj od rozpočtu.|Add both prices, then subtract from the budget.",
      );
    }
    case "time": {
      const start = random(7 + level * 2) + 7,
        wait = random(4 + level * 2) * 15;
      const elapsed = start * 60 + wait;
      const fmt = (v: number) =>
        `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
      return choice(
        "math",
        `Vlak odchádza o ${fmt(start * 60)}, ale mešká ${wait} minút. Kedy odíde?|Train leaves at ${fmt(start * 60)} but is ${wait} minutes late. When will it leave?`,
        fmt(elapsed),
        [fmt(elapsed + 15), fmt(elapsed - 15), fmt(elapsed + 60)],
        "Pripočítaj minúty k času odchodu.|Add the delay to the departure time.",
      );
    }
    case "pattern": {
      const step = random(4 + level * 3),
        start = random(20),
        sign = choose([1, -1]),
        base = sign < 0 ? start + step * 4 : start;
      return number(
        `Doplň: ${base}, ${base + step * sign}, ${base + step * 2 * sign}, ?|Complete: ${base}, ${base + step * sign}, ${base + step * 2 * sign}, ?`,
        base + step * 3 * sign,
        "Zisti, o koľko sa čísla menia.|Find how much each number changes.",
      );
    }
    case "direction": {
      const phrases = level
        ? [
            ["turn left after the barn", "Za stodolou odboč vľavo"],
            ["turn right at the bridge", "Pri moste odboč vpravo"],
            ["go straight past the shop", "Choď rovno popri obchode"],
            ["stop before the forest", "Zastav pred lesom"],
          ]
        : [
            ["turn left", "Odboč vľavo"],
            ["turn right", "Odboč vpravo"],
            ["go straight", "Choď rovno"],
            ["stop", "Zastav"],
          ];
      const p = select(phrases);
      return choice(
        "english",
        `Čo znamená „${p[0]}“?|What does '${p[0]}' mean in Slovak?`,
        p[1],
        phrases.filter((v) => v !== p).map((v) => v[1]),
        "Predstav si, kam ukazuje vodič na ceste.|Imagine where the driver is pointing.",
      );
    }
    case "mechanic": {
      const parts = [
        [
          "🛞 Koleso|🛞 Wheel",
          "Ktorá súčiastka sa dotýka cesty?|Which part touches the road?",
        ],
        [
          "🔋 Batéria|🔋 Battery",
          "Čo dodáva elektrinu pri štarte?|What supplies electricity to start?",
        ],
        [
          "⚙️ Prevodovka|⚙️ Gearbox",
          "Čo mení prevod medzi motorom a kolesami?|What changes the gear ratio between engine and wheels?",
        ],
        [
          "💡 Svetlo|💡 Lamp",
          "Čo pomáha vidieť v tme?|What helps you see in the dark?",
        ],
      ];
      const p = select(parts);
      return choice(
        "logic",
        p[1],
        p[0],
        parts.filter((v) => v !== p).map((v) => v[0]),
        "Premýšľaj, čo táto súčiastka robí.|Think about what the component does.",
      );
    }
    case "compass": {
      const dirs = [
        "S|N",
        "SV|NE",
        "V|E",
        "JV|SE",
        "J|S",
        "JZ|SW",
        "Z|W",
        "SZ|NW",
      ];
      const k = select(level ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 4, 6]);
      const arrows = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
      return choice(
        "logic",
        `Sever je hore. Kam smeruje šípka ${arrows[k]}?|North is up. Which direction is ${arrows[k]}?`,
        dirs[k],
        shuffle(dirs.filter((v) => v !== dirs[k])).slice(0, 3),
        "Použi kompas: sever hore, východ vpravo.|Use the compass: north up, east right.",
      );
    }
    case "tracks": {
      const animals = [
        ["🦌", "Kopytá v lese|Hoofprints in the forest"],
        ["🐇", "Skoky a dlhé zadné labky|Hops and long hind paws"],
        ["🐦", "Tri prsty a pierko|Three toes and a feather"],
        ["🐕", "Labky s pazúrmi a obojok|Paws with claws and a collar"],
      ];
      const p = select(animals);
      return choice(
        "logic",
        `Kto prešiel tadiaľto? ${p[1].split("|")[0]}|Who passed here? ${p[1].split("|")[1]}`,
        p[0],
        animals.filter((v) => v !== p).map((v) => v[0]),
        "Pozri sa, či má zviera kopytá, labky alebo krídla.|Look for hooves, paws or wings.",
      );
    }
  }
}
export type DiscoveryRun = { task: Task; mistakes: number; solved: boolean };
export function discoveryState(book: Book) {
  return (book.discoveries ??= { completed: [], sessions: {}, recent: {} });
}
export function startDiscovery(book: Book, id: number): DiscoveryRun {
  const state = discoveryState(book);
  if (state.sessions[id] && !state.sessions[id].solved)
    return state.sessions[id];
  const probe = discoveryTask(id, 0),
    level = book.stats[probe.topic].level;
  let task = probe,
    key = "";
  for (let i = 0; i < 32; i++) {
    task = discoveryTask(id, level);
    key = task.title + task.answers.join();
    if (!state.recent[id]?.includes(key)) break;
  }
  if (state.recent[id]?.includes(key)) {
    for (let variant = 0; variant < 8; variant++) {
      const alternative = discoveryTask(id, level, variant);
      const alternativeKey = alternative.title + alternative.answers.join();
      if (!state.recent[id].includes(alternativeKey)) {
        task = alternative;
        key = alternativeKey;
        break;
      }
    }
  }
  state.recent[id] = [...(state.recent[id] ?? []).slice(-2), key];
  return (state.sessions[id] = { task, mistakes: 0, solved: false });
}
export function finishDiscovery(book: Book, id: number): number {
  const state = discoveryState(book),
    run = state.sessions[id];
  if (!run || run.solved) return 0;
  run.solved = true;
  if (!state.completed.includes(id)) state.completed.push(id);
  recordLearning(book, run.task, !run.mistakes);
  return discoveryCoins;
}
