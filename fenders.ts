import { axle } from "./content.ts";
import * as T from "three";
import { group, box, ball, cyl, dark, type Obj } from "./models.ts";
import { type AxleChoice } from "./runningGear.ts";

export interface WheelEnvelope {
  radius: number;
  inside: number;
  outside: number;
  centre: number;
  belt: boolean;
  length: number;
}

// Measure once on fitting. A circle swept around the axle encloses every
// possible spin phase, including individual instanced studs and chevrons.
export function wheelEnvelope(
  wheel: Obj,
  chain: Obj,
  pod: Obj,
  chains: boolean,
): WheelEnvelope {
  const side = Math.sign(wheel.position.x);
  const point = new T.Vector3(),
    instance = new T.Matrix4(),
    local = new T.Matrix4(),
    base = new T.Matrix4();
  let radius = 0,
    inside = 0,
    outside = 0;
  const belt = pod.visible;
  for (const root of belt ? [pod] : chains ? [wheel, chain] : [wheel]) {
    root.updateWorldMatrix(true, true);
    base
      .makeScale(root.scale.x, root.scale.y, root.scale.z)
      .multiply(local.copy(root.matrixWorld).invert());
    root.traverseVisible((mesh) => {
      if (!(mesh instanceof T.Mesh)) return;
      const pos = mesh.geometry.attributes.position;
      const repeated = mesh instanceof T.InstancedMesh;
      for (let j = 0; j < (repeated ? mesh.count : 1); j++) {
        local.multiplyMatrices(base, mesh.matrixWorld);
        if (repeated) {
          mesh.getMatrixAt(j, instance);
          local.multiply(instance);
        }
        for (let i = 0; i < pos.count; i++) {
          point.fromBufferAttribute(pos, i).applyMatrix4(local);
          radius = Math.max(
            radius,
            belt ? point.y : Math.hypot(point.y, point.z),
          );
          inside = Math.max(inside, -side * point.x);
          outside = Math.max(outside, side * point.x);
        }
      }
    });
  }
  // Belt shoes circulate around a fixed bogie. Include its upper strut,
  // and the full travel of the shoes around the return sprockets.
  return {
    radius,
    inside,
    outside,
    centre: (belt ? pod : wheel).position.y + 0.27,
    belt,
    length: belt ? 1.01 * pod.scale.z : radius,
  };
}

