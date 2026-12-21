import { readFileSync, writeFileSync } from "node:fs";
const [before, after, file] = process.argv.slice(2);
if (!file)
  throw Error("Supply the before folder, after folder and output HTML path");
const views = [
  [
    "heavy",
    "Heavy plough",
    "Christmas Village · 103 m",
    "The centre line reappears between two banks. Try the standard blade at the same spot.",
  ],
  [
    "light",
    "Standard plough",
    "Christmas Village · 103 m",
    "Little Rusty leaves a narrower lane with snow still on both shoulders.",
  ],
  [
    "untouched",
    "Tyres only",
    "Christmas Village · 103 m",
    "The wheels compress the drift into two tracks. Loose snow stays between them.",
  ],
  [
    "spray",
    "At the blade",
    "Christmas Village · 103 m",
    "Powder rolls along each wing. Larger pieces fly to either side and bounce on the ground.",
  ],
  [
    "second",
    "Second pass",
    "Christmas Village · 103 m",
    "The banks remain. Driving the same line again leaves little for the blade to throw.",
  ],
  [
    "highway",
    "Night clearing",
    "Christmas Highway · 165 m",
    "The lights pick out the road surface and the crest of the next drift.",
  ],
  [
    "forest",
    "Forest trail",
    "Whispering Forest · 91 m",
    "The plough reveals a blue layer of packed snow on an unpaved winter trail.",
  ],
  [
    "snow",
    "Front view",
    "Whispering Forest · 91 m",
    "The two sides of the blade collect snow independently as the depth changes.",
  ],
  [
    "deep",
    "Deep powder",
    "Snow Zombie Valley · 141 m",
    "A heavy blade cuts a wide channel through the deep snow.",
  ],
  [
    "mud",
    "Wet ruts",
    "Frozen Farm · 253 m",
    "Watch for damp tyre impressions, specks of soil and the reflections in puddles.",
  ],
  [
    "farm",
    "Across the farm",
    "Frozen Farm · 244 m",
    "Wet and dry patches break up the road. Frosted grass and small stones line the verge.",
  ],
  [
    "gravel",
    "Mountain gravel",
    "Eagle’s Peak · 242 m",
    "Grit and a dusting of snow catch the light beyond the bonnet.",
  ],
  [
    "storm",
    "Into the blizzard",
    "Blizzard Pass · 745 m",
    "At this instant, the fog closes in at 41 metres. The previous view reached 70 metres.",
  ],
  [
    "cab",
    "Inside the storm",
    "Blizzard Pass · 745 m",
    "Blowing snow crosses the windscreen. The next coin is still visible from the driver’s seat.",
  ],
  [
    "reduced",
    "Reduced motion",
    "Blizzard Pass · 745 m",
    "The gentler storm has fewer moving flakes and nearly 60 metres of sight distance.",
  ],
  [
    "twilight",
    "Summit winds",
    "Lost Christmas Star · 510 m",
    "Watch for windblown snow crossing the headlight beams under the aurora.",
  ],
].map(([key, title, stage, caption]) => ({
  key,
  title,
  stage,
  caption,
  images: [before, after].map(
    (dir) =>
      "data:image/jpeg;base64," +
      readFileSync(dir + "/" + key + ".jpg", "base64"),
  ),
}));
writeFileSync(
  file,
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jurko Saves Christmas • Snow and terrain</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 20% 5%,#1d3d5a,#0c1e35 60%,#071427);min-height:100vh;color:#fff;font:16px/1.45 system-ui,sans-serif}
main{width:min(97%,1140px);margin:auto;padding:2.3vh 1vw 4vh}header,section,.row,.toggle{display:flex;align-items:center;gap:12px}header,.row{justify-content:space-between}small{font-size:.77rem;letter-spacing:.15em;font-weight:800;text-transform:uppercase;color:#ffcc74}h1{font-size:clamp(23px,3vw,34px);line-height:1.1;margin:.25rem 0 1rem;letter-spacing:-.03em}section{align-items:flex-start;gap:18px}article{flex:1;min-width:0}figure{position:relative;overflow:hidden;margin:0;aspect-ratio:16/9;box-shadow:0 10px 24px #040e1c66;border-radius:16px;--part:35%;background:#102336}figure img{position:absolute;width:100%;height:100%;inset:0}#old{clip-path:inset(0 calc(100% - var(--part)) 0 0)}
input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}
figure:focus-within,button:focus-visible{outline:3px solid #ffc859;outline-offset:3px}
#seam{position:absolute;left:var(--part);height:100%;width:2px;background:#fff;box-shadow:0 0 4px #0006}#seam:before{content:'↔';position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;color:#10243e;border-radius:50%;padding:2px 8px;font-size:21px;box-shadow:0 1px 9px #1115}
b{position:absolute;top:3%;font-size:12px;letter-spacing:.04em;border-radius:7px;padding:5px 10px;background:#06182cde}#lhs{left:2%}#rhs{right:2%;color:#ffd78b}
button{color:#f3f8ff;background:#173650;font:inherit;border:1px solid #91c6ec36;border-radius:10px;padding:8px 13px;font-size:14px;cursor:pointer;font-weight:600;white-space:nowrap}button:hover{background:#275478}button[aria-pressed=true]{color:#102239;background:#ffcd74;border-color:#ffcd74}.toggle{gap:4px}nav{width:218px;display:grid;gap:5px;max-height:min(73vh,660px);overflow:auto;padding:4px;scrollbar-color:#466888 transparent}nav button{display:flex;align-items:center;gap:9px;padding:5px 8px 5px 5px;text-align:left}nav img{width:50px;aspect-ratio:16/9;object-fit:cover;border-radius:5px}.row{margin-top:15px}.row button{font-size:18px;padding:6px 15px}p{color:#c8dced;margin:.35rem 0;max-width:70ch}h2{font-size:22px;margin:0}.meta{font-size:13px;color:#99b9d1}footer{margin-top:18px;border-top:1px solid #cfecff24;padding-top:12px;font-size:13px;color:#9ebbd6}
@media(max-width:780px){section,header{display:block}nav{width:100%;display:flex;margin-top:12px}nav button{flex-direction:column;gap:4px;padding:6px;font-size:12px}nav img{width:101px}.toggle{margin-bottom:10px}h2{font-size:19px}p{font-size:14px}small{font-size:11px}b{font-size:10px;padding:3px 6px}}
</style>
<main><header><div><small>Jurko Saves Christmas</small><h1>Snow, mud and mountain roads</h1></div>
<div class="toggle"><button data-split="100">Before</button><button data-split="35">Split view</button><button data-split="0">After</button></div></header>
<section><article>
<figure><img id="fresh" alt=""><img id="old" alt=""><b id="lhs">Before</b><b id="rhs">After</b><div id="seam"></div><input type="range" min="0" max="100" value="35" aria-label="Percentage of previous view"></figure>
<div class="row"><div aria-live="polite"><div class="meta"></div><h2></h2></div><div class="toggle"><button id="prev" aria-label="Previous view">←</button><button id="next" aria-label="Next view">→</button></div></div><p></p></article>
<nav aria-label="Scenes"></nav></section>
<footer>Drag the divider or use the arrow keys on the slider. Each pair uses the same camera and a scripted drive at the same point on the route. These are game captures from Chromium.</footer></main>
<script>
const frames=${JSON.stringify(views)},el=q=>document.querySelector(q),range=el('input'),nav=el('nav');
let index=0;
function split(n){
 range.value=n;el('figure').style.setProperty('--part',n+'%');
 el('#seam').hidden=n===0||n===100;el('#lhs').hidden=n<16;el('#rhs').hidden=n>84;
 for(const b of document.querySelectorAll('[data-split]'))b.setAttribute('aria-pressed',+b.dataset.split===(n===0||n===100?n:35));
}
for(const b of document.querySelectorAll('[data-split]'))b.onclick=()=>split(+b.dataset.split);
range.oninput=()=>split(+range.value);
function show(n){
 index=(n+frames.length)%frames.length;const f=frames[index];
 el('#old').src=f.images[0];el('#fresh').src=f.images[1];el('#old').alt=f.title+' before';el('#fresh').alt=f.title+' after';
 el('h2').textContent=f.title;el('.meta').textContent=(index+1)+' / '+frames.length+'   ·   '+f.stage;el('p').textContent=f.caption;
 [...nav.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
 const active=nav.children[index];
 if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft=active.offsetLeft-nav.offsetLeft-9;
 else if(active.offsetTop-nav.offsetTop-nav.scrollTop+active.offsetHeight>nav.clientHeight||active.offsetTop-nav.offsetTop<nav.scrollTop)nav.scrollTop=active.offsetTop-nav.offsetTop;
}
frames.forEach((f,i)=>{const b=document.createElement('button'),img=new Image();img.src=f.images[1];img.alt='';b.append(img,f.title);b.onclick=()=>show(i);nav.append(b)});
el('#prev').onclick=()=>show(index-1);el('#next').onclick=()=>show(index+1);
show(0);split(35);
</script></html>`,
);
