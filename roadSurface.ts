import * as T from "three";
import type { Track } from "./rally.ts";

// Wind deposits on otherwise bare roads. Stations are route coordinates.
// The road and wheel solver keep their original surface classifications.
const drifts: Record<number, number[][]> = {
  0: [
    [54, 145],
    [299, 335],
    [754, 828],
  ],
  1: [
    [28, 81],
    [350, 371],
    [990, 1027],
  ],
  2: [
    [153, 216],
    [898, 919],
  ],
  3: [
    [232, 343],
    [699, 803],
  ],
  5: [
    [48, 82],
    [903, 978],
  ],
  6: [
    [77, 154],
    [311, 384],
    [761, 846],
  ],
  7: [
    [118, 199],
    [302, 370],
    [456, 519],
    [1069, 1158],
    [1325, 1416],
  ],
  8: [
    [94, 185],
    [426, 493],
    [995, 1014],
  ],
  10: [
    [33, 84],
    [304, 411],
    [600, 677],
    [1060, 1164],
  ],
  11: [[491, 530]],
  13: [
    [292, 323],
    [944, 978],
  ],
  14: [[93, 136]],
  15: [[565, 609]],
};
const smooth = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
export function snowDepth(
  lane: Track,
  x: number,
  d: number,
  kind = lane.road(d),
) {
  if (kind === 5) return 1;
  if (kind === 1)
    return (
      0.65 +
      0.12 * Math.sin(0.28 * d + 0.76 * x) +
      0.07 * Math.sin(0.76 * d - 0.37 * x)
    );
  if (kind !== 0 && kind !== 2) return 0;
  let amount = 0;
  if (lane.practice) amount = smooth((d - 6) / 8) * smooth((49 - d) / 9);
  else if (lane.fast) {
    const u = (d - lane.fork) / (lane.merge - lane.fork);
    amount = smooth((u - 0.35) * 17) * smooth((0.62 - u) * 17);
  } else {
    for (const [a, b] of drifts[lane.id] ?? []) {
      if (d < a - 6 || d > b + 6) continue;
      const u = d + Math.sin(0.64 * x + d * 0.13) * 2.1 + x * 0.51;
      amount = Math.max(amount, smooth((u - a) / 10) * smooth((b - u) / 14));
    }
  }
  if (!amount) return 0;
  return (
    amount *
    (0.64 +
      0.17 * Math.sin(d * 0.27 + x * 0.91) +
      0.1 * Math.sin(d * 0.71 - x * 1.21))
  );
}

// One shared tile with fine grit, rounded clods, coarse mottling and sparkle.
// Mipmaps filter the grain at oblique angles rather than shimmering in motion.
let grain: T.DataTexture | undefined;
export function roadNoise() {
  if (grain) return grain;
  const n = 512,
    bytes = new Uint8Array(n * n * 4);
  let seed = 127;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < bytes.length; i += 4) {
    bytes[i] = rand() * 255;
    bytes[i + 3] = rand() > 0.987 ? 255 : 0;
  }
  for (const [cells, ch, gain] of [
    [128, 1, 0.48],
    [48, 1, 0.52],
    [16, 2, 0.36],
    [5, 2, 0.64],
  ]) {
    const map = Float32Array.from({ length: cells * cells }, rand);
    const v = (x: number, y: number) => map[(y % cells) * cells + (x % cells)];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const u = (j * cells) / n,
          w = (i * cells) / n,
          x = Math.floor(u),
          y = Math.floor(w),
          a = smooth(u - x),
          b = smooth(w - y);
        bytes[(i * n + j) * 4 + ch] +=
          255 *
          gain *
          ((v(x, y) * (1 - a) + v(x + 1, y) * a) * (1 - b) +
            (v(x, y + 1) * (1 - a) + v(x + 1, y + 1) * a) * b);
      }
  }
  grain = new T.DataTexture(bytes, n, n);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 4;
  grain.needsUpdate = true;
  return grain;
}

