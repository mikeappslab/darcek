import { chromium } from "playwright";
import assert from "node:assert/strict";
import { discoveries } from "./discoveries.ts";

const discovery = discoveries[0];
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 720, height: 420 },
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
  await page.locator("#rideOverlay").waitFor({ state: "hidden" });
  assert.equal((await saved()).money, before.money);
  assert.equal((await saved()).learning.discoveries.sessions[0], undefined);
  assert.equal(await page.locator("[data-free^=answerChallenge]").count(), 0);
  await page.locator("[data-free=act]").tap();
  await start.tap();
  const next = (await saved()).learning.discoveries.sessions[0].task;
  assert.notEqual(next.title, q.title);
  await page
    .locator(
      `[data-free=answerChallenge${next.options.indexOf(next.answers[0])}]`,
    )
    .tap();
  await page.getByText("Discovery completed.").waitFor();
  const after = await saved();
  assert.equal(after.money, before.money + 25);
  assert.deepEqual(after.learning.discoveries.completed, [0]);
  await page.locator("[data-free=close]").last().tap();
  await page.waitForTimeout(600);
  assert.equal(await start.count(), 0);

  // Approach the completed location from the garage side and drive through it.
  const reposition = async (z) => {
    await page.locator("[data-free=pause]").tap();
    await page.locator("[data-free=home]").tap();
    await page.locator("[data-id=free]").waitFor();
    await page.evaluate(
      ({ x, z }) => {
        const state = JSON.parse(localStorage["jurko-rally"]);
        Object.assign(state.ride, { x, z, yaw: 0, tail: 0 });
        localStorage["jurko-rally"] = JSON.stringify(state);
      },
      { x: discovery.x, z },
    );
    await page.reload();
    await page.locator("[data-id=free]").tap();
    await page.locator("#mini").waitFor();
  };
  await reposition(discovery.z + 15);
  await page.keyboard.press("e");
  assert.equal(await start.count(), 0);
  await page.keyboard.down("w");
  try {
    await page.waitForFunction(
      (z) => {
        const state = JSON.parse(localStorage["jurko-rally"]);
        return state.ride.z < z - 8;
      },
      discovery.z,
      { timeout: 120000 },
    );
  } finally {
    await page.keyboard.up("w");
  }
  assert.equal(await start.count(), 0);

  // The keyboard and touch action now open the replay invitation deliberately.
  await reposition(discovery.z);
  const replay = page.getByRole("button", { name: /Replay challenge/ });
  await replay.waitFor();
  assert.equal(await start.count(), 0);
  await page.keyboard.press("e");
  await start.waitFor();
  await page.locator("[data-free=close]").last().tap();
  await replay.waitFor();
  await replay.tap();
  await start.waitFor();
  await start.tap();
  const second = await saved();
  assert.notEqual(
    second.learning.discoveries.sessions[0].task.title,
    next.title,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Free Ride invitation, failed attempt, restart, rewards, drive-through and keyboard/touch replay passed",
  );
} finally {
  await browser.close();
}
