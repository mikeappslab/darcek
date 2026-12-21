import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const output = process.env.SHOTS || "/tmp/jurko-swarms";
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 800, height: 450 } });
  p.setDefaultTimeout(75000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 200));
  });
  await p.addInitScript(() => {
    window.voices = 0;
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.voices++;
      this.addEventListener("ended", () => window.voices--);
      return play.apply(this, args);
    };
    let seed = 79;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    localStorage["jurko-rally"] = JSON.stringify({
      en: true,
      version: 7,
      quality: "low",
      level: 9,
      seen: true,
      vehicle: 0,
      gear: [3],
      kit: [3],
      sound: true,
    });
  });
  await p.route("**/game.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replaceAll("requestAnimationFrame(frame);", "")
      .replace(
        /(run = new Run\([^;]+;)/,
        `$1
 window.race=run;
 window.resources=()=>({voices:window.voices,...renderer.info.memory,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
 window.night=()=>start(0,settings);
 window.state=()=>[run.time,run.zombieCoins,run.combo?.hits,run.combo?.coins,run.score,offer,replay,poses.length];
 window.restart=()=>start(9,settings);
 window.driveSwarm=(n)=>{
   for(let j=0;j<n;j++){
     const input=(-2-run.x)*.42-2*run.yaw+run.track.bend(run.d+3)*11;
     const step=run.step;
     run.step=(control,dt)=>step.call(run,{...control,turn:Math.min(1,Math.max(-1,input))},dt);
     advance(1/60);
     run.step=step;
   }
   draw(n/60);
   hud();
   return window.state()
 };
 window.place=(d,x,v)=>{
   run.x=x;run.d=d;run.y=run.track.ground(x,d);run.time=1;run.vd=v;run.vx=run.yaw=0;instant=true;acc=0;time=100;
   draw(0);hud()
 };
 window.sampleTick=(duration)=>{
   const start=performance.now()
   frame(time+duration);
   return [car.a.position.x,car.a.position.z,performance.now()-start,renderer.info.render.calls,run.snowmen,run.zombieCoins]
 }
 `,
      );
    await route.fulfill({ response, body });
  });
  await p.goto(process.env.URL || "http://127.0.0.1:5173/");
  const click = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  await click("play");
  await click("start");
  await p.locator("#km").waitFor();
  const shot = (name) =>
    p.screenshot({ path: output + "/" + name + ".jpg", quality: 91 });
  await p.evaluate(() => window.place(70, 0, 14));
  await p.keyboard.down("w");
  await shot("approach");
  const samples = await p.evaluate(async () => {
    const results = [];
    let last;
    for (let i = 0; i < 42; i++) {
      const now = await new Promise((r) => requestAnimationFrame(r));
      const frame = window.sampleTick(1000 / 120);
      if (i > 1) results.push([...frame, now - last]);
      last = now;
    }
    return results;
  });
  const stat = (ix, q) =>
    samples.map((row) => row[ix]).sort((a, b) => a - b)[
      Math.floor(samples.length * q)
    ];
  const repeats = samples.filter(
    ([x, z], i) => i && samples[i - 1][0] === x && samples[i - 1][1] === z,
  ).length;
  console.log({
    repeats,
    medianMs: stat(6, 0.5),
    p95Ms: stat(6, 0.95),
    medianCalls: stat(3, 0.5),
    cpuMs: stat(2, 0.5),
  });
  writeFileSync(output + "/samples.json", JSON.stringify(samples));
  const impacts = await p.evaluate(async () => {
    let rows = [],
      last;
    for (let i = 0; i < 32; i++) {
      const now = await new Promise((r) => requestAnimationFrame(r));
      const frame = window.sampleTick(1000 / 15);
      if (i) rows.push([...frame, now - last]);
      last = now;
    }
    return rows;
  });
  await shot("impact");
  console.log("swarm resources", await p.evaluate(() => window.resources()));
  console.log(
    "contacts",
    impacts.at(-1),
    "frame times",
    impacts.map((r) => Math.round(r[6])),
  );
  writeFileSync(output + "/impacts.json", JSON.stringify(impacts));
  if (!process.env.BASELINE) {
    assert.equal(repeats, 0);
    assert.ok(impacts.at(-1)[4] >= 3);
    await p.evaluate(() => {
      window.restart();
      window.place(70, -2, 14);
    });
    await p.keyboard.up("w");
    await p.keyboard.down("w");
    await shot("ranks");
    for (const n of [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10]) {
      const result = await p.evaluate((n) => window.driveSwarm(n), n);
      console.log("swarm", result.join(" "));
      await shot("hit-" + result[2] + "-" + Math.round(result[0] * 60));
    }
    const end = await p.evaluate(() => window.driveSwarm(90));
    assert.equal(end[2], 12);
    assert.equal(end[3], 50);
    assert.equal(end[1], 110);
    assert.ok(end[5] > 0);
    await p.keyboard.up("w");
    await p.keyboard.press("v");
    for (let i = 0; i < 5; i++) {
      const snap = await p.evaluate(() => {
        for (let j = 0; j < 4; j++) window.sampleTick(90);
        return window.state();
      });
      assert.deepEqual(snap.slice(0, 5), end.slice(0, 5));
      assert.ok(snap[6] >= 0);
      await shot("replay" + i);
    }
    const finished = await p.evaluate(() => {
      for (let i = 0; i < 100 && window.state()[6] >= 0; i++)
        window.sampleTick(i < 50 ? 94 : 8);
      return window.state();
    });
    assert.equal(finished[6], -1);
    assert.deepEqual(finished.slice(0, 5), end.slice(0, 5));
    console.log("Swarm combo, replay completion and clock passed");
    console.log(
      "night samples",
      await p.evaluate(async () => {
        window.night();
        window.place(44, 0, 13);
        const samples = [];
        for (let i = 0; i < 9; i++) {
          await new Promise((r) => requestAnimationFrame(r));
          const frame = window.sampleTick(1000 / 60);
          if (i > 2) samples.push(+frame[2].toFixed(2));
        }
        return { submissionMs: samples, ...window.resources() };
      }),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
