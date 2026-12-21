import { RenderPipeline } from "./graphics.ts";
import type { Preferences } from "./profiles";
import { branches } from "./environment";
import * as T from "three";
import { machine } from "./vehicle";
import {
  boy,
  snowman,
  box,
  cyl,
  peak,
  ball,
  group,
  gift,
  white,
  red,
  gold,
  brown,
  dark,
} from "./models";
import { deer, star } from "./landmarks";
let renderer: T.WebGLRenderer, pipeline: RenderPipeline;
export function workshop(
  canvas: HTMLCanvasElement,
  m: number,
  step: number,
  done: boolean,
  reduced: boolean,
  preferences: Preferences,
) {
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(640, 420, false);
  canvas.replaceWith(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 3.28, -3.28, 0.1, 80);
  camera.position.set(1, 5, 13);
  camera.lookAt(0, 1.66, 0);
  const sun = new T.DirectionalLight(0xffefd6, 2.4);
  pipeline ??= new RenderPipeline(renderer);
  pipeline.configure(preferences, scene, sun);
  sun.castShadow = true;
  sun.position.set(5, 9, 6);
  scene.add(sun, new T.HemisphereLight(0xe4f6ff, 0xa7bef3, 2));
  const base = group(scene);
  cyl(base, 0x6799c6, 0, -0.43, 0, 4.52, 0.62);
  cyl(base, white, 0, -0.13, 0, 4.6, 0.24).receiveShadow = true;
  const warm = new T.PointLight(0xffcb71, 19, 8);
  warm.position.set(-2, 3, 2);
  scene.add(warm);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    ball(
      base,
      i % 3 ? -gold : -red,
      4.52 * Math.cos(a),
      -0.2,
      4.52 * Math.sin(a),
      0.067,
    );
  }
  for (const i of [-1, 1]) {
    const tree = group(base, i * 3.1, 0, -1.7);
    for (let j = 0; j < 3; j++) {
      peak(tree, 0x11615c, 0, 1 + j * 0.82, 0, 1.15 - 0.16 * j, 2.1).geometry =
        branches[m];
      peak(tree, white, 0, 1.28 + j * 0.82, 0, 1 - 0.16 * j, 1.8).geometry =
        branches[m];
    }
  }
  const jurko = boy(base);
  jurko.a.position.set(-2.2, 0, 1);
  jurko.a.rotation.y = 2.6;
  const friend = group(base, 2.18, 0, 0.4);
  if ([2, 4].includes(m)) snowman(friend);
  else if (m === 1) {
    deer(friend);
    friend.rotation.y = 3.65;
  } else {
    const elf = boy(friend);
    elf.a.rotation.y = 3.6;
    elf.cap.visible = false;
    cyl(elf.head, m === 3 ? dark : 0x148b64, 0, 0.42, 0, 0.47, 0.3);
    if (m !== 3) peak(elf.head, 0x159265, 0, 0.85, 0, 0.47, 0.69);
    ball(elf.head, gold, 0, m === 3 ? 0.46 : 1.2, -0.25, 0.13);
  }
  const prop = group(base, 0, 0, -1);
  if (m === 2) {
    box(prop, 0x479cdd, 0, 0.01, 0, 3, 0.1, 6);
    for (let i = 0; i < (done ? 8 : step * 2); i++)
      box(prop, brown, 0, 0.16, 2.6 - i * 0.74, 2, 0.19, 0.68);
  } else if (m === 6) {
    for (const i of [-1, 1]) {
      box(prop, 0x72addb, i * 1.6, 1.83, 0, 0.96, 3.7, 1.3);
      peak(prop, white, i * 1.6, 4, 0, 1, 1.6);
      box(prop, 0x35688d, i * (done ? 1.95 : 0.57), 1.44, 0, 1.1, 2.88, 0.5);
    }
  } else if (m === 7) {
    cyl(prop, 0x3e668c, 0, 1.2, 0, 0.23, 2.4);
    cyl(prop, 0x548eca, 0, 2.5, 0, 0.48, 3).rotation.z = 1.1;
    star(group(prop, 0, 4.1, 0), done ? 1.1 : 0.55);
  } else if (m === 1) {
    for (let i = 0; i < step; i++) {
      const f = deer(prop);
      f.a.scale.setScalar(0.52);
      f.a.position.x = -1.5 + i;
      f.a.rotation.y = 3;
    }
  } else {
    box(prop, m === 4 ? brown : dark, 0, 0.6, 0, 4, 0.45, 1.55);
    if (m === 4 || m === 0) {
      for (const i of [-1, 1]) cyl(prop, brown, i * 1.85, 1.94, 0, 0.09, 3);
      for (let i = 0; i < 8; i++)
        box(prop, i % 2 ? white : red, i * 0.55 - 1.92, 3.39, 0, 0.55, 0.16, 2);
    } else {
      for (let i = -2; i <= 2; i++)
        cyl(prop, dark, i * 0.79, 0.39, 0.68, 0.38, 0.23).rotation.x = 1.57;
      if (m === 3) {
        box(prop, red, -1.22, 1.52, 0, 1.23, 1.55, 1.28);
        cyl(prop, dark, -0.24, 1.35, 0, 0.21, 1);
      }
    }
    for (let i = 0; i < step; i++) {
      const a = group(prop, 1.48 - i * 0.76, 0.87, 0);
      a.scale.setScalar(0.68);
      gift(a, i % 2 ? red : 0x119275);
    }
  }
  const crossing = done && m === 2 ? machine(scene) : null;
  const start = performance.now();
  if (crossing) {
    crossing.configure({ vehicle: 0, mods: [], kit: [], hat: true });
    crossing.lamp.visible = false;
    crossing.car.a.scale.setScalar(0.45);
    crossing.car.a.rotation.y = Math.PI;
    jurko.a.visible = false;
  }
  const render = (time: number) => {
    if (crossing) {
      const travel = reduced
        ? 3
        : Math.min(5.2, Math.max(0, time - start) * 0.002);
      crossing.car.a.position.set(0, 0.26, travel - 3.3);
      crossing.car.wheels.forEach(
        (wheel, i) => (wheel.rotation.x = -travel / (i % 2 ? 0.42 : 0.29)),
      );
    }
    jurko.arms[0].rotation.x = -1.15 + 0.28 * Math.sin(time * 0.004);
    friend.rotation.y = (m === 1 ? 3.65 : 0) + 0.08 * Math.sin(time * 0.002);
    if (done && m === 3) prop.position.x = Math.sin(time * 0.002);
    const pose = renderer.domElement.parentElement?.dataset.pose;
    jurko.express(time * 0.001, pose === "happy" ? 1 : 0);
    if (pose === "happy")
      jurko.arms[1].rotation.x = 2.61 + 0.28 * Math.sin(time * 0.008);
    jurko.head.rotation.z =
      pose === "help" ? 0.27 : 0.06 * Math.sin(time * 0.003);
    pipeline.render(scene, camera);
  };
  render(0);
  let frame = 0,
    last = 0;
  function tick(time: number) {
    if (time - last > 50) {
      render(time);
      last = time;
    }
    frame = requestAnimationFrame(tick);
  }
  if (!reduced) frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    if (crossing) {
      crossing.guards.forEach((g) => g.dispose());
      const own = new Set<T.Material>();
      for (const mesh of [
        ...crossing.car.body.children,
        ...crossing.car.back.children,
        ...crossing.car.hubs,
      ])
        own.add((mesh as T.Mesh).material as T.Material);
      own.forEach((mat) => mat.dispose());
    }
    sun.shadow.dispose();
    renderer.renderLists.dispose();
  };
}
