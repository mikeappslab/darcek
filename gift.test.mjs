import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5198 },
});
await server.listen();
const browser = await chromium.launch();
try {
  for (const [name, viewport, reducedMotion] of [
    ["portrait", { width: 390, height: 844 }, "no-preference"],
    ["landscape", { width: 844, height: 390 }, "no-preference"],
    ["reduced", { width: 1100, height: 690 }, "reduce"],
  ]) {
    const page = await browser.newPage({
      viewport,
      reducedMotion,
      hasTouch: name === "portrait",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(server.resolvedUrls.local[0]);
    const gift = page.getByRole("button", { name: "Pre Jurka – Otvor darček" });
    await gift.waitFor();
    await page.waitForFunction(
      () =>
        document
          .querySelector("#gift-intro")
          .shadowRoot.querySelector("button")
          .getAttribute("aria-disabled") === null,
    );
    assert.equal(
      await page.locator("#ui").evaluate((element) => element.inert),
      true,
    );
    const hint = await page.locator("#gift-intro span").boundingBox();
    assert(hint.y >= 0 && hint.y + hint.height <= viewport.height);
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/gift-" + name + ".png",
      });
    const start = Date.now();
    if (name === "portrait") await gift.tap();
    else if (name === "landscape") await gift.click();
    else await page.keyboard.press("Enter");
    await gift.evaluate((element) => element.click()).catch(() => {});
    if (name !== "reduced" && process.env.SHOTS) {
      await page.waitForTimeout(600);
      await page.screenshot({
        path: process.env.SHOTS + "/gift-" + name + "-opening.png",
      });
    }
    await page.locator("#gift-intro").waitFor({ state: "detached" });
    const elapsed = Date.now() - start;
    assert(elapsed >= (name === "reduced" ? 150 : 1500));
    assert.equal(
      await page.locator("#ui").evaluate((element) => element.inert),
      false,
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("jurko.gift.v1")),
      "1",
    );
    assert.deepEqual(errors, []);
    await page.locator('[data-id="play"]').click();
    assert.equal(
      await page
        .locator("#ui")
        .evaluate((element) => element.classList.contains("play")),
      true,
    );
    await page.reload();
    assert.equal(await page.locator("#gift-intro").count(), 0);
    console.log(name, elapsed, "ms");
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
