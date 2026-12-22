import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";

const server = await createServer({
  server: { watch: null, hmr: false, host: "127.0.0.1", port: 5248 },
});
await server.listen();
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1152, height: 648 },
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(String(e.stack).slice(0, 1400));
  });
  p.on("console", (e) => {
    if (e.text().startsWith("render ")) console.log(e.text());
    if (e.type() === "error") errors.push(e.text().slice(0, 1400));
  });
  await p.addInitScript(() => {
    localStorage["jurko-rally"] ??= JSON.stringify({
      en: true,
      gear: [0],
      equipment: [0],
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
      "window.testRide={lookInput,camera,renderer,frame,action,world,r,s,pipeline,sun,scene,step,driver:()=>driver};driver = new Driver",
    );
    await req.fulfill({ response: res, body });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.locator("[data-id=free]").click();
  await p.waitForSelector("#trip");
  await p.evaluate(async () => {
    const { discoveries, discoveryState } = await import("/discoveries.ts");
    discoveryState(testRide.s.learning).completed = discoveries.map(
      (d) => d.id,
    );
  });
  const advance = async (steps, name) => {
    const info = await p.evaluate((steps) => {
      const { r, driver, world, frame, s, step } = testRide;
      const start = performance.now();
      for (let i = 0; i < steps; i++) step(1 / 60);
      const cpu = performance.now() - start;
      frame(0.14);
      return [driver().v, r.z, world.snow.area, world.snow.roll, s.money, cpu];
    }, steps);
    console.log(name, info);
    const [, , area, roll, money] = info;
    if (name === "mid") assert.ok(area > 100 && roll[1] > roll[0]);
    if (name === "left") assert.ok(roll[0] > roll[1]);
    if (name === "end") assert.equal(money, 5);
    await p.screenshot({ path: "/tmp/plough-" + name + ".jpg", quality: 94 });
  };
  await advance(0, "initial");
  const position = () =>
    p.evaluate(() => {
      // Let camera damping settle without advancing driving physics.
      for (let i = 0; i < 20; i++) testRide.lookInput.step(0.05);
      for (let i = 0; i < 5; i++) testRide.frame(0.12);
      return testRide.camera.position.toArray();
    });
  const center = await position();
  await p.mouse.move(930, 315);
  const hover = await position();
  assert.ok(Math.hypot(center[0] - hover[0], center[2] - hover[2]) < 0.2);
  await p.mouse.move(580, 315);
  await p.mouse.down();
  await p.mouse.move(930, 315, { steps: 5 });
  await p.mouse.up();
  const turned = await position();
  assert.ok(Math.hypot(turned[0] - center[0], turned[2] - center[2]) > 2);
  await p.mouse.move(580, 315);
  const held = await position();
  assert.ok(Math.hypot(turned[0] - held[0], turned[2] - held[2]) < 0.5);
  await p.locator(".utilityToggle").tap();
  await p.locator("[data-free=recenter]").tap();
  const centered = await position();
  assert.ok(Math.hypot(held[0] - centered[0], held[2] - centered[2]) > 2);
  const touch = await p.context().newCDPSession(p);
  for (const [type, x] of [
    ["touchStart", 690],
    ["touchMove", 420],
    ["touchEnd", 0],
  ])
    await touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: 280 }] : [],
    });
  const dragged = await position();
  assert.ok(
    Math.hypot(centered[0] - dragged[0], centered[2] - dragged[2]) < 0.5,
  );
  // Driving with two fingers must retain both controls and never orbit or zoom.
  const pedal = await p.locator('[data-key="ArrowUp"]').boundingBox();
  const turn = await p.locator('[data-key="ArrowRight"]').boundingBox();
  const touches = [
    { x: pedal.x + pedal.width / 2, y: pedal.y + pedal.height / 2, id: 1 },
    { x: turn.x + turn.width / 2, y: turn.y + turn.height / 2, id: 2 },
  ];
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [touches[0]],
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: touches,
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: touches.map((point, i) => ({
      ...point,
      x: point.x + (i ? -30 : 30),
    })),
  });
  assert.equal(await p.locator(".pad .held").count(), 2);
  assert.equal(await p.evaluate(() => visualViewport.scale), 1);
  assert.deepEqual(
    await p.evaluate(() => [testRide.lookInput.yaw, testRide.lookInput.pitch]),
    [0, 0],
  );
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.equal(await p.locator(".pad .held").count(), 0);
  await p.touchscreen.tap(540, 320);
  await position();
  await p.keyboard.press("b");
  await p.keyboard.down("w");
  await advance(255, "start");
  await advance(175, "mid");
  await p.locator("[data-free=angle]").tap();
  await advance(210, "left");
  await p.keyboard.up("w");
  await p.keyboard.down("Space");
  await advance(100, "end");
  await p.keyboard.up("Space");
  await p.evaluate(async () => {
    const { driver, r } = testRide;
    const { roads } = await import("/trails.ts");
    const [a, b] = roads[5].points.slice(13, 15);
    Object.assign(r, a, { yaw: Math.atan2(b.x - a.x, a.z - b.z) });
    driver().sample();
  });
  await p.keyboard.down("w");
  await advance(132, "hills");
  await p.keyboard.up("w");
  await p.evaluate(() => {
    const { driver, camera, renderer, scene, pipeline } = testRide;
    const { x, d, y, yaw: a } = driver().run;
    camera.position.set(
      x + 6 * Math.cos(a) + 7 * Math.sin(a),
      y + 4,
      -d + 6 * Math.sin(a) - 7 * Math.cos(a),
    );
    camera.lookAt(x + 2 * Math.sin(a), y + 0.65, -d - 2 * Math.cos(a));
    pipeline.render(scene, camera, 0);
  });
  await p.screenshot({ path: "/tmp/plough-nose.jpg", quality: 94 });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
