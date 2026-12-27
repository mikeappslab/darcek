import { tankId } from "./content.ts";
import { joinLoop } from "./loop.ts";
import { foley } from "./foley.ts";
import type { Run, ContactSound } from "./rally";
let exterior: BiquadFilterNode,
  drive: GainNode,
  scoreBus: GainNode,
  engineTone: BiquadFilterNode;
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
const loops = new Set([
  "scrape",
  "crunch",
  ...surfaces,
  "slip",
  "wind",
  "thrust",
]);
async function decode(path: string, url: string) {
  const name = path.split("/").pop()!.slice(0, -4);
  const buffer = await ctx.decodeAudioData(
    await (await fetch(url)).arrayBuffer(),
  );
  register(name, buffer);
}
function register(name: string, buffer: AudioBuffer) {
  let power = 0;
  for (const sample of buffer.getChannelData(0)) power += sample * sample;
  const trim = Math.min(
    3,
    0.145 / Math.max(0.001, Math.sqrt(power / buffer.length)),
  );
  // Overlap the last 40 ms with the beginning, then loop to the end of
  // that overlap. Both sides of the wrap play consecutive PCM samples.
  if (loops.has(name) || /^\d-/.test(name)) {
    joinLoop(buffer);
  }
  samples.set(name, { buffer, trim });
}
const shots = new Set<AudioBufferSourceNode>();
const lastContact = new WeakMap<object, number>();
let lastBurst = -Infinity,
  lastStep = -Infinity,
  starterAt = -Infinity;
