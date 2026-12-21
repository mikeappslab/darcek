import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [before, after, output] = process.argv.slice(2);
if (!output)
  throw Error(
    "Supply baseline and current capture directories and a destination HTML file",
  );
const fleet = [
  "Little Rusty",
  "Big Green",
  "Snow Beast",
  "Turbo Tractor 9000",
  "Mountain King",
  "Arctic Titan",
];
const rows = [];
const add = (group, key, title) =>
  rows.push({
    group,
    key,
    title,
    src: [before, after].map(
      (dir) =>
        "data:image/jpeg;base64," +
        readFileSync(join(dir, key + ".jpg"), "base64"),
    ),
  });
for (const [id, title] of [
  [0, "Christmas Village"],
  [7, "Christmas Highway"],
  [10, "Sleeping Toy Factory"],
  [14, "Northern Lights"],
  [15, "Lost Christmas Star"],
]) {
  for (const cam of ["cab", "road"])
    for (const lamp of ["On", "Off"])
      add(
        "Night driving",
        cam + lamp + id + 0,
        title +
          " · " +
          (cam === "cab" ? "Cockpit" : "Chase") +
          " · Lights " +
          lamp.toLowerCase(),
      );
}
fleet.forEach((v, i) => {
  for (const [k, name] of [
    ["side", "Side"],
    ["rear", "Rear with rockets"],
    ["turn", "Full steering lock"],
  ])
    add("Tractors", k + i, v + " · " + name);
});
[
  "Coin",
  "Gift",
  "Star",
  "Bell on the shortcut",
  "Repair",
  "Rocket fuel",
  "Star fragment",
].forEach((v, i) => add("Pickups", "pickup" + i + 0, v));
for (const [n, title] of [
  [60, "First warning"],
  [106, "Emerging from cover"],
  [136, "Road entry"],
])
  add("Whispering Forest", "woods" + n + 0, title);
