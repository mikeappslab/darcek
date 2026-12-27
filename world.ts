import { mountain } from "./alpine.ts";
import { roadside } from "./roadside.ts";
import { hills } from "./hills.ts";
import { collectible, finishProp, nightFill } from "./roadProps.ts";
import { valley } from "./valley.ts";
import { verges } from "./verges.ts";
import { RoadSpray } from "./roadSpray.ts";
import { snowDepth } from "./roadSurface.ts";
import { fitEntrances, entranceTime } from "./swarms.ts";
import { pickupScale } from "./pickup.ts";
import { seats } from "./cockpit.ts";
import { chassis } from "./content.ts";
import { crowd } from "./crowd.ts";
import { branches, farBranches, midBranches, grove } from "./environment.ts";
import { SnowSystem } from "./snow.ts";
import { blackout } from "./lighting.ts";
import { landmarks, deer, star } from "./landmarks.ts";
import type { Run } from "./rally.ts";
import * as T from "three";
import {
  box,
  ball,
  cyl,
  peak,
  group,
  gift,
  snowman,
  red,
  white,
  gold,
  brown,
  dark,
  type Obj,
} from "./models.ts";
import { tankId } from "./content.ts";
import { Track, obstacleX } from "./rally.ts";
const { sin, cos, abs, min, max, PI } = Math;
// Battery garlands are independent of the story's village power grid.
const lamps = [0xff3d50, 0xffcf56, 0x24efa1, 0x76ceff];
function ornament(
  parent: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const mesh = ball(parent, -c, x, y, z, r);
  mesh.userData.garland = true;
}
const plank = 0x875041;
export function pine(a: Obj, s: number, lit = false, ornaments = lamps) {
  // Independent aspect ratios and uneven layers break up repeated silhouettes.
  const variation = sin(a.position.z * 8.351 + a.position.x * 1.14);
  a.scale.set(s, s * (1 + 0.21 * variation), s);
  cyl(a, plank, 0, 1.1, 0, 0.32, 2.2);
  for (let i = 0; i < 4; i++) {
    let radius = 2.24 - 0.38 * i,
      y = 2.5 + 1.25 * i;
    const offset = variation * 0.095 * (i - 1);
    const green = variation > 0 ? 0x164449 : i % 2 ? 0x075258 : 0x0d6558;
    const needles = peak(a, green, offset, y, 0, radius, 3.55);
    const cap = peak(
      a,
      variation > 0.6 ? 0xd7e9fc : white,
      offset,
      y + 0.47 + 0.16 * variation,
      0,
      radius * (0.84 + 0.045 * variation),
      3.12,
    );
    const style = Math.floor((variation + 1) * 4.49);
    needles.geometry = cap.geometry = branches[style];
    needles.rotation.y = cap.rotation.y = i * 1.15;
    if (style >= 6) cap.scale.y *= 1.11;
    cap.rotation.z = needles.rotation.z = variation * (i % 2 ? -0.067 : 0.045);
    if (lit)
      for (let k = 0; k < 11; k++) {
        let t = k * 0.572;
        ornament(
          a,
          ornaments[(k + i) % 4],
          sin(t) * radius * 0.97,
          y - 1.42 + 0.18 * sin(3 * t),
          cos(t) * radius * 0.97,
          0.117,
        );
      }
  }
  if (lit) {
    for (let i = 0; i < 3; i++)
      box(a, blackout.metal, 0, 8.15, 0, 0.22, 1.16, 0.22).rotation.z =
        (i * PI) / 3;
  }
}
// Secondary rows keep the same scalloped outline and snow caps with
// fewer triangles. Their lower branches are mostly hidden by nearby trees.
export function forestFir(a: Obj, size: number) {
  a.scale.setScalar(size);
  cyl(a, plank, 0, 1.15, 0, 0.22, 2.4);
  for (let i = 0; i < 3; i++) {
    const r = 2.2 - 0.5 * i,
      y = 2.48 + i * 1.58;
    peak(a, i === 1 ? 0x0d6558 : 0x154849, 0, y, 0, r, 3.8);
    peak(a, white, 0, y + 0.61, 0, r * 0.86, 3.48);
  }
}
export function house(a: Obj, color: number, big = false) {
  let h = big ? 6 : 3.85;
  box(a, color, 0, h / 2, 0, 8, h, 7);
  box(a, brown, 0, 0.36, 0, 8.26, 0.72, 7.22);
  box(a, plank, 2.55, h + 1.55, -1.7, 0.91, 3.4, 0.95);
  box(a, white, 2.55, h + 3.3, -1.7, 1.11, 0.34, 1.12);
  for (let side of [-1, 1]) {
    box(a, brown, side * 3.94, h / 2, 0, 0.25, h, 7.15);
    box(a, plank, side * 2.18, h + 1.03, 0, 5.49, 0.42, 8.7).rotation.z =
      -side * 0.53;
    box(a, white, side * 2.18, h + 1.39, 0, 5.62, 0.49, 8.88).rotation.z =
      -side * 0.53;
    for (let j = 0; j < (big ? 2 : 1); j++) {
      let y = 2.12 + 2.55 * j;
      for (let k = 0; k < 2; k++) {
        let w = group(a, k ? side * 4.04 : side * 2.42, y, k ? 1 : 3.54);
        w.rotation.y = k ? (side * PI) / 2 : 0;
        box(w, plank, 0, 0, 0, 1.86, 1.96, 0.21);
        box(w, blackout.glass, 0, 0, 0.12, 1.55, 1.53, 0.1);
        if (!k && !j && side === 1 && big) {
          ball(w, 0x0d1523, 0.32, 0.13, 0.178, 0.19, 0.22, 0.025);
          ball(w, 0x0d1523, 0.32, -0.49, 0.18, 0.37, 0.45, 0.026);
        }
        box(w, brown, 0, 0, 0.19, 0.09, 1.6, 0.1);
        box(w, brown, 0, 0, 0.19, 1.6, 0.09, 0.1);
        box(w, white, 0, -0.96, 0.15, 2, 0.19, 0.46);
      }
    }
  }
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.49,
      y = h + 2.37 - abs(x) * 0.586;
    peak(a, 0xc0e2ff, x, y, 4.35, 0.098, 0.46 + 0.32 * sin(i * 7)).rotation.z =
      PI;
    if (i % 2 === 0) box(a, brown, x, h * 0.5, 3.54, 0.064, h, 0.065);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      box(a, 0x5e3432, side * 3.93, 0.77 + i * 0.62, 3.57, 0.48, 0.21, 0.23);
    ball(a, white, side * 2.62, 0.45, 3.64, 1.34, 0.58, 0.67);
    if (big) ball(a, -0xffac42, side * 2.05, 2.02, 3.764, 0.068, 0.125, 0.038);
  }
  for (let i = -9; i <= 9; i++) {
    let x = i * 0.51;
    ornament(a, lamps[(i + 9) % 4], x, h + 2.12 - abs(x) * 0.586, 4.39, 0.133);
  }
  for (let i = 0; i < 10; i++)
    box(a, color, 0, h + 0.12 + i * 0.225, 0, 8 - i * 0.81, 0.254, 7);
  box(a, brown, 0, 1.37, 3.59, 1.8, 2.74, 0.22);
  ball(a, gold, 0.57, 1.27, 3.78, 0.108);
  for (let i = 0; i < 12; i++)
    ball(
      a,
      i % 3 === 0 ? red : 0x14764e,
      0.43 * sin(i * 0.524),
      2 + 0.43 * cos(i * 0.524),
      3.77,
      0.16,
    );
}
function gate(a: Obj, w: number, end: boolean) {
  for (let side of [-1, 1]) {
    cyl(a, red, side * w, 3, 0, 0.21, 6);
    for (let i = 0; i < 6; i++)
      cyl(a, white, side * w, i + 0.26, 0, 0.226, 0.44);
    ball(a, -gold, side * w, 6.37, 0, 0.4);
  }
  box(a, end ? dark : 0xc41c37, 0, 5.65, 0, 2 * w, 1.4, 0.34);
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 3; j++)
      if ((i + j) % 2 === 0)
        box(
          a,
          white,
          ((i - 15.5) * w) / 16,
          5.18 + 0.47 * j,
          0.19,
          w / 16,
          0.47,
          0.1,
        );
  for (let i = -14; i <= 14; i++)
    ornament(a, lamps[(i + 14) % 4], (w * i) / 14, 4.77, 0, 0.113);
}
const bulb = new T.IcosahedronGeometry(1, 0),
  boulder = new T.IcosahedronGeometry(1, 1);
