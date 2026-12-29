import { axle, chassis, tankId } from "./content.ts";
import type { Run } from "./rally.ts";

const scale = chassis[tankId].scale;
const offset = axle.halfWidth * scale;
const halfWidth = 0.3 * scale,
  halfLength = 1.64 * scale;

// Work in chassis coordinates, then write to the existing terrain masks.
// Sample the whole bottom run of each belt, including when pivoting in place.
export class TankSnow {
  private x = NaN;
  private d = 0;
  private yaw = 0;
  private travel = [0, 0];
  private contacts = 0;
  reset() {
    this.x = NaN;
  }
  stamp(
    r: Run,
    res: number,
    write: (x: number, d: number, pressure: number, bar: number) => void,
  ) {
    const metric = r.track.metric(r.d);
    const dx = r.x - this.x,
      dd = (r.d - this.d) * metric;
    const turn = Math.atan2(
      Math.sin(r.yaw - this.yaw),
      Math.cos(r.yaw - this.yaw),
    );
    const distance = Math.hypot(dx, dd);
    const contacts = r.wheels.reduce(
      (mask, w, i) => mask | (+w.contact << i),
      0,
    );
    if (
      contacts === this.contacts &&
      distance + Math.abs(turn) * 3 < 0.38 / res &&
      r.wheelspin < 0.1
    )
      return;
    const c = Math.cos(r.yaw),
      s = Math.sin(r.yaw);
    // Across the belt, overlap successive poses even when sliding sideways.
    const sweep =
      distance < 2 && contacts === this.contacts
        ? Math.max(
            1,
            Math.ceil((Math.abs(dx * c - dd * s) + Math.abs(turn) * 3) * res),
          )
        : 1;
    const pixel = 1 / res;
    // At low resolution resolve pairs of shoes rather than aliasing a single bar.
    const pitch = 0.19 * scale * (res < 10 ? 2 : 1);
    for (let side = 0; side < 2; side++) {
      const front = r.wheels[side * 2],
        rear = r.wheels[side * 2 + 1];
      const roll =
        (front.spin * axle.front + rear.spin * axle.rear) * 0.5 * scale;
      const previous = this.travel[side];
      this.travel[side] = roll;
      if (!front.contact && !rear.contact) continue;
      const lateral = side ? offset : -offset;
      for (let step = sweep - 1; step >= 0; step--) {
        const t = step / sweep;
        const cos = t ? Math.cos(r.yaw - turn * t) : c;
        const sin = t ? Math.sin(r.yaw - turn * t) : s;
        const x = r.x + lateral * cos - (t ? dx * t : 0);
        const d = r.d - (lateral * sin + (t ? dd * t : 0)) / metric;
        const ex =
          Math.abs(cos) * halfWidth + Math.abs(sin) * halfLength + pixel;
        const ed =
          (Math.abs(sin) * halfWidth + Math.abs(cos) * halfLength + pixel) /
          metric;
        const phase = roll + t * (previous - roll);
        for (let j = Math.ceil((d - ed) * res); j <= (d + ed) * res; j++) {
          const v = (j / res - d) * metric;
          for (let i = Math.ceil((x - ex) * res); i <= (x + ex) * res; i++) {
            const u = i / res - x;
            const across = Math.abs(u * cos - v * sin);
            if (across >= halfWidth + pixel * 0.5) continue;
            const along = u * sin + v * cos;
            if (
              Math.abs(along) > halfLength ||
              !(along > 0 ? front : rear).contact
            )
              continue;
            const pressure = Math.min(1, (halfWidth - across) * res + 0.5);
            const groove = Math.cos(((along + phase) * Math.PI * 2) / pitch);
            write(
              i / res,
              j / res,
              Math.round(224 * pressure),
              Math.round(214 * pressure * Math.max(0, groove)),
            );
          }
        }
      }
    }
    this.x = r.x;
    this.d = r.d;
    this.yaw = r.yaw;
    this.contacts = contacts;
  }
}
