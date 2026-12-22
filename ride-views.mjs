import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const server = await createServer({
  server: { watch: null, hmr: false, host: "127.0.0.1", port: 5236 },
});
await server.listen();
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(String(e.stack).slice(0, 400));
  });
  p.on("console", (e) => {
    if (e.text().startsWith("render ")) console.log(e.text());
    if (e.type() === "error") errors.push(e.text().slice(0, 400));
  });
  await p.addInitScript(() => {
    localStorage["jurko-rally"] ??= JSON.stringify({
      en: false,
      version: 7,
      quality: "low",
      sound: false,
      seen: true,
    });
  });
  await p.route("**/game.ts*", async (req) => {
    const res = await req.fetch();
    await req.fulfill({
      response: res,
      body: (await res.text()).replaceAll("requestAnimationFrame(frame);", ""),
    });
  });
  await p.route("**/freeRide.ts*", async (req) => {
    const res = await req.fetch();
    const body = (await res.text()).replace(
      /driver = new Driver/,
      "window.testRide={frame,action,world,r,s,pipeline,sun,scene,step,driver:()=>driver};driver = new Driver",
    );
    await req.fulfill({ response: res, body });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.locator("[data-id=free]").click();
  await p.waitForSelector("#trip");
  const blocks = await p.evaluate(async () => {
    const { roads, Driver, restore, dist } = await import("/trails.ts");
    const { equipment, locker } = await import("/trailers.ts");
    const d = new Driver(
      restore(undefined, 0, equipment(locker(), 2)),
      [],
      [],
      undefined,
      testRide.world.blocked,
    );
    d.r.tow.loaded = true;
    const blocks = [];
    for (const [i, edge] of roads.entries())
      for (const way of [1, -1]) {
        const path = way > 0 ? edge.points : edge.points.slice().reverse();
        const a = path[0],
          b = path[1],
          yaw = Math.atan2(b.x - a.x, a.z - b.z);
        Object.assign(d.r, { x: a.x, z: a.z, yaw, tail: yaw });
        d.v = d.turn = d.slip = 0;
        let j = 1;
        for (let f = 0; f < 8000 && j < path.length; f++) {
          const q = path[j],
            angle = Math.atan2(q.x - d.r.x, d.r.z - q.z) - d.r.yaw;
          const steer = Math.max(
            -1,
            Math.min(1, Math.atan2(Math.sin(angle), Math.cos(angle)) * 2),
          );
          d.step(1 / 60, d.v < 8 ? 1 : 0, steer, false);
          if (dist(q, d.r) < 4.4) j++;
        }
        if (j < path.length) blocks.push([i, way, j, d.r.x, d.r.z]);
      }
    return blocks;
  });
  console.log("Roads blocked", blocks);
  for (const [q, x, z, yaw] of [
    ["low", 0, 347, 0],
    ["medium", 346, 140, 0],
    ["high", -263, 165, 0.13],
    ["ultra", -85, -392, 2.7],
    ["cab", 0, 347, 0],
  ]) {
    const data = await p.evaluate(
      ({ q, x, z, yaw }) => {
        const { s, pipeline, scene, sun, r, frame } = testRide;
        s.cockpit = q === "cab";
        s.quality = s.cockpit ? "low" : q;
        pipeline.configure(s, scene, sun);
        pipeline.resize(innerWidth, innerHeight);
        Object.assign(r, { x, z, yaw, tail: yaw });
        testRide.driver().sample();
        const begin = performance.now();
        frame(0.05);
        const gl = document.querySelector("body>canvas").getContext("webgl2");
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        console.log("render", q, Math.round(performance.now() - begin));
        return document
          .querySelector("body>canvas")
          .toDataURL("image/jpeg", 0.9);
      },
      { q, x, z, yaw },
    );
    writeFileSync(
      "/tmp/ride-" + q + ".jpg",
      Buffer.from(data.split(",")[1], "base64"),
    );
    console.log(q);
  }
  // Cross a streaming boundary eastward with the plough. Check both channels
  // on either side of the shared edge and make sure revisiting a tile keeps them.
  const marks = await p.evaluate(async () => {
    const { driver, world, r } = testRide,
      d = driver();
    const { ValleySnow } = await import("/valleySnow.ts");
    const mask = new ValleySnow();
    const run = d.run;
    const old = run.gear;
    run.gear = [0];
    run.lowering = true;
    run.bladeLift = 0;
    run.yaw = Math.PI / 2;
    run.vx = 7;
    run.vd = 0;
    run.d = 268;
    for (let i = 0; i < 80; i++) {
      run.x = 42 + i * 0.15;
      mask.stamp(run);
    }
    const values = [47.75, 48, 48.25].map((x) => [
      mask.read(x, -268, 3),
      mask.read(x, -267, 0),
    ]);
    run.gear = old;
    run.lowering = false;
    d.v = 0;
    d.sample();
    return values;
  });
  console.log("Plough and tyre channels across tile edge", marks);
  assert.ok(marks.every(([plough, tyre]) => plough && tyre));
  const result = await p.evaluate(async () => {
    const { r, s, action, step, driver } = testRide,
      { stops, jobs } = await import("/trails.ts");
    s.quality = "low";
    const results = [];
    for (const id of [3, 3, 7, 0, 1, 2, 4, 5, 6]) {
      action("take" + id);
      if (id === 4) r.found = [2];
      const start = s.money;
      for (const n of jobs[id].via) {
        Object.assign(r, { x: stops[n].x, z: stops[n].z, yaw: 0, tail: 0 });
        if (id === 5 && r.trip.leg) {
          const { drifts } = await import("/trails.ts");
          for (const p of drifts) {
            // The blade must now displace the drift to earn credit.
            Object.assign(r, { x: p.x, z: p.z + 7, yaw: 0 });
            driver().sample();
            driver().v = 8;
            for (let frame = 0; frame < 42; frame++) step(1 / 60);
          }
          Object.assign(r, { x: stops[n].x, z: stops[n].z });
        }
        driver().v = 0;
        action("act");
        step(4);
      }
      results.push([
        s.money - start,
        !r.trip,
        JSON.parse(localStorage["jurko-rally"]).money === s.money,
      ]);
    }
    return results;
  });
  // Follow the entire timber route in one rig. Reload on the hill and after payment.
  const begin = await p.evaluate(async () => {
    const { roads } = await import("/trails.ts");
    const { r, action, step, s } = testRide;
    action("take3");
    const [a, b] = roads[7].points;
    const yaw = Math.atan2(b.x - a.x, a.z - b.z);
    Object.assign(r, { x: a.x, z: a.z, yaw, tail: yaw });
    action("act");
    step(4);
    action("recover");
    return [s.money, r.trip.condition, r.tow.loaded];
  });
  async function reopen() {
    await p.reload();
    await p.locator("[data-id=free]").click();
    await p.waitForSelector("#trip");
    return p.evaluate(() => [
      testRide.s.money,
      testRide.r.trip?.condition,
      testRide.r.tow?.loaded,
    ]);
  }
  assert.deepEqual(await reopen(), begin);
  const finish = await p.evaluate(async () => {
    const { r, action, driver, step, s } = testRide;
    const { roads, dist, canTransfer } = await import("/trails.ts");
    const d = driver(),
      path = roads.slice(7, 10).flatMap((e) => e.points.slice(1));
    let i = 0;
    for (let n = 0; n < 15000 && i < path.length; n++) {
      const q = path[i],
        angle = Math.atan2(q.x - r.x, r.z - q.z) - r.yaw;
      d.step(
        1 / 60,
        d.v < 8 ? 1 : 0,
        Math.max(
          -1,
          Math.min(1, Math.atan2(Math.sin(angle), Math.cos(angle)) * 2),
        ),
        false,
      );
      r.trip.left = Math.max(0, r.trip.left - 1 / 60);
      if (dist(q, r) < (i === path.length - 1 ? 1.8 : 4.4)) i++;
    }
    for (let n = 0; n < 150; n++) d.step(1 / 60, 0, 0, true);
    if (!canTransfer(r))
      throw Error(
        "Timber parking at " + i + "/" + path.length + " " + JSON.stringify(r),
      );
    action("act");
    step(4);
    return s.money;
  });
  assert.ok(finish > begin[0]);
  assert.deepEqual(await reopen(), [finish, undefined, undefined]);
  console.log("Timber delivery, recovery and reload passed");
  console.log(result, errors);
  assert.deepEqual(errors, []);
  assert.deepEqual(blocks, []);
  assert.ok(
    result.every(
      ([money, completed, saved]) => money > 0 && completed && saved,
    ),
  );
} finally {
  await browser.close();
  await server.close();
}
