import { Run, Track } from "./rally.ts";
import { defaultTrim } from "./trailers.ts";
import { pilot } from "./rally.test.mjs";
import assert from "node:assert/strict";
let n = 0,
  air = 0;
for (const fast of [false, true])
  for (let m = 0; m < 3; m++)
    for (let v = 0; v < 6; v++) {
      for (let i = 0; i < 16; i++) {
        const tr = new Track(i),
          g = fast && tr.shortcut.ramps.some((r) => r.rocket) ? [1] : [];
        let baseline;
        for (let index = -1; index < 4; index++) {
          const r = new Run(
            tr,
            v,
            [],
            m,
            false,
            g,
            undefined,
            index < 0
              ? undefined
              : { index, style: defaultTrim(index), loaded: true },
          );
          let airborne = false;
          for (let tick = 0; tick < 15000 && !r.outcome; tick++) {
            r.step(pilot(r, fast));
            if (r.tow) {
              if (
                !Number.isFinite(
                  r.tow.current.spin +
                    r.tow.current.roll +
                    r.tow.current.pitch +
                    r.tow.current.yaw,
                ) ||
                Math.abs(r.tow.articulation) > 0.861
              )
                throw Error([fast, m, v, i, index, r.d].join("/"));
              if (r.tow.air && !airborne) air++;
              airborne = r.tow.air;
            }
          }
          assert.equal(r.outcome, "win");
          assert.equal(r.recoveries, 0);
          assert.equal(r.shortcut, fast);
          const result = [
            r.d,
            r.time,
            r.health,
            r.score,
            r.coins,
            r.zombieCoins,
            r.landing,
            r.x,
          ];
          if (index < 0) baseline = result;
          else {
            assert.deepEqual(result, baseline);
            n++;
          }
        }
      }
      console.log(fast ? "shortcut" : "main", m, v, n, "loaded runs");
    }
console.log(n, "matched,", air, "axle flights");
