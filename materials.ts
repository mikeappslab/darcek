import { assets } from "./assets.ts";
import * as T from "three";
// Shared monochrome microtexture. No image decoder or network required.
function grain() {
  const pixels = new Uint8Array(128 * 128 * 4);
  let seed = 79;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 185 + (seed % 71);
    pixels[i + 3] = 255;
  }
  const tex = new T.DataTexture(pixels, 128, 128);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
export class MaterialLibrary {
  grain = grain();
  colors = new Map<number, T.Material>();
  solid(c: number) {
    let m = this.colors.get(c);
    if (m) return m;
    if (c < 0) {
      const light = new T.MeshBasicMaterial({ color: -c });
      light.color.multiplyScalar(1.65);
      light.userData.family = "light";
      m = light;
    } else {
      const wood = [
        0x875041, 0x824531, 0x904933, 0x9d5435, 0x492c2a, 0x5e3432, 0x663333,
        0x462c29, 0x804031,
      ].includes(c)
        ? assets.wood
        : undefined;
      const family = wood
        ? "wood"
        : [0x151b26, 0x273141, 0x18202d, 0x344055].includes(c)
          ? "rubber"
          : [0xcccccc, 0xc0cef1, 0xc0c9d2, 0xb7bdca, 0xceebff].includes(c)
            ? "steel"
            : [0xfaffff, 0xd4f6ff].includes(c)
              ? "snow"
              : "solid";
      m = new T.MeshStandardMaterial({
        color: c,
        roughness: family === "steel" ? 0.31 : 0.84,
        metalness: family === "steel" ? 0.64 : 0,
        roughnessMap: family === "solid" ? null : this.grain,
        map: wood ?? null,
        bumpMap: wood ?? (family === "solid" ? null : this.grain),
        bumpScale: wood ? 0.012 : 0.0015,
      });
      m.userData.family = family;
    }
    this.colors.set(c, m);
    return m;
  }
  paint() {
    const mat = new T.MeshPhysicalMaterial({
      roughness: 0.36,
      clearcoat: 0.42,
      clearcoatRoughness: 0.29,
      roughnessMap: this.grain,
    });
    const coat = { value: new T.Vector4() },
      damage = { value: 0 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.coat = coat;
      shader.uniforms.dent = damage;
      shader.vertexShader =
        "varying vec3 localP;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nlocalP=position;",
        );
      shader.fragmentShader =
        "varying vec3 localP;uniform vec4 coat;uniform float dent;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 float salt=fract(sin(dot(floor(localP*80.),vec3(19.2,36.3,83.5)))*1583.);
 float side=clamp(.65+localP.x*coat.y,.06,1.);
 float frost=smoothstep(.35,1.,coat.x*side+coat.z+salt*.29);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.075,.042),clamp(coat.w*(salt+.3),0.,1.));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.93,1.),frost);
 if(dent>.1&&abs(sin(localP.z*53.+localP.y*84.))<dent*.09&&salt>.41)diffuseColor.rgb=vec3(.26,.26,.29);`,
        );
    };
    return { mat, coat, damage };
  }
}
export const library = new MaterialLibrary();