export class FenderRig {
  readonly mount: T.Group;
  readonly snow: T.Group[];
  private lip: T.Group;
  private shell: T.Group;
  style: "bare" | "cap" | "arch" | "split" = "bare";
  private lamp: T.Group;
  private brake: T.Group;
  private reverse: T.Group;
  private side: number;
  private rear: boolean;
  private profile = "";
  envelope!: WheelEnvelope;
  private wheel: Obj;
  private paint: T.Material;
  private deck: Obj;
  constructor(
    parent: Obj,
    wheel: Obj,
    paint: T.Material,
    lamps: Obj,
    brakes: Obj,
    reverse: Obj,
    deck: Obj,
  ) {
    this.wheel = wheel;
    this.paint = paint;
    this.deck = deck;
    this.side = Math.sign(wheel.position.x);
    this.rear = wheel.position.z > 0;
    this.mount = group(parent, wheel.position.x, 0, wheel.position.z);
    this.shell = group(this.mount);
    this.lip = group(this.mount);
    this.snow = Array.from({ length: 9 }, () => group(this.mount));
    this.lamp = group(lamps);
    this.brake = group(brakes);
    this.reverse = group(reverse);
    if (this.rear) {
      const x = this.side * 0.233;
      // Raise the tail panel clear of the plate and between the rocket nozzles.
      box(deck, dark, x, 1.395, 1.59, 0.465, 0.396, 0.27);
      ball(deck, -0x961522, x, 1.481, 1.732, 0.136, 0.075, 0.037);
      this.brake.position.set(x, 1.481, 1.749);
      this.reverse.position.copy(this.brake.position);
      ball(this.brake, -0xff4851, 0, 0, 0, 0.139, 0.079, 0.045);
      ball(this.reverse, -this.side * 0.173, 0, 0, 0.052, 0.054, 0.032);
      this.lamp.position.set(this.side * 0.58, 1.98, -1.69);
      box(this.lamp, dark, 0, 0.15, 0, 0.26, 0.31, 0.25);
      ball(this.lamp, -0xfffbc8, 0, 0.17, -0.123, 0.111);
    }
  }
  setLamp(on: boolean) {
    if (this.rear) this.lamp.children[1].visible = on;
  }
  steer() {
    this.mount.rotation.y = this.wheel.rotation.y;
  }
  bend(dent: number) {
    // Crumple the trim upward. Keep the structural arch fixed.
    const impact = Math.max(0, dent * this.side);
    this.lip.scale.y = 1 + 0.025 * impact;
    this.lip.rotation.z = -this.side * impact * 0.038;
  }
  dispose() {
    for (const g of [this.shell, this.lip]) {
      g.traverse((o) => {
        if (o instanceof T.Mesh && o.geometry instanceof T.ExtrudeGeometry)
          o.geometry.dispose();
      });
      g.clear();
    }
  }
  fit(
    choice: AxleChoice,
    v: number,
    e: WheelEnvelope,
    other: WheelEnvelope,
    dual: boolean,
  ) {
    const t = choice.tyre,
      side = this.side,
      rear = this.rear;
    this.envelope = e;
    this.style =
      v === 4 || v === 5 || (v === 2 && e.belt)
        ? e.belt
          ? "cap"
          : rear && dual
            ? "split"
            : "arch"
        : "bare";
    this.mount.visible = this.style !== "bare";
    this.mount.position.y = e.centre;
    if (!this.mount.visible) {
      if (this.profile) this.dispose();
      this.profile = "";
      if (rear)
        this.snow.forEach((point, i) => {
          if (point.parent !== this.deck) this.deck.add(point);
          point.position.set(side * 0.68, 1.31, 0.47 + i * 0.128);
          point.scale.set(0.41, 1, 0.69);
          point.userData.guardSide = 0;
        });
      return;
    }
    const pad = 0.018;
    const width = e.inside + e.outside + 2 * pad,
      x = side * (e.outside - e.inside) * 0.5;
    const radius = e.radius + 0.074,
      thickness = e.belt ? 0.041 : v === 4 ? 0.059 : 0.053;
    // Project the front assembly into the rear axle frame at maximum
    // steering and articulation. Reserve the opposite tyre's entire sweep,
    // even if that wheel is at the other end of its suspension travel.
    const articulation = v === 5 ? 0.26 : 0;
    const lock = (rear ? other : e).belt ? 0 : (v === 5 ? 0.15 : 0.41) * 1.12;
    const lateral = rear ? other.outside : e.outside + pad + 0.13;
    const room =
      axle.halfLength * (1 + Math.cos(articulation)) -
      axle.halfWidth * Math.sin(articulation) -
      lateral * Math.sin(articulation + lock) -
      other.length -
      0.079;
    const fullArc = (radius + thickness) * Math.sin(rear ? 0.86 : 0.69);
    const reach = Math.min(
      e.belt ? e.length * 0.83 : rear ? Math.min(fullArc, 0.91) : fullArc,
      Math.floor(room * 100) / 100,
    );
    const key =
      this.style +
      [v, t, choice.size, e.radius, e.inside, e.outside, reach]
        .map((n) => n.toFixed(5))
        .join("/");
    if (key === this.profile) return;
    this.profile = key;
    this.dispose();
    const arc = Math.asin(Math.min(0.96, reach / (radius + thickness)));
    const front = rear ? -Math.min(0.59, arc) : -0.67;
    const end = rear ? 0.76 : Math.min(0.54, arc);
    // u runs from the leading to the trailing edge. The belt cover is
    // almost flat over the strut and curls down over the end rollers.
    function surface(u: number, h: number) {
      h *= 0.52 + 0.48 * Math.sin(Math.PI * u);
      const angle = front + (end - front) * u;
      if (e.belt) {
        const s = rear
          ? u * 0.83 - ((1 - u) * reach) / e.length
          : (u * reach) / e.length - 0.83 * (1 - u);
        return new T.Vector2(s * e.length, radius + h - 0.06 * s ** 6);
      }
      return new T.Vector2(
        Math.sin(angle) * (radius + h),
        Math.cos(angle) * (radius + h),
      );
    }
    const strip = (
      parent: Obj,
      offset: number,
      w: number,
      lo: number,
      hi: number,
      mat?: T.Material,
    ) => {
      const path = [];
      for (let i = 0; i <= 24; i++) path.push(surface(i / 24, lo));
      for (let i = 24; i >= 0; i--) path.push(surface(i / 24, hi));
      const geo = new T.ExtrudeGeometry(new T.Shape(path), {
        depth: w,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelThickness: 0.009,
        bevelSize: 0.008,
      });
      geo.rotateY(-Math.PI / 2);
      const m = box(parent, dark, offset + w / 2, 0, 0, 1, 1, 1, geo);
      if (mat) m.material = mat;
      m.castShadow = true;
    };
    const split = this.style === "split",
      span = split ? (width - 0.094) / 2 : width;
    for (const centre of split
      ? [x - (width - span) / 2, x + (width - span) / 2]
      : [x]) {
      strip(this.shell, centre, span, 0, thickness, this.paint);
      strip(this.shell, centre, span - 0.021, -0.012, 0.002);
    }
    if (split) box(this.shell, dark, x, radius + 0.015, 0, 0.17, 0.036, 0.13);
    this.lip.position.x = x + side * (width / 2 - 0.022);
    strip(this.lip, side * 0.025, 0.055, -0.014, thickness * 0.63);
    for (const u of [0.1, 0.45, 0.82]) {
      const p = surface(u, 0.023);
      cyl(this.lip, 0xb7bdca, side * 0.062, p.y, p.x, 0.03, 0.021).rotation.z =
        Math.PI / 2;
    }
    const top = radius + thickness;
    const inner = -side * (e.inside + 0.11);
    box(this.shell, dark, inner, top * 0.48, 0, 0.082, top, 0.14);
    box(
      this.shell,
      0x47586d,
      inner - side * 0.12,
      top - 0.045,
      0,
      0.36,
      0.069,
      0.15,
    );
    for (let i = 0; i < this.snow.length; i++) {
      const p = surface(0.18 + i * 0.068, thickness);
      const point = this.snow[i];
      if (point.parent !== this.mount) this.mount.add(point);
      point.userData.guardSide = side;
      point.position.set(
        x + (split ? ((i % 2 ? 1 : -1) * (width - span)) / 2 : 0),
        p.y,
        p.x,
      );
      point.scale.set(span, 1, 0.84);
    }
  }
}
