import { ranges } from "./ranges";
import {
  roads,
  stops,
  lake,
  type Ride,
  type Point,
  destination,
} from "./trails";
export function drawMap(
  canvas: HTMLCanvasElement,
  r: Ride,
  path: Point[],
  t: (s: string) => string,
  large = false,
) {
  const c = canvas.getContext("2d")!,
    w = canvas.width,
    scale = w / (large ? 1050 : 266);
  c.save();
  c.fillStyle = "#15394b";
  c.fillRect(0, 0, w, w);
  c.translate(w / 2, w / 2);
  c.scale(scale, scale);
  if (!large) c.translate(-r.x, -r.z);
  function circle(p: Point, radius: number, color: string) {
    c.beginPath();
    c.arc(p.x, p.z, radius, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  circle(lake, 115, "#387ea3");
  c.lineCap = c.lineJoin = "round";
  function line(points: Point[], color: string, width: number) {
    c.beginPath();
    points.forEach((p) => c.lineTo(p.x, p.z));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  for (const edge of roads) {
    if (edge.secret && !r.found.includes(edge.secret)) continue;
    if (edge.secret) c.setLineDash([6, 8]);
    line(edge.points, edge.secret ? "#73ddb4" : "#9db9ca", large ? 5 : 6);
    c.setLineDash([]);
  }
  if (path.length) line([r, ...path], "#ffcf4c", large ? 9 : 5);
  stops.forEach((p, i) => {
    if (p.secret && !r.found.includes(p.secret)) return;
    const active = i === destination(r);
    circle(
      p,
      large ? 12 : 5,
      active ? "#ffcd49" : p.secret ? "#6ef5ba" : "#f8fafc",
    );
    if (large || active || i === 0) {
      c.font = "900 " + (large ? 24 : 11) + "px Nunito";
      c.textAlign = p.x > 310 ? "right" : p.x < -300 ? "left" : "center";
      c.lineWidth = large ? 8 : 3;
      c.strokeStyle = "#15394b";
      c.fillStyle = active ? "#ffdf69" : "white";
      const y = p.z + (large ? (i === 0 ? 37 : -19) : -10);
      c.strokeText(t(p.name), p.x, y);
      c.fillText(t(p.name), p.x, y);
    }
  });
  for (const site of ranges) {
    for (const [i, color] of [
      "#152f42",
      "#ff473c",
      "white",
      "#e42835",
    ].entries())
      circle(site, (large ? 16 : 7) * [1, 0.88, 0.61, 0.32][i], color);
    if (large) {
      c.textAlign = "left";
      c.font = "900 19px Nunito";
      c.strokeStyle = "#15394b";
      c.lineWidth = 6;
      c.strokeText(t(site.name), site.x + 21, site.z + 6);
      c.fillStyle = "#ffdf69";
      c.fillText(t(site.name), site.x + 21, site.z + 6);
    }
  }
  c.translate(r.x, r.z);
  c.rotate(r.yaw);
  const size = large ? 22 : 10;
  c.scale(size, size);
  c.beginPath();
  c.moveTo(0, -1.25);
  c.lineTo(0.84, 0.9);
  c.lineTo(0, 0.52);
  c.lineTo(-0.84, 0.9);
  c.closePath();
  c.fillStyle = "#ff544d";
  c.strokeStyle = "#fff";
  c.lineWidth = 0.21;
  c.fill();
  c.stroke();
  c.restore();
}
