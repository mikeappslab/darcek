import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Freeze only the test browser. Record the same physics ticks from two angles.
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const out = mkdtempSync(join(tmpdir(), "jurko-ride-"));
console.log(out);
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 450 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err);
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "jurko-rally",
      JSON.stringify({
        version: 3,
        level: 16,
        low: true,
        seen: true,
        gear: [1],
        equipment: [1],
        reduced: false,
      }),
    ),
  );
  await page.route("**/game.ts*", async (route) => {
    const response = await route.fetch();
    const js = (await response.text())
      .replace(
        /(run = new Run\([^;]+;)/,
        `$1
      window.r=run;
      window.renderTest=(snap,side,dt)=>{
        instant=snap;if(!side)draw(dt);hud();const old=camera.position.clone();
        if(side){
          camera.position.copy(car.a.position);
          const angle=run.track.heading(run.d);
          camera.position.x+=Math.cos(angle)*5.35;
          camera.position.z+=Math.sin(angle)*5.35;
          camera.position.y+=1.22;
          camera.lookAt(car.a.position.x,car.a.position.y+1,car.a.position.z);
        }
        renderer.render(scene,camera);
        camera.position.copy(old);
        return renderer.domElement.toDataURL("image/jpeg",.88);
      };
      window.tick=()=>advance(1/60);
    `,
      )
      .replace(
        "function frame(ms) {",
        "function frame(ms) { if(window.r)return;",
      );
    await route.fulfill({ response, body: js });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const click = (id) => page.locator('[data-id="' + id + '"]').click();
  await click("play");
  async function stage(id) {
    await click("chapter" + Math.floor(id / 4));
    await click("track" + id);
    await click("start");
    await page.waitForFunction((id) => window.r?.track.id === id, id);
    await page.locator("#km").waitFor();
  }
  async function capture(name, snap = true, side = false) {
    const data = await page.evaluate(
      ([snap, side]) => window.renderTest(snap, side, side ? 0 : 1 / 30),
      [snap, side],
    );
    writeFileSync(
      join(out, name + ".jpg"),
      Buffer.from(data.split(",")[1], "base64"),
    );
  }
  const stages = process.env.SAMPLES?.split(",").map(Number) ?? [3, 13, 7];
  for (const id of stages) {
    await stage(id);
    for (const n of [-60, -17, 9, 24, 44, 65]) {
      await page.evaluate((n) => {
        const r = window.r,
          t = r.track.main;
        r.track = n > 0 ? t.shortcut : t;
        r.d = t.fork + n / r.track.scale;
        r.y = r.track.ground(0, r.d);
        r.time = 16;
        r.eventTime = 10;
      }, n);
      await capture("fork-" + id + "-" + n);
    }
    console.log("fork", id);
    if (id === stages[0] && !process.env.FORK_ONLY) {
      await page.evaluate(() => {
        const r = window.r;
        r.track = r.track.main;
        r.d = r.track.jump - 19;
        r.vd = 17;
        r.y = r.track.ground(0, r.d);
      });
      await page.keyboard.down("w");
      let landed = false;
      for (let i = 0; i < 115; i++) {
        const info = await page.evaluate(() => {
          window.tick();
          window.tick();
          return [window.r.d, window.r.air, window.r.landing, window.r.recover];
        });
        assert.equal(info[3], 0);
        const label = String(i).padStart(3, "0");
        await capture("chase-" + label, i === 0);
        await capture("side-" + label, false, true);
        if (i % 10 === 0) console.log(i, info);
        if (info[2] > 0) landed = true;
        if (
          landed &&
          (await page.locator("#replayJump").getAttribute("hidden")) === null
        )
          break;
      }
      assert.ok(landed);
      await page.keyboard.up("w");
      await page.locator(".utilityToggle").tap();
      await page.locator("#replayJump").waitFor({ state: "visible" });
      await page.locator(".utilityToggle").tap();
    }
    await click("pause");
    await click("play");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
