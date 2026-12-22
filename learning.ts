export const missions = [
  [
    "🎁",
    "Popletený škriatok|The Confused Elf",
    "Pomôž mi naložiť darčeky na traktor.|Help me load the tractor with presents.",
    "Zlatá stuha vedie na farmu!|A golden ribbon leads to the farm!",
  ],
  [
    "🦌",
    "Stratený sob|The Lost Reindeer",
    "Kadiaľ išlo moje stádo? Preskúmaj stopy.|Which way did my herd go? Check the tracks.",
    "Stádo už čaká pod Orlím štítom.|The herd is waiting below Eagle’s Peak.",
  ],
  [
    "🌉",
    "Snehuliakov most|The Snowman’s Bridge",
    "Cez rieku sa dostaneme, keď opravíme most.|Repair the bridge so we can cross the river.",
    "Most drží! Za riekou vidno drevorubačskú cestu.|It holds! A logging trail lies across the river.",
  ],
  [
    "🚂",
    "Výpravca|The Railway Dispatcher",
    "Pomôž mi vypraviť posledný vlak.|Help me dispatch the last train.",
    "Rušňovodič videl zlatý záblesk nad diaľnicou.|The driver saw a golden flash above the highway.",
  ],
  [
    "🪙",
    "Vianočný obchod|Christmas Shop",
    "Pokazila sa mi kalkulačka. Pomôžeš mi s nákupom?|My calculator broke. Can you help with the shopping?",
    "Na účtenke je mapa údolia snehuliakov!|The receipt has a map of Snowman Valley!",
  ],
  [
    "🧸",
    "Pokazená továreň|The Broken Toy Factory",
    "Elektrina nejde. Spustíme pás ručne!|The power is out. Let’s crank the belt by hand!",
    "Z balíka vypadol úlomok hviezdy. Počuješ hrom?|A star shard fell out of the parcel. Hear the thunder?",
  ],
  [
    "🏰",
    "Ľadová pevnosť|The Frozen Fortress",
    "Odomkni bránu do priesmyku.|Unlock the gate to the pass.",
    "Brána sa otvára. Za ňou zúri víchrica!|The gate opens into a blizzard!",
  ],
  [
    "🔭",
    "Tajomstvo vianočnej hviezdy|The Secret of the Christmas Star",
    "Poskladaj hviezdu a odhaľ tajnú cestu.|Rebuild the star to reveal the hidden path.",
    "Hviezda ukazuje cestu za posledný hrebeň!|The star points beyond the last ridge!",
  ],
];
export function creditLegacyProgress(book: Book) {
  let cash = 0;
  for (const [id, r] of Object.entries(book.sessions)) {
    const index = Number(id);
    if (book.done.includes(index)) continue;
    cash += r.step * answerCoins;
    if (r.solved)
      cash +=
        answerCoins + (r.step + 1 === lessons[index].length ? finishCoins : 0);
  }
  return cash;
}
export const answerCoins = 20,
  finishCoins = 40;
