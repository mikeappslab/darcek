import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 930, height: 540 },
    hasTouch: true,
  });
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await page.route("**/game.ts*", async (route) => {
    const res = await route.fetch();
    let js = await res.text();
    js = js
      .replace(/filmTime \+= dt;/, "filmTime = window.sample ?? filmTime+dt;")
      .replace(/(run = new Run\([^;]+;)/, "$1 window.rally=run;");
    await route.fulfill({ response: res, body: js });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  let click = (id) => page.locator('[data-id="' + id + '"]').click();
  let shot = async (n) => {
    await page.evaluate((i) => (window.sample = i), n);
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r(1))),
        ),
    );
    await page.screenshot({ path: "/tmp/film" + n + ".jpg" });
    console.log(n);
  };
  await click("play");
  await shot(0);
  await click("start");
  await page.locator(".movie").waitFor();
  for (let n of [3, 8, 14, 17, 23, 29, 35, 41]) await shot(n);
  await click("skip");
  await shot(43);
} finally {
  await browser.close();
}
