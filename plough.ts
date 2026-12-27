import { chassis, bladeOffset, tankId } from "./content.ts";
import type { Run } from "./rally.ts";

const { sin, cos, abs, min, max, hypot, ceil } = Math;
export const tilt = 0.32;
export const clearingGoal = 250;

// Local +d points forward. Rotate the edge around the centre of its mount,
// so changing discharge direction doesn't swing the linkage across the bonnet.
export function bladePoint(r: Run, side: number, ahead = 0) {
  const scale = chassis[r.vehicle].scale,
    blade = r.blade!;
  const w = blade.span * scale * side;
  const f = ahead - blade.sweep * abs(w);
  const a = r.yaw + r.bladeAngle;
  return {
    x:
      r.x +
      (3.36 + bladeOffset(r.vehicle)) * scale * sin(r.yaw) +
      w * cos(a) +
      f * sin(a),
    d:
      r.d +
      ((3.36 + bladeOffset(r.vehicle)) * scale * cos(r.yaw) -
        w * sin(a) +
        f * cos(a)) /
        r.track.metric(r.d),
  };
}

// A moving load on each half of the blade, shared by both terrain layouts.
// Field implementations store settled height and return only material actually
// removed. Re-crossing a cleaned cell cannot create another load or reward.
export abstract class Plough {
  readonly spray = [0, 0];
  readonly roll = [0, 0];
  readonly tyreSnow = [0, 0];
  flow = 0;
  phase = 0;
  area = 0;
  private last?: { x: number; d: number; yaw: number; angle: number };
  protected abstract cut(r: Run, x: number, d: number): number;
  protected abstract pile(x: number, d: number, height: number): void;

  disconnect() {
    this.release();
  }
  private release() {
    this.last = undefined;
    this.flow = this.phase = 0;
    this.roll.fill(0);
    this.spray.fill(0);
    this.tyreSnow.fill(0);
  }

  // Compact a pulse of loose snow into a rounded, overlapping footprint.
  // Normalise by the integral of (1 - r²)², independent of sample density.
  private deposit(
    x: number,
    d: number,
    radius: number,
    volume: number,
    res: number,
    metric: number,
  ) {
    const peak = (volume * 3) / (Math.PI * radius * radius);
    for (
      let j = ceil((d - radius / metric) * res);
      j <= (d + radius / metric) * res;
      j++
    ) {
      const dz = (j / res - d) * metric;
      for (let k = ceil((x - radius) * res); k <= (x + radius) * res; k++) {
        const dx = k / res - x;
        const t = 1 - (dx * dx + dz * dz) / (radius * radius);
        if (t > 0) this.pile(k / res, j / res, peak * t * t);
      }
    }
  }

  protected sweep(r: Run, res: number) {
    this.spray.fill(0);
    const blade = r.blade,
      prev = this.last;
    const metric = r.track.metric(r.d);
    const pivot =
      prev && r.vehicle === tankId
        ? abs(Math.atan2(sin(r.yaw - prev.yaw), cos(r.yaw - prev.yaw))) *
          (3.36 + bladeOffset(r.vehicle)) *
          chassis[r.vehicle].scale
        : 0;
    const travel = prev
      ? hypot(r.x - prev.x, (r.d - prev.d) * metric, pivot)
      : 0;
    if (travel > 3 || r.air || r.recover) {
      this.disconnect();
      if (r.track.openWorld) r.ploughLoad = 0;
      return;
    }
    if (!blade || (!r.wheels[0].contact && !r.wheels[2].contact)) {
      this.release();
      if (r.track.openWorld) r.ploughLoad = 0;
      return;
    }
    const scale = chassis[r.vehicle].scale,
      width = blade.span * scale;
    if (
      !r.workingBlade ||
      (r.travelSpeed <= 0.01 &&
        !(r.vehicle === tankId && abs(r.turn) > 0.01 && r.travelSpeed >= -0.01))
    ) {
      // The last curl slumps into the terrain when the tractor stops or lifts.
      if (prev && this.flow > 0) {
        const n = ceil(width * 4);
        for (let i = -n; i < n; i++) {
          const side = (i + 0.5) / n;
          const p = bladePoint(r, side, 0.46);
          this.deposit(
            p.x,
            p.d,
            0.56,
            (this.roll[side < 0 ? 0 : 1] * width * 0.39) / n,
            res,
            metric,
          );
        }
      }
      this.release();
      if (r.track.openWorld) r.ploughLoad = 0;
      return;
    }
    this.last = { x: r.x, d: r.d, yaw: r.yaw, angle: r.bladeAngle };
    if (!prev || travel < 0.00001) return;

    const turn = Math.atan2(sin(r.yaw - prev.yaw), cos(r.yaw - prev.yaw));
    const delta = r.bladeAngle - prev.angle;
    const steps = ceil((travel + abs(turn) * 5 + abs(delta) * width) * res * 2);
    const half = ceil(width * res * 2);

    for (let j = 1; j <= steps; j++) {
      const t = j / steps,
        yaw = prev.yaw + turn * t,
        angle = prev.angle + delta * t;
      const x =
        prev.x +
        (r.x - prev.x) * t +
        sin(yaw) * (3.36 + bladeOffset(r.vehicle)) * scale;
      const d =
        prev.d +
        (r.d - prev.d) * t +
        (cos(yaw) * (3.36 + bladeOffset(r.vehicle)) * scale) / metric;
      const h = sin(yaw + angle),
        c = cos(yaw + angle);
      for (let k = -half; k <= half; k++) {
        const w = (k * width) / half,
          f = -blade.sweep * abs(w);
        const mass = this.cut(
          r,
          x + c * w + h * f,
          d + (c * f - h * w) / metric,
        );
        if (!mass) continue;
        const bias = angle / tilt;
        const right = k < 0 ? max(0, bias * 0.82) : 1 + min(0, bias * 0.82);
        this.spray[0] += mass * (1 - right);
        this.spray[1] += mass * right;
      }
    }
    this.phase += travel;
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1;
      const incoming = (this.spray[i] * metric) / (res * res * width);
      this.spray[i] = min(1.6, incoming / max(travel, 1 / res));
      // Retain a metre or so of incoming material. Spill faster at speed.
      const stored = this.roll[i] + incoming;
      this.roll[i] = min(
        1.48,
        stored * Math.exp(-travel * (0.83 + 0.012 * min(r.travelSpeed, 28))),
      );
      const overflow = stored - this.roll[i];
      if (!overflow) continue;
      const end = bladePoint(r, side);
      const a = r.yaw + r.bladeAngle;
      const ripple =
        sin(end.x * 1.6 + end.d * 1.17) + 0.52 * sin(end.d * 3.1 - end.x * 2.7);
      const radius = 0.45 + 0.11 * this.roll[i] + 0.058 * ripple;
      const offset = side * (radius + 0.75 / res);
      const pulses = ceil(travel / 0.18);
      for (let j = 0; j < pulses; j++) {
        const u = (j + 0.5) / pulses;
        this.deposit(
          end.x + cos(a) * offset - (r.x - prev.x) * u,
          end.d - (sin(a) * offset) / metric - (r.d - prev.d) * u,
          radius,
          (overflow * width * (0.32 + 0.045 * ripple)) / pulses,
          res,
          metric,
        );
      }
    }
    this.flow = (this.roll[0] + this.roll[1]) * 0.5;
    if (r.track.openWorld)
      r.ploughLoad = min(1, this.flow * (0.7 + width * 0.2));
  }
}
