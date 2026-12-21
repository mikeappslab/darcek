import { solve } from "./school.test.mjs";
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
  page.setDefaultTimeout(90000);
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  // Provide the test driver with the current run in the test browser only.
  await page.route("**/game.ts*", async (route) => {
    const res = await route.fetch();
    let js = await res.text();
    // Optional CI mode advances only the victory wait, after the test driver has finished.
    if (process.env.FAST_RESULTS)
      js = js.replace("ending += dt;", "ending += 2;");

    await route.fulfill({
      response: res,
      body: js.replace(/(run = new Run\([^;]+;)/, "$1 window.rally = run;"),
    });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const press = (id) => page.locator('[data-id="' + id + '"]').click();
  await press("play");
  await press("start");
  await press("skip");
  await page.waitForFunction(() => window.rally != null);
  assert.equal(
    await page.evaluate(() => {
      let r = window.rally;
      for (let i = 0; i < 800 && !r.recover; i++)
        r.step({ gas: -1, turn: 0, brake: false });
      return r.penalty;
    }),
    4,
  );
  await press("pause");
  await press("start");
  for (let i = 0; i < 16; i++) {
    await page.waitForSelector("#km");
    const run = await page.evaluate((src) => {
      const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
      const drive = eval("(" + src + ")");
      const r = window.rally;
      for (let n = 0; n < 36000 && !r.outcome; n++) r.step(drive(r));
      return [r.track.id, r.outcome, r.health, r.score, r.time, r.recoveries];
    }, pilot.toString());
    console.log(run);
    assert.equal(run[1], "win");
    assert.equal(
      run[5],
      0,
      "Unexpected recovery in browser on stage " + (i + 1),
    );
    if (i === 15) {
      await page.locator("#tow").waitFor();
      await page.screenshot({ path: "/tmp/tractor-tow.jpg" });
      await page.keyboard.down("w");
      await page.waitForFunction(() => document.querySelector("#tow")?.hidden);
      await page.keyboard.up("w");
      await press("skip");
    }
    await page.waitForSelector(".result", { timeout: 60000 });
    if (i < 15) {
      await press("next");
      if (i % 2 === 0) {
        if (process.env.SKIP_LESSONS) await press("leave");
        else await solve(page, i / 2);
        console.log("Mission", i / 2 + 1);
      }
      await press("start");
    }
  }
  await press("card");
  assert.match(await page.locator(".card").innerText(), /Jurko/);
  const save = await page.evaluate(() =>
    JSON.parse(localStorage["jurko-rally"]),
  );
  assert.equal(save.level, 16);
  assert.equal(save.learning.done.length, process.env.SKIP_LESSONS ? 0 : 8);
  assert.equal(save.boards[1].length, 16);
  assert.ok(save.money > 800);
  assert.deepEqual(problems, []);
  console.log("Campaign passed");
} finally {
  await browser.close();
}
