import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const encounters = process.env.ENCOUNTERS === "1";
const previews = process.env.PREVIEWS === "1";
const out = process.env.SHOTS || "/tmp/rally-landscape";
mkdirSync(out, { recursive: true });
const server = await createServer({
  root: process.env.ROOT || process.cwd(),
  cacheDir: out + "/cache",
  server: {
    hmr: false,
    watch: null,
    host: "127.0.0.1",
    port: Number(process.env.PORT || 5207),
    fs: { allow: [process.cwd(), process.env.ROOT || process.cwd(), out] },
  },
});
await server.listen();
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: previews
      ? { width: 1024, height: 576 }
      : { width: 640, height: 360 },
  });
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
window.capture=(stage,qualityName,previews,encounters)=>{
 const drive=stage===17?"festive":undefined;
 const id=drive?2:stage-1;
 start(id,{...settings,quality:qualityName,vehicle:0,trial:false,gear:[],cockpit:false},false,false,-1,drive);
 const r=run,main=r.track,alt=main.shortcut;
 const sheet=document.createElement("canvas");
 sheet.width=4*384;
 const points=[[main,main.fork-38],[main,main.bridge-30],[alt,alt.bridge-36],[alt,alt.bridge+10],[main,main.merge+18],[main,main.jump-28],[main,main.length-65],[main,main.event-35]];
 if(drive)for(const d of [560,1080,1800,2010,2450,2520,2820,2910])points.push([main,d]);
 if(drive)for(const d of [2445,2520,2820,2910])points.push([main,d,true]);
 if(encounters){
   points.length=0;
   for(const kind of ["family","dog","deer","rabbit","birds","plough","family","dog"]){
     const scene=level.life.scenes.find(s=>s.kind===kind);
     if(!scene)throw Error("Missing "+kind);
     points.push([main,scene.d-(kind==="deer"?29:kind==="birds"?16:12),false,scene]);
   }
 }
 sheet.height=216*points.length/4;
 const ctx=sheet.getContext("2d"),metrics=[],frames=[];
 points.forEach(([tr,d,clear,scene],i)=>{
 if(clear)tr.weather=()=>0;
 settings.reduced=!!(drive && d===2010);
 settings.cockpit=encounters?i>=6:i%3===0;
 r.track=tr;r.d=d;r.time=2.7;r.vd=14;r.rpm=2650;r.driveGear=3;r.y=tr.ground(0,d);r.pitch=Math.atan(tr.grade(d));r.road=tr.road(d);
 if(scene){
   r.time=15+i*3;
   scene.alert=r.time-({deer:.85,rabbit:.27,plough:2.72}[scene.kind]??.57);
   scene.progress=0;
 }
 instant=true;draw(.016);
 ctx.drawImage(renderer.domElement,i%4*384,Math.floor(i/4)*216,384,216);
 if(previews && drive && [560,2450,2520].includes(d)) frames.push([d,!!clear,renderer.domElement.toDataURL("image/jpeg",.94)]);
 metrics.push([d,renderer.info.render.calls,renderer.info.render.triangles]);
 });
 return [sheet.toDataURL("image/jpeg",.9),metrics,frames]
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
  for (const stage of (
    process.env.STAGES || "17,4,9,12,13,14,16,1,2,3,5,6,7,8,10,11,15"
  )
    .split(",")
    .map(Number)) {
    const [src, metrics, frames] = await p.evaluate(
      ([stage, q, previews, encounters]) =>
        window.capture(stage, q, previews, encounters),
      [stage, process.env.QUALITY || "low", previews, encounters],
    );
    writeFileSync(
      out + "/" + stage + ".jpg",
      Buffer.from(src.split(",")[1], "base64"),
    );
    for (const [d, clear, frame] of frames)
      writeFileSync(
        out + "/" + d + (clear ? "-clear" : "") + ".jpg",
        Buffer.from(frame.split(",")[1], "base64"),
      );
    console.log(stage, JSON.stringify(metrics));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
