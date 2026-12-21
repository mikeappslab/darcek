import { joinLoop } from "./loop.ts";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const manifest = readFileSync("scripts/sounds.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1);
  for (const line of manifest) {
    const [key, duration, loop] = line.split(",");
    const data = readFileSync("audio/" + key + ".mp3", "base64");
    const info = await page.evaluate(
      async ([data, loop, join]) => {
        const ctx = new OfflineAudioContext(2, 44100, 44100);
        const buffer = await ctx.decodeAudioData(
          Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer,
        );
        const channel = buffer.getChannelData(0);
        let peak = 0,
          power = 0,
          clipped = 0;
        for (const v of channel) {
          peak = Math.max(peak, Math.abs(v));
          power += v * v;
          clipped += +(Math.abs(v) >= 1);
        }
        if (loop === "1") {
          const k = Math.floor(buffer.sampleRate * 0.04);
          const first = channel[k - 1],
            slope = Math.abs(channel[k] - first);
          const seam = eval("(" + join + ")");
          seam(buffer);
          if (
            Math.abs(channel.at(-1) - first) > 0.00001 ||
            Math.abs(channel.at(-1) - channel[k]) > slope + 0.00001
          )
            throw Error("discontinuous loop");
        }
        return [
          buffer.duration,
          Math.sqrt(power / channel.length),
          peak,
          clipped / channel.length,
        ];
      },
      [data, loop, joinLoop.toString()],
    );
    console.log(key, ...info.map((v) => v.toFixed(4)));
    assert.ok(
      Math.abs(+duration - info[0]) < 0.15 &&
        info[1] > 0.0001 &&
        info[3] < 0.02,
      key,
    );
  }
} finally {
  await browser.close();
}
