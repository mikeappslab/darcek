import * as T from "three";
export { snowDepth } from "./drifts.ts";
import { smooth } from "./drifts.ts";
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
uniform bool tankTreads;
uniform vec4 grid,beam;
varying vec3 roadUV,terrainPos;
varying float cover;
vec4 sampleField(vec2 p,vec2 offset){
 #ifdef VALLEY
 return texture2D(marks, (terrainPos.xz+offset-grid.xy)*grid.z+grid.w);
 #else
 p+=offset;
 float res=grid.z;
 float d=(p.y-grid.w)*res;float cols=grid.x/(16.*res);
 if(abs(p.x)>=8.||d<0.||d>=grid.y*cols)return vec4(0.);
 float tile=floor(d/(32.*res));
 vec2 at=vec2(mod(tile,cols)*16.*res+clamp((8.+p.x)*res+.5,.5,16.*res-.5),
  floor(tile/cols)*32.*res+min(mod(d,32.*res)+.5,32.*res-.5));
 return texture2D(marks,at/grid.xy);
 #endif
}
// Four bilinear taps soften diagonals without blurring the tyre centres.
vec4 imprint(vec2 p){
 // Belt marks already have filtered edges. The wider tyre filter would
 // average adjacent crossbars together on the low-resolution field.
 if(tankTreads) return sampleField(p,vec2(0.));
 #ifdef VALLEY
 vec2 w=min(vec2(.09),max(vec2(0.),48.-abs(terrainPos.xz-grid.xy-48.)));
 #else
 vec2 w=vec2(.067,.067);
 #endif
 vec4 a=sampleField(p,w)+sampleField(p,-w);
 w.x=-w.x;
 return .25*(a+sampleField(p,w)+sampleField(p,-w));
}
float relief(vec4 tr,float depth){
 return depth*(1.-tr.a)*(.136-.077*tr.r)-tr.r*.009-tr.b*.006+tr.g*.53;
}
`;
export const colour = `
#include <color_fragment>
vec2 pos=terrainPos.xz+terrainPos.y*vec2(.31,.67);
float kind=roadUV.z;
#ifdef VALLEY
// Use a continuous shoulder distance so a snow/asphalt transition never
// samples the intermediate material IDs (ice, gravel or mud).
float edge=roadUV.x;
kind=floor(kind+.5);
if(edge>0.)kind=5.;
#endif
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
#ifdef VALLEY
if(kind!=3. && kind!=6.){
 float track=1.-smoothstep(.03,.78,abs(roadUV.y-1.12));
 float verge=smoothstep(-1.25,.25,edge+clod*.56+patchiness*.46);
 powder=mix(powder*(1.-track*.23),1.-tr.a,verge);
 diffuseColor.rgb*=1.-.19*track;
 if(kind==1.) diffuseColor.rgb=vec3(.16,.18,.22);
 if(kind==0.){
 float stripe=(1.-smoothstep(.06,.13,abs(edge+1.08+grit*.045)))*.68;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.89,.83),stripe);
 }
}
#endif
float poolWater=0.;
float rut=tr.r*.34+tr.b*(tankTreads ? .38 : .21);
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
// Scattered granular residue, denser where the cutting edge feathers out.
float slush=smoothstep(.62,.95,noiseTile.g+.32*patchiness+.16*grit);
float fringe=4.*tr.a*(1.-tr.a);
float brine=tr.a*(1.-tr.r*.81);
diffuseColor.rgb*=1.-tr.a*(.18+.13*noiseTile.b);
powder=clamp(powder+brine*(.016+.16*slush)+fringe*(.12+.32*clod),0.,1.);
diffuseColor.rgb=mix(diffuseColor.rgb,fresh,powder);
// Broken outcrops show through on steep, non-driveable snow banks.
// Compare the interpolated normal to world up in camera space. A
// per-triangle derivative draws dark wedges across a rounded snowbank.
float up=abs(dot(normalize(vNormal),viewMatrix[1].xyz));
float ledge=1.-smoothstep(.38,.78,up+.10*clod+.16*patchiness);
vec3 shale=mix(vec3(.092,.135,.204),vec3(.31,.41,.53),
  clamp(.48+patchiness+.45*clod+.09*sin(terrainPos.y*2.7+driftTile.g*7.),0.,1.));
diffuseColor.rgb=mix(diffuseColor.rgb,shale,ledge*step(4.5,kind)*step(kind,5.5));
diffuseColor.rgb*=1.-rut*(1.-.7*tr.a);
diffuseColor.rgb=mix(diffuseColor.rgb,mud>.5?vec3(.175,.082,.041):fresh,smoothstep(.015,.39,tr.g));
float toe=smoothstep(.016,.14,tr.g)*(1.-smoothstep(.14,.66,tr.g));
diffuseColor.rgb*=1.-nearFade*(.19*toe+.055*fringe);
`;
// Derive local slopes from the same world-space relief as the vertices.
// Perturb in view space, so ruts catch both moonlight and the moving beams.
export const normals = `
#include <normal_fragment_maps>
{
 float h=relief(tr,cover)+step(.5,detail)*nearFade*(clod*(.009+.046*mud)*(1.-poolWater)+grit*.0018+patchiness*.03);
 vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
 vec3 s=cross(b,normal),t=cross(normal,a);
 float det=dot(a,s);
 vec3 slope=sign(det)*(dFdx(h)*s+dFdy(h)*t);
 normal=normalize(normal-nearFade*slope/max(abs(det),.0000001));
}
`;
