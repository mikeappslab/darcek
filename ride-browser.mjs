import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 600 },
    hasTouch: true,
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(String(e.stack).slice(0, 480));
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 350));
  });
  await page.addInitScript(() => {
    localStorage["jurko-rally"] ??= JSON.stringify({
      en: true,
      version: 7,
      quality: "low",
      sound: false,
      seen: true,
    });
  });
  await page.goto(process.env.URL || pathToFileURL(resolve("Jurko.html")).href);
  const btn = (id) => page.locator('[data-free="' + id + '"]');
  const press = async (id) => {
    if (
      !(await btn(id).isVisible()) &&
      (await btn(id)
        .locator('xpath=ancestor::div[contains(@class,"utilityMenu")]')
        .count())
    )
      await page.locator(".utilityToggle").tap();
    await btn(id).tap();
  };
  const start = async () => {
    await page.locator('[data-id="free"]').tap();
    await page.waitForSelector("#trip");
    await page.waitForTimeout(600);
  };
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
  const shot = async (n) => {
    await page.screenshot({ path: "/tmp/ride-" + n + ".jpg", quality: 85 });
    console.log(n);
  };
  await shot("menu");
  await start();
  await shot("start");
  await page.keyboard.press("e");
  await page.waitForSelector("#preview");
  await page.locator('[data-id="back"]').tap();
  await page.waitForSelector("#mini");
  await press("jobs");
  await shot("jobs");
  await press("take7");
  await press("act");
  await page.reload();
  await start();
  await shot("load");
  assert.equal((await saved()).ride.trip.id, 7);
  if ((await saved()).ride.trip.phase) await press("act");
  await page.waitForFunction(
    () => JSON.parse(localStorage["jurko-rally"]).ride.tow?.loaded,
  );
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => JSON.parse(localStorage["jurko-rally"]).ride.z < 337,
  );
  await page.keyboard.up("w");
  await shot("road");
  await press("map");
  await shot("map");
  await press("close");
  await press("pause");
  await press("home");
  assert.ok((await saved()).ride.z < 337);
  await page.locator('[data-id="play"]').tap();
  await page.locator('[data-id="job"]').first().tap();
  await page.locator('[data-id="dispatch"]').tap();
  await page.waitForSelector("#km");
  await shot("delivery");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
