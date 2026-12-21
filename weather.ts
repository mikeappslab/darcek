import * as T from "three";
import type { Track } from "./rally.ts";
const { min, max, sin, abs } = Math;
const smooth = (t: number) => {
  const u = max(0, min(1, t));
  return u * u * (3 - 2 * u);
};

// This is a visual front only. Never feed gusts back into the steering solver.
export function visibility(
  tr: Track,
  d: number,
  time: number,
  reduced: boolean,
  lightBonus = 0,
) {
  const weather = tr.weather(d);
  const gust = reduced
    ? 0.52
    : 0.52 +
      0.31 * sin(0.91 * time + 0.04 * d) +
      0.17 * sin(time * 1.95 - d * 0.014);
  const storm = smooth((weather - 0.32) / 0.64) * (0.84 + 0.16 * gust);
  const horizon = tr.spec.sky === 3 ? 171 : 208;
  const nearFork = tr.branchDistance(d);
  let protectedArea =
    smooth((nearFork + 80) / 34) *
    smooth((tr.junctionLength + 26 - nearFork) / 22);
  for (const ramp of tr.ramps) {
    const metres = (ramp.at - d) * tr.metric(ramp.at);
    protectedArea = max(
      protectedArea,
      smooth((102 - metres) / 32) * smooth((metres + ramp.gap + 26) / 21),
    );
  }
  if (tr.id === 6)
    protectedArea = max(protectedArea, smooth((96 - abs(d - tr.event)) / 36));
  const clear = horizon * (1 - 0.58 * weather);
  const far =
    max(
      clear * (1 - storm) +
        storm * (tr.adventure ? (reduced ? 77 : 61) : reduced ? 57 : 37),
      97 * protectedArea,
    ) +
    lightBonus * (1 - storm) ** 2;
  return {
    storm,
    weather,
    far,
    near: max(4, far * (0.22 - 0.12 * storm)),
    gust,
  };
}

// Seeded layers of small crystals, soft close flakes and low blowing snow.
// The particle box wraps in world coordinates, even through hairpins.
export function snowfall() {
  const geometry = new T.BufferGeometry(),
    seed = new Float32Array(9600 * 3);
  let state = 543;
  for (let i = 0; i < seed.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    seed[i] = state / 4294967296;
  }
  geometry.setAttribute("position", new T.BufferAttribute(seed, 3));
  const uniforms = {
    drift: { value: new T.Vector3() },
    force: { value: 0 },
    gust: { value: 0 },
    floorY: { value: 0 },
    reduced: { value: 0 },
    height: { value: 600 },
    night: { value: 0 },
    light: { value: new T.Vector4() },
    clock: { value: 0 },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    uniform vec3 drift;uniform float force,gust,floorY,clock,reduced,height,night;
    uniform vec4 light;
    varying float alpha,stretch;varying vec3 tint;varying vec2 down;
    void main(){
      float layer=position.z;
      float breeze=position.x;
      bool ground=mod(float(gl_VertexID),6.)==0.;
      float range=mod(float(gl_VertexID),5.)<2.?25.:58.;
      vec3 box=vec3(range,ground?1.9:range*.65,range);
      vec3 origin=cameraPosition;
      if(ground)origin.y=floorY+.94;
      vec3 carried=drift*(.63+.68*breeze);
      if(ground)carried.y=0.;
      carried.x+=.34*sin(clock*.81+layer*90.);
      vec3 offset=mod(position*box+carried-origin,box)-box*.5;
      vec3 world=origin+offset;
      vec4 view=viewMatrix*vec4(world,1.);
      gl_Position=projectionMatrix*view;
      float z=-view.z;
      vec2 gustDir=(mat3(viewMatrix)*vec3(force*(7.+gust*9.),ground?-.22:-3.,force*3.)).xy;
      down=gustDir/max(.01,length(gustDir));
      stretch=ground?6.:1.+force*1.91*(1.-reduced);
      float rad=(.038+.072*layer)*(ground?3.9:1.)*(1.+force*.83);
      gl_PointSize=clamp(height*rad/max(1.,z),1.2,ground?48.:18.);
      float fade=1.-smoothstep(.34,.50,max(abs(offset.x),abs(offset.z))/range);
      alpha=fade*smoothstep(1.7,4.6,z)*(ground?force*.43:.55+.36*breeze);
      vec2 to=world.xz-light.xy;
      float spot=step(.5,length(light.zw))*smoothstep(3.,7.,dot(to,light.zw))*(1.-smoothstep(2.,6.,abs(dot(to,vec2(light.w,-light.z)))))*(1.-smoothstep(14.,25.,length(to)));
      tint=mix(vec3(.94,.97,1.),vec3(.27,.39,.61),night)+vec3(.97,.72,.4)*spot;
    }`,
    fragmentShader: `
    varying float alpha,stretch;varying vec3 tint;varying vec2 down;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;
      float x=dot(p,vec2(down.y,-down.x))*stretch;
      float y=dot(p,down);
      float a=1.-smoothstep(.13,1.,x*x+y*y);
      gl_FragColor=vec4(tint,alpha*a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const points = new T.Points(geometry, shader);
  points.frustumCulled = false;
  function update(
    dt: number,
    time: number,
    snow: number,
    storm: number,
    gust: number,
    floor: number,
    rank: number,
    reduced: boolean,
    night: boolean,
    beam?: T.Vector4,
  ) {
    const wind = storm * (reduced ? 0.45 : 1);
    const step = reduced ? dt * 0.46 : dt;
    uniforms.drift.value.x += step * (0.53 + wind * (9 + gust * 11));
    uniforms.drift.value.y -= step * (1.85 + snow * 2.7);
    uniforms.drift.value.z += step * (0.33 + wind * 3.1);
    uniforms.force.value = wind;
    uniforms.gust.value = gust;
    uniforms.floorY.value = floor;
    uniforms.clock.value = reduced ? 0 : time;
    uniforms.night.value = +night;
    uniforms.reduced.value = +reduced;
    if (beam) uniforms.light.value.copy(beam);
    else uniforms.light.value.setScalar(0);
    geometry.setDrawRange(
      0,
      Math.floor(
        (694 + snow * 1730 + storm * 7120) *
          [0.38, 0.67, 0.91, 1][rank] *
          (reduced ? 0.3 : 1),
      ),
    );
  }
  return { points, uniforms, update };
}
