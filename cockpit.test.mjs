import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "/tmp/j-cab-after";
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
    if (e.type() === "error") console.error(e.text().slice(0, 200));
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
window.capture=async([v,key,id])=>{
 const exterior=/^(guard|side|rear|turn)/.test(key), tyre=Number(key.slice(5)), quality=key.startsWith("grade")?key.slice(5):/^(night|cab|road|woods|pickup)/.test(key)||key==='guard6'?'high':'low';
 await assets.prepare(v,quality);
 const a={tyre,size:tyre===0?1:2};
 start(id,{...settings,quality,mode:1,vehicle:v,kit:key.startsWith("guard")?[0,1,7]:[],gear:exterior&&tyre===5?[4]:key==="swarm"?[3]:key==="side"?[]:[1],mods:[],setups:key.startsWith("guard")?{[v]:[a,a]}:{},reduced:key==='reduced',cockpit:!exterior&&!key.startsWith("road")&&!key.startsWith("woods")});
 const r=run,tr=r.track;
 r.d=44;
 lamps=!key.includes("Off")&&sky>=2;
 if(key.startsWith('pickup')) {if(key==="pickup3")r.track=tr.shortcut;const p=r.track.prizes.find(p=>p.type===+key.slice(6));r.d=p.d-2.65;r.x=p.x}
 if(key.startsWith("woods")){r.d=565-47;r.x=0}

 if(key.startsWith("grade")){
  if(quality==="ultra")r.d=tr.fork-8;
  else if(quality==="medium")for(let j=25;j<tr.length-1;j++){if(tr.grade(j)<tr.grade(r.d))r.d=j}
  else if(quality==="low")for(let j=25;j<tr.length-1;j++){if(tr.grade(j)>tr.grade(r.d))r.d=j}
  else if(quality==="auto")for(let j=25;j<tr.length-1;j++){if(tr.height(j)>tr.height(r.d))r.d=j}
 }
 if(key==='climb'||key==='descent'){
  const direction=key==='climb'?1:-1;
  for(let i=40;i<650;i++) if(direction*tr.grade(i)>direction*tr.grade(r.d))r.d=i;
 }
 r.time=2.7;r.vd=13;r.rpm=2650;r.driveGear=3;
 r.turn=key==='lock'||exterior?1:key==='reduced'?-1:0;
 r.roll=-r.turn*.092;
 r.road=r.track.road(r.d);r.y=r.track.ground(r.x,r.d);r.pitch=Math.atan(r.track.grade(r.d));
 if(key==='jump'){r.y+=2;r.pitch=.13;r.air=true}
 if(key==='landing'||exterior){r.land=.14;r.wheels.forEach(w=>{w.compression=.27;w.spin=.68})}
 if(exterior)r.dent=1;
 if(key==="side"||key==="rear"){r.roll=r.turn=r.land=r.dent=0;r.wheels.forEach(w=>w.compression=0)}
 if(key.startsWith("woods")){for(let i=0;i<+key.slice(5);i++){r.vd=14;advance(1/60);r.x=r.yaw=r.vx=0}}

 if(key==='swarm'){
 const o=tr.hazards.find(o=>o.kind==='sleepy'&&!o.broken);
 r.time=1;r.d=o.d-1.6;r.x=o.x+.65*Math.sin(r.time*r.profile.pace+o.d);r.y=tr.height(r.d);
 for(let i=0;i<5;i++)advance(1/60);
 if(!r.zombieCoins)throw Error('Missing impact');
 }
 instant=true;draw(.016);
 if(key.startsWith("grade")){
   if(pipeline.profile.rank!==({low:0,medium:1,auto:1,high:2,ultra:3})[quality]||
      !lamp.visible||rig.second.visible!==(pipeline.profile.rank>=2)||rig.beams.visible!==(pipeline.profile.rank>0)||level.masks[0].reach.value!==37)throw Error("Preset lighting mismatch");
 }
 if(exterior){
 camera.position.copy(car.a.localToWorld(camera.position.set(...(key==="side"?[7,3,-2]:key==="rear"?[2,3,7]:[5.2,3.54,3.42]))));
 camera.lookAt(car.a.localToWorld(camera.position.clone().set(.3,1.57,.18)));
 camera.fov=tyre===5?56:48;camera.updateProjectionMatrix();pipeline.render(scene,camera,0,id);
 }
 return renderer.domElement.toDataURL('image/jpeg',.91)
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
  for (const [key, id] of Object.entries({
    side: 3,
    rear: 3,
    turn: 3,
    woods60: 2,
    woods106: 2,
    woods136: 2,
    ...Object.fromEntries(
      Array.from({ length: 7 }, (_, i) => ["pickup" + i, i === 6 ? 15 : 0]),
    ),
    ...Object.fromEntries(
      [0, 7, 10, 14, 15].flatMap((id) =>
        ["cabOn", "cabOff", "roadOn", "roadOff"].map((k) => [k + id, id]),
      ),
    ),
    gradelow: 15,
    grademedium: 15,
    gradeauto: 15,
    gradehigh: 0,
    gradeultra: 0,
    straight: 0,
    lock: 0,
    jump: 0,
    landing: 0,
    reduced: 0,
    guard0: 3,
    guard3: 3,
    guard5: 3,
    guard6: 3,
    climb: 3,
    descent: 3,
    night: 14,
    blizzard: 13,
    swarm: 9,
    mobile: 0,
  })) {
    if (
      !process.env.ONLY &&
      !process.env.WINTER &&
      /^(side|rear|turn|woods|pickup|cab|road|grade)/.test(key)
    )
      continue;
    if (
      process.env.WINTER &&
      !/^(side|rear|turn|woods|pickup|cab|road)/.test(key)
    )
      continue;
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(key))
      continue;
    if (key === "mobile") await p.setViewportSize({ width: 390, height: 844 });
    for (let v = 0; v < 6; v++) {
      if (process.env.WINTER && v && !/^(side|rear|turn)/.test(key)) continue;
      if (process.env.VEHICLES && !process.env.VEHICLES.includes(String(v)))
        continue;
      const jpeg = await p.evaluate(
        (params) => window.capture(params),
        [v, key, id],
      );
      writeFileSync(
        out + "/" + key + v + ".jpg",
        Buffer.from(jpeg.split(",")[1], "base64"),
      );
      console.log(key, v);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
