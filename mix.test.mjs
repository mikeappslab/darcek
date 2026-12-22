import { createServer } from "vite";
import { chromium } from "playwright";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "/tmp/j-win-after",
  root = process.env.ROOT || process.cwd();
mkdirSync(out, { recursive: true });
const count =
  readFileSync(root + "/scripts/sounds.csv", "utf8")
    .trim()
    .split("\n").length - 1;
const server = await createServer({
  root,
  cacheDir: out + "/mix-cache",
  server: {
    hmr: false,
    watch: null,
    host: "127.0.0.1",
    port: 5197,
    fs: { allow: [process.cwd(), root, out] },
  },
});
await server.listen();
const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  p.on("pageerror", console.error);
  await p.route(server.resolvedUrls.local[0], (r) =>
    r.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await p.goto(server.resolvedUrls.local[0]);
  const result = await p.evaluate(async (count) => {
    const hz = 24000,
      ctx = new OfflineAudioContext(2, hz * 12, hz);
    const resume = ctx.resume.bind(ctx);
    ctx.resume = () => Promise.resolve();
    let loaded = 0,
      active = 0,
      peakVoices = 0;
    const decode = ctx.decodeAudioData.bind(ctx),
      create = ctx.createBufferSource.bind(ctx);
    ctx.decodeAudioData = async (b) => {
      const x = await decode(b);
      loaded++;
      return x;
    };
    ctx.createBufferSource = () => {
      const src = create();
      active++;
      peakVoices = Math.max(active, peakVoices);
      src.addEventListener("ended", () => active--);
      return src;
    };
    window.AudioContext = function () {
      return ctx;
    };
    window.setInterval = () => 0;
    const s = await import("/sound.ts");
    s.audio(true, 0, 0.8);
    for (let i = 0; i < 200 && loaded < count; i++)
      await new Promise((r) => setTimeout(r, 25));
    if (loaded !== count) throw Error("Decode timeout " + loaded);
    const run = {
      track: { weather: () => 0.05 },
      running: { pair: [{ tyre: 0 }, { tyre: 0 }] },
      d: 0,
      vd: 0,
      shift: 0,
      gear: [0],
      workingBlade: true,
      wheels: [{ contact: true }],
      get travelSpeed() {
        return this.vd;
      },
      rpm: 760,
      engineBrake: 0,
      throttle: 0,
    };
    const hit = (material, n) => {
      if (s.contact)
        s.contact({
          id: {},
          material,
          side: n % 2 ? 0.51 : -0.62,
          normal: 17,
          x: 1,
          d: n + 212,
        });
      else if (material === "barrel") s.effect("crash", 0.49);
      else if (material === "crate") s.effect("wood", 0.49);
      else if (n % 2 === 0) {
        s.effect("snowman", 0.71);
        s.effect("land", 0.15);
        s.snowHiss(1);
        s.tone(1175, 0.47, 0.12);
      }
    };
    s.starter?.(0);
    const tick = (i) => {
      const t = i / 20,
        u = Math.max(0, Math.min(1, (t - 1.6) / 2.1));
      run.vd = u * 16;
      run.throttle = u;
      run.rpm = 780 + u * 1610 - (i >= 70 ? 370 : 0);
      run.shift = i === 70 ? 0.14 : 0;
      if (i === 70) s.effect("shift", 0.25);
      if (i === 112 || i === 123 || i === 134) {
        const n = (i - 112) / 11;
        if (s.pickupCue) s.pickupCue(n);
        else s.effect(["coin", "gift", "star"][n], 0.32);
      }
      if (i === 148) hit("crate", i);
      if (i === 162) hit("barrel", i);
      if (i === 174) s.forestCue?.(-1, false);
      if (i >= 184 && i < 208 && i % 2 === 0)
        hit(i === 192 ? "giant" : "naughty", i / 2);
      if (i === 220) s.audio(false, 0, 0.8);
      s.motor(
        i > 211 ? -1 : run.vd,
        i > 90 ? 1 : 0,
        0,
        t < 5 ? u * 0.82 : 0.22,
        0,
        run,
        false,
        i > 90 && i < 180 ? 0.75 : 0,
      );
    };
    tick(0);
    let pauses = Array.from({ length: 224 }, (_, i) =>
      ctx.suspend((i + 1) / 20),
    );
    let rendered = ctx.startRendering();
    for (let i = 1; i <= pauses.length; i++) {
      await pauses[i - 1];
      tick(i);
      await resume();
    }
    const buf = await rendered;
    let peak = 0,
      power = 0,
      muted = 0;
    const bytes = new Uint8Array(buf.length * 4),
      samples = new Int16Array(bytes.buffer);
    for (let c = 0; c < 2; c++)
      buf.getChannelData(c).forEach((x, i) => {
        peak = Math.max(peak, Math.abs(x));
        power += x * x;
        if (i > hz * 11.1) muted = Math.max(muted, Math.abs(x));
        samples[i * 2 + c] = Math.max(
          -32767,
          Math.min(32767, Math.round(x * 32767)),
        );
      });
    let binary = "";
    for (let i = 0; i < bytes.length; i += 32000)
      binary += String.fromCharCode(...bytes.slice(i, i + 32000));
    return {
      loaded,
      peak,
      peakVoices,
      rms: Math.sqrt(power / samples.length),
      muted,
      data: btoa(binary),
    };
  }, count);
  const { data, ...stats } = result;
  console.log(stats);
  assert.ok(stats.peak < 1 && stats.rms > 0.001 && stats.muted === 0);
  const bytes = Buffer.from(data, "base64"),
    header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(bytes.length + 36, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(24000, 24);
  header.writeUInt32LE(96000, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(bytes.length, 40);
  writeFileSync(out + "/drive.wav", Buffer.concat([header, bytes]));
} finally {
  await browser.close();
  await server.close();
}
