import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 690 },
  });
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "jurko-rally",
      JSON.stringify({
        version: 2,
        level: 8,
        seen: true,
        vehicle: 3,
        garage: [0, 1, 2, 3],
        kit: [0, 1, 2, 3, 4, 5, 6, 7],
        mods: [2, 3, 4],
        money: 3000,
        reduced: false,
      }),
    ),
  );
  // Set a deterministic preview time and viewpoint only in the test browser.
  await page.route("**/game.ts*", async (route) => {
    const res = await route.fetch();
    const js = (await res.text())
      .replace(/\(ms - spinStart\)/g, "(window.spin ?? ms - spinStart)")
      .replace(/(run = new Run\([^;]+;)/, "$1 window.rally = run;")
      .replace("let smooth = instant", "let smooth = true")
      .replace(
        /rig\.configure\(s\);/g,
        "rig.configure(s);window.rig=rig;window.equipment=s;",
      );
    await route.fulfill({ response: res, body: js });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  const press = (id) => page.locator('[data-id="' + id + '"]').click();
  const shot = async (n) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/peak-" + n + ".jpg", quality: 86 });
    console.log(n);
  };
  await page.evaluate(() => document.fonts.ready);
  assert.match(
    await page.locator("h1").evaluate((h) => getComputedStyle(h).fontFamily),
    /Nunito/,
  );
  await shot("home");
  await press("garage");
  await page.waitForSelector("#preview");
  const pose = (ms) =>
    page.evaluate(async (ms) => {
      window.spin = ms;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const canvas = document.getElementById("preview");
      const rgba = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0;
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i]) count++;
      return count;
    }, ms);
  for (let i = 0; i < 6; i++) {
    const first = await pose(0);
    assert.ok(first > 15000);
    await shot("garage" + i);
    for (const t of [3750, 7500, 11250]) await pose(t);
    const last = await pose(15000);
    console.log("silhouette", i, first, last);
    assert.ok(Math.abs(last - first) < first * 0.001);
    await press("forward");
  }
  const count = await page.evaluate(() => {
    const { rig, equipment } = window,
      car = rig.car;
    const sets = Array.from({ length: 256 }, (_, mask) =>
      Array.from({ length: 8 }, (_, i) => i).filter((i) => mask & (1 << i)),
    );
    let count = 0;
    for (let vehicle = 0; vehicle < 6; vehicle++)
      for (const kit of sets)
        for (let bits = 0; bits < 256; bits++) {
          const mods = sets[bits % 128],
            hat = bits >= 128;
          rig.configure({ vehicle, kit, mods, hat });
          if (
            car.chains.visible !== kit.includes(0) ||
            car.lamps.visible !== kit.includes(7) ||
            car.cage.visible !== kit.includes(6) ||
            car.garland.visible !== (mods.includes(3) || mods.includes(6)) ||
            rig.driver.cap.visible !== hat ||
            car.tracks.visible !== (vehicle === 2) ||
            car.jets.visible ||
            car.canopy.visible !== (vehicle === 1) ||
            car.variants.filter((g) => g.visible).length !== 1 ||
            !car.variants[vehicle].visible
          )
            throw Error("Accessory state leaked");
          count++;
        }
    rig.configure(equipment);
    return count;
  });
  assert.equal(count, 393216);
  console.log(count, "garage configurations");
  await press("tab3");
  for (const id of [0, 1, 2, 3, 4, 5, 0]) await press("a" + id);
  await shot("gear");
  const save = await page.evaluate(() =>
    JSON.parse(localStorage["jurko-rally"]),
  );
  assert.equal(save.money, 3000 - 160 - 260 - 180 - 360 - 300 - 220);
  assert.deepEqual(save.gear, [1, 4, 5, 0]);
  assert.equal(save.version, 6);
  assert.equal(save.level, 16);
  await press("back");
  await press("gear");
  await press("reduced");
  await press("back");
  await press("garage");
  assert.equal(await pose(0), await pose(3750));
  await press("back");
  await press("gear");
  await press("reduced");
  await press("back");
  await press("play");
  for (const [i, samples] of [
    [2, [54, 371, 490]],
    [13, [492, 554, 1114]],
    [14, [900, 1186]],
  ]) {
    await press("chapter" + Math.floor(i / 4));
    await press("track" + i);
    await press("start");
    await page.waitForSelector("#km");
    for (const d of samples) {
      await page.evaluate((d) => {
        const r = window.rally;
        Object.assign(r, {
          d,
          y: r.track.height(d),
          x: 0,
          vd: 0,
          vx: 0,
          yaw: 0,
          pitch: Math.atan(r.track.grade(d)),
          time: 10,
          eventTime: 12,
        });
      }, d);
      await shot(i + "-" + d);
    }
    await press("pause");
    await press("play");
    if (i === 2) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setTouchEmulationEnabled", {
        enabled: true,
        maxTouchPoints: 3,
      });
      await page.setViewportSize({ width: 844, height: 390 });
      await press("home");
      await shot("touch-home");
      await press("garage");
      await shot("touch-garage");
      await press("back");
      await press("play");
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
