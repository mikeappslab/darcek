import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [before, after, output] = process.argv.slice(2);
if (!output)
  throw Error(
    "Provide baseline and updated screenshot directories and an output HTML path.",
  );
const fleet = [
  "Little Rusty",
  "Big Green",
  "Snow Beast",
  "Turbo Tractor 9000",
  "Mountain King",
  "Arctic Titan",
];
const scenes = {
  straight: "Christmas Village · straight",
  lock: "Full right lock",
  climb: "Uphill · Eagle’s Peak",
  descent: "Downhill · Eagle’s Peak",
  jump: "In the air",
  landing: "Landing",
  night: "Northern Lights · High",
  blizzard: "Blizzard Pass",
  swarm: "Snow Zombie Valley · impact",
  mobile: "Portrait · 390 × 844",
  reduced: "Reduced motion · left lock",
  guard0: "Classic wheels · chains",
  guard3: "Large ice studs · chains",
  guard5: "Dual monster wheels",
  guard6: "Tank tracks · High",
};
const frames = {};
for (const key of Object.keys(scenes))
  for (let i = 0; i < 6; i++)
    frames[key + i] = [before, after].map(
      (dir) =>
        "data:image/jpeg;base64," +
        readFileSync(join(dir, key + i + ".jpg")).toString("base64"),
    );
writeFileSync(
  output,
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jurko Saves Christmas · Tractor comparison</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 75% -30%,#234563,transparent 65%),#0a1422;color:#f5f8ff;font:15px system-ui,sans-serif;min-height:100vh}
main{width:min(96%,1520px);margin:auto;padding:28px 1.6% 40px}
header,nav,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1{font-size:clamp(23px,3vw,38px);letter-spacing:-.04em;margin:4px 0 0}
small{font-weight:750;color:#ffd27a;letter-spacing:.15em}
nav{margin:24px 0 18px;justify-content:flex-start}
select,button{appearance:auto;border:1px solid #3c526a;background:#192d44;color:white;padding:11px 16px;border-radius:12px;cursor:pointer;font:inherit;font-weight:650;min-height:44px}
button:hover,select:hover{border-color:white}button[aria-pressed=true]{background:#ffd17a;color:#142332;border-color:transparent}
select{max-width:100%}button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #ffcf77;outline-offset:3px}
#frames{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;justify-content:center}
figure{margin:0;position:relative;background:#13243a;border-radius:17px;overflow:hidden}img{width:100%;display:block}
figcaption{position:absolute;top:12px;left:12px;font-size:13px;font-weight:750;color:white;background:#091320dc;padding:7px 12px;border-radius:20px}
figure+figure figcaption{left:auto;right:12px;background:#ffe19a;color:#1b2c3c}
#frames.wipe{grid-template-columns:min(100%,1150px);gap:0}
.wipe figure{grid-area:1/1}
.wipe figure+figure{clip-path:inset(0 0 0 var(--split,50%))}
#frames.portrait{grid-template-columns:repeat(2,min(48%,350px))}
#frames.wipe.portrait{grid-template-columns:min(96%,370px)}
#slide{width:min(94%,900px);margin:18px auto 0}#slide:not([hidden]){display:flex;gap:14px}input{flex:1;accent-color:#ffd17a}
footer{color:#b9cee4;margin-top:16px;font-size:14px}#description{max-width:76ch;line-height:1.55}
@media(max-width:820px){#frames:not(.wipe,.portrait){grid-template-columns:1fr}main{padding-top:17px}nav{margin:15px 0}nav,header,.row{gap:7px}button,select{font-size:14px;padding:9px 11px}figcaption{font-size:11px;top:6px;left:6px}}
</style>
<main><header><div><small>JURKO SAVES CHRISTMAS</small><h1>From the driver’s seat</h1></div>
<div class="row"><button id="pair" aria-pressed="true">Side by side</button><button id="wipe" aria-pressed="false">Drag to compare</button></div></header>
<nav><select id="tractor" aria-label="Tractor">${fleet.map((name) => "<option>" + name + "</option>").join("")}</select>
<select id="scene" aria-label="View">${Object.entries(scenes)
    .map(([id, name]) => '<option value="' + id + '">' + name + "</option>")
    .join("")}</select>
<button id="guards">Wheel guards</button></nav>
<section id="frames"><figure><img id="old" alt="Previous"><figcaption>Before</figcaption></figure><figure><img id="now" alt="Updated"><figcaption>After</figcaption></figure></section>
<label hidden id="slide">Before<input type="range" min="0" max="100" value="50" aria-label="Comparison position">After</label>
<footer><span id="description"></span><div class="row"><button id="back" aria-label="Previous view">←</button><span id="count" aria-live="polite"></span><button id="next" aria-label="Next view">→</button></div></footer>
</main><script>
const by=id=>document.getElementById(id),grid=by("frames"),vehicle=by("tractor"),scene=by("scene"),slider=document.querySelector("input"),images=${JSON.stringify(frames)};
function update(){
 const key=scene.value,guards=key.startsWith('guard');
 const [a,b]=images[key+vehicle.selectedIndex];
 by("old").src=a;by("now").src=b;
 for(const id of ['old','now'])by(id).alt=(id==='old'?'Before':'After')+' · '+vehicle.value+' · '+scene.selectedOptions[0].text;
 grid.classList.toggle("portrait",key==="mobile");
 by("count").textContent=(scene.selectedIndex+1)+" / "+scene.length;
 by("guards").textContent=guards?"Driver’s seat":"Wheel guards";
 by("description").textContent=guards?"Full steering and maximum suspension compression with a damaged outer edge. Compare the tread with the underside of each guard.":"Matching gameplay scenes with the HUD hidden. Compare the view ahead, instrument placement and position of the exhaust.";
}
vehicle.onchange=scene.onchange=update;
by("guards").onclick=()=>{scene.value=scene.value.startsWith("guard")?"straight":"guard0";update()};
for(const id of ["pair","wipe"])by(id).onclick=()=>{grid.classList.toggle("wipe",id==="wipe");by("slide").hidden=id!=="wipe";by("pair").setAttribute("aria-pressed",id==="pair");by("wipe").setAttribute("aria-pressed",id==="wipe")};
for(const id of ["next","back"])by(id).onclick=()=>{scene.selectedIndex=(scene.selectedIndex+scene.length+(id==="next"?1:-1))%scene.length;update()};
slider.oninput=()=>grid.style.setProperty("--split",slider.value+"%");
update();
</script></html>`,
);
