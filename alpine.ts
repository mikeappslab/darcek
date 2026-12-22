import * as T from "three";

// Shared, instanced ridgelines. Each radial slice has a spur, an uneven
// snow line and an inset summit. The foot extends below its anchor to
// hide the downhill lip when viewed from the next switchback.
function massif(phase: number) {
  const pos: number[] = [],
    rgb: number[] = [];
  const point = (r: number, a: number, y: number) =>
    new T.Vector3(
      Math.cos(a) * r + 0.2 * y,
      y,
      Math.sin(a) * r * 0.85 - 0.12 * y,
    );
  // Share vertices around the seam and use one rounded summit. The
  // snow line varies with each spur without splitting the lighting normals.
  const slices = 24;
  const indices: number[] = [];
  const color = new T.Color(),
    snow = new T.Color(0xe4f2ff);
  const levels = [-0.38, 0.02, 0.29, 0.48, 0.64, 0.8, 0.92, 0.98];
  const radii = [0.94, 0.9, 0.67, 0.49, 0.36, 0.235, 0.14, 0.069];
  const summit = slices * levels.length;
  for (let i = 0; i < slices; i++) {
    const a = (2 * Math.PI * i) / slices;
    const rib = Math.sin(5 * a + phase) * 0.5 + Math.cos(3 * a - phase) * 0.5;
    const line = 0.6 + 0.12 * Math.cos(4 * a + phase) + 0.06 * rib;
    for (const [j, y] of levels.entries()) {
      const relief = (1 - y) * Math.max(0, y);
      const r = radii[j] + rib * (0.055 * (1 - Math.abs(y)) + 0.29 * relief);
      const v = point(r, a, y + relief * 0.21 * Math.sin(3 * a - phase));
      pos.push(v.x, v.y, v.z);
      color
        .setHex(0x637e9a)
        .multiplyScalar(1 + 0.25 * rib)
        .lerp(snow, T.MathUtils.smoothstep(v.y, line - 0.14, line + 0.1));
      rgb.push(color.r, color.g, color.b);
      const k = i * levels.length + j,
        next = (k + levels.length) % summit;
      if (j === levels.length - 1) indices.push(k, summit, next);
      else indices.push(k, k + 1, next, next, k + 1, next + 1);
    }
  }
  pos.push(...point(0, 0, 1).toArray());
  rgb.push(snow.r, snow.g, snow.b);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.userData.mountain = true;
  return geo;
}
const forms = [massif(0), massif(2), massif(4)];
const rock = new T.MeshLambertMaterial({ vertexColors: true });
export function mountain(
  parent: T.Object3D,
  x: number,
  base: number,
  z: number,
  radius: number,
  height: number,
  seed: number,
) {
  const mesh = new T.Mesh(
    forms[Math.abs(Math.floor(seed)) % forms.length],
    rock,
  );
  mesh.position.set(x, base, z);
  mesh.rotation.y = seed * 2.39996;
  mesh.scale.set(radius, height, radius);
  parent.add(mesh);
}
