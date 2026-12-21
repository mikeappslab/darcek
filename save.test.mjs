import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const original = {
    version: 3,
    seen: true,
    level: 15,
    money: 371,
    garage: [0, 1],
    vehicle: 1,
    equipment: [1],
    gear: [1],
    won: [1, 3],
    fragments: [1, 2],
    bells: [2],
    kit: [1],
    boards: [[], [{ score: 5012, stars: 3, time: 147, gifts: 5 }], []],
    laps: [[], [115], []],
  };
  await page.addInitScript(
    (s) => localStorage.setItem("jurko-rally", JSON.stringify(s)),
    original,
  );
  await page.route("**/game.ts*", async (route) => {
    const response = await route.fetch();
    const js = (await response.text())
      .replace(/(run = new Run\([^;]+;)/, "$1 window.rally=run;")
      .replace("filmTime += dt;", "filmTime = window.sample ?? filmTime+dt;");
    await route.fulfill({ response, body: js });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const click = (id) => page.locator('[data-id="' + id + '"]').click();
  await click("play");
  // The map is read-only until the player selects a difficulty.
  await click("mode1");
  const save = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("jurko-rally")),
  );
  for (const k of [
    "level",
    "garage",
    "vehicle",
    "money",
    "won",
    "bells",
    "gear",
    "equipment",
    "kit",
    "fragments",
    "seen",
  ])
    assert.deepEqual(save[k], original[k], k);
  assert.equal(save.version, 7);
  assert.equal(save.reduced, true);
  assert.deepEqual(save.previousRoutes, {
    boards: original.boards,
    laps: original.laps,
  });
  assert.deepEqual(save.boards, [[], [], []]);
  assert.deepEqual(save.laps, [[], [], []]);
  await click("start");
  await page.waitForSelector("#km");
  await page.evaluate(() => {
    let r = window.rally;
    r.d = r.track.length - 0.03;
    r.vd = 9;
    r.time = 131;
    r.y = r.track.height(r.d);
    window.sample = 25;
  });
  await page.waitForSelector(".movie");
  for (const time of [25, 32.8, 34.1]) {
    await page.evaluate((t) => (window.sample = t), time);
    await page.evaluate(
      () =>
        new Promise((res) =>
          requestAnimationFrame(() => requestAnimationFrame(() => res(1))),
        ),
    );
    await page.screenshot({ path: "/tmp/jurko-restoration-" + time + ".jpg" });
  }
  await page.waitForSelector(".result");
  const result = await page.evaluate(() => [
    JSON.parse(localStorage.getItem("jurko-rally")).money,
    window.rally.reward,
  ]);
  assert.equal(result[0], original.money + result[1]);
  assert.deepEqual(errors, []);
  console.log(
    "Version 3 save preserved, reduced-motion finale and payout passed",
  );
} finally {
  await browser.close();
}