export function hydraulic(up = true) {
  if (!ctx) return;
  voice("pump", false, 0.27, 0, up ? 1.26 : 0.87, 0.44);
  voice("shift", false, 0.18, 0, 0.92, 0.19, 0.38);
}
function voice(
  name: string,
  loop: boolean,
  level: number,
  pan = 0,
  pitch = 1,
  duration = 0,
  delay = 0,
) {
  const sample = samples.get(name);
  if (!sample || (!loop && shots.size >= 18)) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  const when = ctx.currentTime + delay;
  source.buffer = sample.buffer;
  source.loop = loop;
  if (loop && name !== "rollers" && name !== "pump") source.loopStart = 0.04;
  source.playbackRate.value = pitch;
  gain.gain.value = level * sample.trim;
  source.connect(gain);
  const position = pan ? ctx.createStereoPanner() : undefined;
  if (position) {
    position.pan.value = pan;
    gain.connect(position);
  }
  (position ?? gain).connect(
    loop ? (/^\d-/.test(name) ? engineTone : exterior) : fx,
  );
  if (!loop) shots.add(source);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    position?.disconnect();
    shots.delete(source);
  };
  source.start(when);
  if (duration > 0) {
    gain.gain.setValueAtTime(gain.gain.value, when + duration * 0.48);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.stop(when + duration + 0.01);
  }
  return { source, gain };
}
function duck(strength: number) {
  const time = ctx.currentTime;
  for (const bus of [drive, scoreBus]) {
    const gain = bus.gain;
    gain.cancelScheduledValues(time);
    gain.setTargetAtTime(strength, time, 0.014);
    gain.setTargetAtTime(1, time + 0.12, 0.14);
  }
}
export function effect(name: string, level = 0.52) {
  if (ctx)
    voice(
      name,
      false,
      name === "ignition" || name === "cutoff" ? level * 0.63 : level,
      0,
      name === "shift" ? 0.93 : name === "ignition" ? 0.84 : 1,
    );
}
export function starter(vehicle: number) {
  if (!ctx) return;
  starterAt = ctx.currentTime;
  voice(
    "starter",
    false,
    0.45,
    0,
    [1.06, 0.92, 0.82, 1.22, 0.91, 0.77, 0.67][vehicle],
  );
}
export function cannonSound(
  cue: "fire" | "reload" | "timber" | "snow" | "solid",
) {
  if (!ctx) return;
  if (cue === "reload") {
    effect("shift", 0.44);
    return;
  }
  if (cue !== "fire") {
    if (cue === "timber") effect("wood", 0.6);
    voice("crash", false, 0.48, 0, 0.81, 0.62);
    voice("powder", false, 0.38);
  } else {
    duck(0.39);
    voice("land", false, 0.89, 0, 0.56);
    voice("crash", false, 0.62, 0, 1.27, 0.23);
    voice("land", false, 0.24, 0, 0.73, 0.65, 0.17);
  }
}
export function forestCue(side: number, step: boolean) {
  if (!ctx) return;
  const pan = side * 0.66;
  if (!step) {
    voice("rustle", false, 0.49, pan, 1, 0);
    voice("call", false, 0.145, pan, side > 0 ? 1 : 0.86, 0, 0.14);
  } else if (ctx.currentTime - lastStep > 0.105) {
    voice("snow", false, 0.23, pan, 1.21, 0.23);
    lastStep = ctx.currentTime;
  }
}
export function contact(hit: ContactSound) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now - (lastContact.get(hit.id) ?? -Infinity) < 0.29) return;
  lastContact.set(hit.id, now);
  const energy = Math.min(1, Math.sqrt(hit.normal / 19));
  const strength = (0.25 + 0.75 * energy) * (now - lastBurst < 0.08 ? 0.49 : 1);
  const pitch = 1.05 - 0.14 * energy + 0.065 * Math.sin(hit.d * 21 + hit.x * 7);
  const layer = (file: string, level: number, rate = 1, span = 0, delay = 0) =>
    voice(
      file,
      false,
      strength * level,
      hit.side * 0.64,
      pitch * rate,
      span,
      delay,
    );
  const mat = hit.material;
  if (mat === "friend") {
    layer("powder", 0.28);
    layer("call", 0.18, 1.23);
    return;
  }
  if (
    mat === "sleepy" ||
    mat === "giant" ||
    mat === "naughty" ||
    mat === "snowman"
  ) {
    const giant = mat === "giant";
    layer("snow", 0.35, giant ? 0.71 : 1.04, 0.26);
    layer(
      "powder",
      now - lastBurst > 0.16 ? 0.44 : 0.21,
      giant ? 0.78 : 1,
      0.41,
    );
    layer("thud", giant ? 0.74 : 0.51, giant ? 0.72 : 1.09, 0.32);
    if (now - lastBurst > 0.069) {
      layer("gravel", 0.13, 1.22, 0.24, 0.065);
      tone((giant ? 784 : 1175) * pitch, 0.28, 0.112);
      duck(0.68);
    }
    lastBurst = now;
    return;
  }
  switch (mat) {
    case "wall":
      layer("ice", 0.46, 0.75, 0.49);
      layer("powder", 0.68, 0.78);
      break;
    case "bank":
      layer("snow", 0.36, 0.74, 0.43);
      layer("thud", 0.27);
      break;
    case "ball":
      layer("thud", 0.55, 0.77);
      layer("snow", 0.47, 0.85, 0.58);
      break;
    case "hay":
      layer("rustle", 0.48, 0.78);
      layer("thud", 0.18, 1.22);
      break;
    case "pine":
      layer("rustle", 0.49);
      layer("wood", 0.28, 0.73, 0.45);
      break;
    case "crate":
    case "fence":
    case "log":
      layer("wood", 0.56, mat === "log" ? 0.65 : mat === "crate" ? 0.92 : 1.24);
      layer("thud", mat === "log" ? 0.48 : 0.23);
      break;
    case "barrel":
    case "barrier":
      layer("crash", 0.51, mat === "barrel" ? 0.86 : 1.21);
      layer(mat === "barrel" ? "snowman" : "wood", 0.27, 0.77, 0.62, 0.06);
      break;
    case "pudding":
      layer("bounce", 0.51);
      layer("mud", 0.24, 1.32, 0.37);
      break;
    case "house":
      layer("wood", 0.46, 0.83);
      layer("thud", 0.55, 0.81);
      break;
    case "rock":
    case "outcrop":
      layer("stone", 0.68, mat === "rock" ? 1.17 : 0.83);
      layer("gravel", 0.41, 0.84, 0.42);
      break;
  }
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
    drive = ctx.createGain();
    scoreBus = ctx.createGain();
    exterior = ctx.createBiquadFilter();
    engineTone = ctx.createBiquadFilter();
    exterior.Q.value = engineTone.Q.value = -3;
    exterior.frequency.value = 18000;
    engineTone.frequency.value = 5600;
    engineTone.connect(exterior).connect(drive).connect(fx);
    music.connect(scoreBus).connect(master);
    foley(ctx, register);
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
  cockpit = false,
  flow = 0,
  snow = 0,
) {
  if (!ctx) return;
  const time = ctx.currentTime;
  if (v < 0) {
    lastBurst = lastStep = -Infinity;
    starterAt = -Infinity;
  }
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
    node.source.playbackRate.setTargetAtTime(
      pitch,
      time,
      vehicle === 3 ? 0.036 : 0.071,
    );
  }
  if (v >= 0 && !document.hidden) {
    const rpm = run?.rpm ?? 800 + v * 60;
    const rev = Math.min(
      1.25,
      Math.max(0, (rpm - 750) / (vehicle === 3 ? 2400 : 1570)),
    );
    const cab = cockpit && (vehicle === 1 || vehicle >= 4);
    exterior.frequency.setTargetAtTime(cab ? 1580 : 17000, time, 0.081);
    engineTone.frequency.setTargetAtTime(
      [3900, 3300, 3700, 1450, 3200, 2900, 2360][vehicle] + rev * 1550,
      time,
      0.067,
    );
    const throttle = run?.throttle ?? load;
    const brake = run?.engineBrake ?? 0;
    const shift = (run?.shift ?? 0) / 0.14;
    const cruise = Math.min(1, v / 8 + rev * 0.64);
    const pull =
      Math.min(0.97, 0.73 * load + 0.28 * throttle) *
      (1 - shift * 0.67) *
      (run?.air ? 0.23 : 1);
    const ratio = [0.97, 0.91, 0.89, 0.77, 0.88, 0.92, 0.76][vehicle];
    const pitch =
      (0.82 + 0.42 * rev + 0.038 * throttle - 0.035 * shift) * ratio;
    const gain =
      (cab ? 0.82 : 1) *
      Math.min(1, 0.08 + Math.max(0, time - starterAt - 0.4) * 1.95);
    // Retain a little idle knock under load on the two-cylinder engine.
    layer(
      (vehicle === tankId ? 5 : vehicle) + "-idle",
      gain *
        (vehicle === 3 ? 0.21 : 0.39) *
        (1 - cruise * (vehicle === 0 ? 0.73 : 0.97)),
      ratio * (0.92 + 0.31 * rev),
    );
    layer(
      (vehicle === tankId ? 5 : vehicle) + "-cruise",
      gain * (0.5 * cruise * Math.sqrt(1 - pull) + 0.11 * brake),
      pitch,
    );
    layer(
      (vehicle === tankId ? 5 : vehicle) + "-load",
      gain * (0.63 * pull + 0.18 * brake),
      pitch * (1.04 - 0.17 * brake),
    );
    if (vehicle === 5)
      layer("pump", 0.087 * Math.abs(run?.turn ?? 0), 0.82 + 0.18 * rev);
    if (!run?.air) {
      layer(
        surfaces[r],
        [0.16, 0.23, 0.21, 0.17, 0.27, 0.15, 0.25][r] *
          Math.min(1, v / 13) *
          (run?.running.dual ? 1.14 : 1) *
          (r === 1 || r === 5
            ? 0.42 + 0.58 * Math.min(1, snow)
            : 1 - 0.55 * Math.min(1, snow)),
        0.71 + Math.min(0.8, v * 0.026),
      );
      if (run) {
        const [front, rear] = run.running.pair;
        const tracks = Number(front.tyre === 6) + Number(rear.tyre === 6);
        if (tracks)
          layer(
            "rollers",
            Math.min(
              1,
              (vehicle === tankId ? Math.max(v, Math.abs(run.turn) * 3) : v) /
                6,
            ) *
              (0.11 + tracks * 0.055),
            0.53 + Math.min(1.33, v * 0.056),
          );
        if (
          run.workingBlade &&
          run.travelSpeed > 0.1 &&
          !run.recover &&
          (run.wheels[0].contact || run.wheels[2].contact)
        ) {
          const motion = Math.min(1, v / 6),
            weight = Math.min(1, flow);
          layer(
            "scrape",
            motion * (0.105 - 0.06 * weight) * (r === 5 ? 0.26 : 1),
            0.68 + motion * 0.23 + v * 0.013,
          );
          layer(
            "crunch",
            motion * weight * 0.25,
            0.74 + v * 0.018 + weight * 0.11,
          );
        }
        if (flow > 0.01)
          layer(
            "deep",
            0.19 *
              Math.min(1, flow + (r === 5 ? snow * 0.5 : 0)) *
              Math.min(1, v / 8),
            0.74 + rev * 0.2,
          );
        if ((r === 0 || r === 2) && snow > 0.01)
          layer(
            "snow",
            0.19 * Math.min(1, snow) * Math.min(1, v / 9),
            0.8 + rev * 0.23,
          );
      }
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
  delay = 0,
) {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    v = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  v.gain.setValueAtTime(g, ctx.currentTime + delay);
  v.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + len);
  o.connect(v).connect(song ? music : fx);
  o.start(ctx.currentTime + delay);
  o.stop(ctx.currentTime + delay + len);
}

