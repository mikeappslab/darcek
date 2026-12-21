import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const out = process.env.SHOTS || "/tmp/jurko-graphics";
mkdirSync(out, { recursive: true });
const url = process.env.URL || "http://127.0.0.1:5173/";
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.setDefaultTimeout(75000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (e) => {
    if (
      e.type() === "error" ||
      e.text().includes("fallback") ||
      e.text().includes("procedural")
    ) {
      errors.push(e.text().slice(0, 1000));
      console.error(e.text().slice(0, 1200));
    }
  });
  await page.addInitScript((q) => {
    let seed = 79;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    if (!localStorage["jurko-rally"])
      localStorage.setItem(
        "jurko-rally",
        JSON.stringify({
          en: true,
          version: 7,
          seen: true,
          level: 15,
          vehicle: 0,
          quality: q,
          garage: [0, 1, 2, 3, 4, 5],
          reduced: true,
          sound: false,
        }),
      );
  }, process.env.QUALITY || "high");
  if (url.startsWith("file:")) {
    await page.context().setOffline(true);
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
  } else {
    await page.route("**/game.ts*", async (route) => {
      const response = await route.fetch();
      let js = (await response.text())
        .replace(
          /(run = new Run\([^;]+;)/,
          `$1
 window.sample=async(d)=>{
 const gl=renderer.getContext()
 const ext=gl.getExtension("EXT_disjoint_timer_query_webgl2")
 const timer=ext?gl.createQuery():null
 if(timer)gl.beginQuery(ext.TIME_ELAPSED_EXT,timer)
 
 const t=performance.now()
 if(d<0)d=run.track.event-32
 
 run.d=d;run.y=run.track.ground(0,d);run.time=2.2;run.road=run.track.road(d);instant=true;draw(0);hud()
 const cpuMs=performance.now()-t
 let gpuMs=null
 if(timer){
  gl.endQuery(ext.TIME_ELAPSED_EXT)
  for(let i=0;i<60&&!gl.getQueryParameter(timer,gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(r=>requestAnimationFrame(r))
  if(gl.getQueryParameter(timer,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(ext.GPU_DISJOINT_EXT))gpuMs=gl.getQueryParameter(timer,gl.QUERY_RESULT)/1e6
  gl.deleteQuery(timer)
 }
 return {cpuMs,gpuMs,memory:{...renderer.info.memory},stats:{...renderer.info.render}}
 
 }
 window.stage=i=>{const t0=performance.now();start(i,settings);document.querySelector(".stageName").firstChild.textContent=(i+1)+" · "+t(run.track.spec.name);return performance.now()-t0}
 `,
        )
        .replace("if (paused) return;", "if (paused || window.freeze) return;");
      await route.fulfill({ response, body: js });
    });
  }
  await page.goto(url);
  const click = (id) =>
    page
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  const shot = async (n) => {
    await page.waitForTimeout(150);
    await page.screenshot({ path: out + "/" + n + ".jpg", quality: 89 });
  };
  await click("gear");
  await click("graphics");
  await shot("settings");
  await click("quality-low");
  await click("fx-shafts");
  await page.reload();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage["jurko-rally"]),
  );
  assert.equal(saved.quality, "low");
  assert.equal(saved.visual.shafts, false);
  await click("gear");
  await click("graphics");
  await click("fx-shafts");
  await click("quality-" + (process.env.QUALITY || "high"));
  await click("back");
  await click("back");
  await click("garage");
  await page.locator("#preview").waitFor();
  for (let i = 0; i < (process.env.ALL ? 6 : 1); i++) {
    if (i) {
      await click("forward");
      await page.waitForTimeout(360);
    }
    await shot("vehicle" + i);
  }
  if (process.env.ALL) {
    await click("tab4");
    await click("axle1");
    await click("size0");
    await click("axle0");
    await click("size2");
    for (let i = 0; i < 7; i++) {
      await click("tyre" + i);
      await shot("tyre" + i);
    }
  }
  await click("back");
  await click("play");
  await click("chapter0");
  await click("track0");
  await click("start");
  await page.locator("#km").waitFor();
  await shot("chase");
  await page.keyboard.press("c");
  await shot("cockpit");
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage["jurko-rally"]).cockpit),
    true,
  );
  await click("camera");
  if (!url.startsWith("file:")) {
    await page.evaluate(() => (window.freeze = true));
    for (let i = 0; i < (process.env.ALL ? 16 : 1); i++) {
      console.log(
        i,
        JSON.stringify(
          await page.evaluate(async (i) => {
            const loadMs = i ? window.stage(i) : 0;
            return { loadMs, ...(await window.sample(i ? -1 : 64)) };
          }, i),
        ),
      );
      await shot("stage" + i);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
