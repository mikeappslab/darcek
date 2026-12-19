import { tread } from "./tread";
import { runningGear, tracks, type Setup } from "./runningGear";
import { axle } from "./content";
import { chassis } from "./content";
import * as T from "three";
import { tractor, boy, paints, gold, group } from "./models";
export type Equipment = {
  vehicle: number;
  mods: number[];
  kit: number[];
  hat: boolean;
  gear?: number[];
  setups?: Record<number, Setup>;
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

  const suspension = group(car.a);
  for (const child of [...car.a.children]) {
    if (
      [
        suspension,
        car.pivot,
        car.tracks,
        car.plough,
        car.chains,
        ...car.wheels,
      ].includes(child)
    )
      continue;
    suspension.add(child);
  }
  const pods = car.wheels.map((wheel, i) => tread(car.tracks, wheel, i));
  let fit = runningGear(0, []);
  function wheels() {
    car.wheels.forEach((wheel, i) => {
      const chain = car.chains.children[i];
      chain.position.copy(wheel.position);
      chain.rotation.copy(wheel.rotation);
      pods[i].pose(fit.radii[i % 2], wheel.position.y - fit.radii[i % 2]);
    });
    car.tracks.rotation.y = car.pivot.rotation.y;
    car.chains.rotation.y = car.pivot.rotation.y;
  }
  function damage(dent: number, kick = 0, recoil = 0) {
    suspension.rotation.z = kick;
    suspension.rotation.x = recoil;
    car.body.children[0].scale.z = 2.1 - Math.abs(dent) * 0.16;
    car.body.children[0].rotation.y = dent * 0.058;
    car.bumper.rotation.z = dent * 0.13;
    car.lamps.rotation.z = dent * 0.17;
    car.back.children.forEach(
      (f) => (f.rotation.z = f.position.x * dent > 0 ? dent * 0.29 : 0),
    );
  }
  car.a.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  return {
    car,
    suspension,
    pods,
    wheels,
    damage,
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
      fit = runningGear(v, gear, s.setups?.[v]);
      car.dual.forEach((o) => (o.visible = fit.dual));
      suspension.position.y = car.back.position.y = fit.lift;
      damage(0);
      car.tracks.visible = fit.pair.some((a) => a.tyre === tracks);
      car.flames.visible = false;
      car.a.scale.setScalar(chassis[v].scale);
      driver.cap.visible = s.hat;
      for (let wheel of car.wheels)
        wheel.scale.x = s.kit.includes(1) ? 1.21 : 1;
      car.canopy.visible = v === 1;
      car.jets.visible = gear.includes(1);

      car.chains.visible = s.kit.includes(0);
      car.cage.visible = s.kit.includes(6);
      car.lamps.visible = s.kit.includes(7);
      car.garland.visible = s.mods.includes(3) || s.mods.includes(6);
      body.color.setHex(
        s.mods.includes(7)
          ? 0xffac12
          : s.mods.includes(6)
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
      body.metalness = s.mods.includes(7) ? 0.48 : 0;
      rim.color.setHex(s.mods.includes(2) ? gold : body.color.getHex());
      lamp.color.setHex(s.mods.includes(4) ? 0x92e4ff : 0xfff0be);
      car.wheels.forEach((wheel, i) => {
        const choice = fit.pair[i % 2];
        const radius = fit.radii[i % 2];
        wheel.position.y = radius;
        wheel.rotation.set(0, 0, 0);
        wheel.scale.z = wheel.scale.y =
          radius / (i % 2 ? axle.rear : axle.front);
        pods[i].fit(choice);
        if (i % 2 === 0 && v === 0 && choice.tyre === 0) wheel.scale.x *= 0.76;
        wheel.scale.x *= [1, 0.87, 1.08, 1, 1.23, 1.21, 1][choice.tyre];
        if (v === 4 || v === 5) wheel.scale.x *= 1.17;
        wheel.scale.x = Math.min(1.38, wheel.scale.x);
        car.chains.children[i].scale.copy(wheel.scale);
        car.chains.children[i].visible = wheel.visible;
      });
      wheels();
      lamp.distance = car.roof.visible ? 95 : car.lamps.visible ? 69 : 37;
      lamp.intensity = car.roof.visible ? 1050 : car.lamps.visible ? 845 : 395;
    },
  };
}