export const shared = `
uniform sampler2D marks;
uniform float detail;
uniform vec4 grid;
varying vec3 roadUV,terrainPos;
varying float cover;
vec4 imprint(vec2 p){
 float res=grid.z;
 float d=(p.y-grid.w)*res;
 if(abs(p.x)>=8.||d<0.||d>=grid.y*8.)return vec4(0.);
 float tile=floor(d/(32.*res));
 vec2 at=vec2(mod(tile,8.)*16.*res+clamp((8.+p.x)*res+.5,.5,16.*res-.5),
  floor(tile/8.)*32.*res+min(mod(d,32.*res)+.5,32.*res-.5));
 return texture2D(marks,at/grid.xy);
}
float relief(vec4 tr,float depth){
 return depth*(1.-tr.a)*(.093-.054*tr.r)-tr.r*.02-tr.b*.011+tr.g*.185;
}
`;
export const colour = `
#include <color_fragment>
vec2 pos=terrainPos.xz+terrainPos.y*vec2(.31,.67);
float kind=roadUV.z;
float nearFade=1.-smoothstep(9.,44.,length(vViewPosition));
vec4 tr=imprint(roadUV.xy);
vec4 noiseTile=texture2D(grainMap,pos/4.7);
vec4 driftTile=texture2D(grainMap,(pos+terrainPos.y*.07)/19.);
float clod=noiseTile.g-.5;
float grit=noiseTile.r-.5;
float patchiness=driftTile.b-.5;
float mud=1.-step(.4,abs(kind-4.));
float snowAmount=clamp(cover*(1.+.5*patchiness+.24*clod),0.,1.);
float powder=smoothstep(.02,.53,snowAmount)*(1.-tr.a);
float poolWater=0.;
float rut=tr.r*.34+tr.b*.21;
diffuseColor.rgb*=1.+(.2*grit+.18*clod)*nearFade+.12*patchiness;
if(kind<.5){
 // Worn asphalt showing through the ploughed strip.
 diffuseColor.rgb*=.94+.14*(noiseTile.b-.5)+.19*grit*nearFade;
}else if(abs(kind-1.)<.5||abs(kind-5.)<.5){
 diffuseColor.rgb*=vec3(.46,.56,.67)*(.91+.16*clod+.22*patchiness);
}else if(mud>.5){
 float groove=1.-smoothstep(.2,.8,abs(abs(roadUV.x)-1.2));
 poolWater=smoothstep(.54,.72,driftTile.g+.45*patchiness+.16*groove+.17*tr.r);
 diffuseColor.rgb*=vec3(.69,.66,.58)*(.92+clod*.86+patchiness*.47+grit*.29);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.051,.035)+vec3(.05,.07,.092)*noiseTile.b,poolWater*.8);
 diffuseColor.rgb+=vec3(.054,.031,.017)*smoothstep(.71,.91,noiseTile.g);
}else if(abs(kind-3.)<.5){
 float crack=abs(sin(pos.x*1.7+sin(pos.y*1.75)+sin(pos.y*8.)*.12+patchiness*.6));
 diffuseColor.rgb+=vec3(.15,.23,.27)*(1.-smoothstep(.0,.035,crack));
}else if(kind>5.5){
 diffuseColor.rgb*=.91+.09*sin(pos.x*45.+sin(pos.y*6.));
 diffuseColor.rgb*=.62+.38*smoothstep(0.,.04,fract(roadUV.y*1.56));
}else{
 diffuseColor.rgb*=.96+.69*clod+.4*grit;
}
vec3 fresh=mix(vec3(.46,.61,.8),vec3(.83,.9,.98),clamp(.54+patchiness+.34*clod,0.,1.));
fresh+=nearFade*(.057*grit+.32*noiseTile.a);
diffuseColor.rgb=mix(diffuseColor.rgb,fresh,powder);
diffuseColor.rgb*=1.-rut*(1.-.7*tr.a);
diffuseColor.rgb=mix(diffuseColor.rgb,mud>.5?vec3(.175,.082,.041):fresh,tr.g*.87);
`;
// Derive local slopes from the same world-space relief as the vertices.
// Perturb in view space, so ruts catch both moonlight and the moving beams.
export const normals = `
#include <normal_fragment_maps>
if(detail>0.){
 float h=relief(tr,cover)+nearFade*(clod*(.009+.046*mud)*(1.-poolWater)+grit*.0018+patchiness*.03);
 vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
 vec3 s=cross(b,normal),t=cross(normal,a);
 float det=dot(a,s);
 vec3 slope=sign(det)*(dFdx(h)*s+dFdy(h)*t);
 normal=normalize(normal-nearFade*slope/max(abs(det),.0000001));
}
`;
