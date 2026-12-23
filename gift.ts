import lid from "./assets/gift/lid.svg?url";
import ribbon from "./assets/gift/ribbon.svg?url";
import bow from "./assets/gift/bow.webp?url";
import tag from "./assets/gift/tag.svg?url";

const key = "jurko.gift.v1";

export function showGift(menu: HTMLElement, reduced: boolean) {
  try {
    if (localStorage.getItem(key) === "1") return;
    // A saved game is evidence that the player has already visited the menu.
    if (localStorage.getItem("jurko-rally") || localStorage.getItem("jurko1"))
      return;
  } catch {}

  const host = document.createElement("div");
  host.id = "gift-intro";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
 :host{position:fixed;inset:0;z-index:9999;overflow:hidden;background:#04163685;backdrop-filter:blur(12px);display:grid;place-items:center;perspective:1200px}
 button{position:relative;width:min(86vw,88dvh,780px);aspect-ratio:100/76;border:none;border-radius:2.6% / 3.42%;padding:0;cursor:pointer;background:none;touch-action:manipulation;outline-offset:12px;-webkit-tap-highlight-color:transparent;transform:translateY(-8%)}
 div,img,svg,i,span{position:absolute;pointer-events:none;user-select:none}
 .base,.lid,.light{inset:0;border-radius:2.6% / 3.42%}
 .base{background:radial-gradient(#fff,#fff9bd 60%,#ffb326);box-shadow:0 6px 0 #c69863,0 12px 0 #ecddcd,0 26px 36px #00132f99,0 0 42px #ffbd5238}
 .lid{background:url("${lid}") center/100% 100%;box-shadow:0 5px 0 #dbbd98,0 9px 10px #51251055;transform-origin:50% 0}
 img{filter:drop-shadow(0 4px 3px #52040954)}
 .h{left:0;top:28%;width:100%}.v{width:76%;left:-9%;top:45%;transform:rotate(90deg)}
 .bow{width:48%;left:5%;top:9%;filter:drop-shadow(0 9px 6px #48051466)}
 button:focus-visible{outline:3px solid #ffdf78}
 button[aria-disabled="true"]{cursor:default;outline:none}
 .tag{width:55%;left:40%;top:50%;transform-origin:13% 50%;transform:rotate(9deg);animation:swing 3.4s ease-in-out 2}
 svg{inset:0;width:100%}
 span{top:calc(100% + clamp(24px,5dvh,54px));left:0;width:100%;font:700 clamp(16px,3.8vmin,25px) system-ui;color:#fff4d5;text-shadow:0 2px 6px #00153a;animation:pulse 2s 3}
 .light{background:radial-gradient(ellipse,#fff 8%,#ffdf78aa 35%,transparent 72%);opacity:0;transform:scale(2)}
 i{background:white;border-radius:50%;box-shadow:0 0 8px white}
 .star{background:#ffdf72;clip-path:polygon(50% 0,61% 38%,100% 50%,61% 62%,50% 100%,39% 62%,0 50%,39% 38%);border-radius:0}
 @keyframes swing{0%,100%{transform:rotate(9deg)}50%{transform:rotate(5deg)}}
 @keyframes pulse{50%{opacity:.74;transform:translateY(3px)}}
 @media(prefers-reduced-motion:reduce){*{animation:none!important}}
 </style><button aria-disabled="true" aria-label="Pre Jurka – Otvor darček"><div class="base"></div><div class="lid">
 <img class="v" src="${ribbon}" alt=""><img class="h" src="${ribbon}" alt="">
 <img class="tag" src="${tag}" alt="Pre Jurka">
 <svg viewBox="0 0 1000 760"><path d="M296 258Q519 287 471 489Q322 446 296 258" fill="none" stroke="#985420" stroke-width="9"/><path d="M296 258Q519 287 471 489Q322 446 296 258" fill="none" stroke="#ffcf60" stroke-width="5"/></svg>
 <img class="bow" src="${bow}" alt=""></div><div class="light"></div><span>Otvor darček</span></button>`;

  const button = root.querySelector("button")!;
  const layer = (selector: string) =>
    root.querySelector<HTMLElement>(selector)!;
  const wasInert = menu.inert;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const snow: Animation[] = [];
  let opening = false;
  let ready = false;
  if (reduced) {
    layer(".tag").style.animation = "none";
    layer("span").style.animation = "none";
  }

  menu.inert = true;
  document.body.append(host);

  // Decode the lid and the visible image layers before enabling activation.
  // Keep the live menu mounted; its own artwork loads concurrently.
  const lidImage = new Image();
  lidImage.src = lid;
  const images = [lidImage, ...root.querySelectorAll("img")];
  const enable = () => {
    if (ready || !host.isConnected) return;
    ready = true;
    button.removeAttribute("aria-disabled");
    button.focus({ preventScroll: true });
  };
  void Promise.allSettled(images.map((image) => image.decode())).then(enable);
  // A slow or failed image should never lock a player out of the game.
  window.setTimeout(enable, 2000);

  function particle(burst: boolean) {
    const node = document.createElement("i");
    const size = burst ? 8 + Math.random() * 22 : 2 + Math.random() * 4;
    const angle = Math.random() * Math.PI * 2;
    node.style.cssText = `width:${size}px;height:${size}px;left:${burst ? 50 : Math.random() * 100}%;top:${burst ? 50 : Math.random() * 100}%`;
    if (burst) node.className = "star";
    root.append(node);
    const animation = node.animate(
      burst
        ? [
            { transform: "scale(0)", opacity: 0 },
            { opacity: 1, offset: 0.3 },
            {
              transform: `translate(${Math.cos(angle) * 55}vmax,${Math.sin(angle) * 55}vmax) rotate(130deg)`,
              opacity: 0,
            },
          ]
        : [
            { transform: "translateY(-110vh)", opacity: 0 },
            { opacity: 0.8, offset: 0.3 },
            { transform: "translate(40px,110vh)", opacity: 0 },
          ],
      burst
        ? {
            duration: 900 + Math.random() * 400,
            delay: 480,
            fill: "both",
            easing: "ease-out",
          }
        : {
            duration: 9000 + Math.random() * 6000,
            iterations: Infinity,
            delay: -Math.random() * 15000,
          },
    );
    if (!burst) snow.push(animation);
  }

  if (!reduced && !motion.matches) {
    for (let k = 0; k < 48; k++) particle(false);
  }

  const stopSnow = () => {
    if (motion.matches) for (const animation of snow) animation.cancel();
  };
  motion.addEventListener("change", stopSnow);

  button.onclick = () => {
    if (!ready || opening) return;
    opening = true;
    button.setAttribute("aria-disabled", "true");
    const calm = reduced || motion.matches;
    const play = (
      element: HTMLElement,
      frames: Keyframe[],
      duration: number,
      delay = 0,
    ) =>
      element.animate(frames, {
        duration,
        delay,
        fill: "forwards",
        easing: "cubic-bezier(.45,0,.2,1)",
      });

    if (!calm) {
      play(layer("span"), [{ opacity: 1 }, { opacity: 0 }], 160);
      play(
        button,
        [
          { transform: "translateY(-8%)" },
          { transform: "translateY(-7%) scale(.94) rotate(-2deg)" },
          { transform: "translateY(-8%) scale(1.035)" },
          { transform: "translateY(-8%)" },
        ],
        540,
      );
      play(
        layer(".bow"),
        [
          { transform: "scale(1)" },
          { transform: "scale(1.16) rotate(-6deg)" },
          { transform: "scale(1)" },
        ],
        460,
      );
      play(
        layer(".lid"),
        [
          { transform: "perspective(950px) rotateX(0)" },
          {
            transform:
              "perspective(950px) translateY(-10%) rotateX(66deg) rotateZ(-5deg)",
            offset: 0.64,
          },
          {
            transform:
              "perspective(950px) translateY(-95%) rotateX(92deg) rotateZ(-10deg)",
            opacity: 0,
          },
        ],
        800,
        260,
      );
      play(
        layer(".base"),
        [
          { transform: "scale(1)" },
          { transform: "scale(1.1)", opacity: 1, offset: 0.35 },
          { transform: "scale(2)", opacity: 0 },
        ],
        680,
        440,
      );
      play(
        layer(".light"),
        [{ opacity: 0 }, { opacity: 0.95 }, { opacity: 0 }],
        1000,
        390,
      );
      for (let k = 0; k < 48; k++) particle(true);
    }

    const done = () => {
      if (!host.isConnected) return;
      motion.removeEventListener("change", stopSnow);
      for (const animation of snow) animation.cancel();
      host.remove();
      menu.inert = wasInert;
      try {
        localStorage.setItem(key, "1");
      } catch {}
      menu.focus({ preventScroll: true });
    };
    const fade = play(
      host,
      [{ opacity: 1 }, { opacity: 0 }],
      calm ? 180 : 700,
      calm ? 0 : 1000,
    );
    window.setTimeout(done, calm ? 250 : 1800);
    void fade.finished.then(done, done);
  };
}
