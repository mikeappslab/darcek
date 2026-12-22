import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 620 },
    hasTouch: true,
  });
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
          version: 5,
          required: 0,
          level: 1,
          seen: true,
          money: 1300,
          en: true,
          low: true,
          reduced: false,
          gear: [1, 3],
          equipment: [1, 3],
        }),
      );
  });
  await page.route("**/game.ts*", async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body
      .replace(
        /(run = new Run\([^;]+;)/,
        `$1
    window.ride=run;
    window.fx=powderFX;
    window.drawFrame=(n)=>{for(let i=0;i<n;i++)advance(1/60);draw(n/60)};
  `,
      )
      .replace("if (paused) return;", "if (paused || window.freeze) return;");
    await route.fulfill({ response, body });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const click = (id) =>
    page
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
  const shot = async (n) => {
    await page.waitForTimeout(300);
    await page.screenshot({ path: "/tmp/winter-" + n + ".jpg" });
  };
  await shot("home");
  await click("play");
  assert.ok(await page.locator('[data-id="track1"]').isEnabled());
  await click("stop0");
  await shot("reward");
  await click("leave");
  await click("garage");
  await click("tab4");
  await click("tyre5");
  await click("size2");
  await click("axle1");
  await click("tyre6");
  await page.locator('[data-view="side"]').click();
  await shot("preview");
  assert.equal((await saved()).money, 1300);
  await click("install");
  assert.equal((await saved()).money, 1300);
  await click("confirmBuy");
  assert.equal((await saved()).money, 560);
  await page.setViewportSize({ width: 844, height: 390 });
  await click("axle0");
  await shot("small");
  await click("testDrive");
  await page.waitForFunction(() => window.ride);
  await page.evaluate(() => {
    window.freeze = true;
    const r = window.ride;
    r.time = 1;
    r.d = 14;
    r.y = r.track.height(14);
    r.vd = 14;
    window.drawFrame(1);
  });
  await shot("before");
  await page.evaluate(() => {
    window.drawFrame(13);
    window.drawFrame(3);
    window.drawFrame(4);
    window.drawFrame(3);
  });
  await shot("snow");
  assert.ok(await page.evaluate(() => window.fx.coverage > 0));
  await page.evaluate(() => {
    window.drawFrame(5);
    window.drawFrame(5);
    window.drawFrame(4);
  });
  await shot("coat");
  await click("pause");
  const cover = await page.evaluate(() => window.fx.coverage);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.fx.coverage), cover);
  await click("resume");
  await page.evaluate(() => {
    window.ride.vd = window.ride.vx = 0;
    window.drawFrame(360);
  });
  assert.equal(await page.evaluate(() => window.fx.coverage), 0);
  await click("endTest");
  assert.equal((await saved()).money, 560);
  await page.reload();
  await click("garage");
  await click("tab4");
  const save = await saved();
  assert.equal(save.version, 7);
  assert.equal(save.required, undefined);
  assert.deepEqual(save.setups[0], [
    { tyre: 5, size: 2 },
    { tyre: 6, size: 1 },
  ]);
  assert.deepEqual(errors, []);
  console.log(
    "Wheel preview, purchase, save migration, practice, snow burst and melt passed",
  );
} finally {
  await browser.close();
}
