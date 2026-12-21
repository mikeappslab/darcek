import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "/tmp/kyviews";
mkdirSync(out, { recursive: true });
const server = await createServer({
  root: process.env.ROOT || process.cwd(),
  cacheDir: out + "/cache",
  server: {
    hmr: false,
    watch: null,
    host: "127.0.0.1",
    port: 5193,
    fs: { allow: [process.cwd(), process.env.ROOT || process.cwd(), out] },
  },
});
await server.listen();
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 576 } });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (e) => {
    if (e.type() === "error") {
      errors.push(e.text().slice(0, 500));
      console.error(e.text().slice(0, 500));
    }
  });
  await p.addInitScript(() => {
    let seed = 79;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    localStorage["jurko-rally"] = JSON.stringify({
      en: true,
      version: 7,
      quality: "low",
      vehicle: 0,
      seen: true,
      level: 0,
      sound: false,
      garage: [0, 1, 2, 3, 4, 5],
    });
  });
  await p.route("**/game.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replaceAll("requestAnimationFrame(frame);", "")
      .replace(
        /(run = new Run\([^;]+;)/,
        `$1
window.capture=([id,full,s,cab])=>{
 const drive=id===2?"quiet":undefined;
 if(run.track.id!==id||run.track.practice!==full)start(id,{...settings,quality:"low",vehicle:0,trial:false,gear:[],cockpit:cab},false,full,-1,drive);
 settings.cockpit=cab;
 const r=run,tr=r.track;
 r.d=tr.mappedDrive?tr.mappedDrive.station(s):s;
 r.time=2.7;r.vd=14;r.rpm=2650;r.driveGear=3;r.y=tr.ground(0,r.d);r.pitch=Math.atan(tr.grade(r.d));r.road=tr.road(r.d);
 instant=true;draw(.016);
 return [renderer.domElement.toDataURL('image/jpeg',.91),renderer.info.render.calls,renderer.info.render.triangles]
}`,
      );
    await route.fulfill({ response, body });
  });
  await p.goto(server.resolvedUrls.local[0]);
  for (const id of ["play", "start"])
    await p
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  await p.locator("#km").waitFor();
  for (const [id, full] of [
    [0, false],
    [1, false],
    [2, true],
    [2, false],
  ]) {
    for (const d of id === 0
      ? [23, 102]
      : id === 1
        ? [260]
        : [0, 1500, 3370, 8830, 10644, 10750, 10768]) {
      for (const cab of id === 2 ? [true, false] : [id === 0]) {
        const [src, calls, tri] = await p.evaluate(
          (a) => window.capture(a),
          [id, full, d, cab],
        );
        const name = [
          id,
          full ? "full" : "short",
          d,
          cab ? "cab" : "chase",
        ].join("-");
        writeFileSync(
          out + "/" + name + ".jpg",
          Buffer.from(src.split(",")[1], "base64"),
        );
        console.log(name, calls, tri);
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
