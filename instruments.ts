import * as T from "three";
import type { Run } from "./rally";

const accents = [
  "#ffbc57",
  "#8ef3a3",
  "#75eaff",
  "#e8abff",
  "#75caff",
  "#ffbf42",
];
// One shared atlas for the instruments. The surrounding fascia, rim, switches
// and steering gear are separate physical parts of the cab.
export class Instruments {
  private canvas = document.createElement("canvas");
  readonly texture = new T.CanvasTexture(this.canvas);
  private tick = -1;
  constructor() {
    this.canvas.width = 960;
    this.canvas.height = 252;
    this.texture.colorSpace = T.SRGBColorSpace;
    this.texture.anisotropy = 4;
  }
  update(r: Run, lights: boolean, brake: boolean, instant: boolean) {
    const tick = Math.floor(r.time * 24);
    if (!instant && tick === this.tick && r.time) return;
    this.tick = tick;
    const g = this.canvas.getContext("2d")!,
      v = r.vehicle,
      accent = accents[v];
    const rect = (
      x: number,
      y: number,
      w: number,
      h: number,
      c: string,
      corner = 0,
    ) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x, y, w, h, corner);
      g.fill();
    };
    const print = (
      s: string,
      x: number,
      y: number,
      size: number,
      color = "#faffff",
    ) => {
      g.font = "bold " + size + "px system-ui, sans-serif";
      g.fillStyle = color;
      g.fillText(s, x, y);
    };
    const line = (
      x: number,
      y: number,
      X: number,
      Y: number,
      w: number,
      c: string,
    ) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(X, Y);
      g.stroke();
    };
    const gradient = g.createLinearGradient(0, 0, 0, 252);
    gradient.addColorStop(0, "#ecfbff");
    gradient.addColorStop(0.4, "#607085");
    gradient.addColorStop(1, "#d1dce4");
    g.lineCap = "round";
    g.textAlign = "center";
    g.textBaseline = "middle";
    rect(0, 0, 960, 252, "#0a111d");
    const dial = (x: number, value: number, max: number, unit: string) => {
      const frac = Math.min(1, value / max);
      if (v === 1 || v === 3 || v === 5) {
        rect(x - 148, 19, 296, 210, v === 5 ? "#342716" : "#102534", 25);
        for (let i = 0; i < 18; i++)
          rect(
            x - 130 + i * 15,
            39,
            11,
            26,
            i / 18 < frac ? (i > 14 ? "#ff674a" : accent) : "#455361",
            3,
          );
        print(String(value), x, 126, 87);
        print(unit, x, 201, 37, accent);
        return;
      }
      const y = 128,
        rad = v === 4 ? 120 : 115;
      g.fillStyle = gradient;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = v === 0 ? "#221c1a" : "#122436";
      g.beginPath();
      g.arc(x, y, rad - 10, 0, Math.PI * 2);
      g.fill();
      for (let j = 0; j <= 20; j++) {
        const a = Math.PI * (1 + j / 20);
        const dx = Math.cos(a),
          dy = Math.sin(a),
          l = j % 5 ? 86 : 76;
        line(
          x + l * dx,
          y + l * dy,
          x + 96 * dx,
          y + 96 * dy,
          j % 5 ? 4 : 7,
          j > 16 ? "#ff6957" : accent,
        );
      }
      const angle = Math.PI * (1 + frac);
      line(
        x,
        y,
        x + 84 * Math.cos(angle),
        y + 84 * Math.sin(angle),
        8,
        "#ff573b",
      );
      print(String(value), x, 151, 53);
      print(unit, x, 199, 31, accent);
    };
    if (lights) {
      g.shadowColor = accent;
      g.shadowBlur = 3;
    }
    dial(167, Math.round(r.speed * 3.6), 130, "km/h");
    dial(793, Math.round(r.rpm / 10) * 10, 4000, "RPM");
    const grade = Math.round(
      (r.track.openWorld ? Math.tan(r.pitch) : r.track.grade(r.d)) * 100,
    );
    const warning = r.road === 3 || r.slip > 2;
    const gear =
      r.travelSpeed < -0.1 || r.driveGear < 0
        ? "R"
        : String(r.driveGear || "L");
    rect(416, 51, 128, 116, accent, 16);
    print(gear, 480, 112, 96, "#10192a");
    print((grade > 0 ? "+" : "") + grade + "%", 480, 202, 43, accent);
    const health = r.health < 35 ? "#ff6554" : "#74f7b0";
    for (let j = 0; j < 5; j++) {
      rect(
        348,
        175 - j * 26,
        49,
        19,
        j * 20 < r.health ? health : "#334754",
        4,
      );
      rect(
        563,
        175 - j * 26,
        49,
        19,
        r.gear.includes(1) && j * 4 < 20 - r.recharge
          ? r.boost
            ? "#ff7030"
            : accent
          : "#334754",
        4,
      );
    }
    print("+", 372, 223, 49, health);
    print("⚡", 587, 220, 36, r.gear.includes(1) ? accent : "#4e6170");
    print("◖≡", 360, 31, 38, lights ? "#82ceff" : "#475968");
    print(
      brake ? "(!)" : gear === "R" ? "R" : "●",
      599,
      31,
      36,
      brake ? "#ff6151" : gear === "R" ? "white" : "#475968",
    );
    if (warning) print("❄ !", 480, 25, 41, "#ffc25e");
    else if (v === 5)
      print(
        Math.round((r.turn * 0.26 * 180) / Math.PI) + "°",
        480,
        25,
        39,
        accent,
      );
    else if (v === 2)
      for (const side of [-1, 1]) {
        for (let j = 0; j < 5; j++)
          rect(
            480 + side * (12 + j * 12),
            14,
            9,
            25,
            r.running.pair[side < 0 ? 0 : 1].tyre === 6 ? accent : "#475968",
            3,
          );
      }
    if (v === 3)
      for (let i = 0; i < 40; i++)
        rect(
          10 + i * 24,
          0,
          19,
          12,
          i * 100 < r.rpm ? (i > 31 ? "#ff444f" : accent) : "#394054",
          3,
        );
    this.texture.needsUpdate = true;
  }
}
