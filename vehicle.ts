import { chassis } from "./content";
import * as T from "three";
import { tractor, boy, paints, gold, group } from "./models";
export type Equipment = {
  vehicle: number;
  mods: number[];
  kit: number[];
  hat: boolean;
  gear?: number[];
};
export function machine(scene: T.Scene) {
  let car = tractor(scene),
    driver = boy(car.a),
    body = new T.MeshStandardMaterial(),
    rim = new T.MeshStandardMaterial();
  driver.a.position.set(0, 0.92, 0.75);
  driver.arms.forEach((a) => (a.rotation.x = 1.36));
  driver.legs.forEach((l) => (l.rotation.x = 1.28));
  [...car.body.children, ...car.back.children].forEach(
    (o) => ((o as T.Mesh).material = body),
  );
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
      const gear = s.gear ?? [];
      car.variants.forEach((g, i) => (g.visible = i === v));
      car.pivot.rotation.y = car.steering.rotation.y = car.shaft.rotation.z = 0;
      car.plough.visible = gear.includes(0) || gear.includes(3);
      car.heavy.visible = gear.includes(3);
      car.bumper.visible = gear.includes(2);
      car.roof.visible = gear.includes(5);
      car.dual.forEach((o) => (o.visible = v === 5 || gear.includes(4)));
      car.flames.visible = false;
      car.a.scale.setScalar(chassis[v].scale);
      driver.cap.visible = s.hat;
      for (let wheel of car.wheels)
        wheel.scale.x = s.kit.includes(1) ? 1.21 : 1;
      car.canopy.visible = v === 1;
      car.jets.visible = gear.includes(1);
      car.tracks.visible = v === 2;
      car.chains.visible = s.kit.includes(0);
      car.cage.visible = s.kit.includes(6);
      car.lamps.visible = s.kit.includes(7);
      car.garland.visible = s.mods.includes(3) || s.mods.includes(6);
      body.color.setHex(
        s.mods.includes(6)
          ? 0xffc526
          : s.mods.includes(0)
            ? paints[4]
            : s.mods.includes(1)
              ? paints[5]
              : v === 5
                ? 0xde9417
                : v === 4
                  ? 0x175eae
                  : paints[v],
      );
      rim.color.setHex(s.mods.includes(2) ? gold : body.color.getHex());
      lamp.color.setHex(s.mods.includes(4) ? 0x92e4ff : 0xfff0be);
      car.wheels.forEach((wheel, i) => {
        if (i % 2 === 0 && v === 0) wheel.scale.x *= 0.76;
        if (v === 4 || v === 5) wheel.scale.x *= 1.17;
      });
      lamp.distance = car.roof.visible ? 95 : car.lamps.visible ? 69 : 37;
      lamp.intensity = car.roof.visible ? 1050 : car.lamps.visible ? 845 : 395;
    },
  };
}
