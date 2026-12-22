import * as T from "three";
import type { Run } from "./rally.ts";
import { group, ball, cyl, box, white, brown, type Obj } from "./models.ts";
const { sin, cos, PI } = Math;
// Six irregular bough profiles and three heavier fir skirts share topology.
function skirt(style: number, segments: number) {
  const pos = [],
    faces = [];
  for (let j = 0; j <= 4; j++)
    for (let i = 0; i < segments; i++) {
      const a = (i * 2 * PI) / segments;
      const lobe =
        sin(a * ((style % 4) + 6) + style * 3) + 0.4 * cos(a * 3 + style);
      const r = [0.07, 0.945, 0.88, 0.53, 0.012][j] * (1 + lobe * 0.083);
      const y =
        [-0.38, -0.45, -0.33, 0.012, 0.51][j] +
        lobe * [0, -0.061, -0.053, -0.031, 0][j];
      pos.push(sin(a) * r, y, cos(a) * r);
      if (j > 0) {
        const k = j * segments + i,
          n = j * segments + ((i + 1) % segments);
        faces.push(k - segments, n - segments, k, k, n - segments, n);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
export const branches = Array.from({ length: 9 }, (_, i) => skirt(i, 32));
export const midBranches = skirt(3, 17);
export const farBranches = skirt(1, 9);
export function grove(o: Obj, variant: number) {
  if (variant % 4 === 0) {
    for (let j = -2; j < 3; j++) {
      const log = group(o, 0, 0.24 + Math.abs(j) * 0.25, j * 0.45);
      cyl(log, brown, 0, 0, 0, 0.286, 2.4).rotation.z = 1.57;
      for (const sign of [-1, 1])
        cyl(log, 0xe3aa6a, sign * 1.21, 0, 0, 0.214, 0.036).rotation.z = 1.57;
      ball(log, white, 0, 0.23, 0, 1.27, 0.125, 0.25);
    }
  } else {
    const h = 2 + (variant % 3);
    cyl(o, 0x513a3c, 0, h * 0.5, 0, 0.143, h);
    for (let j = 0; j < 6; j++) {
      const a = group(o, 0, h * (0.42 + 0.097 * j), 0);
      a.rotation.y = 2.4 * j + variant;
      const limb = group(a);
      limb.rotation.z = -0.92 + j * 0.056;
      cyl(limb, brown, 0, 1, 0, 0.063, 2);
      cyl(limb, white, -0.056, 1, 0, 0.046, 1.92);
      cyl(limb, brown, -0.25, 1.85, 0, 0.048, 1.17).rotation.z = 0.62;
    }
  }
  for (let i = 0; i < 13; i++)
    box(
      o,
      0xa6b6a2,
      sin(i * 3) * 1.1,
      0.2,
      cos(i),
      0.041,
      0.51 + 0.16 * sin(i),
      0.03,
    ).rotation.z = 0.55 * cos(i * 6);
}
export class EnvironmentSystem {
  readonly uniforms = {
    high: { value: new T.Color() },
    low: { value: new T.Color() },
    night: { value: 0 },
    whiteout: { value: 0 },
    mist: { value: new T.Color() },
    clock: { value: 0 },
    ridgeSeed: { value: 0 },
    cloud: { value: 0 },
    aurora: { value: 0 },
  };
  readonly dome = new T.Mesh(
    new T.SphereGeometry(325, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader:
        "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform vec3 high,low,mist;uniform float whiteout,night,clock,cloud,aurora,ridgeSeed;
 float hash(vec2 p){return fract(sin(dot(p,vec2(613.,54.)))*4321.);}
 float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
 }
 void main(){
 vec3 n=normalize(v);
 float glow=distance(n,normalize(vec3(.48,.38,-1.)));
 vec3 c=mix(low,high,smoothstep(.02,.59,n.y));
 vec2 sky=n.xy*230.;float seed=hash(floor(sky));
 float stars=step(.992,seed)*(1.-smoothstep(.03,.46,length(fract(sky)-.5)));
 c+=mix(vec3(1.,.79,.49),vec3(.39,.55,.91),night)*(mix(.42,.055,night)*exp(-glow*6.)+1.-smoothstep(.055,.058,glow))+stars*night*(.78+.22*sin(clock*1.7+seed*357.));
 vec2 uv=n.xz/max(.09,n.y+.15)*2.+vec2(clock*.013,0.);
 float cover=noise(uv)*.56+noise(uv*2.7)*.32+noise(uv*6.)*.12;
 c=mix(c,mix(low,high,.38),smoothstep(.53-cloud*.28,.87,cover)*.73);
 float fold=sin(n.x*8.+sin(n.z*5.+clock*.13)*1.6)*.103+.38;
 c+=mix(vec3(.03,.61,.41),vec3(.39,.19,.61),smoothstep(.33,.56,n.y))*aurora*exp(-abs(n.y-fold)*12.)*(.76+.22*sin(n.x*188.+clock*.54));
 // Sample a circle around the camera. The two ranges meet continuously
 // behind the viewer, even when reversing or exploring the valley.
 vec2 az=n.xz/max(length(n.xz),.001);
 vec2 spine=az+vec2(ridgeSeed*.73,-ridgeSeed*.52);
 float serration=noise(spine*48.);
 float skyline=.108+.152*noise(spine*4.8)+.057*noise(spine*11.)+.009*serration;
 float altitude=skyline-n.y;
 float rib=noise(spine*28.+vec2(altitude*7.,-altitude*5.));
 float snowline=.042+.062*rib+.019*serration;
 vec3 shade=mix(high,low,.36)*vec3(.69,.78,.91);
 vec3 summit=mix(low,vec3(.86,.95,1.),.38*(1.-night));
 vec3 stone=mix(shade,mix(low,high,.46),rib);
 vec3 crag=mix(stone,summit,smoothstep(.0,.012,snowline-altitude)*(.46+.49*rib));
 crag=mix(crag,mist,.22+.58*smoothstep(.0,.19,altitude));
 c=mix(c,crag,smoothstep(-.002,.005,altitude));
 float foothill=.025+.103*noise(spine*7.+14.)+.032*noise(spine*22.);
 float canopy=.009*noise(az*213.);
 vec3 forest=mix(shade*vec3(.62,.85,.85),mist,.32+.44*smoothstep(0.,.115,foothill-n.y));
 c=mix(c,forest,1.-smoothstep(foothill,foothill+.004,n.y-canopy));
 c=mix(mist,c,smoothstep(-.095,.055,n.y));
 c=mix(c,mist*(.9+.13*cover),whiteout*(1.-.18*smoothstep(.04,.64,n.y)));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  update(
    r: Run,
    weather: number,
    sun: T.DirectionalLight,
    intensity: number,
    reduced: boolean,
  ) {
    const id = r.track.id,
      p = Math.max(0, Math.min(1, r.d / r.track.length)),
      u = this.uniforms;
    u.clock.value = reduced ? 0 : r.time;
    u.ridgeSeed.value = id + 1;
    u.cloud.value = weather;
    u.aurora.value = id === 14 || id === 15 ? 0.96 : 0.086 * u.night.value;
    const warmth = [
      0.16, 0.11, 0.08, 0.2, 0.04, 0.16, 0.11, 0.09, 0.16, 0.14, 0.12, -0.14,
      -0.07, -0.09, 0.24, 0.31,
    ][id];
    sun.intensity = intensity * (1 + p * warmth - weather * 0.15);
    sun.position.x += p * 19;
    sun.position.z -= p * 37;
  }
}
