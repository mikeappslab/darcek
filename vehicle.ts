import { tankRig } from "./tankRig.ts";
import { bladeFor, bladeOffset, fittedUpgrades, tankId } from "./content.ts";
import { FenderRig, wheelEnvelope } from "./fenders.ts";
import type { Quality } from "./profiles.ts";
import { assets } from "./assets.ts";
import { library } from "./materials.ts";
import { box, cyl, ball, dark } from "./models.ts";
import { tread, tyreFinish } from "./tread.ts";
import { runningGear, tracks, type Setup } from "./runningGear.ts";
import { axle } from "./content.ts";
import { chassis } from "./content.ts";
import * as T from "three";
import { tractor, boy, paints, gold, group } from "./models.ts";
export type Equipment = {
  tow?: import("./trailers.ts").Tow;
  vehicle: number;
  quality?: Quality;
  mods: number[];
  kit: number[];
  hat: boolean;
  gear?: number[];
  setups?: Record<number, Setup>;
};
export function machine(scene: T.Scene) {
  let car = tractor(scene),
    driver = boy(car.a),
    finish = library.paint(),
    body = finish.mat,
    rim = new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.38 });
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
  const second = lamp.clone();
  suspension.add(second, second.target);
  second.visible = false;
  // Mount the lamps just beyond the glass so neither cone floods the bonnet.
  const auxiliary = [...car.roof.children.filter((m) => m.position.y > 4.5)];
  const engines = new Map<number, T.Group>(),
    trim = new Map<number, T.Group>();
  const fan = group(suspension, -0.941, 1.3, -0.48),
    reverse = group(car.pivot),
    beacon = group(suspension, 0.78, 4.14, 0.86);
  for (let i = 0; i < 5; i++) {
    const blade = group(fan);
    blade.rotation.x = i * Math.PI * 0.4;
    box(blade, 0xb7bdca, 0, 0.136, 0, 0.043, 0.19, 0.066);
  }
  const arms = car.wheels.map((wheel, i) => {
    const arm = group(car.a, wheel.position.x * 0.67, 0, wheel.position.z);
    cyl(arm, dark, 0, 0.5, 0, 0.09, 1);
    cyl(arm, 0xcccccc, 0, 0.22, 0, 0.105, 0.48);
    for (let j = 0; j < 5; j++)
      cyl(arm, 0xffac12, 0, 0.57 + 0.083 * j, 0, 0.14, 0.042);
    const link = box(car.a, 0xb7bdca, 0, 0, 0, 0.7, 0.095, 0.105);
    return { arm, link };
  });
  const hydraulics = [-1, 1].map((side) => {
    const shaft = group(car.plough, side * 0.58, 1.16, -2.05);
    cyl(shaft, 0xcccccc, 0, -0.52, 0, 0.063, 1.13);
    cyl(shaft, 0x47586d, 0, -0.23, 0, 0.107, 0.63);
    return shaft;
  });
  ball(beacon, -0xffce65, 0, 0, 0.146, 0.1, 0.093, 0.045);
  const beams = group(car.lights);
  const beamMat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 v;void main(){gl_FragColor=vec4(1.,.76,.36,.076*v.y*v.y);}",
  });
  const beamGeo = new T.ConeGeometry(1.38, 8, 24, 1, true);
  for (const side of [-1, 1]) {
    const beam = new T.Mesh(beamGeo, beamMat);
    beams.add(beam);
    beam.position.set(0.77 * side, 1.07, -6.12);
    beam.rotation.x = 1.44;
  }
  const pods = car.wheels.map((wheel, i) => tread(car.tracks, wheel, i));
  const films = car.wheels.map((wheel, i) => tyreFinish(wheel, pods[i].pod, i));
  car.pivot.add(car.braking);
  const deck = group(car.pivot);
  deck.add(car.plate, car.weight);
  const guards = car.wheels.map(
    (wheel, i) =>
      new FenderRig(
        i % 2 ? car.pivot : car.a,
        wheel,
        body,
        car.lamps,
        car.braking,
        reverse,
        deck,
      ),
  );
  // A pair of hinge brackets bridges the longer glacis to the stock rams.
  const brackets = group(car.a);
  for (const side of [-1, 1]) {
    box(brackets, dark, side * 0.58, 0.86, -2.69, 0.195, 0.21, 0.76);
    cyl(brackets, 0xb7bdca, side * 0.58, 0.86, -2.98, 0.14, 0.26).rotation.z =
      Math.PI / 2;
  }
  const tractorOnly = group(car.a);
  for (const child of [...car.a.children])
    if (child !== brackets && child !== tractorOnly && child !== car.plough)
      tractorOnly.add(child);
  let tank: ReturnType<typeof tankRig> | undefined;
  let fit = runningGear(0, []);
  function wheels() {
    if (tank?.model.visible) return;
    car.wheels.forEach((wheel, i) => {
      const { arm, link } = arms[i];
      arm.position.y = wheel.position.y;
      arm.scale.y = Math.max(0.24, 1.56 + fit.lift - wheel.position.y);
      link.position.set(
        wheel.position.x * 0.66,
        wheel.position.y,
        wheel.position.z + 0.16,
      );
      link.rotation.y = wheel.rotation.y * 0.7;
      const chain = car.chains.children[i];
      chain.position.copy(wheel.position);
      chain.rotation.copy(wheel.rotation);
      pods[i].pose(fit.radii[i % 2], wheel.position.y - fit.radii[i % 2]);
      guards[i].steer();
      // Only rear equipment follows the articulated axle.
      if (i % 2) {
        chain.position.applyQuaternion(car.pivot.quaternion);
        chain.rotation.y += car.pivot.rotation.y;
        const pod = pods[i].pod;
        pod.position.x = wheel.position.x;
        pod.position.z = wheel.position.z;
        pod.position.applyQuaternion(car.pivot.quaternion);
        pod.rotation.y = car.pivot.rotation.y;
      }
    });
  }
  function damage(dent: number, kick = 0, recoil = 0) {
    finish.damage.value = Math.abs(dent);
    for (const engine of engines.values())
      if (engine.visible) {
        engine.rotation.y = dent * 0.066;
        engine.scale.z = 1 - Math.abs(dent) * 0.067;
      }
    suspension.rotation.z = kick;
    suspension.rotation.x = recoil;
    car.body.children[0].scale.z = 2.1 - Math.abs(dent) * 0.16;
    car.body.children[0].rotation.y = dent * 0.058;
    car.bumper.rotation.z = dent * 0.13;
    for (const guard of guards) guard.bend(dent);
  }
  car.a.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  function liftBlade(height: number, angle = 0) {
    for (const part of [car.vee, car.heavy, car.compact, car.boxBlade]) {
      part.rotation.y = -angle;
      part.position.set(
        -3.36 * Math.sin(angle),
        0,
        3.36 * (Math.cos(angle) - 1),
      );
    }
    car.plough.position.y = height;
    for (const ram of hydraulics) {
      ram.position.y = 1.16 - height;
      ram.rotation.x = Math.atan2(0.92, 0.9 - height);
      ram.scale.y = Math.hypot(0.92, 0.9 - height) / 1.13;
    }
  }
  return {
    films,
    get tank() {
      return tank;
    },
    poseWheels(r: import("./rally").Run) {
      if (r.vehicle === tankId) tank?.tracks(r.wheels, r.bogies);
      car.wheels.forEach((q, i) => {
        films[i].set(r.wheels[i].snow, r.wheels[i].mud);
        q.rotation.order = "YXZ";
        q.rotation.y =
          i % 2 || r.running.pair[0].tyre === 6
            ? 0
            : -r.turn *
              (r.vehicle === 5 ? 0.15 : 0.41) *
              (1 + (i < 2 ? -1 : 1) * r.turn * 0.12);
        q.rotation.x = -r.wheels[i].spin;
        q.position.y = r.running.radii[i % 2] + r.wheels[i].compression;
      });
    },
    liftBlade,
    car,
    finish,
    beams,
    animate(
      t: number,
      rpm: number,
      speed: number,
      land: number,
      active: boolean,
      dt: number,
      vibration = 0,
    ) {
      fan.position.y = 1.3 + vibration;
      for (const shell of engines.values())
        if (shell.visible) shell.position.y = vibration;
      fan.rotation.x += active ? rpm * 0.10472 * dt : 0;
      beacon.rotation.y = active ? t * 5 : 0;
      reverse.visible = speed < -0.1;
      driver.a.position.y = 0.92 - land * 0.14;
      liftBlade(Math.max(0, land * 0.35));
    },
    suspension,
    pods,
    guards,
    wheels,
    damage,
    driver,
    lamp,
    second,
    headlights(
      on: boolean,
      rank: number,
      night: boolean,
      turn: number,
      bend: number,
      grade: number,
      road: number,
    ) {
      const twin = rank >= 2 && night;
      car.lights.visible = lamp.visible = on;
      second.visible = on && twin;
      beams.visible = rank > 0;
      for (const light of auxiliary) light.visible = on;
      for (const g of guards) g.setLamp(on);
      const bias = Math.max(-0.26, Math.min(0.26, turn * 0.105 + bend * 9));
      const dip = Math.max(0.052, Math.min(0.22, 0.121 - grade));
      beams.rotation.set(0, -bias, 0);
      for (const m of beams.children) m.rotation.x = Math.PI / 2 - dip;
      const snow = road === 1 || road === 5 || road === 3;
      for (const light of twin ? [lamp, second] : [lamp]) {
        const side = twin ? (light === lamp ? -1 : 1) : 0;
        light.position.set(
          side * 0.77,
          1.57,
          tank?.model.visible ? -2.64 : -2.23,
        );
        light.target.position.set(
          side * 1.41 + bias * 18,
          1.57 - 18 * dip,
          -20.23,
        );
        light.angle = twin ? 0.406 : 0.478;
        light.penumbra = 0.7;
        light.decay = night ? 0.48 : 1.5;
        light.intensity = night
          ? (twin ? 0.52 : 1) * (snow ? 12 : 28) * (lamp.distance / 37) ** 0.55
          : car.roof.visible
            ? 1050
            : car.lamps.visible
              ? 845
              : 395;
      }
      return Math.atan(bias);
    },
    configure(s: Equipment) {
      const v = s.vehicle;
      const kit = fittedUpgrades(v, s.kit);
      const tracked = v === tankId;
      if (tracked && !tank) {
        const model = assets.clone("tank");
        if (model) {
          tank = tankRig(model, body);
          car.a.add(model);
        }
      }
      tractorOnly.visible = !tracked;
      if (tank) {
        tank.model.visible = tracked;
        if (tracked) {
          tank.tracks();
          tank.aim(-0.21, 0.069, 0);
        }
      }
      const lightsParent = tracked ? car.a : suspension;
      if (lamp.parent !== lightsParent)
        lightsParent.add(lamp, lamp.target, second, second.target);
      car.plough.position.z = -bladeOffset(v);
      finish.coat.value.set(0, 0, 0, 0);
      for (const film of films) film.set(0, 0);
      driver.a.visible = driver.head.visible = true;
      driver.a.rotation.set(0, 0, 0);
      driver.a.position.y = 0.92;
      second.visible = false;
      for (const m of auxiliary) m.visible = true;
      for (const g of guards) g.setLamp(true);
      reverse.visible = false;
      beams.visible = false;
      beacon.visible = v >= 4;
      fan.visible = v === 0;
      fan.position.y = 1.3;
      engines.forEach((e) => (e.position.y = 0));
      liftBlade(0);
      if (!engines.has(v)) {
        const shell = assets.clone("engine" + v);
        if (shell) {
          shell.traverse((m) => {
            if (m instanceof T.Mesh && m.material.name === "paint")
              m.material = body;
          });
          suspension.add(shell);
          engines.set(v, shell);
        }
      }
      engines.forEach((g, i) => (g.visible = i === v));
      const detailed = s.quality === "high" || s.quality === "ultra";
      if (detailed && !trim.has(v)) {
        const panels = assets.clone("trim" + v);
        if (panels) {
          panels.traverse((m) => {
            if (m instanceof T.Mesh && m.material.name === "paint")
              m.material = body;
          });
          suspension.add(panels);
          trim.set(v, panels);
        }
      }
      trim.forEach((g, i) => (g.visible = detailed && i === v));
      car.body.children[0].visible = !engines.has(v);
      for (const m of suspension.children)
        if (
          m instanceof T.Mesh &&
          m.position.z <= -2.025 &&
          m.position.y === 1.37
        )
          m.visible = !engines.has(v);

      const gear = (s.gear ?? []).filter((i) => !tracked || !!bladeFor([i]));
      car.variants.forEach((g, i) => (g.visible = i === v));
      car.pivot.rotation.y = car.steering.rotation.y = car.shaft.rotation.z = 0;
      const blade = bladeFor(gear);
      brackets.visible = tracked && !!blade;
      car.plough.visible = !!blade;
      car.vee.visible = !!blade?.sweep;
      car.heavy.visible = blade?.id === 3;
      car.compact.visible = blade?.id === 6;
      car.boxBlade.visible = blade?.id === 7;
      car.bumper.visible = gear.includes(2);
      car.roof.visible = gear.includes(5);
      fit = runningGear(v, gear, s.setups?.[v]);
      car.dual.forEach((o) => (o.visible = fit.dual));
      suspension.position.y =
        car.back.position.y =
        deck.position.y =
        car.braking.position.y =
        reverse.position.y =
          fit.lift;
      car.weight.visible = v === 5;
      car.plate.position.z = v === 5 ? 2.185 : 1.83;
      damage(0);
      car.tracks.visible = fit.pair.some((a) => a.tyre === tracks);
      car.flames.visible = false;
      car.a.scale.setScalar(chassis[v].scale);
      driver.cap.visible = s.hat;
      for (let wheel of car.wheels)
        wheel.scale.x = kit.includes(1) ? 1.21 : 1;
      car.canopy.visible = v === 1;
      car.exhaust.scale.y = v === 1 || v >= 4 ? 0.79 : 1;
      car.jets.visible = gear.includes(1);

      car.chains.visible = kit.includes(0);
      car.cage.visible = kit.includes(6);
      car.lamps.visible = kit.includes(7);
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
                    : tracked
                      ? 0x39796a
                      : paints[v],
      );
      body.metalness = s.mods.includes(7) ? 0.48 : 0.19;
      rim.color.setHex(s.mods.includes(2) ? gold : body.color.getHex());
      lamp.color.setHex(s.mods.includes(4) ? 0x92e4ff : 0xffde9d);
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
      const bounds = car.wheels.map((wheel, i) =>
        wheelEnvelope(
          wheel,
          car.chains.children[i],
          pods[i].pod,
          car.chains.visible,
        ),
      );
      guards.forEach((g, i) =>
        g.fit(fit.pair[i % 2], v, bounds[i], bounds[i ^ 1], fit.dual),
      );
      second.color.copy(lamp.color);
      lamp.decay = 1.5;
      lamp.position.set(0, 2.35, -2.36);
      lamp.target.position.set(0, -0.8, -19);
      second.distance = lamp.distance = car.roof.visible
        ? 95
        : car.lamps.visible
          ? 69
          : 37;
      lamp.intensity = car.roof.visible ? 1050 : car.lamps.visible ? 845 : 395;
    },
  };
}

export type VehicleRig = ReturnType<typeof machine>;