const music = [before, after].map(
  (dir) =>
    "data:audio/wav;base64," + readFileSync(join(dir, "drive.wav"), "base64"),
);
writeFileSync(
  output,
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jurko Saves Christmas · Winter driving</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 18% 0%,#1b3853,transparent 58%),#081321;color:#f6fbff;font:16px/1.5 system-ui,sans-serif}
main{width:min(95%,1410px);margin:auto;padding:32px 1.6% 40px}
nav,header,.tools,footer,.mix{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,.tools,footer{justify-content:space-between}
h1{font-size:clamp(23px,3vw,38px);letter-spacing:-.043em;margin:4px 0 0}
small{font-size:12px;font-weight:790;color:#ffd27a;letter-spacing:.14em}
nav{margin:22px 0 15px}
select,button{border:1px solid #416079;background:#162c41;color:white;padding:10px 15px;border-radius:12px;cursor:pointer;font:inherit;font-weight:650;font-size:14px;max-width:100%}
button:hover,select:hover{border-color:white}button[aria-pressed=true]{background:#ffd17a;color:#142332;border-color:transparent}
:focus-visible{outline:3px solid #ffcf77;outline-offset:3px}
#frames{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:17px 0}
figure{margin:0;position:relative;background:#13243a;border-radius:16px;overflow:hidden}img{width:100%;display:block}
figcaption{position:absolute;top:12px;left:12px;font-size:13px;font-weight:bold;background:#0a1a2ed9;border:1px solid #ffffff52;padding:6px 12px;border-radius:12px}
#frames.wipe{display:block;position:relative;max-width:1024px;margin:18px auto 0}#frames.wipe figure:first-child{position:absolute;inset:0;z-index:1;clip-path:inset(0 calc(100% - var(--cut,50%)) 0 0)}
.wipe figure+figure figcaption{left:auto;right:12px}.wipe:after{content:"";position:absolute;inset:0 auto 0 var(--cut,50%);width:2px;background:#ffe5a7;z-index:2}
input{display:block;accent-color:#ffcf77;width:min(100%,1024px);margin:10px auto 22px}
[hidden]{display:none!important}
#note,p,footer{font-size:14px;color:#c5d5e4}
section{margin:24px 0 20px;border-radius:18px;background:#152a40;padding:20px}
h2{font-size:19px;margin:0}p{margin:4px 0 16px}.mix{gap:20px}.mix label{flex:1;min-width:240px;font-size:14px;font-weight:bold}audio{display:block;width:100%;height:38px;margin-top:8px}footer{border-top:1px solid #34516a;padding-top:14px}
@media(max-width:720px){#frames{grid-template-columns:1fr}nav{gap:6px}button{padding:9px 10px}select{width:100%}main{padding-top:18px}}
</style>
<main><header><div><small>JURKO SAVES CHRISTMAS</small><h1>Winter driving comparison</h1></div><button id="mode" aria-pressed="false">Compare with slider</button></header>
<nav aria-label="Scenes"></nav><div class="tools"><select id="scene" aria-label="View"></select><div><button id="prev" aria-label="Previous view">←</button> <button id="next" aria-label="Next view">→</button> <button id="toggle">Toggle lights</button></div></div>
<div id="frames"><figure><img id="old" width="1024" style="height:auto" alt=""><figcaption>Before</figcaption></figure><figure><img id="updated" width="1024" style="height:auto" alt=""><figcaption>After</figcaption></figure></div>
<input id="slide" aria-label="Comparison split" type="range" min="0" max="100" value="50" hidden>
<div id="note" aria-live="polite"></div>
<section><h2>Listen to Little Rusty</h2><p>The same 12-second drive through both mixes, with music off. Listen for the starter, climb, gear change, three pickups, a crate, a barrel and a swarm.</p>
<div class="mix"><label>Before<audio preload="metadata" controls></audio></label><label>After<audio preload="metadata" controls></audio></label></div></section>
<footer><span>48 matched views · 1024 × 576 · Fixed simulation samples</span><span>All pictures and sound included offline</span></footer></main>
<script>
const rows=${JSON.stringify(rows)}, clips=${JSON.stringify(music)};
const $=s=>document.querySelector(s),sel=$('#scene'),stage=$('#frames');
const notes={
'Night driving':'Use Toggle lights to compare the same bend with and without the standard headlights. The upper image on phones is the earlier build.',
'Tractors':'The side view shows factory wheels. The rear and turning views include the rocket kit. Full lock also shows maximum compression and collision damage.',
'Pickups':'The item is 2.65 route metres ahead. Watch the front of the bonnet. The visual transition leaves the collection distance and reward unchanged.',
'Whispering Forest':'Five snow zombies step out from the left tree line. Move through the three frames to follow the same approach.'
};
function draw(){
 const row=rows[sel.value]; $('#old').src=row.src[0];$('#updated').src=row.src[1];
 $('#old').alt='Before · '+row.title;$('#updated').alt='After · '+row.title;
 $('#toggle').hidden=row.group!=='Night driving';
 $('#note').textContent=notes[row.group];
}
function choose(group){
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.textContent===group));
 sel.replaceChildren();rows.forEach((row,i)=>{if(row.group===group)sel.add(new Option(row.title,i))});draw();
}
for(const g of new Set(rows.map(r=>r.group))){const b=document.createElement('button');b.textContent=g;b.onclick=()=>choose(g);$('nav').append(b)}
sel.onchange=draw;choose(rows[0].group);
function shift(delta){sel.selectedIndex=(sel.selectedIndex+delta+sel.length)%sel.length;draw()}
$('#prev').onclick=()=>shift(-1);$('#next').onclick=()=>shift(1);$('#toggle').onclick=()=>shift(sel.selectedIndex%2?-1:1);
$('#mode').onclick=e=>{const wipe=stage.classList.toggle('wipe');e.target.setAttribute('aria-pressed',wipe);e.target.textContent=wipe?'Show side by side':'Compare with slider';$('#slide').hidden=!wipe};
$('#slide').oninput=e=>stage.style.setProperty('--cut',e.target.value+'%');
const pair=[...document.querySelectorAll('audio')];pair.forEach((a,i)=>{a.src=clips[i];a.onplay=()=>{const other=pair[1-i];if(!other.paused){a.currentTime=other.currentTime;other.pause()}}});
</script></html>`,
);
