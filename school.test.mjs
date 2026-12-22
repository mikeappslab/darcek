import { chromium } from "playwright";
import assert from "node:assert/strict";
import { lessons, notebook, generate } from "./learning.ts";
export async function solve(page, m, guided = false, shots = false) {
  const act = async (id) =>
    page
      .locator('[data-act="' + id + '"]')
      .first()
      .click();
  const id = async (id) =>
    page
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  await id("learn" + m);
  for (let step = 0; step < lessons[m].length; step++) {
    const task = await page.evaluate(
      (m) => JSON.parse(localStorage["jurko-rally"]).learning.sessions[m].task,
      m,
    );
    const { answers: a, options: o, kind: k } = task;
    if (guided) await act("help");
    if (
      shots &&
      (step === 0 || k === "clock" || k === "star" || k === "pipe")
    ) {
      await page.waitForSelector(".diorama canvas", { state: "attached" });
      await page.waitForTimeout(330);
      await page.screenshot({
        path: "/tmp/mission-" + m + "-" + step + ".jpg",
      });
    }
    if (k === "number") {
      for (const v of a[0]) await act("n" + v);
      await act("ok");
    }
    if (k === "load") {
      for (let j = 0; j < +a[0]; j++) await act("n1");
      await act("ok");
    }
    if (k === "clock" || k === "coins") {
      let value = +a[0];
      for (let j of k === "clock" ? [60, 15] : [200, 100, 50, 20]) {
        while (value >= j) {
          await act("n" + j);
          value -= j;
        }
      }
      await act("ok");
    }
    if (k === "choice") await act("p" + o.indexOf(a[0]));
    if (k === "memory")
      for (const v of a) {
        await act("p" + o.indexOf(v));
        await act("p" + o.lastIndexOf(v));
      }
    if (k === "repeat") {
      await act("hide");
      for (const v of a) await act("p" + o.indexOf(v));
    }
    if (["sort", "star"].includes(k)) {
      for (let i = 0; i < a.length; i++) {
        await act("p" + o.indexOf(a[i]));
        await act("s" + i);
      }
    }
    if (k === "pipe") {
      for (let i = 0; i < a.length; i++)
        for (
          let n = 0;
          n < ("┌┐┘└".indexOf(a[i]) - "┌┐┘└".indexOf(o[i]) + 4) % 4;
          n++
        )
          await act("p" + i);
      await act("ok");
    }
    await act("next");
  }
  await id("leave");
}
if (import.meta.main) {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1000, height: 650 },
    });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await page.addInitScript(
      (learning) => {
        if (!localStorage["jurko-rally"])
          localStorage.setItem(
            "jurko-rally",
            JSON.stringify({
              version: 4,
              level: 16,
              seen: true,
              money: 70,
              reduced: true,
              en: false,
              learning,
            }),
          );
      },
      {
        ...notebook(),
        sessions: {
          0: {
            id: "load",
            step: 0,
            task: generate("load", 0),
            mistakes: 0,
            help: false,
          },
        },
      },
    );
    await page.goto(process.env.URL || "http://127.0.0.1:5173/");
    const id = async (id) =>
      page
        .locator('[data-id="' + id + '"]')
        .first()
        .click();
    await id("play");
    await id("chapter0");
    await id("stop0");
    await id("learn0");
    for (let j = 0; j < 3; j++) await page.locator('[data-act="ok"]').click();
    await page.waitForSelector(".guide");
    const saved = await page.evaluate(
      () => JSON.parse(localStorage["jurko-rally"]).learning.sessions[0],
    );
    await page.reload();
    await id("play");
    assert.deepEqual(
      await page.evaluate(
        () => JSON.parse(localStorage["jurko-rally"]).learning.sessions[0],
      ),
      saved,
    );
    for (let i = 0; i < 8; i++) {
      await id("chapter" + Math.floor(i / 2));
      await id("stop" + i);
      if (i === 4) await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(360);
      if (i === 0 || i === 6)
        await page.screenshot({ path: "/tmp/j7-map" + i + ".jpg" });
      await solve(page, i, i === 1, true);
      console.log("solved", i);
    }
    const read = () =>
      page.evaluate(() => JSON.parse(localStorage["jurko-rally"]));
    assert.equal((await read()).money, 1090);
    assert.ok((await read()).owned.includes(7));
    await id("chapter0");
    await id("stop0");
    await solve(page, 0);
    assert.equal((await read()).money, 1090);
    await id("journal");
    await page.waitForTimeout(380);
    await page.screenshot({ path: "/tmp/j7-diary.jpg" });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
