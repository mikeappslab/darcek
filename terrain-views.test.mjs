import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "/tmp/j-road-after";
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
window.capture=async([key,id,station,blade,view,v,quality,profile])=>{
 const started=performance.now();
 await assets.prepare(v,quality);
 start(id,{...settings,quality,mode:1,vehicle:v,kit:[],gear:blade<0?[]:[blade],mods:[],setups:{},reduced:view==="reduced",cockpit:view==="cab"});
 const r=run,tr=r.track;
 if("bladeLift" in r){r.lowering=true;r.bladeLift=0;}
 r.time=2.7;r.vd=14;r.rpm=2650;r.driveGear=3;
 const pass=()=>{for(let i=0;i<=105;i++){
  r.d=station-(105-i)*14/60;
  if(key==="gap"&&i===78&&"bladeLift" in r){r.lowering=false;r.bladeLift=0}
  if(key==="gap"&&i>=78&&"bladeLift" in r)r.bladeLift=Math.min(1,(i-78)/27);
  r.time+=1/60;r.road=tr.road(r.d);r.y=tr.ground(0,r.d);r.pitch=Math.atan(tr.grade(r.d));
  r.wheels.forEach(w=>{w.contact=true;w.spin+=.16});
  level.masks[0].step(r);level.spray?.step(r,level.masks[0],settings.reduced);
 }};
 if(key==="second")pass();
 pass();
 if(key==="refill")level.masks[0].age?.(tr,station,60*90);
 level.masks[0].flush?.();
 instant=true;draw(.016);
 if(view==="angle"||view==="back"){
  const face=view==="angle";
  camera.position.copy(car.a.localToWorld(camera.position.set(...(face?[5.4,4.2,-7.2]:[2.62,4.45,7.23]))));
  camera.lookAt(car.a.localToWorld(camera.position.clone().set(0,.68,face?-1.35:1.55)));
  camera.fov=52;camera.updateProjectionMatrix();dome.position.copy(camera.position);snow.position.copy(camera.position);
  pipeline.render(scene,camera,0,id);
 }
 const capture=[renderer.domElement.toDataURL('image/jpeg',.92),renderer.info.render.calls,scene.fog.far];
 if(profile){
   const times=[],gl=renderer.getContext(),pixel=new Uint8Array(4),load=performance.now()-started;
   for(let j=0;j<7;j++){
    const start=performance.now();
    advance(1/60);draw(1/60,1);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(j)times.push(+(performance.now()-start).toFixed(1))
   }
   capture.push({load:Math.round(load),times,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,...renderer.info.memory});
 }
 return capture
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
  for (const [key, id, d, blade, view, v = 0, q = "medium"] of [
    ["gap", 0, 103, 3, "back"],
    ["refill", 13, 745, 3, "back", 0, "high"],
    ["quarry", 8, 146, -1, "chase", 0, "high"],
    ["quarryCab", 8, 146, -1, "cab", 0, "high"],
    ["villageCab", 0, 103, 0, "cab", 0, "high"],
    ["untouched", 0, 103, -1, "back"],
    ["light", 0, 103, 0, "back"],
    ["heavy", 0, 103, 3, "back"],
    ["second", 0, 103, 3, "back"],
    ["spray", 0, 103, 3, "angle"],
    ["highway", 7, 165, 3, "chase", 1, "high"],
    ["forest", 2, 91, 0, "back", 1, "high"],
    ["snow", 2, 91, 0, "angle", 1, "high"],
    ["deep", 9, 141, 3, "back", 2, "high"],
    ["mud", 1, 253, -1, "back", 4, "high"],
    ["farm", 1, 244, -1, "chase", 1],
    ["gravel", 3, 242, -1, "cab"],
    ["storm", 13, 745, 3, "chase", 0, "high"],
    ["cab", 13, 745, 3, "cab", 0, "high"],
    ["reduced", 13, 745, 3, "reduced", 0, "low"],
    ["twilight", 15, 510, 0, "chase", 0, "medium"],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(key))
      continue;
    const [jpeg, calls, far, stats] = await p.evaluate(
      (params) => window.capture(params),
      [
        key,
        id,
        d,
        blade,
        view,
        v,
        process.env.QUALITY || q,
        !!process.env.PROFILE,
      ],
    );
    writeFileSync(
      out + "/" + key + ".jpg",
      Buffer.from(jpeg.split(",")[1], "base64"),
    );
    console.log(key, calls, far.toFixed(1), stats ? JSON.stringify(stats) : "");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
