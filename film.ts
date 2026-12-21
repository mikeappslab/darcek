import { starter } from "./sound";
import { branches } from "./environment";
import { powerAt, blackout } from "./lighting";
import * as T from "three";
import {
  group,
  box,
  ball,
  cyl,
  peak,
  white,
  red,
  dark,
  gold,
  brown,
  gift,
  boy,
  sled,
  snowman,
} from "./models";
import { deer, star } from "./landmarks";
import { machine } from "./vehicle";
import { effect, tone, motor, theme } from "./sound";
import { clamp, Run } from "./rally";
const { cos, sin, PI, max, abs } = Math,
  V = T.Vector3;
function ease(v: number) {
  v = clamp(v, 0, 1);
  return v * v * (3 - 2 * v);
}
function bedroom(parent: T.Group) {
  const room = group(parent, 0, 155, 0);
  box(room, 0x985444, 0, -0.14, 0, 16, 0.22, 14);
  for (let x = -7; x < 8; x++) box(room, brown, x, -0.025, 0, 0.026, 0.015, 14);
  box(room, 0x274771, 0, 3, -4.2, 16, 7, 0.2);
  box(room, 0x224363, -6, 3, 0, 0.21, 7, 10);
  box(room, 0xbd4438, 0, 0.02, 1.1, 4.2, 0.03, 2.1);
  for (let i = 0; i < 5; i++)
    box(room, 0xfec071, 0, 0.043, 1.1 + i * 0.36 - 0.72, 3.8, 0.01, 0.044);
  // Painted night through the window with moving smoke and stars.
  const window = group(room, 1.5, 2.46, -3.95);
  box(window, -0x162e63, 0, 0, 0, 4.6, 3.18, 0.06);
  ball(window, -0xffefa0, 1.27, 0.83, 0.09, 0.38, 0.38, 0.06);
  for (let i = 0; i < 26; i++)
    ball(window, -white, cos(i * 37) * 2, sin(i * 19) * 1.23, 0.1, 0.027);
  for (let i = 0; i < 13; i++)
    peak(
      window,
      -0x386483,
      i * 0.34 - 2.02,
      -1,
      0.19,
      0.38,
      1.13 + 0.61 * cos(i * 24),
    );
  for (let i of [-1, 1]) {
    box(window, 0xffcb7b, i * 2.35, 0, 0.15, 0.16, 3.37, 0.36);
    box(window, 0xffcb7b, 0, i * 1.6, 0.15, 4.84, 0.17, 0.4);
    for (let k = 0; k < 4; k++)
      box(
        window,
        0xa52a37,
        i * (2.45 + k * 0.22),
        -0.64,
        0.3 + 0.11 * cos(k * PI),
        0.26,
        5,
        0.3,
      );
  }
  box(window, 0xffcb7b, 0, 0, 0.25, 0.13, 3.22, 0.13);
  const smoke = Array.from({ length: 6 }, () =>
    ball(window, -0xb9c9e6, -0.7, 0, 0.36, 0.15),
  );
  const glow = star(group(window, -0.71, -0.53, 0.39), 0.26);
  const bed = group(room, -2.36, 0, -0.4);
  box(bed, 0x6a2c20, 0, 0.38, 0, 2.33, 0.68, 3.52);
  box(bed, 0x642228, 0, 0.96, -1.7, 2.42, 1.9, 0.26);
  box(bed, white, 0, 0.78, 0, 2.31, 0.27, 3.48);
  ball(bed, white, 0, 0.98, -1, 0.86, 0.27, 0.54);
  const quilt = box(bed, 0x126b6c, 0, 1.14, 0.42, 2.34, 0.46, 2.29);
  box(room, brown, -4.4, 0.57, -1, 1.39, 1.16, 1.3);
  cyl(room, gold, -4.4, 1.52, -1, 0.11, 0.73);
  peak(room, -0xffce68, -4.4, 2, -1, 0.61, 0.8);
  const lamp = new T.PointLight(0xff9a41, 18, 8);
  room.add(lamp);
  lamp.position.set(-4.2, 1.85, -0.54);
  let toy = group(room, 1, 0.05, 1.92);
  toy.rotation.y = 0.43;
  box(toy, red, 0, 0.34, 0, 0.51, 0.34, 1);
  box(toy, red, 0, 0.64, 0.27, 0.56, 0.42, 0.49);
  for (let s of [-1, 1])
    for (let f of [-1, 1])
      cyl(
        toy,
        dark,
        s * 0.29,
        0.22,
        f * 0.34,
        f > 0 ? 0.29 : 0.19,
        0.15,
      ).rotation.z = PI / 2;
  const kid = boy(room);
  kid.cap.visible = false;
  return {
    room,
    frame(t: number) {
      const sit = ease((t - 16.5) / 1.4),
        out = ease((t - 18) / 1.65),
        walk = ease((t - 19.65) / 3.35);
      kid.a.rotation.set(((1 - sit) * PI) / 2, PI * (1 - walk), 0, "YXZ");
      kid.a.position.set(
        -2.36 + 1.79 * out + 2.03 * walk,
        1.22 - 0.92 * sit - 0.3 * out + 0.23 * sin(out * PI),
        0.54 - 0.68 * sit - 2.4 * walk,
      );
      kid.eyes.forEach((eye, i) => {
        eye.visible = i % 2 === 0 || t >= 16.7;
        eye.scale.y =
          t < 16.7 || (t > 17.31 && t < 17.45) ? 0.009 : i % 2 ? 0.014 : 0.067;
      });
      kid.head.rotation.z = 0.16 * sin(t * 4) * sit;
      kid.head.rotation.x = -0.26 * walk;
      kid.legs.forEach(
        (l, i) =>
          (l.rotation.x =
            sit * (1 - out) * 1.49 +
            sin(t * 12 + i * PI) * sin(walk * PI) * 0.57),
      );
      kid.arms.forEach(
        (l, i) => (l.rotation.z = (i ? 1 : -1) * sin(sit * PI) * 1.5),
      );
      quilt.position.z = 0.42 + 0.65 * sit;
      smoke.forEach((s, i) => {
        let u = (t * 0.54 + i / 6) % 1;
        s.position.y = u * 1.63 - 0.48;
        s.position.x = -0.72 + u * 0.44 + 0.058 * sin(i + t);
        s.scale.setScalar(0.12 * sin(u * PI));
      });
      glow.rotation.z = t;
    },
  };
}
export function director(
  scene: T.Scene,
  rig: ReturnType<typeof machine>,
  camera: T.PerspectiveCamera,
) {
  const stage = group(scene),
    room = bedroom(stage),
    team = group(stage),
    sleigh = sled(team),
    hero = boy(stage);
  const herd = [-1, 1].map((s) => {
    let a = deer(team);
    a.a.position.set(1.13 * s, 0, -4.1);
    box(team, gold, 0.75 * s, 1.23, -2.36, 0.055, 0.055, 2.49).rotation.y =
      -s * 0.32;
    return a;
  });
  const magic = star(group(team, 0, 3.94, 0), 0.78),
    rope = box(stage, brown, 0, 0, 0, 0.084, 0.084, 1);
  const wave = new T.Mesh(
    new T.RingGeometry(0.972, 1, 72),
    new T.MeshBasicMaterial({
      color: 0xffdd77,
      transparent: true,
      opacity: 0.61,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  );
  wave.rotation.x = -PI / 2;
  wave.position.y = 0.31;
  stage.add(wave);
  const beacon = group(stage);
  const sparkles = Array.from({ length: 80 }, (_, i) =>
    ball(stage, i % 2 ? -gold : -white, 0, 0, 0, 0.076),
  );
  const flash = new T.PointLight(0xffa43a, 0, 45);
  stage.add(flash);
  const badge = star(stage, 0.38);
  const rescueRuts = [-1, 1].map((side) =>
    box(stage, 0x829dc0, side * 1.15, 0.008, 0, 0.61, 0.032, 1),
  );

  const shards = Array.from({ length: 16 }, (_, i) => {
    let a = group(stage);
    peak(a, -gold, 0, 0, 0, 0.32, 0.82);
    a.rotation.z = i * 0.785;
    return a;
  });
  const town = group(stage, 0, 0, 17);
  // The unlit glass and bulbs stay in place as power reaches each street.
  const circuit: { part: T.Object3D; delay: number }[] = [];
  function connect(part: T.Object3D, delay: number) {
    circuit.push({ part, delay });
  }
  const clearing = group(stage);
  const visitors = [-1, 1].map((side) => {
    const base = group(clearing);
    const normal = snowman(base),
      enchanted = snowman(base, side === 1 ? "naughty" : "sleepy");
    const present = group(base, 0.82, 0.14, 0.54);
    gift(present, red);
    return { base, side, normal, enchanted, present };
  });
  box(clearing, 0xc3def6, 0, -0.52, 0, 150, 1, 160);
  for (let i = 0; i < 38; i++) {
    let a = group(
      clearing,
      (i % 2 ? 1 : -1) * (12 + ((i * 9) % 25)),
      0,
      -53 + 3 * i,
    );
    cyl(a, brown, 0, 1.3, 0, 0.4, 2.6);
    for (let j = 0; j < 3; j++) {
      peak(a, 0x114e52, 0, 3 + j * 2, 0, 3 - j * 0.46, 5.1).geometry =
        branches[i % 9];
      peak(a, white, 0, 3.54 + j * 2, 0, 2.68 - j * 0.46, 4.7).geometry =
        branches[i % 9];
    }
    if (i % 4 === 0) connect(star(group(a, 0, 10, 0), 0.78), 3.7 + i * 0.024);
  }
  for (let i = 0; i < 25; i++) {
    let angle = (i * PI) / 12;
    peak(
      clearing,
      0x5478a1,
      65 * sin(angle),
      14,
      65 * cos(angle),
      28,
      60 + (i % 4) * 8,
    );
    peak(
      clearing,
      0xd3e3ff,
      65 * sin(angle),
      38 + (i % 4) * 4,
      65 * cos(angle),
      9,
      15,
    );
  }
  for (let i = 0; i < 16; i++) {
    let a = group(clearing, (i % 2 ? 1 : -1) * 10, 0, -19 + i * 2.7);
    gift(a, i % 3 ? red : 0x12aa88);
  }

  for (let i = 0; i < 9; i++) {
    const home = group(
      town,
      (i - 4) * 6,
      0,
      (i % 2) * 4 + 0.038 * (i - 4) ** 2,
    );
    box(home, i % 2 ? red : 0x146569, 0, 2, 0, 5, 4, 4);
    for (const dir of [-1, 1]) {
      box(home, brown, dir * 1.41, 4.68, 0, 3.54, 0.31, 5.51).rotation.z =
        -dir * 0.52;
      box(home, white, dir * 1.41, 4.96, 0, 3.65, 0.37, 5.72).rotation.z =
        -dir * 0.52;
      for (let j = 1; j <= 6; j++)
        peak(
          home,
          0xbbe4ff,
          dir * j * 0.44,
          5.44 - j * 0.25,
          -2.74,
          0.073,
          0.38 + 0.16 * sin(j * 4),
        ).rotation.x = PI;
    }
    for (let n = 0; n < 6; n++)
      box(
        home,
        i % 2 ? red : 0x146569,
        0,
        4 + 0.25 * n,
        0,
        5 - 0.82 * n,
        0.275,
        4,
      );
    box(home, white, 1.47, 6.65, 0, 0.66, 0.17, 0.67);
    for (const side of [-1, 1]) {
      box(home, blackout.glass, side * 1.12, 2, -2.05, 1, 1.25, 0.13);
      connect(
        box(home, -0xffd75a, side * 1.12, 2, -2.13, 1, 1.25, 0.08),
        i * 0.45,
      );
    }
    for (const side of [-1, 1]) {
      box(home, white, side * 1.12, 1.29, -2.16, 1.36, 0.16, 0.29);
      box(home, brown, side * 1.12, 2, -2.19, 0.063, 1.3, 0.085);
      box(home, brown, side * 1.12, 2, -2.19, 1.08, 0.063, 0.085);
      box(home, brown, side * 2.44, 2, -2, 0.2, 4, 0.21);
    }
    box(home, brown, 0, 1.1, -2.05, 1.06, 2.2, 0.19);
    box(home, brown, 1.47, 5, 0, 0.51, 3.2, 0.53);
    for (let j = -4; j <= 4; j++)
      connect(
        ball(home, j % 2 ? -0xff3642 : -0x20ffd6, j * 0.55, 3.19, -2.29, 0.14),
        i * 0.45 + 0.69,
      );
    const lamp = group(home, 2.7, 0, -3.5);
    cyl(lamp, dark, 0, 1.66, 0, 0.09, 3.32);
    ball(lamp, blackout.glass, 0, 3.43, 0, 0.3);
    connect(ball(lamp, -0xffe78a, 0, 3.43, 0, 0.35), i * 0.45 + 0.38);
    peak(lamp, dark, 0, 3.86, 0, 0.48, 0.45);
  }
  const spruce = group(town, 0, 0, -4.8);
  cyl(spruce, brown, 0, 1, 0, 0.44, 2);
  for (let j = 0; j < 4; j++) {
    const y = 3 + j * 1.58,
      radius = 3.1 - j * 0.52;
    peak(spruce, 0x106058, 0, y, 0, radius, 3.8).geometry = branches[6];
    peak(spruce, white, 0, y + 0.61, 0, radius * 0.78, 3).geometry =
      branches[6];
    for (let i = 0; i < 16; i++) {
      const angle = (i * PI) / 8;
      connect(
        ball(
          spruce,
          [-gold, -0x69fcf7, -red, -white][(i + j) % 4],
          radius * 0.93 * cos(angle),
          y - 1.42 + 0.18 * sin(3 * angle),
          radius * 0.93 * sin(angle),
          0.145,
        ),
        4.6 + j * 0.4,
      );
    }
  }
  connect(star(group(spruce, 0, 10, 0), 1.08), 6.2);
  const treeGlow = new T.PointLight(0xffc867, 0, 14);
  spruce.add(treeGlow);
  treeGlow.position.set(0, 4, -3);
  const smoke = Array.from({ length: 10 }, () =>
    ball(stage, 0x9398b6, 0, 0, 0, 0.44),
  );
  const scarf = group(hero.a, 0, 1.175, 0);
  cyl(scarf, 0x149363, 0, 0, 0, 0.32, 0.14);
  box(scarf, 0x149363, -0.11, -0.16, -0.28, 0.19, 0.39, 0.1);

  stage.visible = false;
  let prev = -1;
  function hide() {
    stage.visible = false;
    rig.driver.a.visible = true;
    rig.car.a.visible = true;
    prev = -1;
  }
  function frame(t: number, final: boolean, r: Run, reduce: boolean) {
    const cue = (sec: number, fn: () => void) => {
      if (prev < sec && t >= sec) fn();
    };
    const { car, driver, lamp } = rig;
    stage.visible = true;
    const time = t;
    if (!final) {
      if (t >= 17 && t < 24) t = 15 + ((t - 17) * 10) / 7;
      else if (t >= 24 && t < 32) t = 25 + (t - 24);
      else if (t >= 32 && t < 37) t = 33 + (t - 32) * 0.6;
      else if (t >= 37) t = 36 + (t - 37) * 1.2;
    }
    let indoor = !final && time >= 17 && time < 24;
    for (const rut of rescueRuts) rut.visible = final && time >= 3;
    wave.visible = final && !reduce && t > 13 && t < 21;
    wave.scale.setScalar(1 + ease((t - 13) / 8) * 45);
    driver.express(time, final && t > 13 ? 1 : 0.1);
    hero.express(time, 0.36);

    let base = r.track.point(0, final ? r.track.length : 0);
    stage.position.set(
      base.x,
      final ? r.track.height(r.track.length) : 0,
      base.z,
    );
    stage.rotation.y = -base.a;
    stage.updateMatrixWorld(true);
    const at = (x: number, y: number, z: number) =>
      stage.localToWorld(new V(x, y, z));
    const shot = (
      x: number,
      y: number,
      z: number,
      tx: number,
      ty: number,
      tz: number,
      fov = 49,
    ) => {
      camera.position.copy(at(x, y, z));
      camera.lookAt(at(tx, ty, tz));
      camera.fov = fov + (camera.aspect < 1 ? 22 : 0);
      camera.updateProjectionMatrix();
    };
    room.room.visible = indoor;
    clearing.visible = final || time < 17;
    for (const { base: friend, side, normal, enchanted, present } of visitors) {
      const changed = final
        ? t < 13.4 + side * 0.25
        : time > 12.35 + side * 0.3;
      normal.visible = !changed;
      enchanted.visible = changed;
      friend.visible = final || side === 1;
      present.visible = changed;
      friend.position.set(final ? side * 3.1 : 2.45, 0, final ? -0.64 : 6.48);
      friend.rotation.y = final ? -0.81 : 3.85;
      friend.rotation.z = reduce ? 0 : 0.11 * sin(t * (changed ? 6 : 2));
      if (!reduce)
        friend.position.y = changed ? Math.abs(sin(t * 4.6)) * 0.16 : 0;
    }
    town.visible = final ? t >= 24.95 : time < 17;
    for (const { part, delay } of circuit)
      part.visible = powerAt(final ? "rescue" : "intro", t, delay);
    treeGlow.intensity = final
      ? ease((t - 30) / 2) * 72
      : powerAt("intro", t)
        ? 55
        : 0;

    scarf.visible = t > 25.36;
    smoke.forEach((cloud, i) => {
      cloud.visible = !final && t > 33.76 && t < 42;
      if (cloud.visible) {
        let u = (t * 1.19 + i * 0.1) % 1;
        cloud.position.set(0.58 + u * 0.44, 3.06 + u * 1.55, -0.66 + u * 0.67);
        cloud.scale.setScalar(0.16 * sin(PI * u));
      }
    });
    shards.forEach((a, i) => {
      a.visible = final ? t >= 10 && t < 13.2 : time >= 6 && time < 13.2;
      if (a.visible && !final) {
        const u = ease((time - 6) / 6.7),
          burst = sin(u * PI) * 3.11;
        a.position.set(
          2.45 * u + cos(i * 2.39) * burst,
          10 - 8.5 * u + sin(i * 2.39) * burst,
          12.2 - 5.72 * u + sin(i) * burst,
        );
        a.rotation.x = time * 2 + i;
        return;
      }
      if (!a.visible) return;
      let u = 1 - ease((t - 10) / 3),
        rad = u * 5.7;
      a.position.set(
        sin(i * 0.785 + t) * rad,
        5 + cos(i * 0.785 + t) * rad * 0.69,
        -3 + u * 4,
      );
    });
    hero.a.visible = !final && t >= 25 && t < 33;
    team.visible = final;
    magic.visible = (!final && t < 10) || (final && t >= 13);
    rope.visible = final && t < 12;
    badge.visible = final && t >= 15 && t < 23;
    car.a.visible = final || t >= 25;
    driver.a.visible = final || t >= 33;
    flash.intensity = 0;
    team.scale.setScalar(final ? 1.32 : 1);
    herd.forEach((a) =>
      a.legs.forEach((l, i) => (l.rotation.x = 0.54 * sin(t * 7 + i * PI))),
    );
    team.rotation.set(0, 0, 0);
    magic.rotation.y = t * 1.8;
    if (final) {
      const pull = ease((t - 3) / 7),
        fly = ease((t - 19) / 11);
      const z = -10 + pull * 7;
      team.position.set(2 - 2 * pull, 0.23 + fly * 22, z - fly * 60);
      team.rotation.y = 0.27 * fly;
      team.rotation.x = 0.31 * fly;
      team.rotation.z = 0.39 * (1 - pull);
      car.a.position.copy(at(0, 0.05, 7 * pull));
      car.a.rotation.set(0, PI - base.a, 0, "YXZ");
      for (const rut of rescueRuts) {
        rut.scale.z = 7 * pull + 0.18;
        rut.position.z = 3.5 * pull;
        rut.scale.x = r.running.dual ? 1.27 : 0.66;
      }
      rope.position.set(1 - pull, 1.1, z + 5);
      rope.rotation.y = -0.19 * (1 - pull);
      rope.scale.z = 8.6 + 0.4 * ease((t - 3) / 0.6);
      if (!reduce && t < 10) car.a.rotation.z = 0.021 * sin(t * 34);
      car.wheels.forEach(
        (wheel, i) => (wheel.rotation.x = (-pull * 7) / r.running.radii[i % 2]),
      );
      rig.wheels();
      driver.arms[1].rotation.x =
        1.4 + ease((t - 14) / 2) * (1.47 + 0.24 * sin(t * 9));
      badge.position.set(0, 2.94, 7.8);
      badge.rotation.z = 0.21 * sin(t * 4);
      flash.position.copy(team.position);
      flash.position.y += 4;
      flash.intensity = 120 * ease((t - 10) / 5);
      if (t >= 25) {
        const u = ease((t - 25) / 8);
        shot(reduce ? 0 : -11 + u * 12, 7 + u * 3, -11 - u * 3, 0, 4.5, 16, 53);
      } else if (t < 11) shot(-10, 4.6, 5 + t * 0.5, 0, 1.63, z + 5);
      else if (t < 16) shot(-6.5, 3.6, 5, -0.5, 2.45, -1.6, 58);
      else if (t < 21) shot(3.1, 3.2, 12.7, 0, 2.45, 7);
      else shot(-7, 6 + 6 * fly, 16, 0, 4 + 19 * fly, z - 60 * fly, 57);
      cue(3, () => motor(12, 1, 0, 1, r.vehicle));
      cue(10, () => motor(-1));
      cue(13, () => theme("victory"));
      cue(30, () => effect("bells", 0.81));
      cue(16, () => tone(1330, 0.8));
    } else if (time < 17) {
      const fall = ease((time - 6) / 6.7);
      beacon.position.set(2.45 * fall, 10 - 8.5 * fall, 12.2 - 5.72 * fall);
      beacon.rotation.y = t * 2;
      if (t < 6) shot(reduce ? -4 : -9 + t * 1.6, 7, -4, 0, 4.87, 14, 59);
      else if (t < 12)
        shot(
          -5,
          9,
          1,
          beacon.position.x,
          beacon.position.y,
          beacon.position.z,
          58,
        );
      else shot(-2, 3, 2 + t * 0.036, 1, 1.42, 7, 43);
      flash.position.copy(beacon.position);
      flash.intensity = reduce ? 9 : 35;
      cue(6, () => tone(192, 0.42));
      cue(11.6, () => tone(1230, 1.3));
    } else if (indoor) {
      room.frame(t);
      if (t < 19) shot(-0.25, 158.1, 3.76, -2.36, 156.44, -0.44, 42);
      else if (t < 22) shot(3.96, 158, 3, -0.25, 156, -1.35, 54);
      else shot(1.05, 157.21, 0.41, 1.45, 157.18, -4, 52);
    } else {
      let u = ease((t - 25) / 6),
        climb = ease((t - 31) / 2);
      hero.a.position.set(
        -8 + 6 * u + 2 * climb,
        0.09 + 0.125 * abs(sin(t * 10)) + 0.88 * climb,
        3 - 2.23 * u,
      );
      hero.a.rotation.y = -1.28 * (1 - climb);
      hero.cap.visible = t > 25.55 && driver.cap.visible;
      hero.legs.forEach(
        (l, i) =>
          (l.rotation.x =
            0.68 * sin(t * 10 + i * PI) * (1 - climb) + climb * 1.28),
      );
      hero.arms.forEach(
        (a, i) =>
          (a.rotation.x =
            t < 26 ? 2.88 : -hero.legs[i].rotation.x + 2.6 * climb),
      );
      flash.position.set(-1.5, 3.37, -2.4);
      flash.intensity = 17 + ease((t - 33) / 1.7) * 19;
      car.lights.visible = lamp.visible = t >= 34.46;
      cue(33.7, () => tone(82, 0.42, 0.32, "triangle"));
      cue(34.5, () => {
        starter(r.vehicle);
        motor(3, 1, 0, 0, r.vehicle);
      });
      cue(34.46, () => tone(689, 0.16));
      cue(36, () => theme("road"));
      if (t < 31) shot(-4, 2.84, -5.7, hero.a.position.x * 0.66, 1.33, 1.1, 55);
      else if (t < 36) shot(-4.6, 2.65, -4.9, 0, 1.88, 0);
      else {
        let a = ease((t - 36) / 6),
          angle = (reduce ? -0.45 : -2.38) * (1 - a);
        shot(
          sin(angle) * (7 + 2.55 * a),
          2.65 + 2.58 * a,
          cos(angle) * (7 + 2.55 * a),
          0,
          1.88 - 0.35 * a,
          -4 * a,
          49 + 9 * a,
        );
      }
    }
    sparkles.forEach((a, i) => {
      a.visible = final || t < 15;
      if (!a.visible) return;
      let u = (t * 0.77 + i / 80) % 1;
      if (final) {
        let k = (i % 8) * 0.785;
        a.position.set(sin(k) * u * 12, 2 + u * 13, -4 + cos(k) * u * 11);
      } else {
        a.position.copy(beacon.position);
        a.position.x += cos(i) * u * 3;
        a.position.z += sin(i) * u * 3;
        a.position.y += u * 4;
        a.scale.setScalar(0.05 * (1 - u));
      }
    });
    prev = t;
    return indoor;
  }
  return { frame, hide };
}
