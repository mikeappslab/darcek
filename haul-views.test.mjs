import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "/tmp/j-haul-shots";
mkdirSync(out, { recursive: true });
const server = await createServer({
  root: process.env.ROOT || process.cwd(),
  cacheDir: out + "/cache",
  server: {
    hmr: false,
    watch: null,
    host: "127.0.0.1",
    port: 5196,
    fs: { allow: [process.cwd(), process.env.ROOT || process.cwd(), out] },
  },
});
await server.listen();
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 576 } });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (e) => {
    if (e.type() === "error") {
      errors.push(e.text().slice(0, 500));
      console.error(e.text().slice(0, 500));
    }
  });
  await p.addInitScript(() => {
    let seed = 79;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    localStorage["jurko-rally"] = JSON.stringify({
      en: true,
      version: 7,
      quality: "low",
      vehicle: 0,
      seen: true,
      level: 16,
      sound: false,
      money: 1300,
      gear: [3],
      equipment: [3],
    });
  });
  await p.route("**/game.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replaceAll("requestAnimationFrame(frame);", "")
      .replace(
        /(run = new Run\([^;]+;)/,
        `$1
 window.r=run;
 window.stepGame=(n=0,park=false)=>{
 if(park){
   run.d=run.job.stop;run.y=run.track.ground(0,run.d);run.pitch=Math.atan(run.track.grade(run.d));run.vd=run.vx=0;run.air=false;run.tow.update(run,1/60,true);instant=true;
 }
 for(let i=0;i<n&&!paused;i++)advance(1/60);
 if(paused)return;
 draw(.016);hud();
 return renderer.domElement.toDataURL("image/jpeg",.9)
 };`,
      );
    await route.fulfill({ response, body });
  });
  await p.goto(server.resolvedUrls.local[0]);
  const click = async (...ids) => {
    for (const id of ids)
      await p
        .locator('[data-id="' + id + '"]')
        .first()
        .click();
  };
  const shot = async (key) => {
    await p.waitForTimeout(330);
    await p.screenshot({ path: out + "/" + key + ".jpg", quality: 91 });
    console.log(key);
  };
  const step = async (key, n = 0, park = false) => {
    const data = await p.evaluate(
      ([n, park]) => window.stepGame(n, park),
      [n, park],
    );
    if (key) {
      writeFileSync(
        out + "/" + key + ".jpg",
        Buffer.from(data.split(",")[1], "base64"),
      );
      console.log(key);
    }
  };
  const save = () => p.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
  await click("garage", "tab5");
  for (let i = 0; i < 4; i++) {
    await click("wagon" + i);
    await shot("garage" + i);
  }
  await click("wagon1", "paint4", "rim", "festive", "testDrive");
  await p.waitForSelector("#km");
  await step("practice");
  assert.equal(
    await p.evaluate(() => r.tow.config.index === 1 && r.workingBlade),
    true,
  );
  await p.keyboard.press("p");
  await step("raising", 12);
  await step("raised", 20);
  assert.equal(await p.evaluate(() => r.bladeLift), 1);
  await click("camera");
  await step("inside");
  await click("blade");
  if (process.env.CLIPS) {
    for (let f = 0; f <= 10; f++) await step("lift-" + f, f ? 3 : 0);
  }
  await click("camera");
  await step("lowered", 32);
  assert.equal(await p.evaluate(() => r.workingBlade), true);
  await click("endTest", "hitch", "confirmBuy");
  const first = await save();
  assert.equal(first.money, 1000);
  assert.equal(first.haul.selected, 1);
  await click("play");
  await p.waitForFunction(() => !document.getElementById("toast").textContent);
  for (const [i, stage] of [0, 1, 5, 13].entries()) {
    await click("chapter" + Math.floor(stage / 4), "track" + stage);
    if (i === 0) await shot("route");
    await click("job");
    if (!i) await shot("dispatch");
    await click("dispatch");
    await p.waitForSelector("#km");
    assert.equal(await p.evaluate(() => r.job.index), i);
    await step("bay" + i, 1, true);
    if (!i) await shot("load");
    await p.keyboard.press("e");
    await step("load" + i, 109);
    await click("transfer");
    await step("tow" + i, 3);
    assert.equal(await p.evaluate(() => r.job.loaded), true);
    await step("", 0, true);
    await click("transfer");
    if (i === 3 && process.env.CLIPS) {
      for (let f = 0; f <= 16; f++) await step("tip-" + f, f ? 13 : 1);
    } else await step("unload" + i, 104);
    await p.keyboard.press("e");
    await step("", 125);
    await p.waitForSelector(".delivered");
    await shot("result" + i);
    await click("play");
  }
  const final = await save();
  assert.equal(final.money, 1440);
  assert.deepEqual(final.haul.styles, first.haul.styles);
  assert.equal(final.haul.selected, 1);
  await click("chapter0", "track0", "trial", "start");
  await p.waitForSelector("#km");
  assert.equal(await p.evaluate(() => !!r.tow), false);
  await click("pause", "play", "trial", "start");
  await p.waitForSelector("#km");
  assert.equal(await p.evaluate(() => r.tow.config.style.paint), 4);
  assert.deepEqual(errors, []);
  console.log(
    "Passed garage, lift, loan, delivery, payout, parking and restoration",
  );
} finally {
  await browser.close();
  await server.close();
}
