import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { axle } from "./content.ts";

// Combine the Blender material islands once. Keep the paint separate so
// garage finishes still share the same paint shader as the rest of the fleet.
function bake(part: T.Object3D, paint: T.Material, prototype = false) {
  const pieces: T.BufferGeometry[] = [];
  for (const node of [...part.children]) {
    if (!(node instanceof T.Mesh)) continue;
    if (!prototype && node.material.name === "paint") {
      node.material = paint;
      continue;
    }
    const geo = node.geometry.clone();
    const colors = new T.BufferAttribute(
      new Float32Array(geo.attributes.position.count * 3),
      3,
    );
    const { r, g, b } = node.material.color;
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, r, g, b);
    geo.setAttribute("color", colors);
    pieces.push(geo);
    part.remove(node);
  }
  return mergeGeometries(pieces);
}

export function tankRig(model: T.Group, paint: T.Material) {
  const hull = model.getObjectByName("Hull")!,
    turret = model.getObjectByName("Turret")!,
    gun = model.getObjectByName("Trunnion")!,
    barrel = model.getObjectByName("Barrel")!;
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.15,
  });
  for (const part of [hull, turret, gun, barrel]) {
    const mesh = new T.Mesh(bake(part, paint), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    part.add(mesh);
  }
  function instances(name: string, count: number) {
    const part = model.getObjectByName(name)!;
    part.removeFromParent();
    const mesh = new T.InstancedMesh(bake(part, paint, true), mat, count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 4);
    mesh.receiveShadow = true;
    mesh.castShadow = name === "Wheel";
    model.add(mesh);
    return mesh;
  }
  const wheels = instances("Wheel", 14),
    shoes = instances("Shoe", 120);
  const pose = new T.Object3D();
  // Closed belt in the wheel plane. Lower run follows the five suspended
  // road wheels, with the idler and sprocket raised above the snow.
  const path = [
    [-2.16, 0.362],
    [-1.64, 0.065],
    [-0.82, 0.065],
    [0, 0.065],
    [0.82, 0.065],
    [1.64, 0.065],
    [2.16, 0.362],
  ];
  for (let i = 1; i <= 12; i++) {
    const a = (Math.PI * i) / 12;
    path.push([2.16 + 0.322 * Math.sin(a), 0.684 - 0.322 * Math.cos(a)]);
  }
  path.push([0, 0.967], [-2.16, 1.006]);
  for (let i = 1; i <= 12; i++) {
    const a = (Math.PI * i) / 12;
    path.push([-2.16 - 0.322 * Math.sin(a), 0.684 + 0.322 * Math.cos(a)]);
  }
  const length = new Float32Array(path.length);
  function tracks(
    contacts?: { spin: number; compression: number }[],
    bogies?: Float32Array,
  ) {
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1,
        x = side * axle.halfWidth;
      const front = contacts?.[j * 2],
        rear = contacts?.[j * 2 + 1];
      const f = Math.max(-0.18, Math.min(0.15, front?.compression ?? 0)),
        b = Math.max(-0.18, Math.min(0.15, rear?.compression ?? 0));
      const travel = contacts
        ? (front!.spin * axle.front + rear!.spin * axle.rear) * 0.5
        : 0;
      for (let i = 0; i < 7; i++) {
        const end = i === 0 || i === 6;
        const lift =
          bogies && i >= 2 && i <= 4
            ? bogies[j * 3 + i - 2]
            : T.MathUtils.lerp(f, b, (i - 1) / 4);
        if (!end) path[i][1] = 0.065 + lift;
        pose.position.set(
          x,
          end ? 0.684 : 0.46 + lift,
          (i - 3) * (end ? 0.72 : 0.82),
        );
        pose.rotation.set(
          -travel / (end ? 0.29 : 0.395),
          j ? 0 : Math.PI,
          0,
          "XYZ",
        );
        pose.scale.set(1, end ? 0.74 : 1, end ? 0.74 : 1);
        pose.updateMatrix();
        wheels.setMatrixAt(j * 7 + i, pose.matrix);
      }
      let total = 0;
      for (let i = 1; i < path.length; i++) {
        total += Math.hypot(
          path[i][0] - path[i - 1][0],
          path[i][1] - path[i - 1][1],
        );
        length[i] = total;
      }
      const pitch = total / 60;
      pose.scale.set(1, 1, pitch / 0.19);
      const phase = T.MathUtils.euclideanModulo(travel, pitch);
      let k = 1;
      for (let i = 0; i < 60; i++) {
        const d = i * pitch + phase;
        while (k < length.length - 1 && length[k] < d) k++;
        const [z, y] = path[k - 1],
          dz = path[k][0] - z,
          dy = path[k][1] - y;
        const t = (d - length[k - 1]) / (length[k] - length[k - 1]);
        pose.position.set(x, y + t * dy, z + t * dz);
        pose.rotation.set(-Math.atan2(dy, dz), 0, 0);
        pose.updateMatrix();
        shoes.setMatrixAt(j * 60 + i, pose.matrix);
      }
    }
    wheels.instanceMatrix.needsUpdate = shoes.instanceMatrix.needsUpdate = true;
  }
  function aim(yaw: number, elevation: number, recoil: number) {
    turret.rotation.y = -yaw;
    gun.rotation.x = elevation;
    barrel.position.z = 0.42 * recoil;
  }
  tracks();
  return { model, hull, tracks, aim };
}
