import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const offline = !!process.env.OFFLINE;
try {
  const page = await browser.newPage({
    viewport: offline
      ? { width: 844, height: 390 }
      : { width: 1000, height: 600 },
    hasTouch: offline,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 320));
  });
  if (offline) await page.context().setOffline(true);
  else
    await page.route("**/game.ts*", async (route) => {
      const res = await route.fetch();
      await route.fulfill({
        response: res,
        body: (await res.text()).replace(
          /(run = new Run\([^;]+;)/,
          "$1 window.rally=run; window.hornActive=()=>level.life.sounding(run.time+idleTime);",
        ),
      });
    });
  await page.addInitScript(() => {
    localStorage["jurko-rally"] ??= JSON.stringify({
      en: true,
      version: 7,
      level: 15,
      kykulaDone: false,
      money: 300,
      seen: true,
      quality: "low",
      reduced: true,
      sound: false,
    });
  });
  await page.goto(
    offline
      ? pathToFileURL(resolve("Jurko.html")).href
      : (process.env.KYKULA_URL ?? "http://127.0.0.1:5187/"),
  );
  const press = async (...ids) => {
    for (const id of ids) {
      console.log(id);
      const button = page.locator('[data-id="' + id + '"]').first();
      if (
        !(await button.isVisible()) &&
        (await button
          .locator('xpath=ancestor::div[contains(@class,"utilityMenu")]')
          .count())
      )
        await page.locator(".utilityToggle").click();
      await button.click();
    }
  };
  const shot = async (n) => {
    await page.waitForTimeout(600);
    await page.screenshot({
      path: "/tmp/ky-" + (offline ? "m" : "d") + n + ".jpg",
      quality: 86,
    });
  };
  await press("play");
  assert.equal(
    await page.locator('.routeMap [data-id="track16"]').isDisabled(),
    true,
  );
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage["jurko-rally"]);
    saved.level = 16;
    localStorage["jurko-rally"] = JSON.stringify(saved);
  });
  await page.reload();
  await press("garage");
  assert.equal(await page.locator('[data-id="scenic"]').count(), 0);
  await press("testDrive");
  await page.waitForSelector("#km");
  assert.match(await page.locator(".stageName").innerText(), /Test drive/);
  await shot("yard");
  await press("camera");
  await shot("cockpit");
  await press("pause", "start");
  await page.waitForSelector("#km");
  await press("endTest");
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage["jurko-rally"]).money),
    300,
  );
  await press("back", "play");
  const finalPin = page.locator('.routeMap [data-id="track16"]');
  assert.equal(await finalPin.count(), 1);
  assert.equal(await finalPin.isEnabled(), true);
  await press("trial");
  assert.equal(await finalPin.count(), 0);
  await page.mouse.move(0, 0);
  await page.locator('[data-id="trial"]').press("Enter");
  await shot("map");
  assert.equal(await page.locator('.bottom [data-id="kykula"]').count(), 0);
  await press("track16");
  await page.waitForSelector("#km");
  assert.match(await page.locator(".stageName").innerText(), /17 · Chocholná/);
  assert.equal(await page.locator('[data-id="endTest"]').count(), 0);
  assert.equal(
    await page.locator('[data-id="quiet"], [data-id="festive"]').count(),
    0,
  );
  if (!offline)
    assert.equal(
      await page.evaluate(() => window.rally.track.drive.style),
      "festive",
    );
  await press("pause", "play", "track16");
  await page.waitForSelector("#km");
  const horn = page.getByRole("button", { name: "Horn", exact: true });
  await horn.click();
  if (!offline) {
    assert.ok(await page.evaluate(() => window.hornActive()));
    await page.waitForFunction(() => !window.hornActive());
    await page.keyboard.press("h");
    assert.ok(await page.evaluate(() => window.hornActive()));
  }
  await shot("story");
  if (!offline) {
    await page.evaluate(() => {
      window.rally.outcome = "win";
    });
    await page.waitForSelector("#subtitle");
    await page.reload();
    await press("play", "skip");
    await page.waitForSelector(".card");
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage["jurko-rally"]).pendingRescue,
      ),
      0,
    );
  }
  assert.deepEqual(errors, []);
  console.log("Passed");
} finally {
  await browser.close();
}