export function touchdown(impact: number, mass: number) {
  const power = Math.min(1, (impact * mass) / 10);
  effect("land", 0.22 + 0.43 * power);
  if (ctx && power > 0.27)
    voice("takeoff", false, 0.21 * power, 0, 0.81, 0.46, 0.057);
}

export function pickupCue(type: number) {
  if (!ctx) return;
  duck(0.64);
  const clip = ["coin", "gift", "star", "bells", "shift", "cutoff", "star"][
    type
  ];
  const pitch = [1.11, 1.12, 1, 1.15, 0.88, 1.24, 0.78][type];
  voice(
    clip,
    false,
    type === 5 ? 0.12 : 0.29,
    0,
    pitch,
    type === 3 ? 0.87 : 0.53,
  );
  const root = [1320, 1046, 1568, 988, 659, 784, 1175][type];
  tone(root, 0.21, 0.073);
  if (type)
    tone(root * (type === 4 ? 1.25 : 1.5), 0.31, 0.062, "sine", false, 0.085);
  if (type === 6) tone(root * 2, 0.52, 0.056, "sine", false, 0.17);
}

// Short positional calls share the effects volume, voice cap and mute state.
export function roadsideSound(
  kind: import("./roadside").Cue,
  pan: number,
  distance: number,
) {
  if (!ctx) return;
  const gain = 0.37 / (1 + (distance / 19) ** 2);
  if (kind === "dog") {
    voice("bark", false, gain, pan, 0.93);
    voice("bark", false, gain * 0.78, pan, 1.14, 0, 0.29);
  } else if (kind === "birds") voice("chirrup", false, gain * 0.51, pan);
  else if (kind === "plough") {
    voice("0-load", false, gain * 0.73, pan, 0.84, 1.5);
    voice("powder", false, gain * 0.7, pan);
  } else if (kind === "family")
    voice("bells", false, gain * 0.39, pan, 1.14, 0.55);
  else if (kind === "deer") {
    for (let i = 0; i < 5; i++)
      voice(
        "hoof",
        false,
        gain * 0.78,
        pan * (1 - i * 0.48),
        1 + 0.13 * (i % 2),
        0,
        i * 0.16,
      );
  } else voice("powder", false, gain, pan, kind === "rabbit" ? 1.8 : 1);
}

export function clearChime() {
  tone(659, 0.23, 0.115, "sine");
  tone(830, 0.25, 0.096, "sine", false, 0.09);
  tone(988, 0.38, 0.09, "sine", false, 0.18);
}
