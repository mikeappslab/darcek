import type { Run } from "./rally";
let ctx: AudioContext, master: GainNode, music: GainNode, fx: GainNode;
const files = import.meta.glob<string>("./audio/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});
const samples = new Map<string, { buffer: AudioBuffer; trim: number }>();
const playing = new Map<
  string,
  { source: AudioBufferSourceNode; gain: GainNode }
>();
const surfaces = ["asphalt", "snow", "gravel", "ice", "mud", "deep", "bridge"];
const loops = new Set([...surfaces, "slip", "wind", "thrust"]);
async function decode(path: string, url: string) {
  const name = path.split("/").pop()!.slice(0, -4);
  const buffer = await ctx.decodeAudioData(
    await (await fetch(url)).arrayBuffer(),
  );
  let power = 0;
  for (const sample of buffer.getChannelData(0)) power += sample * sample;
  const trim = Math.min(
    3,
    0.145 / Math.max(0.001, Math.sqrt(power / buffer.length)),
  );
  // Overlap the last 40 ms with the beginning, then loop to the end of
  // that overlap. Both sides of the wrap play consecutive PCM samples.
  if (loops.has(name) || name.includes("-")) {
    const count = Math.floor(buffer.sampleRate * 0.04);
    for (let i = 0; i < buffer.numberOfChannels; i++) {
      const data = buffer.getChannelData(i);
      for (let j = 0; j < count; j++) {
        const a = Math.sin(((j / count) * Math.PI) / 2) ** 2;
        const k = data.length - count + j;
        data[k] = data[k] * (1 - a) + data[j] * a;
      }
    }
  }
  samples.set(name, { buffer, trim });
}
function voice(name: string, loop: boolean, level: number) {
  const sample = samples.get(name);
  if (!sample) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = sample.buffer;
  source.loop = loop;
  if (loop) source.loopStart = 0.04;
  gain.gain.value = level * sample.trim;
  source.connect(gain).connect(fx);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  source.start();
  return { source, gain };
}
export function effect(name: string, level = 0.52) {
  if (ctx) voice(name, false, level);
}
let n = 0,
  current = "village";
const themes: Record<string, number[]> = {
  village: [60, 64, 67, 69, 0, 67, 64, 62, 59, 62, 65, 67, 0, 64, 62, 55],
  intro: [72, 0, 79, 0, 81, 79, 0, 76, 71, 0, 74, 0, 76, 0, 0, 0],
  road: [60, 67, 64, 67, 69, 67, 72, 76, 74, 71, 67, 62, 64, 67, 72, 0],
  woods: [57, 64, 69, 71, 72, 0, 67, 64, 60, 67, 72, 0, 71, 69, 64, 0],
  peak: [62, 66, 69, 74, 76, 0, 73, 69, 59, 62, 66, 71, 74, 73, 69, 0],
  victory: [72, 76, 79, 84, 0, 79, 76, 72, 77, 81, 84, 89, 86, 83, 79, 84],
};
export function theme(key: string) {
  if (current !== key) {
    current = key;
    n = 0;
  }
}
export function audio(on: boolean, score = 0.55, effects = 0.8) {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    music = ctx.createGain();
    fx = ctx.createGain();
    music.connect(master);
    fx.connect(master);
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 7;
    compressor.ratio.value = 10;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.24;
    master.connect(compressor).connect(ctx.destination);
    for (const [path, url] of Object.entries(files))
      decode(path, url).catch(() => console.warn("Could not decode", path));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) motor(-1);
    });
    setInterval(() => {
      if (document.hidden) return;
      let song = themes[current],
        k = n++ % 32,
        mid = song[k % 16];
      if (!mid) return;
      let f = 440 * 2 ** ((mid - 69 + (k >= 16 ? 5 : 0)) / 12);
      tone(f, 0.56, 0.11, "sine", true);
      tone(f * 2, 0.24, 0.036, "sine", true);
      if (k % 4 === 0) {
        tone(f / 4, 1.3, 0.12, "triangle", true);
        tone(f * 0.75, 0.9, 0.05, "sine", true);
      }
      if (k % 4 === 2) tone(3700, 0.078, 0.018, "triangle", true);
    }, 293);
  }
  ctx.resume();
  master.gain.value = on ? 0.68 : 0;
  music.gain.value = score * 0.69;
  fx.gain.value = effects;
}
export function motor(
  v: number,
  r = 0,
  slip = 0,
  load = 0,
  vehicle = 0,
  run?: Run,
) {
  if (!ctx) return;
  const time = ctx.currentTime;
  const idle = new Set(playing.keys());
  function layer(name: string, volume: number, pitch: number) {
    if (volume < 0.001 || !samples.has(name)) return;
    const node = playing.get(name) ?? voice(name, true, 0)!;
    playing.set(name, node);
    idle.delete(name);
    node.gain.gain.setTargetAtTime(
      volume * samples.get(name)!.trim,
      time,
      0.069,
    );
    node.source.playbackRate.setTargetAtTime(pitch, time, 0.048);
  }
  if (v >= 0 && !document.hidden) {
    const rpm = run?.rpm ?? 800 + v * 60;
    const rev = Math.min(
      1.25,
      Math.max(0, (rpm - 750) / (vehicle === 3 ? 2400 : 1570)),
    );
    const cruise = Math.min(1, v / 6 + rev * 0.45);
    const pull =
      Math.min(0.94, load ** 1.25 + (run?.engineBrake ?? 0) * 0.32) *
      (run?.air ? 0.28 : 1);
    const pitch = 0.69 + rev * 0.56;
    // Tame the racing engine's high whistle at rest.
    layer(
      vehicle + "-idle",
      (vehicle === 3 ? 0.28 : 0.42) * (1 - cruise),
      (vehicle === 3 ? 0.68 : 0.93) + 0.37 * rev,
    );
    layer(vehicle + "-cruise", 0.58 * cruise * (1 - pull), pitch);
    layer(vehicle + "-load", 0.76 * pull, pitch + 0.04);
    if (!run?.air) {
      layer(
        surfaces[r],
        0.27 * Math.min(1, v / 13),
        0.71 + Math.min(0.8, v * 0.026),
      );
      layer(
        "slip",
        0.21 * Math.min(1, slip / 4) * Math.min(1, v / 5),
        0.85 + rev * 0.32,
      );
    }
    if (run) {
      layer(
        "wind",
        0.29 * run.track.weather(run.d) + Math.min(0.09, v * 0.002),
        0.91 + rev * 0.14,
      );
      if (run.boost) layer("thrust", 0.4, 0.86 + v * 0.009);
    }
  }
  for (const name of idle) {
    const node = playing.get(name)!;
    node.gain.gain.setTargetAtTime(0, time, 0.039);
    node.source.stop(time + 0.24);
    playing.delete(name);
  }
}
export function tone(
  f: number,
  len = 0.2,
  g = 0.2,
  type: OscillatorType = "sine",
  song = false,
) {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    v = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  v.gain.value = g;
  v.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + len);
  o.connect(v).connect(song ? music : fx);
  o.start();
  o.stop(ctx.currentTime + len);
}

export function touchdown(impact: number, mass: number) {
  effect("land", 0.26 + 0.56 * Math.min(1, (impact * mass) / 10));
}

// A short, filtered tail of loose powder over the compact snow crunch.
export function snowHiss(power: number) {
  if (!ctx) return;
  const sound = voice("snow", false, 0.19 * power);
  if (!sound) return;
  const { source, gain } = sound;
  const start = ctx.currentTime;
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 1700;
  source.disconnect();
  source.connect(filter).connect(gain);
  source.playbackRate.value = 1.36;
  gain.gain.setValueAtTime(gain.gain.value, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.74);
  source.stop(start + 0.75);
}
