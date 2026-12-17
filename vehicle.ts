import * as T from "three";
import { tractor, boy, paints, gold, group } from "./models";
export type Equipment = {
  vehicle: number;
  mods: number[];
  kit: number[];
  hat: boolean;
};
export function machine(scene: T.Scene) {
  let car = tractor(scene),
    driver = boy(car.a),
    body = new T.MeshStandardMaterial(),
    rim = new T.MeshStandardMaterial();
  driver.a.position.set(0, 0.92, 0.75);
  driver.arms.forEach((a) => (a.rotation.x = 1.36));
  driver.legs.forEach((l) => (l.rotation.x = 1.28));
  car.body.children.forEach((o) => ((o as T.Mesh).material = body));
  car.hubs.forEach((o) => (o.material = rim));
  let lamp = new T.SpotLight(0xffedbc, 600, 40, 0.5, 0.5, 1.5);
  car.a.add(lamp, lamp.target);
  lamp.position.set(0, 2.35, -2.36);
  lamp.target.position.set(0, -0.8, -19);
  car.a.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  return {
    car,
    driver,
    lamp,
    configure(s: Equipment) {
      let v = s.vehicle;
      driver.cap.visible = s.hat;
      car.canopy.visible = v === 1;
      car.jets.visible = v === 3;
      car.tracks.visible = v === 2;
      car.chains.visible = s.kit.includes(0);
      car.cage.visible = s.kit.includes(6);
      car.lamps.visible = s.kit.includes(7);
      car.garland.visible = s.mods.includes(3);
      body.color.setHex(
        paints[s.mods.includes(0) ? 4 : s.mods.includes(1) ? 5 : v],
      );
      rim.color.setHex(s.mods.includes(2) ? gold : body.color.getHex());
      lamp.color.setHex(s.mods.includes(4) ? 0x92e4ff : 0xfff0be);
      lamp.distance = car.lamps.visible ? 69 : 37;
      lamp.intensity = car.lamps.visible ? 1700 : 480;
    },
  };
}
