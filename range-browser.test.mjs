import { chromium } from "playwright";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { ranges } from "./ranges.ts";
import { stops } from "./trails.ts";
import { tankId } from "./content.ts";

const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    offline: true,
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await page.addInitScript(
    ({ vehicle, x, z }) => {
      localStorage["jurko-rally"] ??= JSON.stringify({
        en: true,
        version: 7,
        quality: "low",
        vehicle,
        garage: [0, vehicle],
        ride: { x, z, vehicle, tail: 0, yaw: 0, found: [] },
        sound: false,
        seen: true,
        money: 72,
        gear: [],
      });
    },
    { vehicle: tankId, ...ranges[0] },
  );
  const get = (id) => page.locator('[data-free="' + id + '"]');
  const screenshot = async (name) =>
    page.screenshot({ path: join(tmpdir(), "jurko-" + name + ".jpg") });
  await page.goto(pathToFileURL("Jurko.html").href);
  await page.locator("[data-id=free]").tap();
  await page.locator("#mini").waitFor();
  await page.waitForTimeout(1400);
  await screenshot("range");
  console.log("At range", await page.locator("#trip").innerText());
  await get("act").tap();
  await screenshot("modes");
  await get("accuracy").tap();
  await page.locator("#tankFire").tap();
  await page.waitForFunction(() =>
    document.querySelector("#trip")?.textContent.includes("1/5"),
  );
  await page.waitForTimeout(1700);
  await screenshot("shot");
  console.log("First shot", await page.locator("#trip").innerText());
  await page.keyboard.down("f");
  await page.locator(".rangeResult").waitFor({ timeout: 180000 });
  await page.keyboard.up("f");
  console.log("Round", await page.locator(".rangeResult").innerText());
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
  assert.equal((await saved()).money, 72);
  assert.ok((await saved()).rangeBests?.["0-accuracy"] > 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await screenshot("result");
  await get("practice").tap();
  await get("map").tap();
  await screenshot("map");
  await get("to" + (stops.length + 1)).tap();
  await page.reload();
  await page.locator("[data-id=free]").tap();
  await get("act").tap();
  assert.match(await get("accuracy").innerText(), /Best [1-5]\/5/);
  assert.deepEqual(errors, []);
  console.log("Range, touch controls, personal record and wallet passed");
} finally {
  await browser.close();
}