const batchMaterials = new Map<string, T.Material>();
export function batch(root: Obj, scene: Obj) {
  root.updateMatrixWorld(true);
  const sets = new Map<string, T.Mesh[]>();
  root.traverse((m) => {
    if (m instanceof T.Mesh) {
      if (m.geometry.type === "SphereGeometry" && m.material.userData.family)
        m.geometry = m.scale.x < 0.36 ? bulb : boulder;
      let key =
        (m.userData.garland ? "garland" : "") +
        m.geometry.uuid +
        (m.material.userData.family ?? m.material.uuid) +
        ":" +
        (m.userData.detail ?? 0) +
        ":" +
        Math.floor(m.matrixWorld.elements[12] / 128) +
        ":" +
        Math.floor(m.matrixWorld.elements[14] / 96);
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key)!.push(m);
    }
  });
  for (let ms of sets.values()) {
    const source = ms[0].material as T.MeshStandardMaterial,
      family = source.userData.family;
    let material: T.Material = source;
    if (family) {
      if (!batchMaterials.has(family)) {
        const shared = source.clone();
        shared.color.setScalar(1);
        batchMaterials.set(family, shared);
      }
      material = batchMaterials.get(family)!;
    }
    const a = new T.InstancedMesh(ms[0].geometry, material, ms.length);
    ms.forEach((m, i) => {
      a.setMatrixAt(i, m.matrixWorld);
      if (family) a.setColorAt(i, (m.material as T.MeshBasicMaterial).color);
    });
    if (ms[0].userData.garland) {
      a.material = material.clone();
      a.userData.garland = true;
    }
    if (branches.includes(ms[0].geometry)) a.userData.branch = ms[0].geometry;
    if (ms[0].userData.detail) a.userData.detail = ms[0].userData.detail;
    a.castShadow = !(a.material instanceof T.MeshBasicMaterial);
    a.receiveShadow = true;
    scene.add(a);
  }
  root.clear();
}
const colors = [
  0x495367, 0xb0cbe1, 0x948774, 0x65c9f4, 0x855739, 0xe5f2ff, 0xa16942,
];
function terrain(
  track: Track,
  root: Obj,
  mask: SnowSystem,
  floor?: ReturnType<typeof hills>,
) {
  const samples: number[] = [],
    cover: number[] = [];
  const surface = mask.material();
  const vertices: number[] = [],
    rgb: number[] = [],
    faces: number[] = [];
  const color = new T.Color();
  const shoulder = new T.Color(colors[5]);
  const palette = colors.map((rgb) => new T.Color(rgb));
  const woodsColor = new T.Color();
  const shoulderFractions = [1, 0.82, 0.57, 0.26, 0];
  const strips = [
    -65, -34, -19, -10, -4, -1, 0, 0.026, 0.13, 0.19, 0.24, 0.31, 0.494, 0.506,
    0.69, 0.76, 0.81, 0.87, 0.974, 1, 2, 5, 11, 20, 35, 66,
  ];
  function line(d: number, approach = false) {
    let center = track.center(d),
      w = track.width(d),
      road = track.road(d);
    let deck = track.deck(d),
      edge = deck ? track.limit(d) : w;
    const forest = track.forest(d);
    // Let snow reach under buildings and trees in clearings. Taper the
    // inside of tight turns before a strip can fold back across the road.
    const verge = (side: number) => {
      if (track.fast) return 15;
      let reach = track.id === 4 ? 12 : 32;
      for (let j = -32; j <= 32; j += 1) {
        const curvature = side * track.bend(d + j);
        if (curvature > 0)
          reach = min(reach, 0.78 / curvature - edge + abs(j) * 0.6);
      }
      if (side === track.side) {
        const toJunction = min(abs(d - track.fork), abs(d - track.merge));
        reach = min(reach, 9 + toJunction * 0.44);
      }
      return max(track.mappedDrive ? 2.4 : 9, reach);
    };
    const left = verge(-1),
      right = verge(1);
    // Each half of the Y ends at the SAME world-space seam. Pair rows by
    // real metres, since branch station numbers advance at different rates.
    const u = track.branchDistance(d),
      len = track.junctionLength;
    const shared = !approach && u >= -1e-6 && u < len + 14;
    const innerSide = track.fast ? -track.side : track.side;
    const mid = track.point(0, d);
    let seam = mid,
      crown = track.elevationAt(d);
    if (shared) {
      const other = track.fast ? track.main : track.shortcut!;
      const nearFork = d < track.bridge;
      const at = nearFork
        ? track.fork + u / other.scale
        : track.merge - u / other.scale;
      const there = other.point(0, at),
        weight = w / (w + other.width(at));
      crown = (crown + other.elevationAt(at)) * 0.5;
      seam = {
        x: mid.x + (there.x - mid.x) * weight,
        z: mid.z + (there.z - mid.z) * weight,
        a: mid.a,
      };
    }
    const blend = min(1, max(0, (u - len) / 14));
    return strips.map((t, i) => {
      let x =
        center + (t < 0 ? t - edge : t > 1 ? t - 1 + edge : (t * 2 - 1) * edge);
      if (forest) {
        // Put mesh vertices directly in the wheel ruts even as the trail widens.
        const side = i < 13 ? -1 : 1;
        const inner = side < 0 ? i : 25 - i;
        if (inner === 10) x = side * 1.94;
        if (inner === 11) x = side * 1.2;
        if (inner === 12) x = side * 0.46;
      }
      const outside = t < 0 || t > 1;
      const extent = abs(x) - edge;
      const inner = shared && x * innerSide > 0;
      const divider = inner && u <= len + 0.00001;
      if (outside) {
        let reach = x < 0 ? left : right;
        if (!approach && x * innerSide > 0 && u >= 0)
          reach = min(reach, max(0, (u - len) * 0.34));
        // Keep the outside rows distinct even where the inside radius
        // narrows. Collapsing them to one offset made vertical striped walls.
        const row = min(i, strips.length - 1 - i);
        const apron = min(4, reach * 0.45);
        const width =
          row < 5
            ? apron + (reach - apron) * shoulderFractions[row]
            : min(extent, apron * 0.5);
        x = Math.sign(x) * (edge + width);
      }
      let y = track.ground(x, d);
      const point = track.point(x, d);
      if (inner) {
        const fraction = min(1, abs(x) / w);
        // Stitch the inside shoulders into a low snow ridge until both
        // trails have their own verges. Keep its crest out of the tyre path.
        const fade = max(0, (blend - 0.7) / 0.3);
        const mix = outside
          ? min(1, blend * 2) * (extent > 15 ? fade : 1)
          : min(1, blend * 2);
        point.x =
          point.x * mix + (1 - mix) * (mid.x + (seam.x - mid.x) * fraction);
        point.z =
          point.z * mix + (1 - mix) * (mid.z + (seam.z - mid.z) * fraction);
        if (divider) y = track.elevationAt(d);
        else if (outside && extent > 15)
          y = y * fade + (1 - fade) * (crown + 1.25 * sin(blend * PI));
      }
      if (outside && !divider && floor) {
        const across = abs(x) - edge;
        const fade = inner ? T.MathUtils.smoothstep(blend, 0.7, 1) : 1;
        const cliff = track.cliff(d) && x > w;
        // Don't extrapolate the road camber or metre-scale ruts up an
        // entire hillside. Blend into a broad wind-rounded snow shoulder.
        const bank =
          track.elevationAt(d) +
          0.62 +
          T.MathUtils.smoothstep(across, 5, 28) *
            (4.6 + 1.6 * sin(point.x * 0.069 + point.z * 0.041));
        const roll = T.MathUtils.smoothstep(across, 1.5, 10);
        if (cliff) y = track.height(d) - max(0, across - 1) * 0.64;
        else y += (bank - y) * roll * fade;
        // Meet the actual valley mesh. Extend under it slightly to cover
        // the diagonal across a grid cell when seen from a lower road.
        const row = min(i, strips.length - 1 - i);
        if (row < 3) {
          const foot = min(y, floor(point.x, point.z) - 0.75);
          const drop = row === 0 ? 1 : row === 1 ? 0.31 : cliff ? 0.16 : 0;
          y += (foot - y) * drop * fade;
        }
      } else if (track.mappedDrive && extent > 40) y -= 2;
      return {
        ...point,
        divider,
        inner,
        y,
        c: track.surface(x, d),
        across: x,
        lateral: x / w,
        d,
      };
    });
  }
  const from = track.fast ? track.fork : -38,
    to = track.fast ? track.merge : track.length + 48;
  // Sample identical cross sections on both branches. Include exact ramp
  // boundaries so a fractional landing station never loses the last triangle.
  const stations = new Set<number>([from, to]);
  for (let d = from + 1; d < to; d++) {
    if (track.fast && track.branchDistance(d) < track.junctionLength + 14)
      continue;
    if (!track.mappedDrive || d % 2 === 0 || abs(track.bend(d)) > 0.015)
      stations.add(d);
  }
  if (track.fast)
    for (let u = 1; u <= track.junctionLength + 14; u++) {
      stations.add(track.fork + u / track.scale);
      stations.add(track.merge - u / track.scale);
    }
  for (const ramp of track.ramps) {
    const metric = track.metric(ramp.at);
    for (let i = 0; i <= ramp.run * 2; i++)
      stations.add(ramp.at - (i * 0.5) / metric);
    stations.add(ramp.at + ramp.gap / metric);
  }
  // Keep the triangle range of each metre while we place scenery. Use
  // the mesh itself so a prop on a rut, bank or junction sees the same
  // surface as the renderer. These lookup tables expire after loading.
  const spans: {
    end: number;
    lo: number;
    hi: number;
    mesh: T.Mesh;
  }[] = [];
  let pending: Omit<(typeof spans)[number], "mesh">[] = [];
  // Material boundaries duplicate vertices. Give both copies the same
  // cross-slope normal, including where a new terrain chunk starts.
  const bankNormals: number[] = [];
  let previous = from;
  let last = line(from);
  for (const d of [...stations].sort((a, b) => a - b).slice(1)) {
    let row = line(d, !track.fast && d === track.fork),
      woodland = track.forest(d);
    const lo = faces.length;
    for (let i = 0; i < row.length - 1; i++) {
      let exterior = i < 6 || i >= 19;
      if (
        track.gap((d + previous) / 2) ||
        (exterior && row[i].divider && last[i].divider) ||
        (exterior && track.deck(d))
      )
        continue;
      const n = vertices.length / 3,
        mat = row[exterior && i < 6 ? i : i + 1].c;
      let brightness =
        1 + 0.026 * sin(d * 187.63 + i * 38) + 0.015 * cos(d * 0.88 + i);
      if ([8, 10, 14, 16].includes(i)) brightness *= 0.85;
      color.setHex(colors[mat]).multiplyScalar(brightness);
      if (track.cliff(d) && i >= 20)
        color.setHex(i === 20 ? 0xb6d5f8 : 0x56688b).multiplyScalar(brightness);
      if (!woodland && (i === 6 || i === 18) && !exterior && !row[i].divider)
        color.setHex(mat === 3 ? 0xc2ffff : mat === 6 ? 0xffbe41 : 0xf4faff);
      if (
        !woodland &&
        i === 12 &&
        mat === 0 &&
        d % 9 < 4 &&
        !track.inJunction(d, 12)
      )
        color.setHex(track.mappedDrive ? 0xeeeeea : 0xf1d088);
      for (let j = 0; j < 4; j++) {
        const section = j < 2 ? last : row;
        const column = i + (j % 2);
        const p = section[column];
        if (exterior && !p.inner && (column < 5 || column > 20)) {
          const west = section[max(0, column - 1)];
          const east = section[min(section.length - 1, column + 1)];
          const slope = (east.y - west.y) / max(0.1, east.across - west.across);
          const grade = track.grade(p.d);
          const up = 1 / Math.sqrt(1 + slope * slope + grade * grade);
          bankNormals.push(
            vertices.length / 3,
            -up * (slope * cos(p.a) + grade * sin(p.a)),
            up,
            up * (grade * cos(p.a) - slope * sin(p.a)),
          );
        }
        vertices.push(p.x, p.y, p.z);
        samples.push(p.across, p.d, mat);
        cover.push(snowDepth(track, p.across, p.d, p.c));
        if (track.inJunction(d, 6) && !exterior) {
          const trackMark = abs(abs(p.across) - 1.2) < 0.6;
          const margin = p.divider
            ? 0
            : min(1, max(0, (abs(p.lateral) - 0.76) * 3.9));
          woodsColor
            .copy(palette[mat])
            .lerp(shoulder, woodland ? margin : 0)
            .multiplyScalar(trackMark ? 0.72 : 0.98);
          rgb.push(woodsColor.r, woodsColor.g, woodsColor.b);
        } else if (woodland) {
          // A ragged snow margin, fading into the tracks left by the tyres.
          const lateral = p.lateral;
          const edge =
            abs(lateral) +
            0.065 * sin(p.d * 0.38 + lateral * 6) +
            0.04 * sin(p.d * 0.1);
          const blend =
            p.c === 3 || p.c === 5 || (p.c === 2 && abs(lateral) > 1)
              ? 0
              : min(1, max(0, (edge - 0.64) * 2.65));
          woodsColor.copy(palette[p.c]).lerp(shoulder, blend);
          const rut = abs(abs(p.across) - 1.2) < 0.55 ? 0.8 : 1;
          woodsColor.multiplyScalar(
            rut * (0.98 + sin(p.d * 0.27 + p.across) * 0.025),
          );
          rgb.push(woodsColor.r, woodsColor.g, woodsColor.b);
        } else rgb.push(color.r, color.g, color.b);
      }
      // Resolve the moving ridges around tyres and the V blade without
      // increasing the tessellation of the distant mountains or the verges.
      // Keep identical edge vertices on successive rows, even where the
      // road widens near a fork. Otherwise the height offset opens cracks.
      const slices = [2, 2, 2, 6, 2, 6, 2, 2, 2][i - 8] ?? 1;
      let left = n,
        back = n + 2;
      for (let k = 1; k <= slices; k++) {
        const end = k >= slices;
        const right = end ? n + 1 : vertices.length / 3,
          front = end ? n + 3 : right + 1;
        if (!end)
          for (const vi of [n, n + 2]) {
            const u = k / slices;
            for (const data of [vertices, samples, rgb])
              for (let ch = 0; ch < 3; ch++) {
                const start = vi * 3 + ch;
                data.push(data[start] * (1 - u) + data[start + 3] * u);
              }
            cover.push(cover[vi] * (1 - u) + cover[vi + 1] * u);
          }
        faces.push(left, right, back, right, front, back);
        left = right;
        back = front;
      }
    }
    pending.push({ end: d, lo, hi: faces.length });
    previous = d;
    last =
      !track.fast && (d === track.fork || d === track.merge)
        ? line(d, d === track.merge)
        : row;
    if (d % 96 === 0 || d === to) {
      flush();
      cover.length =
        samples.length =
        vertices.length =
        rgb.length =
        faces.length =
          0;
    }
  }
  function flush() {
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setAttribute("station", new T.Float32BufferAttribute(samples, 3));
    g.setAttribute("snowCover", new T.Float32BufferAttribute(cover, 1));
    g.setIndex(faces);
    g.computeVertexNormals();
    for (let i = 0; i < bankNormals.length; i += 4)
      g.attributes.normal.setXYZ(
        bankNormals[i],
        bankNormals[i + 1],
        bankNormals[i + 2],
        bankNormals[i + 3],
      );
    bankNormals.length = 0;
    let a = new T.Mesh(g, surface);
    a.receiveShadow = true;
    a.userData.unique = true;
    root.add(a);
    for (const span of pending) spans.push({ ...span, mesh: a });
    pending = [];
  }
  return (x: number, d: number) => {
    const p = track.point(x, d);
    let lo = 0,
      hi = spans.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (spans[mid].end < d) lo = mid + 1;
      else hi = mid;
    }
    for (const index of [lo, lo + 1, lo - 1]) {
      const span = spans[index];
      if (!span) continue;
      const g = span.mesh.geometry,
        idx = g.index!.array,
        pos = g.attributes.position;
      for (let j = span.lo; j < span.hi; j += 3) {
        const a = idx[j],
          b = idx[j + 1],
          c = idx[j + 2];
        const ax = pos.getX(a),
          az = pos.getZ(a);
        const bx = pos.getX(b) - ax,
          bz = pos.getZ(b) - az;
        const cx = pos.getX(c) - ax,
          cz = pos.getZ(c) - az;
        const det = bx * cz - bz * cx;
        if (Math.abs(det) < 1e-8) continue;
        const u = ((p.x - ax) * cz - (p.z - az) * cx) / det;
        const v = ((p.z - az) * bx - (p.x - ax) * bz) / det;
        if (u >= -0.001 && v >= -0.001 && u + v <= 1.001)
          return pos.getY(a) * (1 - u - v) + pos.getY(b) * u + pos.getY(c) * v;
      }
    }
    return floor && abs(x) > track.width(d) + 4
      ? floor(p.x, p.z)
      : track.ground(x, d);
  };
}
export function landscape(track: Track) {
  let root = new T.Group(),
    fixed = new T.Group(),
    id = track.id,
    seed = 931 + id,
    sky = track.spec.sky;
  let rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const chimneySmoke: { cloud: Obj; y: number; x: number }[] = [];
  let village = id === 0 || id === 10,
    night = sky >= 2;
  const place = (d: number, offset: number, y = 0) =>
    group(
      fixed,
      track.center(d) + offset,
      surfaceAt(track.center(d) + offset, d) + y,
      -d,
    );
  const solid = (a: Obj, r: number, type: "house" | "pine" | "outcrop") =>
    track.hazards.push({
      x: a.position.x,
      d: -a.position.z,
      r,
      type,
      swing: 0,
    });
  const festive = track.adventure;
  const baubles = festive ? [red, gold, 0x199d96, 0xe94c6b] : lamps;
  const alt = track.shortcut!;
  const startArch = new T.Group();
  const masks = [new SnowSystem(track)];
  if (!track.mappedDrive) masks.push(new SnowSystem(alt));
  const valleyFloor = track.mappedDrive ? undefined : hills(track, root);
  const surfaceAt = terrain(track, root, masks[0], valleyFloor);
  let shortcutAt = surfaceAt;
  if (track.mappedDrive) valley(track, fixed, rand);
  else {
    if (festive) {
      // Candle lanterns lead out of the market and pick out the switchbacks.
      for (let d = 16; d < track.length; d += 24) {
        if (d > track.fork - 55 && d < track.merge + 55) continue;
        for (const side of [-1, 1]) {
          if (d > 360 && side !== (track.bend(d) > 0 ? -1 : 1)) continue;
          const post = place(d, side * (track.width(d) + 1.35), -0.18);
          cyl(post, plank, 0, 1.4, 0, 0.115, 3);
          box(post, brown, 0, 2.88, 0, 0.74, 0.15, 0.74);
          cyl(post, -0xffbc53, 0, 3.3, 0, 0.31, 0.74);
          peak(post, dark, 0, 3.87, 0, 0.61, 0.58);
          peak(post, white, 0, 3.98, 0, 0.52, 0.52);
        }
      }
      for (const [d, side] of [
        [48, 1],
        [212, -1],
        [3065, 1],
      ]) {
        const fir = place(d, side * 12, -0.5);
        pine(fir, 2.05, true, baubles);
        star(group(fir, 0, 8.48, 0), 0.68);
        solid(fir, 0.75, "pine");
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4;
          const present = place(
            d + 3.5 * sin(a),
            side * 12 + 3.5 * cos(a),
            -0.13,
          );
          present.rotation.y = a;
          present.scale.setScalar(1 + rand() * 0.65);
          gift(present, [red, 0x138578, 0x454dab, gold][i % 4]);
        }
      }
      // Striped market stalls face the road between pairs of cottages.
      for (const [d, side] of [
        [14, -1],
        [70, -1],
        [98, 1],
        [154, -1],
        [238, 1],
        [294, -1],
      ]) {
        const stall = place(d, side * 10, -0.32);
        stall.rotation.y = -side * 1.35;
        box(stall, plank, 0, 0.88, 0, 5, 1.75, 2.6);
        for (const x of [-2.28, 2.28]) cyl(stall, brown, x, 2.4, 0, 0.12, 3.6);
        for (let i = -4; i <= 4; i++) {
          const c = i % 2 ? white : red;
          box(stall, c, i * 0.64, 4, 0, 0.65, 0.25, 3.6).rotation.x = 0.17;
          ball(stall, c, i * 0.64, 3.61, 1.78, 0.33, 0.32, 0.13);
          if (i % 2)
            gift(group(stall, i * 0.55, 1.75, 0.52), i > 0 ? red : 0x14867c);
        }
        solid(stall, 2.55, "house");
      }
      // Ice spires along the distant banks give the gorge a visible rim.
      for (const side of [-1, 1])
        for (let i = -4; i <= 4; i++) {
          const d = track.bridge + i * 6;
          const ice = group(
            fixed,
            side * (28 + 4 * sin(i)),
            track.height(d) - 10,
            -d,
          );
          const h = 12 + 6 * cos(i * 3.8 + side);
          cyl(ice, 0x71b4dd, 0, h / 2 - 3, 0, 4, h);
          ball(ice, white, 0, h - 3, 0, 4.2, 1.22, 4.25);
          peak(ice, 0xbbecff, -side * 3, h - 5, 0, 0.66, 5).rotation.x = PI;
        }
      // Twin timber portals frame the safe crossing.
      for (const d of [track.bridge - 24, track.bridge + 24]) {
        const arch = place(d, 0);
        const span = track.limit(d);
        for (const side of [-1, 1]) {
          box(arch, plank, side * span, 4, 0, 0.62, 8, 0.7);
          box(
            arch,
            red,
            side * (span - 1.08),
            6.12,
            0,
            0.43,
            3.3,
            0.51,
          ).rotation.z = side * 0.79;
          const roof = group(arch, side * span * 0.55, 8.52, 0);
          roof.rotation.z = -side * 0.29;
          box(roof, red, 0, 0, 0, span * 1.22, 0.55, 2.7);
          box(roof, white, 0, 0.39, 0, span * 1.24, 0.32, 2.84);
        }
        box(arch, plank, 0, 7.36, 0, span * 2 + 0.8, 0.61, 0.8);
        star(group(arch, 0, 8.01, 0.81), 1.16);
      }
      // A snowy hamlet below the two exposed hairpins.
      for (const d of [2440, 2470, 2510, 2545, 2580, 2830, 2870, 2910, 2940]) {
        if (!track.sceneryFits(54, d, 12)) continue;
        const p = track.point(54, d);
        const shelf = group(fixed, 54, valleyFloor!(p.x, p.z) + 1, -d);
        ball(shelf, 0xd8eaff, 0, -9, 0, 15, 10, 14);
        const cottage = group(shelf, 0, 0.35, 0);
        cottage.rotation.y = -1.24;
        house(cottage, d % 20 ? red : 0x168481);
        for (const x of [-9, 9]) pine(group(shelf, x, -0.6, 4), 1.5);
      }
      for (const side of [-1, 1]) {
        for (let d = track.bridge - 24; d <= track.bridge + 24; d += 4) {
          const rail = place(d, side * track.limit(d));
          for (const y of [0.58, 1.37])
            box(rail, plank, 0, y, 0, 0.2, 0.2, 4.2);
          box(rail, white, 0, 1.52, 0, 0.26, 0.12, 4.2);
          box(rail, brown, 0, -2.5, 0, 0.38, 0.45, 6.45).rotation.x =
            side * 0.87;
        }
      }
    }
    for (const o of track.hazards) {
      if (o.type !== "pine") continue;
      const tree = place(o.d, o.x, -0.23);
      pine(tree, o.r / 0.32, rand() < (id === 14 ? 0.088 : 0.012));
      tree.rotation.y = rand() * PI;
    }
    if (festive) {
      // Use a separate seed so adding forest depth cannot move a roadside hazard.
      let seed = 814;
      const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (const side of [-1, 1])
        for (let d = 385; d < 2180; d += 4 + noise() * 3) {
          if (!track.forest(d) || Math.abs(track.event - d) < 50) continue;
          for (const [row, offset] of [16, 22, 28].entries()) {
            const at = d + noise() * 4,
              x = side * (offset + noise() * 3);
            if (
              !track.sceneryFits(x, at, 2.1) ||
              side * track.bend(at) * Math.abs(x) > 0.85
            )
              continue;
            const tree = place(at, x, -1.2);
            const size =
              row === 0 ? 0.85 + noise() * 1.25 : 1.55 + noise() * 1.6;
            forestFir(tree, size);
            tree.rotation.y = noise() * PI;
            if (row === 2) tree.traverse((o) => (o.userData.detail = 2));
          }
          if (noise() < 0.65) {
            const x = side * (track.width(d) + 2.4 + noise() * 1.5);
            forestFir(place(d, x, -0.22), 0.39 + noise() * 0.42);
          }
        }
    }
    // Buildings, guide poles and tree lines are all positioned in the same coordinates as the driving surface.
    for (let d = -20; d < track.length + 32; d += 4) {
      const market = festive && (d < 340 || d > track.length - 90);
      let w = track.width(d),
        bridge = track.deck(d);
      for (let side of [-1, 1]) {
        if (
          (abs(d - track.fork) < 56 || abs(d - track.merge) < 56) &&
          side === track.side
        )
          continue;
        if (
          track.inJunction(d, 9) ||
          track.ramps.some((r) => d > r.at - r.run - 2 && d < r.at + r.gap + 9)
        )
          continue;
        if (bridge) {
          let x = track.limit(d);
          let a = place(d, side * x);
          a.position.y = track.height(d);
          box(a, brown, 0, -6, 0, 0.6, 12, 0.62);
          if (abs(d - track.bridge) > 9 || id < 3) {
            box(a, red, 0, 1, 0, 0.26, 2, 0.25);
            ball(a, -gold, 0, 2, 0, 0.21);
          }
          continue;
        }
        if (
          d % 64 === 0 &&
          abs(track.bend(d)) < 0.006 &&
          (d < track.fork - 70 || d > track.merge + 70)
        ) {
          let x = track.center(d) + side * (88 + rand() * 30),
            h = 28 + rand() * 83;
          if (track.sceneryFits(x, d, 48)) {
            // Keep the skyline at its authored height and bury the base
            // in the actual hillside, including across steep hairpins.
            const p = track.point(x, d);
            const base = min(
              track.height(d) - h * 0.32,
              valleyFloor!(p.x, p.z) - 10,
            );
            const tip = track.height(d) + h * 0.68;
            mountain(
              fixed,
              x,
              base,
              -d,
              48,
              Math.max(14, tip - base),
              d * side + id,
            );
          }
        }
        if (track.forest(d)) {
          // Leave an opening around the landmark and both arms of the fork.
          const margin = w;
          if (abs(d - track.event) > 65 && d % 8 === 0) {
            const offset = side * (margin + 2.6 + rand() * 2.3);
            const bank = place(d, offset, -0.54);
            bank.rotation.x = Math.atan(track.grade(d));
            ball(
              bank,
              0xe8f6ff,
              0,
              0,
              0,
              1.9 + rand(),
              0.74 + rand() * 0.88,
              2.1 + rand() * 1.7,
            );
            if (rand() < 0.29) {
              ball(bank, 0x59657a, 0, 1.04, 0, 1.32, 0.93, 1.27);
              ball(bank, 0xf2fbff, 0, 1.61, 0, 1.12, 0.44, 1.04);
              solid(bank, 1.17, "outcrop");
            }
          }
          if (festive && d % 12 === 0) {
            const fir = place(d, side * (w + 4 + rand() * 2), -0.38);
            pine(fir, 0.86 + rand() * 0.78);
            solid(fir, 0.53, "pine");
          }
          if (d % 8 === 0 && abs(d - track.event) > 44) {
            const x = side * (margin + 7 + rand() * 2);
            const size = 1.38 + rand() * 1.52;
            const spruce = place(d, x, -0.49);
            pine(spruce, size);
            solid(spruce, 0.32 * size, "pine");
          }

          continue;
        }
        if (
          !festive &&
          d % 12 === 0 &&
          !(id === 2 && abs(d - track.event) < 75)
        ) {
          let a = place(d, side * (w + 0.55));
          cyl(a, red, 0, 0.76, 0, 0.105, 1.65);
          cyl(a, -white, 0, 1.22, 0, 0.115, 0.5);
          if (night || d % 36 === 0) ball(a, -gold, 0, 1.68, 0, 0.16);
        }
        if (
          id !== 4 &&
          d % 24 === 0 &&
          abs(d - track.event) < 119 &&
          id !== 3
        ) {
          let spruce = place(d, side * (w + 7.5), -0.55);
          pine(spruce, 1.3 + rand() * 1.28, id === 7);
        }
        if (festive && track.cliff(d) && side > 0) {
          const fence = place(d, w + 0.93);
          box(fence, plank, 0, 1.08, 0, 0.28, 0.45, 5.1).rotation.x = Math.atan(
            track.grade(d),
          );
          box(fence, red, 0, 0.85, 0, 0.35, 1.7, 0.35);
          ball(fence, white, 0, 1.74, 0, 0.29, 0.17, 0.29);
          continue;
        }
        if (track.cliff(d) && side > 0 && d % 12 === 0) {
          let edge = place(d, w + 1.22);
          cyl(edge, red, 0, 1.27, 0, 0.15, 2.54);
          ball(edge, -gold, 0, 2.59, 0, 0.24);
        }
        if (
          abs(d - track.fork) < 102 ||
          abs(d - track.event) < 124 ||
          (track.cliff(d) && side > 0)
        )
          continue;
        let town =
          market ||
          (village && sin(d * 0.006) > -0.35) ||
          d < 55 ||
          d > track.length - 50;
        if (
          market &&
          ((side === 1 && [48, 3065].some((at) => abs(d - at) < 7)) ||
            (side === -1 && abs(d - 212) < 7))
        )
          continue;
        if (town && (d % 28 === 0 || d === -16)) {
          let a = place(d, side * (w + 9 + rand() * 3), -0.61);
          a.rotation.y = -side * 1.17;
          house(
            a,
            [0xbb3430, 0x168481, 0xd19351, 0x8f4839, 0x4666ac][
              Math.floor(rand() * 5)
            ],
            rand() < 0.46,
          );
          solid(a, 4.55, "house");
          if (d % 84 === 0 && side === 1) {
            const chimney = group(root, a.position.x, a.position.y, -d);
            chimney.rotation.y = a.rotation.y;
            for (let k = 0; k < 3; k++) {
              const cloud = ball(chimney, 0x8994ac, 2.55, 0, -1.7, 0.5);
              chimneySmoke.push({
                cloud,
                x: 2.55,
                y: a.children[3].position.y + 0.22,
              });
            }
          }
        } else if (
          town
            ? d % 28 === 8
            : d % (id === 2 ? 8 : 16) === 0 && id !== 4 && id !== 1
        ) {
          let a = place(d, side * (w + 3.3 + rand() * 4), -0.22);
          pine(
            a,
            town ? 0.75 + rand() * 0.5 : 0.74 + rand() * 0.78,
            town || rand() < 0.083,
            baubles,
          );
          solid(a, 0.83, "pine");
        }
        if ((id !== 4 || town) && d % 8 === 0) {
          let off = w + 1.65 + rand() * 2.9;
          ball(
            fixed,
            0xe9f8ff,
            track.center(d) + side * off,
            track.ground(side * off, d) - 0.21,
            -d,
            1.9 + rand(),
            0.73 + rand() * 0.64,
            2.36,
          );
          if (d % 8 === 0 && rand() < 0.6) {
            let bush = place(d, side * (w + 1.8), -0.2);
            for (let j = 0; j < 4; j++) {
              let x = rand() * 1.85 - 0.92;
              ball(bush, 0x166c60, x, 0.45, 0, 0.53, 0.63, 0.51);
              ball(bush, white, x, 0.82, 0, 0.5, 0.34, 0.48);
            }
          }
        }
        if (!market && d % 16 === 0 && abs(track.bend(d)) < 0.015) {
          let a = place(d, side * (w + 8 + rand()));
          if (id === 4) a.position.x += side * 11;
          a.position.y -= 1.4;
          pine(a, 1 + rand() * 2.1);
          const density = (((d + side * 7) % 97) + 97) % 97;
          a.traverse(
            (o) =>
              (o.userData.detail =
                density < 40 ? 1 : density < 65 ? 2 : density < 85 ? 3 : 4),
          );
          if (d % 48 === 0)
            grove(place(d, side * (w + 5.25)), Math.abs(d / 48));
        }
        if (!festive && town && d % 24 === 0) {
          let a = place(d, side * (w + 1.5));
          cyl(a, dark, 0, 2.14, 0, 0.14, 4.42);
          box(a, blackout.bulb, 0, 4.53, 0, 0.66, 1, 0.66);
          peak(a, dark, 0, 5.22, 0, 0.68, 0.65);
        }
        if (d % 48 === 0 && town && !market) {
          let a = place(d, side * (w + 3));
          snowman(a);
        }
      }
      if (
        !bridge &&
        track.clear(d) &&
        d % 40 === 0 &&
        (market || village || d < 44 || d > track.length - 46)
      ) {
        for (let i = -14; i <= 14; i++) {
          let x = (i * (w + 2)) / 14;
          ornament(
            fixed,
            baubles[(i + 14) % 4],
            track.center(d) + x,
            track.height(d) + 6.2 + x * x * 0.015,
            -d,
            0.153,
          );
        }
        for (let i = -14; i < 14; i++) {
          let x = ((i + 0.5) * (w + 2)) / 14;
          box(
            fixed,
            dark,
            track.center(d) + x,
            track.height(d) + 6.2 + x * x * 0.015,
            -d,
            (w + 2) / 13,
            0.046,
            0.046,
          ).rotation.z = 0.03 * x;
        }
        for (let j of [-1, 1])
          cyl(
            fixed,
            brown,
            track.center(d) + j * (w + 2),
            track.height(d) + 4.05,
            -d,
            0.114,
            8.1,
          );
      }
    }
    for (let d = 40; d < track.length; d += 16) {
      let bend = track.slope(d + 12) - track.slope(d - 9);
      if (
        abs(bend) < 0.265 ||
        track.deck(d) ||
        abs(d - track.fork) < 37 ||
        abs(d - track.merge) < 38
      )
        continue;
      let sign = Math.sign(bend),
        a = place(d, -sign * (track.width(d) + 1.4));
      a.rotation.y = 0;
      box(a, brown, 0, 0.99, 0, 0.23, 2, 0.18);
      box(a, -gold, 0, 2.11, 0, 2.21, 1.74, 0.16);
      for (let j of [-1, 1])
        box(a, dark, 0, 2.11 + j * 0.32, 0.12, 1.07, 0.3, 0.1).rotation.z =
          -sign * j * 0.72;
    }
    // Batch the starting arch separately so the banner never blocks the
    // chase camera between crossing the line and clearing the arch.

    const startParts = new T.Group();
    gate(group(startParts, 0, track.height(11), -11), track.width(11), false);
    batch(startParts, startArch);
    gate(place(track.length, 0), track.width(track.length), true);
    if (track.deck(track.bridge))
      box(
        fixed,
        festive ? 0x68c8ed : 0x185483,
        track.center(track.bridge),
        track.height(track.bridge) - 9,
        -track.bridge,
        79,
        0.5,
        54,
      );
    if (id === 4) {
      for (let d = -18; d < track.length + 26; d += 2) {
        if (track.deck(d)) continue;
        box(fixed, 0x126997, 0, track.height(d) - 0.91, -d, 70, 0.16, 2.1);
        for (let side of [-1, 1]) {
          let x = track.center(d) + side * 14.75;
          box(
            fixed,
            0xeaffff,
            x,
            track.height(d) + 0.06,
            -d,
            0.32,
            0.13,
            2.5,
          ).rotation.y = -Math.atan(track.slope(d));
          if (d % 6 === 0)
            box(
              fixed,
              0x2488bb,
              x - side * 0.95,
              track.height(d) + 0.05,
              -d,
              0.13,
              0.09,
              2.65,
            ).rotation.y = side * 0.71;
        }
      }
    }

    if (id <= 1)
      for (let d of id === 0 ? [track.length - 37] : [126, 473, 728]) {
        let base = place(d, track.width(d) + 14);
        cyl(base, 0xf5c38b, 0, 6, 0, 3.8, 12);
        peak(base, red, 0, 14, 0, 5.1, 5.54);
        peak(base, white, 0, 15, 0, 4.5, 4.93);
        box(base, brown, 0, 2.06, 3.72, 2.5, 4.12, 0.33);
        for (let side of [-1, 1])
          box(base, blackout.glass, side * 1.72, 5.6, 3.46, 1.3, 1.73, 0.19);
        let blades = group(
          root,
          base.position.x,
          base.position.y + 10,
          -d + 4.4,
        );

        for (let j = 0; j < 4; j++) {
          let arm = group(blades);
          arm.rotation.z = j * PI * 0.5;
          box(arm, brown, 0, 4, 0, 0.38, 8, 0.35);
          box(arm, 0xffe6bc, 0.92, 5, 0, 1.62, 5.85, 0.16);
          box(arm, red, 0.92, 7.3, 0, 1.62, 0.53, 0.23);
        }
        ball(blades, red, 0, 0, 0.26, 0.88);
        track.hazards.push({
          x: base.position.x,
          d,
          r: 3.85,
          type: "house",
          swing: 0,
        });
      }
    if (track.deck(track.bridge))
      for (let d = track.bridge - 23; d <= track.bridge + 23; d++) {
        let a = place(d, 0, -0.27);
        box(a, plank, 0, 0, 0, track.limit(d) * 2, 0.41, 1.06);
      }

    shortcutAt = terrain(alt, root, masks[1], valleyFloor);
    for (let j of [-1, 1]) {
      const post = place(
        track.fork - 6,
        j * (track.width(track.fork - 6) + 2.5),
      );
      const shortcut = j === track.side;
      cyl(post, brown, 0, 1.9, 0, 0.15, 3.8);
      box(post, shortcut ? -0xc42f3b : -0x08754c, 0, 3.36, 0, 4.4, 2.4, 0.28);
      for (let k of [-1, 1])
        box(
          post,
          -white,
          0,
          3.36 + k * 0.38,
          0.17,
          1.5,
          0.32,
          0.11,
        ).rotation.z = -j * k * 0.61;
      for (const k of [-1, 1]) ball(post, -gold, k * 1.83, 4.23, 0.17, 0.13);
      if (shortcut) {
        if (alt.ramps.some((r) => r.rocket)) {
          const jet = group(post, 0, 5.68, 0);
          jet.rotation.z = -j * 0.45;
          cyl(jet, -white, 0, 0, 0, 0.32, 1.05);
          peak(jet, -red, 0, 0.79, 0, 0.34, 0.57);
          peak(jet, -gold, 0, -0.8, 0, 0.25, 0.6).rotation.x = PI;
        } else star(group(post, 0, 5.22, 0), 0.55);
      }
      // Continuous tyre trails and chevrons let players follow either exit.
      const lane = shortcut ? alt : track;
      for (const end of [lane.fork, lane.merge]) {
        const dir = end === lane.fork ? 1 : -1;
        for (let u = lane.fast ? 2 : -20; u < lane.junctionLength + 8; u += 2) {
          const d = end + (dir * u) / lane.scale;
          for (const x of [-1.12, 1.12]) {
            const rut = group(fixed, x, lane.ground(x, d) + 0.022, -d);
            rut.userData.lane = lane;
            box(
              rut,
              lane.road(d) === 0 ? 0x323d4d : 0x7d8c9f,
              0,
              0,
              0,
              0.27,
              0.018,
              1.76,
            ).rotation.x = Math.atan(lane.grade(d));
          }
        }
        for (const u of [10, 18, 26, 34]) {
          const d = end + (dir * u) / lane.scale;
          const x = j * (lane.width(d) + 0.52);
          const guide = group(fixed, x, lane.ground(x, d), -d);
          guide.userData.lane = lane;
          cyl(guide, brown, 0, 0.47, 0, 0.09, 0.94);
          ball(guide, shortcut ? -0xff4940 : -0x39ff96, 0, 1.02, 0, 0.21);
        }
      }
    }
    for (const lane of [track, alt])
      for (const ramp of lane.ramps) {
        const onRamp = (offset: number, x: number, h = 0) => {
          const d = ramp.at + offset / lane.metric(ramp.at);
          const part = group(fixed, x, lane.ground(x, d) + h, -d);
          part.userData.lane = lane;
          return part;
        };
        // Set the landing face down into the ravine, flush with the road lip.
        const landing = onRamp(ramp.gap, 0);
        if (!lane.fast && (id === 5 || id === 2)) {
          const stack = onRamp(ramp.gap * 0.5, 0, -2.9);
          for (let i = 0; i < (id === 5 ? 4 : 1); i++) {
            cyl(stack, brown, 0, i * 0.68, 0, 0.45, 13).rotation.z = PI / 2;
            cyl(stack, white, 0, i * 0.68 + 0.27, 0, 0.28, 13).rotation.z =
              PI / 2;
          }
        }
        if (!lane.fast && [3, 7, 11, 15].includes(id)) {
          for (const side of [-1, 1])
            for (const offset of [-9, -5, -1, ramp.gap + 1, ramp.gap + 5]) {
              const post = onRamp(
                offset,
                side * (lane.width(ramp.at + offset) + 0.22),
              );
              box(post, 0x475974, 0, -2, 0, 0.46, 6, 0.45);
              box(post, -0xffac37, 0, 0.83, 0, 0.52, 0.33, 0.51);
            }
        }
        const rim = lane.width(ramp.at + ramp.gap / lane.metric(ramp.at));
        box(landing, 0x596e89, 0, -6, -0.38, 2 * rim, 11.86, 0.75);
        box(landing, 0xbdd8ee, 0, -0.22, -0.38, 2 * rim, 0.42, 0.76);
        const lip = onRamp(0, 0);
        box(lip, 0x627891, 0, -6, 0.23, lane.width(ramp.at) * 2, 11.75, 0.46);
        // Close the terrain cross sections all the way to the water. Keep
        // rocks on the banks, away from the collision-free landing pad.
        const river = onRamp(0, 0, -12 - ramp.rise);
        const reach = lane.fast ? 12 : 38;
        box(
          river,
          id === 8 ? 0x49506a : 0x28769d,
          0,
          0,
          -ramp.gap / 2,
          reach * 2 + 8,
          0.4,
          ramp.gap + 5,
        );
        for (let k = 0; k < 32; k++) {
          const x = sin(k * 64) * reach,
            z = -(0.12 + (0.76 * ((k * 17) % 32)) / 32) * ramp.gap;
          box(
            river,
            k % 3 ? 0x70c9dd : 0xbbe8f9,
            x,
            0.24,
            z,
            1.3 + (k % 6),
            0.04,
            0.14 + (k % 4) * 0.06,
          );
        }
        for (const bank of [lip, landing]) {
          const direction = bank === lip ? 1 : -1;
          const half = bank === lip ? lane.width(ramp.at) : rim;
          box(bank, 0x405473, 0, -8, direction * 0.48, reach * 2, 15.7, 0.91);
          for (const side of [-1, 1])
            for (let x = half + 1.6; x < reach; x += 2.8) {
              const h = 14 + 0.55 * sin(x * 14);
              const shard = group(bank, side * x, -7, direction * 0.31);
              cyl(shard, id === 12 ? 0x7bbadc : 0x536985, 0, 0, 0, 1.84, h);
              ball(shard, white, 0, h / 2, 0, 1.99, 0.51, 1.94);
              if (x < half + 6 || id === 12)
                peak(
                  shard,
                  0x9bdffc,
                  0,
                  h / 2 - 1.6,
                  -direction * 1.68,
                  0.54,
                  3.8,
                ).rotation.x = PI;
            }
        }
        if (
          !lane.fast &&
          ramp.at === track.jump &&
          (id === 0 || id === 8 || id === 6)
        ) {
          const prop = onRamp(ramp.gap / 2, 0, id === 0 ? -1.5 : -1.2);
          if (id === 0) ball(prop, white, 0, 0.2, 0, 6, 2, 2);
          if (id === 6)
            for (let j of [-1, 1]) box(prop, dark, 0, 0.2, j, 26, 0.35, 0.2);
          if (id === 8) {
            box(prop, gold, 0, 0.7, 0, 5, 2, 2.3);
            for (let j of [-1, 1])
              cyl(prop, dark, j * 1.6, 0.38, 1.1, 0.8, 0.42).rotation.x =
                PI / 2;
          }
        }
      }
    // Alternate branch props are projected through its independent route frame.
    for (let d = alt.fork + 50; d < alt.merge - 48; d += 14) {
      if (alt.inJunction(d, 6) || alt.gap(d) || alt.forest(d)) continue;
      for (let side of [-1, 1]) {
        const peg = group(
          fixed,
          side * (alt.width(d) + 0.16),
          alt.ground(side * alt.width(d), d),
          -d,
        );
        peg.userData.lane = alt;
        cyl(peg, 0x246158, 0, 0.52, 0, 0.105, 1.04);
        ball(peg, -gold, 0, 1.1, 0, 0.21);
      }
    }
    if ([1, 5, 10].includes(id)) {
      const arch = group(fixed, 0, alt.height(alt.bridge), -alt.bridge);
      arch.userData.lane = alt;
      const c = id === 1 ? red : id === 5 ? brown : 0x2d5871;
      for (let j of [-1, 1]) {
        box(arch, c, j * 5, 2.8, 0, 0.65, 6, 14);
        box(arch, c, j * 2.7, 6.6, 0, 6, 0.45, 15).rotation.z = -j * 0.38;
        for (let k = -6; k <= 6; k += 3)
          ball(arch, blackout.bulb, j * 4.4, 5, k, 0.19);
      }
      if (id === 5)
        for (let i = -5; i <= 5; i++)
          cyl(arch, brown, 0, 6.3, i, 0.5, 14).rotation.z = PI / 2;
    }
    for (const o of alt.hazards)
      if (o.type === "pine") {
        const a = group(fixed, o.x, shortcutAt(o.x, o.d) - 0.25, -o.d);
        a.userData.lane = alt;
        pine(a, o.r / 0.32, id === 14 && rand() < 0.13);
      }
    for (let i = 0; i < 12; i++) {
      const x = (i - 6) * 28;
      const h = 120 + rand() * 75;
      if (!track.sceneryFits(x, track.length + 88, 57)) continue;
      mountain(
        fixed,
        x,
        track.height(track.length) - h * 0.5,
        -track.length - 88,
        57,
        h,
        i + id,
      );
    }
    if (id === 1)
      for (let d of [152, 627, 1060]) {
        if (!track.clear(d)) continue;
        let x = d % 2 ? 17 : -17;
        let barn = place(d, x, -0.5);
        barn.rotation.y = x < 0 ? 1.2 : -1.2;
        house(barn, red, true);
        box(barn, brown, 0, 2.22, 3.8, 5.6, 4.55, 0.22);
        for (let i of [-1, 1])
          box(barn, white, 0, 2.22, 3.97, 6.83, 0.24, 0.18).rotation.z =
            i * 0.65;
        solid(barn, 4.8, "house");
        const tower = place(d + 8, x);
        cyl(tower, 0xabbccc, 0, 6, 0, 2.8, 12);
        peak(tower, red, 0, 13, 0, 3.1, 2.4);
        solid(tower, 2.8, "house");
      }
    if (id === 3 || id === 13) {
      for (let i = -1; i <= 1; i += 2) {
        // A broken ridge frames the eagle pass and the avalanche chute.
        for (let j = -1; j <= 1; j++) {
          const d = track.event + j * 12;
          const offset = i * (25 + 3 * Math.abs(j));
          if (!track.sceneryFits(offset, d, 9)) continue;
          const cliff = place(d, offset, -12);
          mountain(
            cliff,
            0,
            0,
            0,
            9,
            j === 0 ? 32 : 22 + i * j * 4,
            id + i * 2 + j,
          );
          for (let k = 0; k < 4; k++) {
            const size = 1.6 + 0.7 * cos(k * 4 + j);
            const x = -i * (5 + k * 0.67);
            const y = track.ground(offset + x, d) - cliff.position.y;
            ball(cliff, 0x617391, x, y, 0, size, size * 1.1, size * 1.6);
            ball(
              cliff,
              white,
              x,
              y + 0.83 * size,
              0,
              size * 0.91,
              size * 0.42,
              size * 1.41,
            );
          }
        }
      }
    }
    // Low leeward banks tucked against existing structures, outside the
    // marked route. Use an independent deterministic field for sheltered snow.
    for (const o of track.hazards) {
      if (
        !["house", "outcrop", "fence"].includes(o.type) ||
        track.inJunction(o.d, 15) ||
        track.deck(o.d) ||
        track.cliff(o.d) ||
        abs(o.x) < track.width(o.d) + 1.2
      )
        continue;
      const hollow = max(0, track.grade(o.d + 4) - track.grade(o.d - 4));
      for (let k = 0; k < 4; k++) {
        const side = Math.sign(o.x),
          d = o.d + (k - 1.6) * 1.36,
          x =
            side *
            max(
              track.width(d) + 1.2,
              abs(o.x) - o.r - 0.56 + sin(k * 3.79 + o.d) * 0.4,
            );
        const h = 0.29 + 0.35 * (0.5 + 0.5 * sin(o.d + k)) + min(0.24, hollow);
        const drift = ball(
          fixed,
          0xd7e9fc,
          x,
          track.ground(x, d) - 0.02,
          -d,
          1.05,
          h,
          1.94,
        );
        drift.rotation.x = Math.atan(track.grade(d));
        drift.rotation.y = side * 0.19;
      }
    }
  }
  const animate = track.drive ? () => {} : landmarks(track, root, fixed);
  track.indexHazards();
  for (const g of track.swarms) if (g.forest) fitEntrances(track, g);
  // Place each authored roadside object in the same frame as the road mesh.
  function bend(o: Obj) {
    let pt = (o.userData.lane ?? track).point(o.position.x, -o.position.z);
    o.position.set(pt.x, o.position.y, pt.z);
    o.rotateOnWorldAxis(new T.Vector3(0, 1, 0), -pt.a);
  }
  for (let o of fixed.children) bend(o);
  for (let o of root.children) if (!o.userData.unique) bend(o);
  batch(fixed, root);
  const chunks = root.children.filter((o) => o instanceof T.InstancedMesh);

  root.add(startArch);
  startArch.traverse((o) => {
    if (o instanceof T.InstancedMesh && o.userData.garland) chunks.push(o);
  });
  for (const mesh of chunks) mesh.computeBoundingSphere();
  const roadChunks = root.children.filter(
    (m): m is T.Mesh => m instanceof T.Mesh && m.userData.unique,
  );
  for (const m of roadChunks) m.geometry.computeBoundingSphere();
  const lanes = track.mappedDrive ? [track] : [track, alt];
  // Cache resting heights at load time, including undisturbed snow relief.
  const surfaceHeight = (lane: Track, x: number, d: number) =>
    (lane.fast ? shortcutAt : surfaceAt)(x, d) + 0.093 * snowDepth(lane, x, d);
  const people = crowd(root);
  const objects = lanes.flatMap((lane) =>
    lane.hazards
      .filter((o) => !["pine", "house", "outcrop"].includes(o.type))
      .map((o) => {
        const a = group(root, o.x, lane.ground(o.x, o.d), -o.d);
        a.userData.lane = lane;
        bend(a);
        if (o.type === "snowman") {
          const man = snowman(a, o.kind);
          if (o.kind === "giant") a.scale.setScalar(1.38);
          if (o.kind === "friend") {
            if (o.d % 3 === 0) box(man, dark, 0, 2.12, 0.66, 1, 0.26, 0.15);
            if (o.d % 3 === 1) {
              cyl(man, 0x71879f, 0, 2.87, 0, 0.58, 0.67);
              box(man, dark, 0.72, 3, 0, 0.7, 0.13, 0.17);
            }
            if (o.d % 3 === 2) cyl(man, 0x149e91, 0, 1.33, 0, 0.89, 0.24);
          }
        } else if (o.type === "hay") {
          cyl(a, 0xe39c34, 0, 1, 0, 1, 2.4).rotation.z = PI / 2;
          for (let j of [-1, 1])
            cyl(a, brown, j * 0.68, 1, 0, 1.02, 0.08).rotation.z = PI / 2;
        } else if (o.type === "crate") {
          box(a, 0x904933, 0, 0.9, 0, 1.8, 1.8, 1.8);
          for (let j of [-1, 1])
            box(a, 0xffcf82, 0, 0.91, 0.975, 2.3, 0.19, 0.09).rotation.z =
              j * 0.78;
        } else if (o.type === "wall") {
          for (let i = 0; i < 3; i++)
            box(a, 0xbddaf6, 0, 0.44 + i * 0.8, 0, 2.72, 0.77, 1.3);
          ball(a, white, 0, 2.45, 0, 1.55, 0.29, 0.8);
        } else if (o.type === "barrel") {
          cyl(a, red, 0, 0.9, 0, 0.78, 1.8);
          for (let j of [0.45, 1.35]) cyl(a, white, 0, j, 0, 0.81, 0.24);
        } else if (o.type === "fence") {
          for (let j of [-1, 1]) box(a, brown, j, 1, 0, 0.3, 2, 0.29);
          for (let j of [0.5, 1.4]) box(a, 0xd78e58, 0, j, 0.16, 3, 0.32, 0.18);
        } else if (o.type === "log") {
          if (o.swing) {
            cyl(a, brown, 0, 0, 0, 0.85, 3.8).rotation.x = PI / 2;
            cyl(a, 0xd0985f, 0, 0, 1.91, 0.73, 0.08).rotation.x = PI / 2;
            box(a, white, 0, 0.79, 0, 0.6, 0.18, 3.6);
          } else {
            cyl(a, brown, 0, 0.69, 0, 0.74, 3.2).rotation.z = PI / 2;
            box(a, white, 0, 1.4, 0, 2.9, 0.18, 0.65);
          }
        } else {
          ball(
            a,
            o.type === "pudding" ? brown : o.swing ? white : 0x564f65,
            0,
            o.swing ? 0 : 0.65,
            0,
            1.48,
          );
          ball(a, white, 0, o.swing ? 1 : 1.75, 0, 1.28, 0.49, 1.23);
          if (o.type === "pudding") ball(a, red, 0, 1.55, 0, 0.35);
        }
        const trim = o.kind ? undefined : finishProp(a, o);
        if (trim && night) nightFill(a);
        if (!o.kind && !o.swing) {
          const half = o.type === "log" ? 1.6 : o.type === "hay" ? 1.2 : 0.85;
          const left = surfaceHeight(lane, o.x - half, o.d);
          const right = surfaceHeight(lane, o.x + half, o.d);
          const center = surfaceHeight(lane, o.x, o.d);
          const cross = T.MathUtils.clamp(
            (right - left) / (2 * half),
            -0.24,
            0.24,
          );
          // Fit the base to the crossfall in road space, then yaw into
          // the bend. Static logs include the bark below their cylinder.
          a.rotation.set(
            Math.atan(lane.grade(o.d)),
            -lane.heading(o.d),
            Math.atan(cross),
            "YXZ",
          );
          a.position.y =
            max(center, (left + right) * 0.5) +
            (o.type === "log" ? 0.09 : o.type === "rock" ? 0.36 : 0);
        }
        const parts =
          o.type === "snowman" ? a.children[0].children : a.children;
        const initial = parts.map((m) => ({
          p: m.position.clone(),
          q: m.quaternion.clone(),
          s: m.scale.clone(),
        }));
        let distant: Obj | undefined;
        if (o.type === "snowman") {
          distant = group(a);
          ball(distant, white, 0, 0.8, 0, 1).geometry = boulder;
          ball(distant, white, 0, 2, 0, 0.68).geometry = boulder;
          cyl(
            distant,
            o.kind === "friend" ? red : 0x342456,
            0,
            2.77,
            0,
            0.51,
            0.63,
          );
          if (o.kind !== "friend")
            box(distant, -0x96ff55, 0, 2.1, 0.64, 0.65, 0.18, 0.12);
        }
        // The animated snow rigs feed the instanced batches, never the main scene.
        if (distant) root.remove(a);
        const nearBatch = distant ? people.register(a.children[0]) : undefined;
        const farBatch = distant ? people.register(distant) : undefined;
        return {
          a,
          o,
          lane,
          parts,
          initial,
          distant,
          nearBatch,
          farBatch,
          trim,
          dirty: false,
        };
      }),
  );
  const life = roadside(track, people);
  people.build();
  // A low snow-laden bough conceals each entrance even at minimum tree density.
  const cover = objects.flatMap(({ o, lane }) => {
    const gate = o.member?.entrance;
    if (!gate) return [];
    const x = gate.side * (gate.origin + 0.68),
      pt = lane.point(x, o.d + 0.68);
    const tree = group(root, pt.x, lane.ground(x, o.d) + 0.67, pt.z);
    const bough = group(tree);
    for (const layer of [0, 1]) {
      const m = box(
        bough,
        layer ? white : 0x155755,
        0,
        0.33 * layer,
        0,
        1.56 - 0.18 * layer,
        1.54,
        1.45,
        branches[4],
      );
      m.castShadow = false;
    }
    const eyes = group(tree, -gate.side * 0.57, 1.37, 0.32);
    tree.rotation.y = -pt.a;
    for (const j of [-1, 1])
      ball(eyes, -0x96ff44, j * 0.21, 0, 0, 0.141, 0.174, 0.14);
    return [{ tree, bough, eyes, o, gate }];
  });
  const foot = new T.Object3D();
  const prints = new T.InstancedMesh(
    boulder,
    new T.MeshBasicMaterial({
      color: 0x6888ae,
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
    }),
    64,
  );
  const puffs = new T.InstancedMesh(
    boulder,
    new T.MeshBasicMaterial({
      color: 0xe9f9ff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
    64,
  );
  for (const cloud of [prints, puffs]) {
    cloud.frustumCulled = false;
    cloud.count = 0;
    root.add(cloud);
  }
  const pickups = lanes.flatMap((lane) =>
    lane.prizes.map((p) => {
      const a = group(root, p.x, lane.ground(p.x, p.d) + 1, -p.d);
      a.userData.lane = lane;
      bend(a);
      const trim = collectible(a, p.type);
      // Sample the perimeter as well as the centre. The gift pivots at
      // its base, whereas the rocket flame and crystal extend below centre.
      const radius = p.type === 1 ? 1.1 : 0.86;
      let ground = surfaceHeight(lane, p.x, p.d);
      if (!lane.gap(p.d))
        for (let k = 0; k < 8; k++) {
          const angle = (k * PI) / 4;
          ground = max(
            ground,
            surfaceHeight(
              lane,
              p.x + radius * cos(angle),
              p.d + (radius * sin(angle)) / lane.metric(p.d),
            ),
          );
        }
      const hover = ground + [1.26, 0.36, 1.32, 1.31, 1.26, 1.74, 1.55][p.type];
      if (night) nightFill(a);
      return {
        a,
        p,
        lane,
        trim,
        base: -lane.heading(p.d),
        hover,
        authored: a.scale.x,
      };
    }),
  );
  const spray = new RoadSpray(root),
    updateVerges = verges(root);
  return {
    root,
    life,
    spray,
    masks,
    update(
      r: Run,
      t: number,
      density = 1,
      reduced = false,
      replaying = false,
      d = r.d,
      lateral = r.x,
      cockpit = false,
      ambientTime = t,
    ) {
      updateVerges(r.track, d, density);
      spray.draw(r, masks[Number(r.track.fast)], d, replaying, reduced);
      const eye = r.track.point(lateral, d);
      startArch.visible = d < 12;
      animate(r, t, life.sounding(ambientTime));
      const reach =
        ((root.parent as T.Scene | null)?.fog as T.Fog | null)?.far || 220;
      for (const m of roadChunks) {
        const b = m.geometry.boundingSphere!;
        m.visible =
          Math.hypot(b.center.x - eye.x, b.center.z - eye.z) <
          reach + 26 + b.radius;
      }
      const wind =
        (0.32 + 0.68 * r.track.weather(d)) *
        (0.77 + 0.34 * sin(ambientTime * 0.71));
      const dusk =
        sky === 3
          ? 1
          : sky === 1
            ? T.MathUtils.smoothstep(ambientTime, 2, 9)
            : 0;
      for (let o of chunks) {
        if (o.userData.garland)
          (o.material as T.MeshBasicMaterial).color.setScalar(
            0.12 + 1.65 * dusk,
          );
        let b = o.boundingSphere!,
          delta = Math.hypot(b.center.x - eye.x, b.center.z - eye.z);
        o.visible =
          delta < b.radius + Math.min(reach + 26, 202) &&
          (!o.userData.detail ||
            o.userData.detail <=
              (density === 1 ? 4 : density > 0.8 ? 3 : density > 0.6 ? 2 : 1));
        if (o.userData.branch) {
          o.geometry =
            delta - b.radius > 72 * density || density < 0.5
              ? farBranches
              : delta - b.radius > 28 * density
                ? midBranches
                : o.userData.branch;
          o.position.x = reduced
            ? 0
            : wind * 0.19 * sin(ambientTime * 1.3 + b.center.z * 0.09);
        }
      }
      chimneySmoke.forEach(({ cloud, x, y }, i) => {
        const u = (i / 3 + ambientTime * (reduced ? 0.12 : 0.29)) % 1;
        cloud.position.y = y + u * 4;
        const drift = u * u * (reduced ? 0.62 : 1.5 + wind * 5);
        const heading = cloud.parent!.rotation.y;
        cloud.position.x = x + drift * cos(heading);
        cloud.position.z = -1.7 + drift * sin(heading);
        cloud.scale.setScalar(0.54 * sin(u * PI));
      });
      prints.count = puffs.count = 0;
      for (const { tree, bough, eyes, o, gate } of cover) {
        tree.visible = Math.abs(o.d - d) < 130;
        if (!tree.visible) continue;
        const m = o.member!,
          f = m.group.forest!;
        const age =
          (t * r.profile.pace - m.group.wake) / f.pace - gate.delay * 0.46;
        const u = entranceTime(m, t * r.profile.pace);
        eyes.visible = age >= 0 && u < 0;
        bough.rotation.z =
          reduced || age < 0 || u > 0.68
            ? 0
            : 0.15 *
              sin((Math.min(1, age * 3) * PI) / 2) *
              sin(19 * age) *
              Math.min(1, (0.68 - u) * 4);
        if (!reduced && age > 0 && age < 1)
          for (let k = 0; k < 4 && puffs.count < 64; k++) {
            const a = (age + 0.25 * k) % 1;
            foot.position.copy(tree.position);
            foot.position.x -= gate.side * (0.53 + a * k * 0.39);
            foot.position.y += 1.09 - 1.6 * a * a;
            foot.scale.setScalar(0.24 * sin(PI * a));
            foot.updateMatrix();
            puffs.setMatrixAt(puffs.count++, foot.matrix);
          }
      }
      people.begin(density);
      if (!replaying && !r.recover)
        life.update(r, ambientTime, d, lateral, density, reduced);
      for (const item of objects) {
        const { a, o, lane, parts, initial } = item;
        const hit = o.contact;
        const age = hit ? t - hit.time : Infinity;
        const broken = o.broken && age >= 0;
        if (
          (broken && age >= (o.member ? 1.75 : 3.2)) ||
          (o.kind &&
            lane === r.track &&
            (abs(o.d - d) * lane.scale > 216 ||
              (!replaying &&
                density < 0.8 &&
                r.vehicle !== tankId &&
                o.d < d - 19 &&
                abs(r.yaw) < 1 &&
                !broken)))
        ) {
          a.visible = false;
          continue;
        }
        if (
          o.member?.entrance &&
          entranceTime(o.member, t * r.profile.pace) < 0
        ) {
          a.visible = false;
          continue;
        }
        const x = obstacleX(o, t * r.profile.pace),
          pt = lane.point(x, o.d);
        const distance = Math.hypot(pt.x - eye.x, pt.z - eye.z);
        a.visible = distance < 145;
        if (!a.visible) continue;
        if (item.trim)
          item.trim.visible = !broken && distance < 22 + 36 * density;
        if (item.distant) {
          const far = !broken && distance > 21 + density * 29;
          item.distant.visible = far;
          a.children[0].visible = !far;
          if (far) {
            a.position.set(pt.x, lane.ground(x, o.d), pt.z);
            item.farBatch!();
            continue;
          }
        }
        if (o.swing) {
          a.position.set(
            pt.x,
            lane.ground(x, o.d) +
              0.093 * snowDepth(lane, x, o.d) +
              (o.type === "log" ? 0.85 : 1.48),
            pt.z,
          );
          a.rotation.set(
            Math.atan(lane.grade(o.d)),
            -pt.a,
            -x / (o.type === "log" ? 0.85 : 1.48),
            "YXZ",
          );
        }
        if (!broken && item.dirty) {
          parts.forEach((m, k) => {
            m.position.copy(initial[k].p);
            m.quaternion.copy(initial[k].q);
            m.scale.copy(initial[k].s);
          });
          item.dirty = false;
        }
        if (o.kind) {
          if (o.kind !== "friend" && !broken && distance < 32) {
            const cadence = o.member?.entrance
              ? 4
              : o.kind === "sleepy"
                ? 1.5
                : 3.1;
            const cycle = t * cadence;
            const phaseOffset = o.member ? o.member.index * 0.19 : 0;
            for (let k = 0; k < 4 && prints.count < 64; k++) {
              const phase = Math.floor(cycle + phaseOffset) - k;
              const d = o.d + (phase % 2 ? 0.34 : -0.34);
              if (
                o.member?.entrance &&
                entranceTime(
                  o.member,
                  ((phase - phaseOffset) * r.profile.pace) / cadence,
                ) < 0
              )
                continue;
              const px = obstacleX(
                o,
                ((phase - phaseOffset) * r.profile.pace) / cadence,
              );
              const p = lane.point(px, d),
                y = lane.ground(px, d);
              foot.position.set(p.x, y + 0.056, p.z);
              foot.rotation.set(Math.atan(lane.grade(d)), -p.a, 0, "YXZ");
              foot.scale.set(0.22, 0.044, 0.14);
              foot.updateMatrix();
              prints.setMatrixAt(prints.count++, foot.matrix);
              if (!k && !reduced) {
                const u = cycle + phaseOffset - phase;
                foot.position.y += 0.31 * u;
                foot.position.x += 0.34 * u;
                foot.scale.set(0.26, 0.26, 0.23).multiplyScalar(sin(u * PI));
                foot.updateMatrix();
                puffs.setMatrixAt(puffs.count++, foot.matrix);
              }
            }
          }
          const across = broken && hit ? hit.x : x;
          const origin = broken ? lane.point(across, o.d) : pt;
          a.position.set(origin.x, lane.ground(across, o.d), origin.z);
          const man = a.children[0],
            bounce =
              o.kind === "friend" && age >= 0 && age < 1 ? sin(PI * age) : 0;
          const beat = t * r.profile.pace * 5.4 - (o.member?.index ?? 0) * 0.62;
          const reaction =
            o.member && !broken && !reduced
              ? Math.max(
                  0,
                  1 -
                    Math.abs(
                      t * r.profile.pace -
                        o.member.group.wake -
                        o.member.index * 0.085 -
                        0.36,
                    ) *
                      2.7,
                )
              : 0;
          man.position.y =
            o.member && !broken && !reduced
              ? 0.085 * abs(sin(beat)) + reaction * 0.27
              : 0;
          man.rotation.z = broken
            ? 0
            : bounce * 0.36 +
              sin(o.member ? beat : t * 3 + o.d) *
                (o.kind === "friend" || reduced ? 0.025 : 0.1);
          man.scale.set(
            1 + 0.28 * bounce,
            1 - 0.44 * bounce,
            1 + 0.28 * bounce,
          );
          for (const part of parts) {
            if (part.name === "eye" && !broken) {
              const near = Math.max(0, 1 - Math.abs(d - o.d) / 14);
              part.scale.y = (t + o.d) % 3.5 < 0.14 ? 0.12 : 1 + near * 0.27;
              part.rotation.y = 0.23 * Math.sin(t * 2 + o.d);
            }
            if (part.name === "hat" && o.kind === "friend")
              part.position.y = 2.55 + 2.6 * bounce;
            if (part.name === "mitten" && !broken)
              part.rotation.x =
                o.kind === "friend"
                  ? 0.14 + 0.55 * sin(t * 4 + o.d)
                  : 1.14 +
                    (reduced ? 0.08 : 0.24) * cos(beat) +
                    reaction * 0.67;
          }
        }
        if (broken && hit) {
          item.dirty = true;
          a.visible = age >= 0 && age < 3.2;
          if (!a.visible) continue;
          parts.forEach((m, k) => {
            if (m === item.trim) return;
            // Powder replaces the body. Tiny buttons need no individual
            // ground queries on the low and medium presets.
            if (
              o.kind &&
              ((k < 2 && !hit.shell) ||
                (density < 0.8 && !m.name && initial[k].s.length() < 0.32))
            ) {
              m.scale.setScalar(0);
              return;
            }
            const u = initial[k],
              seed = sin(k * 4 + o.d),
              spin = cos(k * 3 + o.d);
            const force =
              min(1.5, 0.3 + hit.speed / 16) * (o.type === "barrel" ? 0.65 : 1);
            const drift = (1 - Math.exp(-1.35 * age)) / 1.35;
            const lateral =
              drift * (force * (seed * 5 - hit.side * 3) + hit.vx * 0.36);
            const ahead = drift * (hit.vd * 0.48 + spin * 2 * force);
            const scale = a.scale.x;
            const floor =
              (lane.ground(hit.x + lateral, o.d + ahead / lane.metric(o.d)) -
                a.position.y) /
                scale +
              0.12;
            const up = (3.5 + 3 * spin) * force + (m.name === "hat" ? 3 : 0);
            const fall = u.p.y + age * up - 5.8 * age * age;
            const bounce = max(
              0,
              age - (up + Math.sqrt(up * up + 23.2 * u.p.y)) / 11.6,
            );
            m.position.set(
              u.p.x + lateral / scale,
              max(floor, fall) +
                abs(sin(bounce * 10)) * Math.exp(-bounce * 3) * 0.63,
              u.p.z - ahead / scale,
            );
            m.quaternion.copy(u.q);
            m.rotateX(drift * spin * 11);
            m.rotateY(drift * seed * 14);
            const fade = o.member
              ? min(1, (1.75 - age) * 1.5) *
                max(0.28, 1 - age * (m.name === "hat" ? 0.92 : 1.55))
              : min(1, (3.2 - age) * 1.8);
            m.scale
              .copy(u.s)
              .multiplyScalar(hit.shell && k < 2 ? fade * 0.64 : fade);
          });
        }
        item.nearBatch?.();
      }
      people.flush();
      prints.instanceMatrix.needsUpdate =
        puffs.instanceMatrix.needsUpdate = true;
      const heading = eye.a + r.yaw,
        sn = sin(heading),
        cs = cos(heading);
      for (const { a, p, lane, authored, trim, base, hover } of pickups) {
        a.visible =
          !p.taken &&
          (p.d > d - 1.6 ||
            (lane !== r.track && p.d > lane.fork && p.d < lane.merge)) &&
          Math.hypot(a.position.x - eye.x, a.position.z - eye.z) < 125;
        if (a.visible) {
          const dx = a.position.x - eye.x,
            dz = a.position.z - eye.z;
          const size = cockpit
            ? pickupScale(
                dx * sn - dz * cs,
                dx * cs + dz * sn,
                p.type,
                chassis[r.vehicle].scale,
                seats[r.vehicle].z,
                r.gear,
              )
            : 1;
          a.scale.setScalar(authored * size);
          if (size === 0) {
            a.visible = false;
            continue;
          }
          const ramp = lane.ramps.find(
            (j) =>
              p.d > j.at && (p.d - j.at) * lane.metric(j.at) <= j.gap + 1.1,
          );
          const height = ramp
            ? ramp.rise *
                (1 -
                  ((p.d - ramp.at) * lane.metric(ramp.at)) / (ramp.gap + 2)) +
              0.7 *
                sin(
                  ((p.d - ramp.at) * lane.metric(ramp.at) * PI) /
                    (ramp.gap + 2),
                )
            : 0;
          a.position.y =
            hover + height + (reduced ? 0 : sin(t * 2.4 + p.d) * 0.11);
          trim.visible = Math.hypot(dx, dz) < 25 + density * 23;
          a.rotation.y =
            base +
            (reduced
              ? 0
              : sin(t * 1.83 + p.d) *
                [0.53, 0.39, 0.45, 0.36, 0.19, 0.28, 0.59][p.type]);
          a.rotation.z = reduced
            ? 0
            : sin(t * 2.3 + p.d) * (p.type === 3 ? 0.17 : 0.048);
        }
      }
    },
    dispose() {
      spray.dispose();
      people.dispose();
      prints.material.dispose();
      puffs.material.dispose();
      masks.forEach((m) => m.dispose());
      root.traverse((o) => {
        if (o instanceof T.InstancedMesh) {
          if (o.userData.garland) o.material.dispose();
          o.dispose();
        }
        if (o instanceof T.Mesh && o.userData.unique) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      root.removeFromParent();
    },
  };
}
