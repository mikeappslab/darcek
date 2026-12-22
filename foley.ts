// Short original PCM layers. Generate once at unlock, never in the render loop.
// The periodic tracks and pump layers have integral cycles per buffer.
export function foley(
  ctx: BaseAudioContext,
  add: (key: string, buffer: AudioBuffer) => void,
) {
  const tau = Math.PI * 2;
  let seed = 217716;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return seed / 2147483648;
  }
  function make(
    name: string,
    seconds: number,
    fn: (t: number, n: number, l: number) => number,
  ) {
    const b = ctx.createBuffer(1, Math.round(seconds * 24000), 24000),
      a = b.getChannelData(0);
    let low = 0;
    for (let i = 0; i < a.length; i++) {
      const n = noise(),
        t = i / 24000;
      low += 0.18 * (n - low);
      const envelope = Math.min(1, i / 45, (a.length - i - 1) / 480);
      a[i] = Math.tanh(fn(t, n, low)) * envelope;
    }
    add(name, b);
  }
  const sin = (cycle: number) => Math.sin(tau * cycle);
  // Filtered steel chatter and separate, irregular granular fractures.
  make(
    "scrape",
    2,
    (t, n, l) =>
      (0.16 * (n - l) + 0.39 * l + 0.052 * sin(368 * t + 0.38 * sin(41 * t))) *
      (0.74 + 0.22 * sin(14 * t) + 0.18 * sin(39 * t)),
  );
  make(
    "crunch",
    2,
    (t, n, l) =>
      (l + 0.12 * n) *
        (0.27 + 0.67 * Math.abs(sin(6 * t + 0.36 * sin(13 * t)))) +
      Math.exp(-7 * ((39 * t + 0.24 * sin(8 * t)) % 1)) *
        (0.21 * n + 0.16 * sin(119 * t)),
  );
  make("starter", 1.24, (t, n, l) => {
    const engaged = Math.min(1, t / 0.09),
      catching = Math.min(1, Math.max(0, (t - 0.55) / 0.24));
    const turn = t * (4.4 + 1.6 * t),
      pulses = Math.exp(-9 * (turn % 1));
    const shaft = sin(29 * turn + 0.22 * sin(turn));
    const crank =
      (0.19 * shaft +
        0.12 * sin(11 * turn) +
        pulses * (0.47 * sin(48 * t) + l) +
        0.045 * n) *
      engaged;
    const fire =
      sin(52 * t + 12 * t * t) + 0.64 * sin(99 * t + 24 * t * t) + 1.2 * l;
    return (
      crank * (1 - catching) +
      catching *
        fire *
        (0.22 + 0.48 * Math.exp(-8 * ((17 * t) % 1))) *
        Math.min(1, (1.24 - t) * 2.6)
    );
  });
  make("rollers", 2, (t, n, l) => {
    const p = (15 * t) % 1;
    return (
      Math.exp(-7 * p) * (0.39 * sin(355 * t) + 0.25 * sin(713 * t) + l) +
      0.34 * sin(60 * t) * Math.exp(-4 * p) +
      0.057 * n
    );
  });
  make(
    "pump",
    2,
    (t, _n, l) =>
      0.31 * sin(224 * t + 0.23 * sin(5 * t)) + 0.1 * sin(448 * t) + 0.5 * l,
  );
  make(
    "powder",
    0.84,
    (t, n, l) =>
      ((n - l) * 0.14 + 1.5 * l) *
      Math.min(1, t / 0.035) *
      Math.exp(-4.3 * t) *
      (1 + 0.18 * sin(16 * t)),
  );
  make(
    "rustle",
    1.07,
    (t, n, l) =>
      ((n - l) * 0.24 + 0.92 * l) *
      Math.exp(-2 * t) *
      (0.12 + Math.abs(sin(4.5 * t + 0.17 * sin(7 * t)))) *
      (0.53 + 0.47 * sin(33 * t)),
  );
  make(
    "stone",
    0.52,
    (t, n, l) =>
      Math.exp(-t * 18) * (0.68 * sin(134 * t) + 0.4 * sin(201 * t) + l) +
      Math.exp(-42 * t) * (0.21 * n + 0.15 * sin(831 * t)) +
      0.15 * Math.exp(-7 * t) * l,
  );
  make(
    "thud",
    0.59,
    (t, _n, l) =>
      Math.exp(-11 * t) *
      (0.75 * sin(43 * t + 1.65 * (1 - Math.exp(-34 * t))) + 0.74 * l),
  );
  make(
    "bounce",
    0.47,
    (t, _n, l) =>
      Math.exp(-8 * t) *
      (0.61 * sin(116 * t + 5.4 * (1 - Math.exp(-36 * t))) + 0.34 * l),
  );
  make("call", 0.56, (t, _n, l) => {
    const p = 356 * t + 9 * sin(t * 0.87) + 0.28 * sin(t * 6);
    return (
      (0.55 * sin(p) + 0.12 * sin(2 * p) + 0.07 * l) *
      Math.sin((Math.PI * t) / 0.56) ** 2
    );
  });

  make("bark", 0.31, (t, n, l) => {
    const phase = 146 * t + 12 * (1 - Math.exp(-27 * t)) + 0.04 * n;
    return (
      (sin(phase) + 0.61 * sin(phase * 2) + 0.32 * sin(phase * 3) + 0.64 * l) *
      Math.min(1, 60 * t) *
      Math.exp(-10 * t)
    );
  });
  make("chirrup", 0.39, (t) => {
    const f = t % 0.19;
    return (
      sin(2060 * f + 390 * f * f + 8 * sin(f * 6)) *
      Math.sin((Math.PI * f) / 0.19) ** 4
    );
  });
  make(
    "powder",
    0.78,
    (t, n, l) => (0.14 * n + 0.94 * l) * Math.min(1, t * 13) * Math.exp(-4 * t),
  );
  make(
    "hoof",
    0.19,
    (t, n, l) => Math.exp(-25 * t) * (0.77 * sin(t * 106) + l + 0.18 * n),
  );
}