export function remaining(book: Book, m: number) {
  if (book.done.includes(m)) return 0;
  const r = book.sessions[m];
  const left = lessons[m].length - (r?.step ?? 0) - Number(!!r?.solved);
  return left ? left * answerCoins + finishCoins : 0;
}
export function solveTask(book: Book, m: number) {
  const r = book.sessions[m];
  if (!r || r.solved) return 0;
  r.solved = true;
  if (book.done.includes(m)) return 0;
  return answerCoins + (r.step + 1 === lessons[m].length ? finishCoins : 0);
}
export const words =
  `red:červená:🔴 blue:modrá:🔵 green:zelená:🟢 yellow:žltá:🟡 orange:oranžová:🟠 purple:fialová:🟣 brown:hnedá:🟤 black:čierna:⚫ white:biela:⚪ pink:ružová:🩷
one:jeden:1️⃣ two:dva:2️⃣ three:tri:3️⃣ four:štyri:4️⃣ five:päť:5️⃣ six:šesť:6️⃣ seven:sedem:7️⃣ eight:osem:8️⃣ nine:deväť:9️⃣ ten:desať:🔟 eleven:jedenásť:11 twelve:dvanásť:12
reindeer:sob:🦌 horse:kôň:🐴 cow:krava:🐮 rabbit:králik:🐰 dog:pes:🐶 cat:mačka:🐱 pig:prasa:🐷 sheep:ovca:🐑 fox:líška:🦊 bear:medveď:🐻 mouse:myš:🐭 frog:žaba:🐸 fish:ryba:🐟 duck:kačica:🦆 chicken:sliepka:🐔 wolf:vlk:🐺 eagle:orol:🦅 owl:sova:🦉
apple:jablko:🍎 bread:chlieb:🍞 milk:mlieko:🥛 carrot:mrkva:🥕 pear:hruška:🍐 banana:banán:🍌 cheese:syr:🧀 egg:vajce:🥚 cake:torta:🎂 honey:med:🍯 potato:zemiak:🥔 tomato:paradajka:🍅 pizza:pizza:🍕 cookie:sušienka:🍪 strawberry:jahoda:🍓 corn:kukurica:🌽
mother:mama:👩 father:otec:👨 brother:brat:👦 sister:sestra:👧 grandmother:stará_mama:👵 grandfather:starý_otec:👴 baby:bábätko:👶 family:rodina:👪
tractor:traktor:🚜 train:vlak:🚂 truck:nákladné_auto:🚚 car:auto:🚗 bus:autobus:🚌 bicycle:bicykel:🚲 boat:čln:🚣 airplane:lietadlo:✈️ helicopter:vrtuľník:🚁 rocket:raketa:🚀 ambulance:sanitka:🚑 taxi:taxík:🚕
present:darček:🎁 star:hviezda:⭐ tree:strom:🌲 bell:zvonček:🔔 candle:sviečka:🕯️ angel:anjel:👼 elf:škriatok:🧝 candy:cukrík:🍬 toy:hračka:🧸 ribbon:stuha:🎀 drum:bubon:🥁 sock:ponožka:🧦
snow:sneh:🌨️ ice:ľad:🧊 cold:chlad:🥶 snowman:snehuliak:⛄ sled:sane:🛷 scarf:šál:🧣 gloves:rukavice:🧤 mountain:hora:🏔️ skis:lyže:🎿 snowflake:vločka:❄️
door:dvere:🚪 house:dom:🏠 window:okno:🪟 chair:stolička:🪑 bed:posteľ:🛏️ book:kniha:📖 key:kľúč:🔑 clock:hodiny:🕒 bag:taška:👜 box:škatuľa:📦 hammer:kladivo:🔨 pencil:ceruzka:✏️ ball:lopta:⚽ cup:šálka:☕ hat:klobúk:🎩 shoe:topánka:👞 umbrella:dáždnik:☂️ sun:slnko:☀️ moon:mesiac:🌙 cloud:oblak:☁️
find:nájdi:🔍 open:otvor:🔓 close:zatvor:🔒 count:spočítaj:🔢 stop:zastav:🛑 read:čítaj:📚 write:píš:✍️ run:bež:🏃 swim:plávaj:🏊 sleep:spi:😴`
    .split(/\s+/)
    .map((w) => w.replaceAll("_", " ").split(":"));
const groups = [10, 22, 40, 56, 64, 76, 88, 98, 118, 128];
export const sentences = words
  .slice(22, 76)
  .map(([en]) => "Find the " + en + ".");
