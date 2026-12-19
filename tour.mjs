import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 820, height: 500 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "jurko-rally",
      JSON.stringify({
        en: true,
        level: 8,
        records: [{ score: 800, time: 106, stars: 3 }],
        money: 375,
        kit: [3],
        garage: [0, 1],
      }),
    ),
  );
  await page.route("**/game.ts*", async (route) => {
    const res = await route.fetch();
    let js = await res.text();
    js = js
      .replace(/filmTime \+= dt;/, "filmTime = window.sample ?? filmTime+dt;")
      .replace(/(run = new Run\([^;]+;)/, "$1 window.rally=run;")
      .replace("let smooth = instant", "let smooth = true");
    await route.fulfill({ response: res, body: js });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  let click = (id) => page.locator('[data-id="' + id + '"]').click();
  let shot = async (n) => {
    await page.evaluate((i) => (window.sample = i), n);
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r(1))),
        ),
    );
    await page.screenshot({ path: "/tmp/tour" + n + ".jpg" });
    console.log(n);
  };
  await click("play");
  await shot(0);
  for (let i = 0; i < 16; i++) {
    await click("chapter" + Math.floor(i / 4));
    await click("track" + i);
    await click("start");
    if (!i) await click("skip");
    await page.locator("#km").waitFor();
    await page.evaluate(() => {
      let r = window.rally;
      r.d = r.track.event - 32;
      r.x = 0;
      r.y = r.track.height(r.d);
      r.eventTime = 4;
    });
    await shot(i + 1);
    if (i < 15) {
      await click("pause");
      await click("play");
    }
  }
  await page.evaluate(() => {
    let r = window.rally;
    r.d = r.track.length - 0.03;
    r.vd = 9;
    r.time = 185;
    r.y = r.track.height(r.d);
    window.sample = 1;
  });
  await page.waitForSelector(".movie");
  for (let n of [2.4, 11, 16, 24, 26, 29, 32.8, 34.5]) await shot(n);
  await page.waitForSelector(".result");
  await click("card");
  await click("home");
  await click("play");
  await click("trial");
  await click("mode2");
  await click("start");
  await page.evaluate(() => {
    let r = window.rally;
    r.d = r.track.length - 0.03;
    r.vd = 9;
    r.time = 185;
    r.y = r.track.height(r.d);
  });
  await page.waitForSelector(".result");
  const save = await page.evaluate(() =>
    JSON.parse(localStorage["jurko-rally"]),
  );
  assert.equal(save.legacy[0].score, 800);
  assert.equal(save.mode, 2);
  assert.ok(save.laps[2][15]);
  assert.equal(save.boards[2].length, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
