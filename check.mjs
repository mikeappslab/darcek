import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
const engine = process.argv[2] || "chromium",
  mobile = process.argv.includes("--touch");
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath: process.env.BROWSER_PATH,
  args: engine === "chromium" ? ["--enable-unsafe-swiftshader"] : [],
});
try {
  const page = await browser.newPage({
    hasTouch: mobile,
    viewport: mobile
      ? { width: 844, height: 390 }
      : { width: 1100, height: 690 },
  });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 350));
  });
  await page.addInitScript(() => {
    window.decoded = 0;
    window.activeSamples = 0;
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = async function (...args) {
      const data = await decode.apply(this, args);
      window.decoded++;
      return data;
    };
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.loop) window.activeSamples++;
      return play.apply(this, args);
    };
    localStorage.setItem("jurko1", JSON.stringify({ money: 390, level: 3 }));
  });
  if (process.env.URL === "https://example.test/darcek/") {
    await page.route("https://example.test/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (!path.startsWith("/darcek/")) return route.abort();
      return route.fulfill({ path: "dist/" + (path.slice(8) || "index.html") });
    });
  }
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const click = (id) => page.locator('[data-id="' + id + '"]').click();
  const shot = async (n) => {
    await page.waitForTimeout(320);
    await page.screenshot({
      path: "/tmp/rally-" + (mobile ? "touch-" : "") + n + ".jpg",
    });
  };
  await click("lang");
  await click("en");
  await click("play");
  await shot("tracks");
  assert.equal(
    await page.locator(".stages [data-id^=track]:disabled").count(),
    3,
  );
  await click("garage");
  await click("forward");
  await click("buy");
  await shot("shop");
  await click("tab1");
  await click("u0");
  await click("tab3");
  await click("a1");
  await click("back");
  await click("start");
  await click("skip");
  await page.locator("#km").waitFor();
  await shot("start");
  if (mobile) await page.locator("#boost").tap();
  else await page.keyboard.press("Shift");
  await page.waitForFunction(() =>
    /[0-5]\.\d s/.test(document.querySelector("#boost").innerText),
  );
  if (mobile) {
    const key = page.locator('[data-key="ArrowUp"]');
    let bounds = await key.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: bounds.x + 10, y: bounds.y + 10 }],
    });
    await page.waitForFunction(
      () => Number(document.querySelector("#km").innerText) > 6,
    );
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await page.keyboard.down("w");
    await page.waitForFunction(
      () => Number(document.querySelector("#km").innerText) > 25,
    );
    await page.keyboard.up("w");
  }
  await page.waitForFunction(
    () => window.decoded === 40 && window.activeSamples > 0,
  );
  await shot("drive");
  await click("pause");
  await click("start");
  await page.waitForFunction(
    () => document.querySelector("#km").innerText === "0",
  );
  await click("pause");
  await click("home");
  await page.reload();
  await click("play");
  const save = await page.evaluate(() =>
    JSON.parse(localStorage["jurko-rally"]),
  );
  assert.equal(save.money, 40);
  assert.equal(save.vehicle, 1);
  assert.deepEqual(save.kit, [0]);
  assert.deepEqual(save.gear, [1]);
  assert.equal(save.en, true);
  assert.deepEqual(errors, []);
  console.log(engine, "passed", mobile ? "touch" : "keyboard");
} finally {
  await browser.close();
}
