import { roadNoise } from "./roadSurface.ts";
import * as T from "three";
import { group, box, cyl, ball, dark, type Obj } from "./models.ts";
import { axle } from "./content.ts";
import { tracks, type AxleChoice, sizes } from "./runningGear.ts";

// Bake repeated rigid details in wheel-local space. Keep the steering
// pivot and each wheel independent so mixed equipment still articulates.
function combine(parent: Obj, parts: T.Mesh[]) {
  const mesh = new T.InstancedMesh(
    parts[0].geometry,
    parts[0].material,
    parts.length,
  );
  const sync = () => {
    let count = 0;
    for (const part of parts)
      if (part.visible) {
        part.updateMatrix();
        mesh.setMatrixAt(count++, part.matrix);
      }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  };
  parts.forEach((p) => p.removeFromParent());
  parent.add(mesh);
  mesh.frustumCulled = false;
  sync();
  return sync;
}

// Separate bogies keep mixed half-tracks clear of the steering wheels.
export function tread(parent: Obj, wheel: Obj, id: number) {
  const side = id < 2 ? -1 : 1,
    r = id % 2 ? axle.rear : axle.front;
  const pod = group(parent, wheel.position.x, 0.5, wheel.position.z);
  const rollers: Obj[] = [];
  const joint = box(pod, 0x263346, 0, 0.47, 0, 0.31, 0.89, 0.39);
  joint.rotation.x = 0.28;
  cyl(pod, 0x47586d, 0, 0.56, 0, 0.13, 0.73).rotation.z = Math.PI / 2;
  box(pod, dark, 0, 0, 0, 0.72, 0.78, 1.08);
  for (const z of [-0.5, 0, 0.5]) {
    if (z) cyl(pod, dark, 0, 0, z, 0.39, 0.72).rotation.z = Math.PI / 2;
    const roller = group(pod, 0, 0, z);
    rollers.push(roller);
    cyl(roller, 0x67788b, side * 0.37, 0, 0, 0.24, 0.085).rotation.z =
      Math.PI / 2;
    cyl(roller, 0x243b52, side * 0.43, 0, 0, 0.156, 0.063).rotation.z =
      Math.PI / 2;
    box(roller, 0xffab2c, side * 0.47, 0, 0, 0.04, 0.073, 0.26);
  }
  const shoes = Array.from({ length: 24 }, () =>
    box(pod, 0x344055, 0, 0, 0, 0.87, 0.12, 0.153),
  );
  const syncShoes = combine(pod, shoes);
  const tread = wheel.children.slice(3, 19) as T.Mesh[];
  const syncLugs = combine(wheel, tread);
  const studs = group(wheel),
    balloon = group(wheel);
  ball(balloon, 0x18202d, 0, 0, 0, 0.44, r * 1.03, r * 1.03);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    for (const j of [-1, 1])
      cyl(
        studs,
        0xceebff,
        j * 0.24,
        (r + 0.094) * Math.sin(a),
        (r + 0.094) * Math.cos(a),
        0.041,
        0.07,
      ).rotation.x = Math.PI / 2 - a;
  }
  combine(studs, [...studs.children] as T.Mesh[]);
  const vLugs = group(wheel);
  const ring = new T.TorusGeometry(r * 0.691, 0.042, 6, 26);
  box(wheel, 0x151b26, side * 0.341, 0, 0, 1, 1, 1, ring).rotation.y = 1.57;
  const bolts = new T.InstancedMesh(
    new T.CylinderGeometry(0.036, 0.036, 0.047, 6),
    new T.MeshStandardMaterial({
      color: 0xb6c4df,
      metalness: 0.48,
      roughness: 0.31,
    }),
    8,
  );
  const dummy = new T.Object3D();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    dummy.position.set(
      side * 0.425,
      r * 0.395 * Math.cos(a),
      r * 0.395 * Math.sin(a),
    );
    dummy.rotation.z = 1.57;
    dummy.updateMatrix();
    bolts.setMatrixAt(i, dummy.matrix);
  }
  wheel.add(bolts);
  for (let j = 0; j < 16; j++) {
    const lug = group(vLugs);
    lug.rotation.x = (Math.PI * j) / 8;
    for (const dir of [-1, 1])
      box(lug, 0x273141, dir * 0.181, r, 0.01, 0.415, 0.136, 0.116).rotation.y =
        0.49 * dir;
  }
  const chevrons = vLugs.children.flatMap((g) => {
    g.updateMatrix();
    return g.children.map((lug) => {
      lug.applyMatrix4(g.matrix);
      return lug as T.Mesh;
    });
  });
  vLugs.clear();
  combine(vLugs, chevrons);
  let previous = -1;
  function fit(a: AxleChoice) {
    const t = a.tyre;
    pod.visible = t === tracks;
    pod.scale.set(1, sizes[a.size], Math.min(1.08, sizes[a.size]));
    wheel.visible = !pod.visible;
    if (previous === t) return;
    previous = t;
    balloon.visible = t === 4;
    studs.visible = t === 3;
    vLugs.visible = t === 0;
    tread.forEach((lug, j) => {
      lug.rotation.order = "XYZ";
      lug.rotation.y = t === 2 || t === 5 ? (j % 2 ? 0.52 : -0.52) : 0;
      lug.scale.set(
        t === 5 ? 0.82 : 0.72,
        t === 1 ? 0.043 : t === 5 ? 0.21 : 0.16,
        t === 2 ? 0.156 : 0.098,
      );
      lug.visible = t !== 0 && (t !== 4 || j % 2 === 0);
    });
    syncLugs();
  }
  function pose(radius: number, compression: number) {
    if (!pod.visible) return;
    pod.position.y = 0.46 * pod.scale.y + compression;
    pod.rotation.y = wheel.rotation.y;
    const travel = (wheel.rotation.x * radius) / pod.scale.z;
    for (const roller of rollers) roller.rotation.x = travel / 0.24;
    const arc = Math.PI * 0.41,
      length = 2 + 2 * arc;
    shoes.forEach((shoe, i) => {
      const s = ((((i * length) / 24 + travel) % length) + length) % length;
      const sign = s < 1 + arc ? 1 : -1;
      const u = sign > 0 ? s : s - 1 - arc;
      const a = Math.max(0, u - 1) / 0.41;
      shoe.position.set(
        0,
        sign * 0.41 * Math.cos(a),
        sign * (Math.min(1, u) - 0.5 + 0.41 * Math.sin(a)),
      );
      shoe.rotation.x = a;
    });
    syncShoes();
  }
  return { fit, pose, pod };
}

