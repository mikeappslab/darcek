import { chromium } from "playwright";
import assert from "node:assert/strict";
import { discoveries } from "./discoveries.ts";

const discovery = discoveries[0];
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 700 },
    hasTouch: true,
  });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript((d) => {
    localStorage["jurko-rally"] ??= JSON.stringify({
      en: true,
      version: 7,
      quality: "low",
      sound: false,
      seen: true,
      ride: { x: d.x, z: d.z, yaw: 0, tail: 0, vehicle: 0, found: [] },
    });
  }, discovery);
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const start = page.locator("[data-free=beginChallenge]");
  const enter = async () => {
    await page.locator("[data-id=free]").tap();
    await start.waitFor();
    await start.tap();
  };
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
  await enter();
  const before = await saved();
  const q = before.learning.discoveries.sessions[0].task;
  const incorrect = q.options.findIndex((a) => a !== q.answers[0]);
  await page.locator(`[data-free=answerChallenge${incorrect}]`).tap();
  await page.getByText("Try again!", { exact: false }).waitFor();
  await page
    .locator(`[data-free=answerChallenge${q.options.indexOf(q.answers[0])}]`)
    .tap();
  await page.getByText("Discovery completed.").waitFor();
  const after = await saved();
  assert.equal(after.money, before.money + 25);
  assert.deepEqual(after.learning.discoveries.completed, [0]);
  await page.locator("[data-free=close]").last().tap();
  await page.waitForTimeout(600);
  assert.equal(await start.count(), 0);
  await page.reload();
  await enter();
  const second = await saved();
  assert.notEqual(second.learning.discoveries.sessions[0].task.title, q.title);
  assert.deepEqual(errors, []);
  console.log(
    "Free Ride invitation, hint, coins, completion, suppression and replay passed",
  );
} finally {
  await browser.close();
}
