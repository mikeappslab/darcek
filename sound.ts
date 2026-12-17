let ctx: AudioContext,
  master: GainNode,
  engine: OscillatorNode,
  vol: GainNode,
  n = 0;
export function audio(on: boolean) {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    engine = ctx.createOscillator();
    engine.type = "triangle";
    vol = ctx.createGain();
    vol.gain.value = 0;
    engine.connect(vol).connect(master);
    engine.start();
    setInterval(() => {
      if (document.hidden) return;
      let f = [
        523, 659, 784, 880, 0, 784, 659, 587, 494, 587, 698, 784, 0, 659, 587,
        392, 440, 523, 659, 1046, 988, 880, 784, 659, 587, 494, 392, 440, 523,
        0, 392, 0,
      ][n++ % 32];
      if (f) {
        tone(f, 0.43, 0.075);
        tone(f * 2, 0.24, 0.022);
        if (n % 4 === 1) tone(f / 4, 1, 0.08);
      }
    }, 310);
  }
  ctx.resume();
  master.gain.value = on ? 0.68 : 0;
}
export function motor(v: number) {
  if (vol) {
    vol.gain.setTargetAtTime(v < 0 ? 0 : 0.14, ctx.currentTime, 0.08);
    engine.frequency.value = 43 + v * 3;
  }
}
export function tone(
  f: number,
  len = 0.2,
  g = 0.2,
  type: OscillatorType = "sine",
) {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    v = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  v.gain.value = g;
  v.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + len);
  o.connect(v).connect(master);
  o.start();
  o.stop(ctx.currentTime + len);
}
