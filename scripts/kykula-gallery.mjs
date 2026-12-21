import { readFileSync, writeFileSync } from "node:fs";
import { line } from "../kykulaData.ts";
const folder = process.env.SHOTS || "/tmp/kyviews";
const jpg = (f) =>
  "data:image/jpeg;base64," + readFileSync(f).toString("base64");
const sections = [
  [0, "Chocholná"],
  [1500, "Village edge"],
  [3370, "Forest entrance"],
  [8830, "Upper valley"],
  [10644, "Stará škola"],
  [10750, "Trailhead"],
  [10768, "Kykula"],
];
const graph = (map) =>
  line
    .filter((_, i) => !(i % 3))
    .map(([d, x, z, h]) =>
      map
        ? [288 + x * 0.047, 277 + z * 0.047]
        : [8 + d * 0.026, 276 - (h - 210) * 0.52],
    )
    .map((p) => p.map(Math.round).join(","))
    .join(" ");
const views = sections.map(([d, title]) => [
  title,
  ...["full", "short"].flatMap((len) =>
    ["chase", "cab"].map((cam) =>
      jpg(folder + "/2-" + len + "-" + d + "-" + cam + ".jpg"),
    ),
  ),
]);
const previous = ["village", "farm"].map((name) =>
  jpg("scripts/kykula-reference/" + name + ".jpg"),
);
const current = ["0-short-102-cab", "1-short-260-chase", "0-short-23-cab"].map(
  (name) => jpg(folder + "/" + name + ".jpg"),
);
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Jurko · Chocholná to Kykula</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:3vw;color:#f1f6ff;background:#0d2033;font:16px/1.55 system-ui;max-width:1390px}
header{color:#ffcd75;font-weight:bold;letter-spacing:.13em;font-size:13px}h1{font-size:clamp(28px,5vw,62px);line-height:1.04;margin:16px 0}
p,small,figcaption{color:#bfd2e3}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,405px),1fr));gap:18px}
figure{margin:0}img{width:100%;border-radius:14px;display:block;margin:10px 0}
button{color:white;background:#203d56;border:none;border-radius:20px;padding:10px 16px;margin:3px;cursor:pointer;font:inherit}
button[aria-pressed=true]{color:#1e2834;background:#ffca6c}h2{margin-top:42px}
svg{width:100%;height:220px;background:#152f46;border-radius:12px}
a{color:#ffcf77}
</style>
<header>JURKO SAVES CHRISTMAS　/　17</header><h1>Chocholná → Kykula</h1>
<p>Choose a landmark and camera to compare the historical full-length reference with the story finale.</p>
<nav>${sections.map(([, title], i) => '<button onclick="show(' + i + ',camera)">' + title + "</button>").join("")}</nav>
<div><button onclick="show(index,0)">Chase</button><button onclick="show(index,1)">Cockpit</button></div>
<section><figure><img id="garage"><figcaption>Reference · 10.79 km</figcaption></figure><figure><img id="story"><figcaption>Story · 3.11 km</figcaption></figure></section>
<h2>Road objects</h2><p>Earlier review frames and refreshed gameplay views. Camera distances and timing vary slightly.</p>
${previous.map((src, i) => '<section><figure><img alt="Earlier game" src="' + src + '"><figcaption>Before</figcaption></figure><figure><img alt="Updated game" src="' + current[i] + '"><figcaption>' + (i ? "One fragment with a trail of sparks" : "Plank crate and reflected light") + "</figcaption></figure></section>").join("")}
<figure style="max-width:640px"><img alt="New pickup" src="${current[2]}"><figcaption>Stamped coins stay visible through rotation.</figcaption></figure>
<h2>Mapped climb</h2><section>${[true, false].map((map) => '<figure><svg viewBox="0 0 300 290"><polyline points="' + graph(map) + '" fill="none" stroke="#ffcb70" stroke-width="3" stroke-linejoin="round"/></svg><figcaption>' + (map ? "Road centreline · north up · start at lower right" : "Elevation samples · 220 to 678 m · before slope smoothing") + "</figcaption></figure>").join("")}</section>
<p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ODbL · AWS Terrain Tiles. Original stylized scenery. The route follows an open routing estimate between the supplied pins.</p>
<script>const views=${JSON.stringify(views)};let index=0,camera=0;
function show(i,c){index=i;camera=c;document.querySelectorAll("button").forEach((b,j)=>b.setAttribute("aria-pressed",j===i||j===views.length+c));for(const [k,id]of ["garage","story"].entries()){const img=document.getElementById(id);img.src=views[i][1+c+k*2];img.alt=views[i][0]+" "+id}}
show(0,0)</script>`;
writeFileSync("Kykula-gallery.html", html);
