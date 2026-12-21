import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { group, box, ball, cyl, dark, red, type Obj } from "./models.ts";
import type { VehicleRig } from "./vehicle.ts";
import type { Run } from "./rally.ts";
import { Instruments } from "./instruments.ts";

const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.14);
export const seats = [
  { y: 2.79, z: 0.74, paint: 0xc92529, rim: 0x53281b },
  { y: 2.87, z: 0.77, paint: 0x41873d, rim: 0x162230 },
  { y: 2.93, z: 0.79, paint: 0xec7928, rim: 0x192b42 },
  { y: 2.77, z: 0.73, paint: 0x8138d2, rim: 0x331943 },
  { y: 2.91, z: 0.78, paint: 0x1d61ad, rim: 0x1e2d40 },
  { y: 2.98, z: 0.81, paint: 0xe69715, rim: 0x302a27 },
];
const up = new T.Vector3(0, 1, 0);
function padded(color: number) {
  return new T.MeshStandardMaterial({
    color,
    roughness: 0.48,
    metalness: 0.16,
    emissive: color,
    emissiveIntensity: 0.23,
  });
}
function glove(parent: Obj, rim: Obj, side: number) {
  const grip = group(rim, side * 0.186, 0.094, 0.014);
  grip.rotation.z = -side * 0.46;
  grip.scale.setScalar(0.87);
  const leather = padded(0x9e4724);
  ball(grip, dark, 0, 0, 0.01, 0.054, 0.072, 0.048).material = leather;
  ball(grip, dark, -side * 0.035, 0.001, 0.039, 0.023, 0.041, 0.022).material =
    padded(0xd17a38);
  for (let j = 0; j < 3; j++)
    ball(
      grip,
      dark,
      side * 0.012,
      0.025 + j * 0.014,
      0.021,
      0.036,
      0.014,
      0.028,
    ).material = leather;
  const arm = group(parent),
    elbow = new T.Vector3(side * 0.43, -0.57, 0.026);
  cyl(arm, red, 0, -0.5, 0, 0.052, 1).material = padded(red);
  const cuff = group(parent);
  cyl(cuff, 0xfaffff, 0, -0.055, 0, 0.054, 0.05);
  cyl(cuff, 0xecb445, 0, -0.083, 0, 0.055, 0.012);
  const axis = new T.Vector3();
  return () => {
    cuff.position
      .copy(grip.position)
      .applyMatrix4(rim.matrix)
      .applyMatrix4(rim.parent!.matrix);
    axis.subVectors(cuff.position, elbow);
    arm.position.copy(cuff.position);
    arm.scale.y = axis.length();
    cuff.quaternion.setFromUnitVectors(up, axis.normalize());
    arm.quaternion.copy(cuff.quaternion);
  };
}