export type Topic = "math" | "english" | "logic";
export type Task = {
  topic: Topic;
  kind: string;
  title: string;
  options: string[];
  answers: string[];
  slots?: string[];
  hint: string;
  word?: string;
  voice?: string;
};
type Stats = {
  level: number;
  streak: number;
  miss: number;
  solo: number;
  total: number;
  recent: string[];
};
const stats = (): Stats => ({
  level: 0,
  streak: 0,
  miss: 0,
  solo: 0,
  total: 0,
  recent: [],
});
export function notebook() {
  return {
    practice: [] as string[],
    done: [] as number[],
    seen: [] as string[],
    known: [] as string[],
    stats: { math: stats(), english: stats(), logic: stats() },
    discoveries: {
      completed: [] as number[],
      sessions: {} as Record<
        number,
        { task: Task; mistakes: number; solved: boolean }
      >,
      recent: {} as Record<number, string[]>,
    },
    orders: {} as Record<number, string[]>,
    previousOrders: {} as Record<number, string[]>,
    sessions: {} as Record<
      number,
      {
        id: string;
        step: number;
        task: Task;
        mistakes: number;
        help: boolean;
        solved?: boolean;
      }
    >,
  };
}
export type Book = ReturnType<typeof notebook>;
export const shuffle = <T>(a: T[]) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const int = (n: number) => 1 + Math.floor(Math.random() * n);
export const lessons = [
  ["load", "sum", "compare", "colour", "parcel"],
  ["animals", "memory", "food", "tracks", "prints"],
  ["measure", "series", "timber", "boards"],
  ["clock", "vehicles", "order", "rail"],
  ["pay", "multiply", "change", "list"],
  ["divide", "labels", "belt", "family"],
  ["pipe", "crystals", "sequence", "odd"],
  ["signal", "english", "constellation", "star", "code"],
];
export function generate(id: string, l: number, review?: number): Task {
  const a = int([35, 120, 450][l]),
    b = int([25, 100, 450][l]),
    x = int([3, 5, 9][l]) + 1,
    y = int([4, 7, 9][l]);
  const numeric = (
    title: string,
    result: number,
    hint: string,
    kind = "number",
  ): Task => ({
    title,
    kind,
    topic: "math",
    answers: [String(result)],
    options: [],
    hint,
  });
  const puzzle = (
    title: string,
    answers: string[],
    hint: string,
    kind = "sort",
    options = shuffle(answers),
    slots?: string[],
  ): Task => ({ title, answers, hint, options, kind, slots, topic: "logic" });
  const n = int(4 + l * 2) + 1;
  switch (id) {
    case "giftGroups":
      return numeric(
        `Škriatok naplnil ${x} vriec, každé má ${y} darčekov. Koľko darčekov vezie?|The elf filled ${x} sacks with ${y} gifts each. How many gifts is he carrying?`,
        x * y,
        `${x} × ${y}`,
      );
    case "reindeerFeed":
      return numeric(
        `${x * y} mrkiev pre ${x} sobov. Koľko dostane každý?|Share ${x * y} carrots among ${x} reindeer. How many does each get?`,
        y,
        `${x * y} ÷ ${x}`,
      );
    case "bridgeBundles":
      return numeric(
        `Snehuliak potrebuje ${x} balíkov po ${y} dosiek. Koľko dosiek potrebuje?|The snowman needs ${x} bundles of ${y} planks. How many planks does he need?`,
        x * y,
        `${x} × ${y}`,
      );
    case "trainDelay": {
      const minutes = 60 + 15 * int(8),
        delay = 15 * int(4);
      const clock = (v: number) =>
        `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
      return {
        ...puzzle(
          `Vlak má odísť o ${clock(minutes)}, ale mešká ${delay} minút. Kedy odíde?|The train should depart at ${clock(minutes)} but is ${delay} minutes late. When will it depart?`,
          [clock(minutes + delay)],
          "Pripočítaj meškanie k času odchodu.|Add the delay to the departure time.",
          "choice",
          shuffle([
            clock(minutes + delay),
            clock(minutes + delay + 15),
            clock(minutes + delay - 15),
          ]),
        ),
        topic: "math",
      };
    }
    case "shopBudget": {
      const budget = a + b + x;
      return numeric(
        `Máš ${budget} €. Snehuliak chce šál za ${a} € a klobúk za ${b} €. Koľko zostane?|You have €${budget}. The snowman wants a scarf for €${a} and a hat for €${b}. How much remains?`,
        x,
        `${budget} − (${a} + ${b})`,
      );
    }
    case "toyCrates":
      return numeric(
        `Robot vyrobil ${x * y + 1} hračiek. Do krabice vojde ${x}. Koľko plných krabíc naplníš?|The robot made ${x * y + 1} toys. Each box holds ${x}. How many full boxes can you fill?`,
        y,
        `(${x * y + 1} − 1) ÷ ${x}`,
      );
    case "fortressPattern": {
      const [u, v, w] = shuffle(["🧊", "🔑", "🐉"]);
      return puzzle(
        "Ktorý znak otvorí ľadovú bránu?|Which symbol opens the ice gate?",
        [v],
        `${u} ${v} ${v} ${u} ${v} ?`,
        "choice",
        shuffle([u, v, w]),
      );
    }
    case "starCode": {
      const step = int(4 + l * 4),
        start = int(12),
        list = [start, start + step, start + step * 2, start + step * 3];
      return numeric(
        "Hviezda stratila prostredné číslo. Doplň ho!|The star lost its middle number. Fill the gap!",
        list[1],
        `${list[0]} • ? • ${list[2]} • ${list[3]}`,
      );
    }
    case "parcel": {
      const count = pick(l ? [3, 4, 5, 6] : [2, 3, 4]),
        colour = pick(words.slice(0, 4));
      const sentence = words[count + 9][0] + " " + colour[0] + " presents";
      const row = (n: number, c: string) => (c + "🎁").repeat(n);
      const goal = row(count, colour[2]);
      return {
        ...puzzle(
          "Vyber správny náklad.|Pick the right load.",
          [goal],
          sentence,
          "choice",
          shuffle([
            goal,
            row(count - 1, colour[2]),
            row(count, pick(words.slice(4, 8))[2]),
          ]),
        ),
        voice: sentence,
        word: words[count + 9][0] + "," + colour[0],
        topic: "english",
      };
    }
    case "prints": {
      const animal = pick([
        [
          "Ktoré zviera tu zanechalo stopy kopýt?|Which animal left these hoofprints?",
          "🦌",
          "◖◗  ◖◗",
        ],
        [
          "Kto má dlhé zadné labky a skáče?|Who has long hind paws and hops?",
          "🐰",
          "🐾  🐾",
        ],
        ["Kto tu nechal pierko?|Who left a feather here?", "🐦", "🪶"],
      ]);
      return puzzle(
        animal[0],
        [animal[1]],
        animal[2],
        "choice",
        shuffle(["🦌", "🐰", "🐦"]),
      );
    }
    case "load":
      return numeric(
        "Nalož na príves toľko darčekov, koľko vidíš.|Load as many presents as you see.",
        n,
        "🎁".repeat(n),
        "load",
      );
    case "sum":
      return numeric(
        `Na traktore je ${a} darčekov. Škriatok našiel ďalších ${b} pod klobúkom. Koľko vezie spolu?|There are ${a} gifts on the tractor. The elf found ${b} more under his hat. How many altogether?`,
        a + b,
        a + " + " + b,
      );
    case "compare": {
      const c = a + int(6 + l * 10);
      return {
        ...puzzle(
          "Kde je viac balíkov?|Which load is larger?",
          [String(c)],
          "Porovnaj počty balíkov.|Compare the parcel counts.",
          "choice",
          shuffle([String(a), String(c)]),
        ),
        topic: "math",
      };
    }
    case "measure":
      return numeric(
        "Dĺžka mosta je " +
          (a + b) +
          " m. Hotovo je " +
          a +
          " m. Koľko metrov chýba?|The bridge is " +
          (a + b) +
          " m long. " +
          a +
          " m is ready. How many metres are missing?",
        b,
        a + b + " − " + a,
      );
    case "timber":
      return numeric(
        "Počet potrebných dosiek je " +
          (a + b) +
          ". Máme ich " +
          b +
          ". Koľko chýba?|We need " +
          (a + b) +
          " planks and have " +
          b +
          ". How many are missing?",
        a,
        a + b + " − " + b,
      );
    case "signal":
      return numeric(
        pick(["Počet stôp včera bol ", "Škriatok včera našiel toľko stôp: "]) +
          a +
          ", dnes je " +
          b +
          ". Koľko ich je spolu?|We found " +
          a +
          " tracks yesterday and " +
          b +
          " today. How many altogether?",
        a + b,
        a + " + " + b,
      );
    case "multiply":
      return numeric(
        "Cena za jeden balík je " +
          x +
          " €. Koľko zaplatíš za " +
          y +
          "? |One parcel costs €" +
          x +
          ". What do " +
          y +
          " cost?",
        x * y,
        x + " × " + y,
      );
    case "divide":
      return numeric(
        "Počet hračiek je " +
          x * y +
          ". Rozdeľ ich rovnako do škatúľ. Máš ich " +
          x +
          ". Koľko hračiek bude v každej?|Share " +
          x * y +
          " toys equally among " +
          x +
          " boxes. How many in each?",
        y,
        x * y + " ÷ " + x,
      );
    case "change": {
      const paid = l ? 50 : 20,
        price = int(paid - 1);
      return numeric(
        "Nákup stojí " +
          price +
          " €. Platím " +
          paid +
          " €. Koľko eur mi vrátiš?|It costs €" +
          price +
          ". I pay €" +
          paid +
          ". How many euros in change?",
        paid - price,
        paid + " − " + price,
      );
    }
    case "list":
      return numeric(
        `Mrkva stojí ${a} € a jablká ${b} €. Koľko stojí nákup pre hladného snehuliaka?|Carrots cost €${a} and apples €${b}. How much for the hungry snowman’s shopping?`,
        a + b,
        "🥕 " + a + " € + 🍎 " + b + " €",
      );
    case "pay": {
      const cents = l ? pick([20, 50, 70]) : 0;
      return numeric(
        "Zaplať presne " +
          n +
          " € " +
          (cents ? cents + " c" : "") +
          "|Pay exactly €" +
          n +
          " " +
          (cents ? cents + " c" : ""),
        100 * n + cents,
        "2 € + 1 € · 100 c = 1 €",
        "coins",
      );
    }
    case "clock": {
      const minutes =
        (int(12) % 12) * 60 +
        pick(l === 0 ? [0] : l === 1 ? [0, 30] : [0, 15, 30, 45]);
      return numeric(
        "Nastav čas odchodu.|Set the departure time.",
        minutes,
        (Math.floor(minutes / 60) || 12) +
          ":" +
          String(minutes % 60).padStart(2, "0"),
        "clock",
      );
    }
    case "series":
    case "sequence":
    case "code": {
      const step = int(2 + l * 3) * (l && Math.random() < 0.4 ? -1 : 1),
        start = int(7) + (step < 0 ? -step * 4 : 0);
      return numeric(
        id === "code"
          ? "Doplň posledné číslo kódu.|Complete the final code number."
          : "Doplň chýbajúce číslo.|Find the missing number.",
        start + step * 3,
        [start, start + step, start + 2 * step, "?"].join("  •  "),
      );
    }
    case "memory":
    case "constellation": {
      const faces = shuffle(
        id === "memory"
          ? ["🐮", "🐴", "🐰", "🐶", "🐱"]
          : ["🌟", "🪐", "🌙", "☄️", "🌎"],
      ).slice(0, 3 + l);
      return puzzle(
        "Nájdi rovnaké dvojice.|Find the matching pairs.",
        faces,
        "Zapamätaj si, čo je pod kartami.|Remember what is under the cards.",
        "memory",
        shuffle([...faces, ...faces]),
      );
    }
    case "boards":
    case "order": {
      const list = [a, a + int(4), a + 5 + int(6), a + 12 + int(8)].map(String);
      return puzzle(
        id === "boards"
          ? "Ulož dosky od najkratšej.|Lay the shortest plank first."
          : "Zoraď vozne od najmenšieho čísla.|Order the wagons from the lowest number.",
        list,
        "1 → 2 → 3",
      );
    }
    case "pipe":
    case "rail": {
      const paths = pick([
        ["┐", "└", "┐", "└"],
        ["┘", "┌", "┘", "┌"],
      ]);
      return puzzle(
        "Otoč diely a spoj vstup s výstupom.|Turn the pieces to connect the ends.",
        paths,
        "Začni vľavo a sleduj cestu.|Start at the left and follow the path.",
        "pipe",
        paths.map(() => pick(["┌", "┐", "┘", "└"])),
      );
    }
    case "tracks":
    case "belt": {
      const [u, v, w] = shuffle(
        id === "tracks" ? ["🐾", "🦌", "🌲"] : ["🧸", "🎁", "🚂"],
      );
      return puzzle(
        "Čo nasleduje?|What comes next?",
        [u],
        u + v + w + "  " + u + v + w + "  ?",
        "choice",
        shuffle([u, v, w]),
      );
    }
    case "crystals": {
      const opts = ["💎", "🔮", "🌟", "🔥"];
      return puzzle(
        "Zapamätaj si poradie kryštálov a zopakuj ho.|Remember and repeat the crystals.",
        Array.from({ length: 3 + l }, () => pick(opts)),
        "Pozri si poradie ešte raz.|Look at the order again.",
        "repeat",
        opts,
      );
    }
    case "odd": {
      const group = pick([
        [
          "dopravné prostriedky|vehicles",
          ["🚜", "🚗", "🚂"],
          ["🥕", "🐟", "🍎"],
        ],
        ["ovocie|fruit", ["🍎", "🍌", "🍐"], ["🚜", "🧤", "🎩"]],
        ["zvieratá|animals", ["🐮", "🐰", "🐶"], ["🎁", "🛞", "🔧"]],
      ] as const);
      const [sk, en] = group[0].split("|");
      const other = pick([...group[2]]);
      return puzzle(
        `Čo nepatrí medzi ${sk}?|Which does not belong among ${en}?`,
        [other],
        "Tri obrázky patria do rovnakej skupiny.|Three pictures belong to the same group.",
        "choice",
        shuffle([...group[1], other]),
      );
    }
    case "star": {
      const start = int(10 + l * 10),
        step = l + 1;
      const pieces = Array.from({ length: 5 }, (_, i) =>
        String(start + step * i),
      );
      return puzzle(
        "Poskladaj hviezdu podľa čísel.|Rebuild the star by number.",
        pieces,
        "Od najmenšieho po najväčšie.|From smallest to largest.",
        "star",
      );
    }
    default: {
      const group =
        (
          {
            colour: 0,
            animals: 2,
            food: 3,
            vehicles: 5,
            labels: 6,
            family: 4,
          } as Record<string, number>
        )[id] ?? int(10) - 1;
      const g = review ?? group;
      const set = shuffle(words.slice(groups[g - 1] ?? 0, groups[g])).slice(
        0,
        l === 2 ? 4 : 3,
      );
      const [en, sk, pic] = set[0];
      const translate =
        (id === "english" && (g < 2 || g > 5 || Math.random() < 0.5)) ||
        id === "labels" ||
        id === "vehicles";
      const reverse =
        id === "vehicles" ||
        (id === "english" && translate && Math.random() < 0.5);
      const sentence =
        id === "family"
          ? "Give the present to my " + en + "."
          : id === "food"
            ? "Put the " + en + " in the basket."
            : "Find the " + en + ".";
      const sort = id === "labels" || id === "animals" || id === "colour";
      if (sort) {
        const answer = set.map((w) => (id === "labels" ? w[1] : w[2]));
        return {
          ...puzzle(
            "Priraď obrázky alebo názvy k anglickým slovám.|Match the pictures or names to the English words.",
            answer,
            "Spoj dvojice.|Match the pairs.",
            "sort",
            shuffle(answer),
            set.map((w) => w[0]),
          ),
          topic: "english",
          word: set.map((w) => w[0]).join(","),
          voice: set.map((w) => w[0]).join(". "),
        };
      }
      const answer = translate ? (reverse ? 0 : 1) : 2;
      return {
        ...puzzle(
          translate
            ? reverse
              ? "Ako sa povie po anglicky|Say in English"
              : "Prelož do slovenčiny|Translate into Slovak"
            : "Splň pokyn.|Follow the instruction.",
          [set[0][answer]],
          translate ? (reverse ? sk : en) : sentence,
          "choice",
          shuffle(set.map((w) => w[answer])),
          [pic],
        ),
        topic: "english",
        word: en,
        voice: reverse ? undefined : translate ? en : sentence,
      };
    }
  }
}
export function taskFor(book: Book, m: number, step: number) {
  book.orders ??= {};
  book.previousOrders ??= {};
  if (step === 0 || !book.orders[m]) {
    const source = lessons[m];
    let order = shuffle(source);
    if (order.join() === book.previousOrders[m]?.join())
      order = [...order.slice(1), order[0]];
    // Existing saved sessions continue the original sequence until their next visit.
    book.orders[m] = step === 0 ? order : source.slice();
  }
  const scheduled = book.orders[m][step];
  const review = book.practice.find(
    (id) =>
      id !== scheduled &&
      generate(id, 0).topic === generate(scheduled, 0).topic,
  );
  const id =
    review &&
    step === 0 &&
    book.done.includes(m) &&
    !book.orders[m].includes(review)
      ? review
      : scheduled;
  const alternatives: Record<string, string> = {
    load: "giftGroups",
    food: "reindeerFeed",
    timber: "bridgeBundles",
    clock: "trainDelay",
    list: "shopBudget",
    divide: "toyCrates",
    pipe: "fortressPattern",
    code: "starCode",
  };
  // Use different mechanics within a familiar theme, with harder versions as mastery increases.
  const variant = alternatives[id];
  const useVariant =
    variant &&
    (Math.random() < 0.6 || (id === "load" && book.stats.math.level > 0));
  const taskId = useVariant ? variant : id;
  let task = generate(taskId, 0);
  const stat = book.stats[task.topic];
  const level = stat.level;
  for (let i = 0; i < 36; i++) {
    task = generate(taskId, level);
    const key = taskId + task.title + task.hint + task.answers.join();
    if (!stat.recent.includes(key) || i === 35) {
      stat.recent = [...stat.recent.slice(-9), key];
      break;
    }
  }
  if (task.word)
    book.seen = [...new Set([...book.seen, ...task.word.split(",")])];
  return { id, task, step, mistakes: 0, help: false };
}
export function recordLearning(book: Book, task: Task, solo: boolean) {
  const s = book.stats[task.topic];
  s.total++;
  if (solo) {
    s.solo++;
    s.miss = 0;
    if (++s.streak >= 3) {
      s.level = Math.min(2, s.level + 1);
      s.streak = 0;
    }
    if (task.word)
      book.known = [...new Set([...book.known, ...task.word.split(",")])];
  } else {
    s.streak = 0;
    if (++s.miss >= 2) {
      s.level = Math.max(0, s.level - 1);
      s.miss = 0;
    }
  }
}
export function advanceLesson(book: Book, m: number) {
  const run = book.sessions[m];
  if (!run || !run.solved) return;
  const solo = !run.mistakes && !run.help;
  recordLearning(book, run.task, solo);
  book.practice = book.practice.filter((id) => id !== run.id);
  if (!solo) book.practice.push(run.id);
  if (run.step + 1 < lessons[m].length) {
    book.sessions[m] = taskFor(book, m, run.step + 1);
    return;
  }
  book.previousOrders ??= {};
  book.previousOrders[m] = book.orders?.[m] ?? lessons[m].slice();
  if (book.orders) delete book.orders[m];
  delete book.sessions[m];
  if (!book.done.includes(m)) book.done.push(m);
}