// Staining lives on the rotating rubber, never on a shared scene material.
// Keep the original geometry and draw calls, including instanced lugs and shoes.
export function tyreFinish(wheel: Obj, pod: Obj, index: number) {
  const film = new T.Vector2();
  const materials = new Map<T.Material, T.MeshStandardMaterial>();
  function coat(o: Obj) {
    if (!(o instanceof T.Mesh)) return;
    const source = o.material as T.MeshStandardMaterial;
    if (source.userData.family !== "rubber") return;
    let mat = materials.get(source);
    if (!mat) {
      mat = source.clone();
      materials.set(source, mat);
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.tyreFilm = { value: film };
        shader.uniforms.tyreGrain = { value: roadNoise() };
        shader.uniforms.tyreOffset = { value: index * 0.237 };
        shader.vertexShader =
          "varying vec3 rubberP; varying vec2 rubberUV; varying float lugID;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
          rubberP=position;
          rubberUV=abs(normal.y)>.99 ? position.xz * vec2(.38,1.73) : uv;
          lugID=0.;
          #ifdef USE_INSTANCING
            lugID=float(gl_InstanceID);
          #endif`,
          );
        shader.fragmentShader =
          `varying vec3 rubberP; varying vec2 rubberUV; varying float lugID;
          uniform sampler2D tyreGrain;
          uniform vec2 tyreFilm;
          uniform float tyreOffset;
        ` +
          shader.fragmentShader
            .replace(
              "#include <color_fragment>",
              `#include <color_fragment>
          if (tyreFilm.x + tyreFilm.y > .001) {
            vec2 uvTyre = rubberUV * vec2(1.0,.22) + tyreOffset;
            #ifdef USE_INSTANCING
              uvTyre = rubberUV * vec2(.17,.064) + tyreOffset + lugID*vec2(.137,.319);
            #endif
            vec3 soil = texture2D(tyreGrain,uvTyre).rgb;
            float fleck = dot(soil, vec3(.16,.51,.33));
            float outside = smoothstep(.7,1.,length(rubberP.xz));
            #ifdef USE_INSTANCING
              outside=1.;
            #endif
            float mud = tyreFilm.y * (.18+.82*outside) * smoothstep(.27,.69,fleck+.14*tyreFilm.y);
            float frost = tyreFilm.x * (.06+.94*outside) * smoothstep(.46,.72,fleck+.072*tyreFilm.x);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.205,.086,.034)*(.45+soil.g),mud);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.87,.96),frost*.72);
          }`,
            )
            .replace(
              "#include <roughnessmap_fragment>",
              `#include <roughnessmap_fragment>
           roughnessFactor=mix(roughnessFactor,.49,tyreFilm.y);`,
            );
      };
    }
    o.material = mat;
  }
  wheel.traverse(coat);
  pod.traverse(coat);
  return film;
}
