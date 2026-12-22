import { chromium } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "/tmp/j-haul-shots";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(120000);
  await page.context().setOffline(true);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await page.addInitScript(() => {
    localStorage["jurko-rally"] ??= JSON.stringify({
      en: false,
      version: 7,
      level: 0,
      money: 250,
      seen: true,
      gear: [3],
      equipment: [3],
      quality: "low",
      reduced: true,
      sound: false,
    });
  });
  await page.goto(pathToFileURL(resolve("Jurko.html")).href);
  const press = async (...ids) => {
    for (const id of ids) {
      const button = page.locator('[data-id="' + id + '"]').first();
      if (
        !(await button.isVisible()) &&
        (await button
          .locator('xpath=ancestor::div[contains(@class,"utilityMenu")]')
          .count())
      )
        await page.locator(".utilityToggle").tap();
      await button.tap();
    }
  };
  const shot = async (n) => {
    await page.screenshot({ path: out + "/" + n + ".jpg", quality: 90 });
    console.log(n);
  };
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
  await press("garage", "tab5", "wagon3", "hitch");
  assert.equal((await saved()).money, 250);
  assert.equal((await saved()).haul.selected, -1);
  await press("wagon0", "paint5", "hitch", "confirmBuy");
  await page.waitForSelector(".checkoutDialog", { state: "detached" });
  assert.equal((await saved()).money, 50);
  await page.reload();
  await press("garage", "tab5");
  assert.equal(
    await page.locator('[data-id="paint5"]').getAttribute("aria-pressed"),
    "true",
  );
  await shot("skGarage");
  await press("play", "job");
  await shot("skCard");
  await press("dispatch");
  await page.waitForSelector("#km");
  await page.waitForFunction(() =>
    document.querySelector("#angle")?.textContent.includes("↑"),
  );
  // This delivery starts on dry asphalt with the plough raised.
  await press("angle", "blade");
  await page.waitForSelector('#blade[aria-pressed="true"]');
  await press("blade", "camera");
  await page.waitForFunction(() =>
    document.querySelector("#angle")?.textContent.includes("↗"),
  );
  await page.waitForFunction(
    () =>
      document.querySelector("#blade")?.getAttribute("aria-pressed") ===
      "false",
  );
  await shot("skCab");
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector("#blade").getBoundingClientRect().left >=
        document.querySelector(".meter").getBoundingClientRect().right,
    ),
    "plough control clears the speedometer",
  );

  const cdp = await page.context().newCDPSession(page);
  const rect = await page.locator('[data-key="ArrowUp"]').boundingBox();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: rect.x + 12, y: rect.y + 14 }],
  });
  await page.locator("#transfer").waitFor();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await shot("skStop");
  const tools = await page.locator("#ploughTools").boundingBox();
  const transfer = await page.locator("#transfer").boundingBox();
  assert.ok(
    transfer.y + transfer.height < tools.y,
    "loading clears both plough controls",
  );
  await page.locator(".utilityToggle").tap();
  for (const id of ["camera", "transfer", "blade", "angle", "pause"]) {
    const button = page.locator('[data-id="' + id + '"]');
    assert.equal(
      await button.evaluate((e) => {
        const b = e.getBoundingClientRect();
        return (
          b.left >= 0 &&
          b.right <= innerWidth &&
          b.top >= 0 &&
          b.bottom <= innerHeight &&
          e.contains(
            document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2),
          )
        );
      }),
      true,
      id,
    );
  }
  await page.locator(".utilityToggle").tap();
  console.log("Loading by touch");
  await press("transfer");
  await page.waitForFunction(() =>
    document.querySelector("#transfer").innerText.includes("Preskočiť"),
  );
  await press("transfer");
  await page.waitForFunction(() =>
    document.querySelector("#loot").innerText.includes("darčeky"),
  );
  console.log("Cargo loaded, restarting");
  await press("pause", "start");
  await page.waitForSelector("#km");
  await page.waitForFunction(() =>
    document.querySelector("#loot").innerText.includes("Prázdny"),
  );
  console.log("Restarted, leaving the job");
  await press("pause", "play");
  const final = await saved();
  assert.equal(final.money, 50);
  assert.equal(final.haul.claimed.length, 0);
  assert.equal(final.haul.selected, 0);
  assert.equal(final.level, 0);
  assert.deepEqual(errors, []);
  console.log(
    "Slovak offline purchase rejection, save, reload, touch lift and load, reduced motion, portrait controls and restart passed",
  );
} finally {
  await browser.close();
}
