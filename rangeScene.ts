import * as T from "three";
import { box, brown, gold, group, label, red, white } from "./models.ts";
import { ranges, rangeRadius } from "./ranges.ts";
import { dist, height, type Point } from "./trails.ts";

const radius = 1.65;
function bullseye() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  for (const [i, color] of [
    "#142842",
    "#fff6d8",
    "#dc3136",
    "#fff6d8",
    "#dc3136",
    "#ffcf36",
  ].entries()) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(128, 128, [128, 119, 97, 72, 48, 21][i], 0, Math.PI * 2);
    g.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
}

export function rangeScene(scene: T.Scene) {
  const disc = new T.CircleGeometry(radius, 32),
    paint = bullseye();
  const lanes = ranges.map((site, index) => {
    const lane = group(scene);
    const line = new T.Mesh(
      new T.RingGeometry(rangeRadius - 0.38, rangeRadius, 48),
      new T.MeshBasicMaterial({ color: gold, side: T.DoubleSide }),
    );
    const pos = line.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = site.x + pos.getX(i),
        z = site.z + pos.getY(i);
      pos.setXYZ(i, x, height(x, z) + 0.21, z);
    }
    lane.add(line);
    for (const side of [-1, 1]) {
      const x = site.x + 8.5 * side,
        z = site.z - 2;
      const flag = group(lane, x, height(x, z), z);
      box(flag, brown, 0, 2, 0, 0.16, 4.2, 0.16);
      box(flag, red, side * 1.1, 3.54, 0, 2.2, 1.3, 0.08);
      box(flag, white, side * 1.1, 3.54, 0, 2.23, 0.29, 0.1);
    }
    const targets = site.distances.map((metres, i) => {
      const x = site.x + [0, -9, 10][i],
        z = site.z - metres;
      const stand = group(lane, x, height(x, z), z);
      box(stand, brown, 0, 1.35, 0, 0.24, 2.96, 0.25);
      box(stand, 0x243849, 0, 0.2, 0, 2.6, 0.35, 1.1);
      const target = new T.Mesh(disc, paint);
      target.position.set(0, 2.68, 0.18);
      stand.add(target);
      label(stand, metres + " m", 0.76, 0.25, 2.5);
      return { x, z, stand, target, down: 0, moving: i === 2 };
    });
    return { site, index, lane, targets, time: 0 };
  });
  function reset() {
    for (const l of lanes) {
      l.time = 0;
      for (const q of l.targets) {
        q.down = 0;
        q.target.rotation.x = 0;
        q.stand.position.set(q.x, height(q.x, q.z), q.z);
      }
    }
  }
  function step(dt: number, p: Point, reduced: boolean) {
    for (const l of lanes) {
      l.lane.visible = dist(l.site, p) < 195;
      if (!l.lane.visible) continue;
      l.time += dt;
      for (const q of l.targets) {
        if (q.moving) {
          const x = q.x + Math.sin(l.time * 0.84) * 4;
          q.stand.position.set(x, height(x, q.z), q.z);
        }
        if (q.down > 0) {
          q.down = Math.max(0, q.down - dt);
          q.target.rotation.x =
            Math.PI *
            0.5 *
            (reduced
              ? +(q.down > 0)
              : Math.min(1, (4 - q.down) * 6, q.down * 5));
        }
      }
    }
  }
  function strike(p: T.Vector3) {
    for (const l of lanes) {
      if (!l.lane.visible) continue;
      for (const q of l.targets) {
        if (q.down || Math.abs(p.z - q.z - q.target.position.z) > 0.21)
          continue;
        const center = q.stand.position;
        if (
          (p.x - center.x) ** 2 + (p.y - center.y - q.target.position.y) ** 2 >
          radius ** 2
        )
          continue;
        q.down = 4;
        return l.index;
      }
    }
    return -1;
  }
  return { step, strike, reset };
}
