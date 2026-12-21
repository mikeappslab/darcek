import { readFileSync, writeFileSync } from "node:fs";
const [before, after, shots, file] = process.argv.slice(2);
if (!file)
  throw Error(
    "Supply baseline, updated, trailer captures and HTML destination",
  );
const img = (folder, key) =>
  "data:image/jpeg;base64," +
  readFileSync(folder + "/" + key + ".jpg").toString("base64");
const gallery = [];
function compare(key, title, detail) {
  gallery.push({
    title,
    detail,
    group: "Winter roads",
    images: [img(before, key), img(after, key)],
  });
}
function still(key, title, detail, group = "Delivery day") {
  gallery.push({ title, detail, group, images: [img(shots, key)] });
}
function clip(key, n, title, detail, time) {
  gallery.push({
    title,
    detail,
    group: "Motion",
    images: Array.from({ length: n }, (_, i) => img(shots, key + "-" + i)),
    time,
  });
}
still(
  "load0",
  "The Christmas market",
  "Three presents, a borrowed trailer and an elf to help. The warm work lamp lights just the loading bay.",
);
clip(
  "lift",
  11,
  "Lowering the plough",
  "The driver can raise or lower the blade with P. Play the cockpit sequence in slow motion or scrub through it.",
  120,
);
compare(
  "gap",
  "Lifting mid-pass",
  "The same drive through Christmas Village. In the new run the blade lifts before the end of the drift. Look between the tyre marks.",
);
compare(
  "refill",
  "Fresh snow in the pass",
  "The heavy blade cleared this road 90 seconds ago. Compare the surface after waiting in a snowstorm.",
);
compare(
  "forest",
  "Whispering Forest",
  "Compare the pine branches at middle distance and snow along the road.",
);
compare(
  "quarry",
  "Abandoned Quarry",
  "The distant mountain profile from the chase camera.",
);
compare(
  "quarryCab",
  "In the cab",
  "Check the sightline to the bend from Little Rusty.",
);
compare(
  "storm",
  "Blizzard Pass",
  "Approaching the storm front at the same time and position.",
);
compare(
  "cab",
  "Storm from the seat",
  "Look beyond the dashboard at the road and shoulders.",
);
compare(
  "villageCab",
  "Christmas Village",
  "The village road in the headlights, seen from the driver's seat.",
);
clip(
  "tip",
  17,
  "Tipping the grit",
  "The hydraulic ram lifts the bed, the gate opens and grit pours onto the road for the crew.",
  216,
);
for (const [i, name] of [
  "Gift trailer",
  "Hay flatbed",
  "Forestry trailer",
  "Grit tipper",
].entries()) {
  still(
    "garage" + i,
    name,
    [
      "A hinged tailgate, painted slats and a festive garland.",
      "The cradles and straps hold two bales.",
      "Paired uprights keep the logs together.",
      "A hydraulic tipping bed for the village road crew.",
    ][i],
    "Workshop",
  );
}
still(
  "route",
  "Find a delivery",
  "Choose the green job button below Start on stages 1, 2, 6 or 14.",
);
still(
  "dispatch",
  "A free loan",
  "Each card shows the route, load and first completion reward.",
);
still(
  "load",
  "Stop at the arrow",
  "Press E or use the gold button to load. Press again to skip the scene.",
);
still(
  "tow0",
  "Presents for the workshop",
  "Three gifts ready for the trip through the village.",
);
still(
  "load1",
  "Feeding the reindeer",
  "A farm loader brings the hay onto the flatbed.",
);
still(
  "load2",
  "At the timber yard",
  "The crane lowers the logs into the forestry trailer.",
);
still(
  "practice",
  "Test drive",
  "Try a loaded trailer in the yard before buying it.",
  "Workshop",
);
still(
  "skGarage",
  "Slovak workshop",
  "A purchased gift trailer with white paint and a loaded bed. Captured offline at 844 × 390.",
  "Touch",
);
still(
  "skCab",
  "Landscape cockpit",
  "The raised plough and touch controls in reduced motion. The speedometer stays clear.",
  "Touch",
);
still(
  "skStop",
  "Portrait parking",
  "The load button appears once the tractor and trailer stop inside the marked bay.",
  "Touch",
);
const page =
  String.raw`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Jurko • Winter deliveries</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 30% 0,#21465e,#0b2132 65%);color:#eaf8ff;font:16px/1.5 system-ui;min-height:100vh}main{max-width:1240px;padding:3vh 3vw;margin:auto}header,.bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
h1,h2,p{margin:0}h1{font-size:clamp(23px,3vw,38px);letter-spacing:-.04em}h2{font-size:22px}small{color:#ffdc8c;font-weight:700;letter-spacing:.13em;text-transform:uppercase}p{color:#cae2ee;font-size:15px}select,button{background:#17384b;color:inherit;font:inherit;border:1px solid #698998;border-radius:12px;padding:9px 13px;cursor:pointer;max-width:100%}button:hover,button[aria-pressed=true]{color:#102d3e;background:#ffcd66}figure{position:relative;margin:18px 0 12px;border-radius:18px;overflow:hidden;background:#0b1c29;aspect-ratio:16/9;box-shadow:0 12px 30px #040e1840}img{position:absolute;width:100%;height:100%;inset:0;object-fit:contain}#edge{position:absolute;top:0;bottom:0;left:45%;background:white;width:2px;box-shadow:0 0 3px #162334}figcaption{position:absolute;top:12px;left:14px;right:14px;display:flex;justify-content:space-between;pointer-events:none}b{background:#091a2eda;border-radius:7px;padding:4px 11px;font-size:13px}input{flex:1;accent-color:#ffc256;min-width:50px;cursor:ew-resize}#controls{margin-bottom:13px}#controls[hidden],[hidden]{display:none!important}nav{display:flex;gap:8px;overflow:auto;padding:14px 0}nav button{font-size:13px;white-space:nowrap}button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #fff}
@media(min-width:950px){figure{max-width:calc((100vh - 289px)*1.78);min-width:670px;margin-inline:auto}main{max-width:clamp(740px,calc((100vh - 289px)*1.78 + 6vw),1240px)}}
</style><main><header><div><small>Jurko saves Christmas</small><h1>Winter deliveries</h1></div><select id="jump" aria-label="Select scene"></select></header>
<figure><img id="base" alt=""><img id="front" alt=""><div id="edge"></div><figcaption><b>Before</b><b>After</b></figcaption></figure>
<div id="controls" class="bar"><button id="run">▶ Play</button><input id="seek" type="range" min="0" max="100" aria-label="Compare or scrub"><span id="label"></span></div>
<div class="bar"><h2 id="title"></h2><div><button id="prev" aria-label="Previous">←</button> <span id="count"></span> <button id="next" aria-label="Next">→</button></div></div><p id="detail"></p><nav aria-label="Scenes"></nav></main>
<script>const items=` +
  JSON.stringify(gallery) +
  String.raw`;
const $=q=>document.querySelector(q),seek=$('#seek'),front=$('#front'),jump=$('#jump'),run=$('#run');let i=0,timer;
function stop(){clearInterval(timer);timer=null;run.textContent='▶ Play'}
function update(){const g=items[i],n=Number(seek.value);
 if(g.time){front.src=g.images[n];$('#label').textContent=(n+1)+' / '+g.images.length}
 else{front.style.clipPath='inset(0 0 0 '+n+'%)';$('#edge').style.left=n+'%';$('#label').textContent='Compare'}}
function show(k){stop();i=(k+items.length)%items.length;const g=items[i],split=g.images.length===2;
 $('#count').textContent=(i+1)+' / '+items.length;$('#title').textContent=front.alt=g.title;$('#detail').textContent=g.detail;
 $('#controls').hidden=g.images.length===1;run.hidden=!g.time;
 for(const q of ['#base','#edge','figcaption'])$(q).hidden=!split;
 front.style.clipPath='none';front.src=g.images[g.images.length-1];jump.value=i;
 if(split)$('#base').src=g.images[0];seek.max=g.time?g.images.length-1:100;seek.value=split?45:0;
 if(split||g.time)update();
 document.querySelectorAll('nav button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));$('nav button[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})}
items.forEach((g,k)=>{jump.add(new Option(g.group+' · '+g.title,k));const b=document.createElement('button');b.textContent=g.title;b.onclick=()=>show(k);$('nav').append(b)});
jump.onchange=()=>show(+jump.value);$('#prev').onclick=()=>show(i-1);$('#next').onclick=()=>show(i+1);seek.oninput=()=>{stop();update()};
run.onclick=()=>{if(timer)return stop();if(seek.value===seek.max)seek.value=0;update();run.textContent='Ⅱ Pause';timer=setInterval(()=>{seek.stepUp();update();if(seek.value===seek.max)stop()},items[i].time)};
show(0)</script></html>`;
writeFileSync(file, page);
console.log(gallery.length, "scenes", Buffer.byteLength(page), "bytes");
