import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const out = process.env.SHOTS || "/tmp/jurko-camera";
mkdirSync(out, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 480 } });
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.addInitScript(() => {
    if (!localStorage["jurko-rally"])
      localStorage.setItem(
        "jurko-rally",
        JSON.stringify({
          en: true,
          version: 6,
          low: true,
          level: 9,
          seen: true,
          money: 444,
          vehicle: 1,
          garage: [0, 1],
          sound: false,
          reduced: false,
          kit: [1],
          gear: [0],
        }),
      );
  });
  await page.route("**/game.ts*", async (route) => {
    const response = await route.fetch();
    const js = (await response.text())
      .replace(
        /(run = new Run\([^;]+;)/,
        `$1
 window.race=run;
 window.statusNow=()=>({replay,offer,postRoll,air:run.air,trial:run.trial,reduced:settings.reduced,camera:settings.cockpit,coverage:powderFX.coverage,count:poses.length,time:run.time,coins:run.zombieCoins,score:run.score})
 window.renderTick=(n,dt=n/60)=>{for(let i=0;i<n;i++)advance(1/60);instant=true;draw(dt);hud();return window.statusNow()}
 window.renderPose=()=>frame(time+80)
 `,
      )
      .replace("requestAnimationFrame(frame);", "");
    await route.fulfill({ response, body: js });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const click = (id) =>
    page
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  const shot = async (n) => page.screenshot({ path: out + "/" + n + ".jpg" });
  await click("play");
  await click("mode1");
  const save = await page.evaluate(() =>
    JSON.parse(localStorage["jurko-rally"]),
  );
  assert.equal(save.version, 7);
  assert.equal(save.quality, "low");
  assert.equal(save.money, 444);
  await click("start");
  await page.locator("#km").waitFor();
  const tick = (n) => page.evaluate((n) => window.renderTick(n), n);
  for (const state of ["drive", "jump", "recovery"]) {
    await page.evaluate((state) => {
      window.race.recover = state === "recovery" ? 0.5 : 0;
      window.race.air = state === "jump";
    }, state);
    await page.keyboard.press("c");
    assert.equal((await tick(0)).camera, true);
    await shot(state);
    await click("camera");
    assert.equal((await tick(0)).camera, false);
  }
  const collide = async (speed) =>
    page.evaluate((speed) => {
      const r = window.race;
      r.air = false;
      r.recover = 0;
      const o = r.track.hazards.find((o) => o.kind === "sleepy" && !o.broken);
      r.time = 1;
      r.d = o.d - 1.6;
      r.x = o.x + 0.65 * Math.sin(r.time * r.profile.pace + o.d);
      r.y = r.track.height(r.d);
      r.vd = speed;
      window.renderTick(0, 0.01);
      return window.renderTick(2);
    }, speed);
  assert.ok((await collide(5)).coverage > 0);
  await shot("slow");
  await click("pause");
  await click("start");
  await page.waitForFunction(() => window.race.time === 0);
  const hit = await collide(16);
  assert.ok(hit.coins > 0 && hit.coverage > 0);
  await tick(5);
  await shot("fast");
  const before = await page.evaluate(() => window.renderTick(0, 1.48));
  assert.ok(before.offer > 0 && before.count > 0);
  await page.keyboard.press("v");
  await page.evaluate(() => {
    window.renderPose();
    window.renderPose();
  });
  await shot("replay");
  const during = await page.evaluate(() => window.statusNow());
  assert.ok(during.replay >= 0);
  for (const key of ["time", "coins", "score"])
    assert.equal(during[key], before[key]);
  await page.keyboard.press("v");
  const after = await page.evaluate(() => window.renderTick(0, 6));
  assert.equal(after.coverage, 0);
  assert.deepEqual(errors, []);
  console.log(
    "Save v6, driving, jump, recovery, both camera inputs, impact replay, clock, rewards and melt passed",
  );
} finally {
  await browser.close();
}
