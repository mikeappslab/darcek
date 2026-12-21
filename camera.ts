import * as T from "three";
import { CockpitRig } from "./cockpit";
import type { VehicleRig } from "./vehicle";
import type { Run } from "./rally";
export class CameraController {
  private cockpit: CockpitRig;
  private chaseVelocity = new T.Vector3();
  private previousAnchor = new T.Vector3();
  private delta = new T.Vector3();
  constructor(
    private camera: T.PerspectiveCamera,
    rig: VehicleRig,
    scene: T.Scene,
  ) {
    scene.add(camera);
    this.cockpit = new CockpitRig(rig);
  }
  follow(
    eye: T.Vector3,
    target: T.Vector3,
    anchor: T.Vector3,
    dt: number,
    instant: boolean,
  ) {
    // Translate both ends of the sight line with the vehicle. Only damp
    // changes to the boom, height and aim, never the forward progress.
    this.delta.subVectors(anchor, this.previousAnchor);
    this.previousAnchor.copy(anchor);
    this.delta.y = 0;
    if (instant) {
      this.camera.position.copy(eye);
      this.chaseVelocity.setScalar(0);
      return;
    }
    this.camera.position.add(this.delta);
    target.add(this.delta);
    // Closed-form critically damped spring, stable across variable render deltas.
    const k = 23,
      e = Math.exp(-k * dt),
      delta = this.delta.subVectors(this.camera.position, eye);
    const v = this.chaseVelocity.addScaledVector(delta, k);
    delta.addScaledVector(v, dt);
    this.camera.position.copy(eye).addScaledVector(delta, e);
    v.addScaledVector(delta, -k).multiplyScalar(e);
  }
  set(active: boolean) {
    this.cockpit.set(active);
  }
  drive(
    r: Run,
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    rank: number,
    reduced: boolean,
    dt: number,
    instant: boolean,
    impact: boolean,
  ) {
    this.cockpit.drive(
      this.camera,
      r,
      renderer,
      scene,
      rank,
      reduced,
      dt,
      instant,
      impact,
    );
  }
}