export class CockpitRig {
  readonly cab: T.Group;
  private cluster = new Instruments();
  private eye = new T.Object3D();
  private shift = new T.Vector3();
  private target = new T.Vector3();
  private motion = new T.Vector3();
  private console: T.Group;
  private hub: T.Group;
  private rim: T.Group;
  private hands: (() => void)[] = [];
  private fascia = padded(red);
  private leather = padded(dark);
  private variants: T.Group[] = [];
  private enclosed: T.Group;
  private wiper: T.Group;
  private mirrors: T.Group;
  private rear = new T.PerspectiveCamera(54, 2.4, 0.1, 410);
  private reflection = new T.WebGLRenderTarget(384, 160);
  private last = -1;
  private splash = 0;
  private ice = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      amount: { value: 0 },
      splash: { value: 0 },
      side: { value: 0 },
    },
    vertexShader:
      "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 p;uniform float amount,splash,side;
  float noise(vec2 q){return fract(sin(dot(q,vec2(13.13,71.67)))*4132.);}
  void main(){
   float salt=noise(floor(p*220.));
   float edge=max(abs(p.x),abs(p.y));
   float frost=amount*smoothstep(.86,1.04,edge+.064*salt+.027*sin(p.y*44.+p.x*18.));
   vec2 q=p*vec2(16.,11.);
   float dots=1.-smoothstep(.15,.43,length(fract(q)-.5));
   float snow=splash*dots*noise(floor(q))*smoothstep(.63,.9,edge)*clamp(.65+p.x*side,.25,1.);
   gl_FragColor=vec4(.8,.92,1.,min(.95,frost+snow));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
  });
  private rig: VehicleRig;
  constructor(rig: VehicleRig) {
    this.rig = rig;
    this.cab = group(rig.suspension);
    this.cab.add(this.eye);
    this.cab.visible = false;
    this.console = group(this.cab, 0, -0.473, -0.756);
    this.console.rotation.x = -0.48;
    const panel = this.console;
    box(panel, dark, 0, -0.12, -0.109, 1.64, 0.52, 0.21, round).material =
      this.fascia;
    box(panel, dark, 0, 0, 0.002, 0.585, 0.197, 0.066, round);
    box(panel, 0xb7bdca, 0, 0, 0.037, 0.535, 0.166, 0.02, round);
    const gauges = new T.Mesh(
      new T.PlaneGeometry(0.515, 0.15),
      new T.MeshBasicMaterial({ map: this.cluster.texture }),
    );
    gauges.position.z = 0.049;
    panel.add(gauges);
    this.hub = group(this.cab, 0, -0.397, -0.412);
    this.hub.rotation.x = -0.41;
    cyl(this.cab, dark, 0, -0.534, -0.56, 0.034, 0.416).rotation.x = 0.805;
    this.rim = group(this.hub);
    box(
      this.rim,
      dark,
      0,
      0,
      0,
      1,
      1,
      1,
      new T.TorusGeometry(0.208, 0.016, 12, 64),
    ).material = this.leather;
    for (let i = 0; i < 3; i++) {
      const spoke = group(this.rim);
      spoke.rotation.z = (i - 1) * 1.78;
      box(spoke, 0x8291a3, 0, -0.112, 0, 0.034, 0.176, 0.019, round);
      box(spoke, dark, 0, -0.112, 0.011, 0.018, 0.13, 0.005, round);
    }
    cyl(this.rim, 0xb7bdca, 0, 0, 0.01, 0.057, 0.044).rotation.x = 1.57;
    cyl(this.rim, dark, 0, 0, 0.033, 0.049, 0.015).rotation.x = 1.57;
    box(this.rim, 0xffbb39, 0, 0, 0.044, 0.032, 0.032, 0.01, round).rotation.z =
      0.785;
    box(this.rim, 0xffbb39, 0, 0.208, 0, 0.024, 0.034, 0.034, round);
    this.enclosed = group(this.cab);
    const pane = new T.Mesh(new T.PlaneGeometry(1.71, 1.37), this.ice);
    pane.position.set(0, 0.184, -0.972);
    this.enclosed.add(pane);
    this.wiper = group(this.enclosed, 0.29, -0.449, -0.949);
    cyl(this.wiper, dark, 0, 0, 0, 0.038, 0.03).rotation.x = 1.57;
    box(this.wiper, 0x45596b, 0, 0.24, 0, 0.012, 0.48, 0.015);
    box(this.wiper, dark, 0, 0.54, -0.007, 0.019, 0.34, 0.018);
    this.mirrors = group(this.cab);
    this.reflection.texture.repeat.x = -1;
    this.reflection.texture.offset.x = 1;
    this.variants = seats.map((seat, v) => {
      const parts = group(panel);
      for (const s of [-1, 1]) {
        const x = s * 0.367;
        if (v === 0) {
          for (let j = 0; j < 2; j++) {
            const tx = s * (0.38 + j * 0.105);
            cyl(parts, 0xb7bdca, tx, 0.012, 0.011, 0.036, 0.034).rotation.x =
              1.57;
            cyl(parts, dark, tx, 0.012, 0.032, 0.029, 0.035).rotation.x = 1.57;
            box(parts, 0xfce6b8, tx, 0.026, 0.052, 0.007, 0.021, 0.006);
            box(parts, 0xc0cef1, tx, -0.067, 0.01, 0.063, 0.01, 0.01);
          }
        } else if (v === 3) {
          for (let j = 0; j < 4; j++)
            box(
              parts,
              -0xbc8aff,
              x + s * 0.041 * j,
              0,
              0.012,
              0.018,
              0.111,
              0.01,
            ).rotation.z = -s * 0.32;
        } else if (v === 1) {
          box(parts, dark, x + s * 0.041, 0, 0.012, 0.173, 0.124, 0.03, round);
          for (let j = 0; j < 5; j++)
            box(
              parts,
              0x8291a3,
              x + s * 0.022 * j,
              0,
              0.031,
              0.009,
              0.086,
              0.01,
              round,
            );
        } else {
          box(
            parts,
            0x25314b,
            x + s * 0.048,
            -0.01,
            0.012,
            0.218,
            0.153,
            0.038,
            round,
          );
          for (let j = 0; j < 3; j++) {
            const tx = x + s * 0.054 * j;
            box(
              parts,
              j === 1 ? seat.paint : 0x738399,
              tx,
              0,
              0.042,
              0.044,
              0.086,
              0.036,
              round,
            ).rotation.x = 0.15;
            box(
              parts,
              j === 1 ? -0xffb429 : 0xb7bdca,
              tx,
              0.018,
              0.063,
              0.024,
              0.009,
              0.009,
            );
          }
          if (v === 2)
            box(
              parts,
              0xffac23,
              x + s * 0.048,
              0.077,
              0.034,
              0.23,
              0.023,
              0.062,
              round,
            );
          if (v === 4)
            for (const y of [-0.064, 0.065])
              cyl(
                parts,
                0xcccccc,
                x + s * 0.14,
                y,
                0.04,
                0.013,
                0.028,
              ).rotation.x = 1.57;
          if (v === 5)
            box(
              parts,
              0x151b26,
              x + s * 0.168,
              0,
              0.045,
              0.045,
              0.192,
              0.088,
              round,
            );
        }
      }
      return parts;
    });
    for (const s of [-1, 1]) {
      this.hands.push(glove(this.cab, this.rim, s));
      box(
        this.enclosed,
        dark,
        s * 0.857,
        0.16,
        -0.983,
        0.063,
        1.476,
        0.081,
        round,
      );
      box(this.enclosed, 0x718094, s * 0.839, 0.16, -0.94, 0.008, 1.406, 0.01);
      const glass = box(
        this.enclosed,
        0xb6edff,
        s * 0.87,
        0.16,
        -0.29,
        0.009,
        1.31,
        1.307,
      );
      glass.material = new T.MeshStandardMaterial({
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        color: 0xb6edff,
      });
      const housing = group(this.mirrors, s * 0.778, 0.09, -0.762);
      box(housing, dark, 0, 0, -0.03, 0.256, 0.127, 0.056, round);
      box(housing, dark, -s * 0.105, -0.306, -0.049, 0.021, 0.596, 0.026);
      const mirror = new T.Mesh(
        new T.PlaneGeometry(0.232, 0.105),
        new T.MeshBasicMaterial({ map: this.reflection.texture }),
      );
      const uv = mirror.geometry.attributes.uv;
      for (let j = 0; j < uv.count; j++)
        uv.setX(j, uv.getX(j) * 0.68 + (s > 0 ? 0.32 : 0));
      mirror.position.z = 0.001;
      this.reflection.texture.colorSpace = T.LinearSRGBColorSpace;
      housing.add(mirror);
    }
  }
  set(active: boolean) {
    if (!active) this.last = -1;
    this.cab.visible = active;
    const { car, driver } = this.rig;
    driver.a.visible = car.steering.visible = car.column.visible = !active;
  }
  drive(
    c: T.PerspectiveCamera,
    r: Run,
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    rank: number,
    reduced: boolean,
    dt: number,
    instant: boolean,
    impact: boolean,
  ) {
    instant ||= !this.cab.visible;
    this.set(true);
    const { car, finish } = this.rig,
      seat = seats[r.vehicle];
    this.cab.position.set(0, seat.y, seat.z);
    this.fascia.color.setHex(seat.paint);
    this.fascia.emissive.copy(this.fascia.color);
    this.leather.color.setHex(seat.rim);
    this.leather.emissive.copy(this.leather.color);
    for (let i = 0; i < 6; i++) this.variants[i].visible = i === r.vehicle;
    this.enclosed.visible = r.vehicle === 1 || r.vehicle >= 4;
    this.splash =
      impact && !reduced
        ? 1
        : instant
          ? 0
          : Math.max(0, this.splash - dt * 1.52);
    this.ice.uniforms.amount.value = Math.min(
      0.93,
      0.26 + finish.coat.value.x + finish.coat.value.z,
    );
    this.ice.uniforms.splash.value = this.splash;
    this.ice.uniforms.side.value = finish.coat.value.y;
    this.wiper.rotation.z =
      reduced || r.track.weather(r.d) < 0.24
        ? 1.56
        : 0.82 + 0.74 * Math.cos(r.time * 3.1);
    this.rim.rotation.z = -r.turn * 0.35;
    this.rim.updateMatrix();
    this.hub.updateMatrix();
    for (const hand of this.hands) hand();
    this.cluster.update(r, car.lights.visible, car.braking.visible, instant);
    // All view offsets live at the seat. No filtering of world-space travel,
    // so pitch, roll, lift and impacts move both the bonnet and dash together.
    const blend = 1 - Math.exp(-dt * 11),
      size = car.a.scale.x;
    if (instant || reduced) {
      this.shift.setScalar(0);
      this.motion.setScalar(0);
    }
    if (!reduced && !instant) {
      const heave =
        (r.wheels[0].compression +
          r.wheels[1].compression +
          r.wheels[2].compression +
          r.wheels[3].compression) *
        0.018;
      this.target.set(
        -r.turn * 0.017,
        T.MathUtils.clamp(
          (r.air ? 0.017 : 0) -
            r.land * 0.088 +
            heave +
            0.0018 * Math.sin(r.time * 23),
          -0.03,
          0.03,
        ),
        r.transfer * 0.055 + (r.boost ? 0.008 : 0) - r.recoil * 0.054,
      );
      this.shift.lerp(this.target, blend);
      this.target.set(
        T.MathUtils.clamp(
          -r.transfer * 0.033 - r.recoil * 0.063,
          -0.015,
          0.015,
        ),
        -r.turn * 0.012,
        -r.turn * 0.011,
      );
      this.motion.lerp(this.target, blend);
    }
    this.eye.position.copy(this.shift).divideScalar(size);
    const narrow = T.MathUtils.clamp((1.22 - c.aspect) / 0.78, 0, 1);
    c.fov = 70 + narrow * 16;
    this.eye.rotation.set(
      -0.101 + 0.034 * narrow + this.motion.x,
      this.motion.y,
      this.motion.z,
      "YXZ",
    );
    this.eye.updateWorldMatrix(true, false);
    this.eye.matrixWorld.decompose(c.position, c.quaternion, this.target);
    this.mirrors.visible = rank >= 2 && c.aspect > 1.3;
    this.mirrors.scale.x = Math.min(1.07, c.aspect / 1.79);
    if (
      this.mirrors.visible &&
      (instant || r.time - this.last > 0.12 || r.time < this.last)
    ) {
      this.last = r.time;
      this.rear.position.copy(
        this.cab.localToWorld(this.target.set(0, 0.16, 2.03)),
      );
      this.rear.rotation.set(-0.14, Math.PI, 0, "YXZ");
      this.rear.quaternion.premultiply(
        this.cab.getWorldQuaternion(this.eyeWorld),
      );
      const previous = renderer.getRenderTarget(),
        shadow = renderer.shadowMap.autoUpdate;
      this.cab.visible = false;
      try {
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(this.reflection);
        renderer.render(scene, this.rear);
      } finally {
        renderer.setRenderTarget(previous);
        renderer.shadowMap.autoUpdate = shadow;
        this.cab.visible = true;
      }
    }
  }
  private eyeWorld = new T.Quaternion();
}
