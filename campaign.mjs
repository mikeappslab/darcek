import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pilot } from "./rally.test.mjs";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 820, height: 500 },
    hasTouch: true,
  });
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  // Provide the test driver with the current run in the test browser only.
  await page.route("**/game.ts*", async (route) => {
    const res = await route.fetch();
    const js = await res.text();
    await route.fulfill({
      response: res,
      body: js.replace(/(run = new Run\([^;]+;)/, "$1 window.rally = run;"),
    });
  });
  await page.goto("http://127.0.0.1:5173/");
  const press = (id) => page.locator('[data-id="' + id + '"]').click();
  await press("play");
  await press("start");
  await page.waitForFunction(() => window.rally != null);
  await page.evaluate(() => {
    let r = window.rally;
    for (let i = 0; i < 800; i++) r.step({ gas: -1, turn: 0, brake: false });
  });
  await page.waitForSelector(".fail");
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("jurko-rally"))?.level || 0,
    ),
    0,
  );
  await press("start");
  for (let i = 0; i < 8; i++) {
    await page.waitForSelector("#km");
    const run = await page.evaluate((src) => {
      const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
      const drive = eval("(" + src + ")");
      const r = window.rally;
      for (let n = 0; n < 20000 && !r.outcome; n++) r.step(drive(r));
      return [r.track.id, r.outcome, r.health, r.score, r.time];
    }, pilot.toString());
    console.log(run);
    assert.equal(run[1], "win");
    await page.waitForSelector(".result", { timeout: 60000 });
    if (i < 7) {
      await press("next");
      await press("start");
    }
  }
  await press("card");
  assert.match(await page.locator(".card").innerText(), /Jurko/);
  const save = await page.evaluate(() =>
    JSON.parse(localStorage["jurko-rally"]),
  );
  assert.equal(save.level, 8);
  assert.equal(save.records.length, 8);
  assert.ok(save.money > 800);
  assert.deepEqual(problems, []);
  console.log("Campaign passed");
} finally {
  await browser.close();
}
