import { drive } from "./rally.test.mjs";
let n = 0,
  fail = 0;
for (let fast of [false, true])
  for (let m of [0, 1, 2])
    for (let v = 0; v < 6; v++) {
      let time = 0;
      for (let i = 0; i < 16; i++) {
        const r = drive(i, v, m, fast);
        n++;
        time += r.time;
        if (r.outcome !== "win" || r.recoveries || fast !== r.shortcut) {
          fail++;
          console.log(
            "FAIL",
            fast,
            m,
            v,
            i,
            r.d.toFixed(),
            r.outcome,
            r.recoveries,
            r.hits,
          );
        }
      }
      console.log(fast ? "shortcut" : "main", m, v, (time / 60).toFixed(1));
    }
console.log(n, "runs", fail, "failures");
process.exitCode = Number(fail > 0);
