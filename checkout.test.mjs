import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { tankId } from "./content.ts";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1024, height: 620 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(
    () =>
      (localStorage["jurko-rally"] ??= JSON.stringify({
        en: true,
        version: 7,
        quality: "low",
        money: 4440,
        level: 0,
        seen: true,
        sound: false,
        reduced: true,
      })),
  );
  await p.goto(pathToFileURL(resolve("Jurko.html")).href);
  const press = async (...ids) => {
    for (const id of ids)
      await p
        .locator('[data-id="' + id + '"]')
        .first()
        .tap();
  };
  const saved = () => p.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
  const closed = () =>
    p.waitForSelector(".checkoutDialog", { state: "detached" });
  async function buy(id, price) {
    const before = await saved();
    await press(id);
    await p.waitForSelector(".checkoutDialog[open]");
    assert.deepEqual(await saved(), before);
    if (id === "a7") await p.screenshot({ path: "/tmp/confirm.jpg" });
    if (id === "buy") await p.keyboard.press("Escape");
    else await press("cancelBuy");
    await closed();
    assert.deepEqual(await saved(), before);
    await press(id, "confirmBuy");
    await closed();
    assert.equal((await saved()).money, before.money - price);
    console.log(id, price);
  }
  await press("garage", "prev");
  await p.locator(".model").getByText("Lynx 55").waitFor();
  assert.match(await p.locator('[data-id="buy"]').innerText(), /Buy.*1800/s);
  await buy("buy", 1800);
  const tankPurchase = await saved();
  assert.equal(tankPurchase.level, 0);
  assert.ok(tankPurchase.garage.includes(tankId));
  assert.equal(tankPurchase.vehicle, tankId);
  assert.equal(
    await p.locator('[data-id="tab4"], [data-id="tab5"]').count(),
    0,
  );
  const offered = () =>
    p
      .locator(".partRow button")
      .evaluateAll((buttons) =>
        buttons.map((b) => b.dataset.id).filter((id) => !id.startsWith("try")),
      );
  await press("tab1");
  assert.deepEqual(await offered(), ["u2", "u3", "u4", "u7"]);
  await buy("u2", 140);
  await press("tab2");
  assert.deepEqual(await offered(), ["m0", "m1", "m4", "m5"]);
  await press("tab3");
  assert.deepEqual(await offered(), ["a6", "a0", "a3", "a7"]);
  await press("tab0", "forward", "forward");
  await p.locator(".model").getByText("Big Green").waitFor();
  await buy("buy", 280);
  await press("tab1");
  assert.equal((await offered()).length, 8);
  await buy("u0", 90);
  assert.deepEqual((await saved()).kit, [2, 0]);
  await press("tab2");
  await buy("m1", 50);
  await press("tab3", "trya6");
  await buy("a6", 95);
  await press("trya7");
  await buy("a7", 440);
  assert.deepEqual((await saved()).gear, [7]);
  await press("a6");
  assert.deepEqual((await saved()).gear, [6]);
  assert.equal((await saved()).money, 1545);
  await press("tab4", "tyre2", "axle1", "tyre3");
  await buy("install", 300);
  await press("tab5", "wagon0");
  await buy("hitch", 200);
  await p.reload();
  await press("garage");
  assert.equal((await saved()).money, 1045);
  assert.deepEqual((await saved()).equipment, [6, 7]);
  await p.evaluate(() => {
    const data = JSON.parse(localStorage["jurko-rally"]);
    localStorage["jurko-rally"] = JSON.stringify({
      ...data,
      en: false,
      money: 160,
      ride: { x: 0, z: 347, vehicle: data.vehicle, yaw: 0, tail: 0, found: [] },
    });
  });
  await p.setViewportSize({ width: 844, height: 390 });
  await p.reload();
  await press("garage", "tab3", "a3");
  assert.equal(await p.locator("dialog").count(), 0);
  assert.equal((await saved()).money, 160);
  await press("a0");
  assert.equal(
    await p.locator("#purchaseTitle").textContent(),
    "Potvrdiť nákup?",
  );
  await press("confirmBuy");
  await closed();
  assert.equal((await saved()).money, 0);
  assert.deepEqual((await saved()).gear, [0]);
  const previous = await saved();
  await press("sell", "cancelBuy");
  await closed();
  assert.deepEqual(await saved(), previous);
  await press("sell", "confirmSell");
  await closed();
  const sale = await saved();
  assert.equal(sale.vehicle, 0);
  assert.equal(sale.ride.vehicle, 0);
  assert.equal(sale.money, 140);
  assert.deepEqual(sale.garage, [0, tankId]);
  assert.deepEqual(sale.gear, previous.gear);
  assert.deepEqual(sale.kit, previous.kit);
  await p.reload();
  await press("garage");
  assert.equal(await p.locator("[data-id=sell]").count(), 0);
  await press("prev", "sell", "confirmSell");
  await closed();
  assert.deepEqual((await saved()).garage, [0]);
  assert.equal((await saved()).money, 1040);
  // Older saves can have a delivery running in a different vehicle.
  await p.evaluate(() => {
    const data = JSON.parse(localStorage["jurko-rally"]);
    data.vehicle = 1;
    data.garage = [0, 1, 2];
    data.ride.trip = {
      id: 0,
      leg: 0,
      condition: 100,
      left: 38,
      phase: 0,
      elapsed: 0,
      cleared: [],
    };
    localStorage["jurko-rally"] = JSON.stringify(data);
  });
  await p.reload();
  await press("garage", "forward", "sell");
  assert.equal(await p.locator("dialog").count(), 0);
  assert.deepEqual((await saved()).garage, [0, 1, 2]);
  assert.equal((await saved()).money, 1040);
  await p.evaluate(() => {
    const data = JSON.parse(localStorage["jurko-rally"]);
    delete data.ride.trip;
    localStorage["jurko-rally"] = JSON.stringify(data);
  });
  await p.reload();
  await press("garage", "forward", "sell", "confirmSell");
  await closed();
  assert.equal((await saved()).vehicle, 1);
  assert.deepEqual((await saved()).garage, [0, 1]);
  assert.equal((await saved()).money, 1280);
  assert.deepEqual(errors, []);
  console.log(
    "Checkout, cancellation, resale, delivery protection, equipment and persistence passed",
  );
} finally {
  await browser.close();
}
