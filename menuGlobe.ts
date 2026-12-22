// The glass and scenery share a coordinate system so the miniature scales as a unit.
const repeat = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join("");

function wheel(x: number, y: number, radius: number) {
  return `<g transform="translate(${x} ${y}) scale(${radius / 75})">
    <circle r="71" fill="#121e38"/>
    ${repeat(18, (i) => `<rect transform="rotate(${i * 20})" x="-10" y="-75" width="21" height="15" rx="4" fill="#243455"/>`)}
    <circle r="60" fill="#344264" stroke="#111a33" stroke-width="5"/>
    <circle r="47" fill="#9caed4" stroke="#192846" stroke-width="7"/>
    <circle r="41" fill="#ffe5ab"/>
    <circle r="31" fill="#c47b40"/>
    <circle r="25" fill="#ffb331"/>
    ${repeat(6, (i) => `<circle transform="rotate(${60 * i})" cy="-19" r="3.5" fill="#81472e"/>`)}
    <circle r="12" fill="#fff2b7"/>
  </g>`;
}

export const menuGlobe = `<svg viewBox="0 0 640 660" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<defs>
  <clipPath id="glass"><circle cx="320" cy="301" r="277"/></clipPath>
  <linearGradient id="twilight" x2="0" y2="1">
    <stop stop-color="#122763"/><stop offset=".37" stop-color="#3064ad"/><stop offset=".57" stop-color="#ffb89f"/><stop offset=".75" stop-color="#fde7bf"/>
  </linearGradient>
  <radialGradient id="glaze">
    <stop offset=".74" stop-color="#bffbff" stop-opacity="0"/>
    <stop offset=".94" stop-color="#75ceff" stop-opacity=".25"/>
    <stop offset=".985" stop-color="#e4ffff" stop-opacity=".65"/>
    <stop offset="1" stop-color="#73b3fd" stop-opacity=".85"/>
  </radialGradient>
  <radialGradient id="light"><stop stop-color="#fff5a9"/><stop offset="1" stop-color="#ffba40" stop-opacity="0"/></radialGradient>
  <linearGradient id="paint" x2="0" y2="1"><stop stop-color="#ff8261"/><stop offset=".18" stop-color="#ff4132"/><stop offset=".75" stop-color="#de2031"/><stop offset="1" stop-color="#9c112f"/></linearGradient>
  <linearGradient id="brass"><stop stop-color="#ba5124"/><stop offset=".19" stop-color="#ffb52e"/><stop offset=".36" stop-color="#fff6a6"/><stop offset=".65" stop-color="#ffcf44"/><stop offset="1" stop-color="#c05a1b"/></linearGradient>
  <path id="glint" d="M0 -16 Q2 -2 12 0 Q2 2 0 16 Q-2 2 -12 0 Q-2 -2 0 -16"/>
  <g id="fir">
    <path d="M-5 0v-30h10V0" fill="#633f4a"/>
    ${repeat(
      3,
      (
        i,
      ) => `<g transform="translate(0 ${-12 - i * 31}) scale(${1 - i * 0.17})">
      <path d="M0 -72 L44 -8 Q35 5 17 0 Q2 13 -15 1 Q-34 7 -44 -7Z" fill="#104764"/>
      <path d="M0 -72 L39 -14 Q25 -4 13 -11 Q1 0 -12 -10 Q-26 -4 -39 -14Z" fill="#128282"/>
      <path d="M-2 -75 Q1 -81 5 -72 L38 -22 Q28 -12 15 -18 Q5 -8 -9 -19 Q-21 -10 -37 -20Z" fill="#b9ddff"/>
      <path d="M-2 -75 Q1 -81 5 -72 L27 -32 Q12 -23 2 -32 Q-11 -20 -30 -30Z" fill="#fff"/>
    </g>`,
    )}
  </g>
  <g id="cottage">
    <path d="M-56 0v-58L0 -103l56 45V0" fill="#b14e39"/>
    <path d="M-56 0v-58L0 -103v103" fill="#783349"/>
    <path d="M32 -79v-30h15v45" fill="#5b3045"/>
    <path d="M-67 -54L0 -111l67 57" fill="none" stroke="#421f44" stroke-width="21" stroke-linejoin="round"/>
    <path d="M-68 -61L0 -118l68 57" stroke="#fff" stroke-width="17" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
    <circle cy="-69" r="11" fill="#ffdb66"/>
    ${[-31, 31].map((x) => `<g transform="translate(${x} -31)"><circle r="37" fill="url(#light)" opacity=".55"/><rect x="-13" y="-17" width="26" height="34" rx="3" fill="#ffea8b"/><path d="M0 -17v34M-13 0h26" stroke="#b65527" stroke-width="3"/></g>`).join("")}
  </g>
</defs>
<ellipse cx="320" cy="608" rx="243" ry="31" fill="#071636" opacity=".55"/>
<g clip-path="url(#glass)">
  <path fill="url(#twilight)" d="M0 0h640v600H0z"/>
  <circle cx="219" cy="152" r="113" fill="url(#light)" opacity=".52"/>
  <circle cx="219" cy="152" r="45" fill="#fff7cd"/>
  ${repeat(48, (i) => `<circle cx="${67 + ((i * 137) % 510)}" cy="${31 + ((i * 31) % 215)}" r="${1 + (i % 3) * 0.45}" fill="#fffeef"/>`)}
  <path fill="#667cc1" d="M0 328L129 198l50 36 90 -58 41 36 90 -81 124 120 51 -20 65 100v100H0"/>
  <path fill="#e7f2ff" d="M350 176l50 -45 66 64 -47 -20 -8 16 -18 -27 -22 18 2 -13ZM218 209l51 -33 41 36 -39 -13 -14 10 -5 -11Z"/>
  <path fill="#385591" d="M0 266Q129 205 285 273T640 195V420H0"/>
  ${repeat(32, (i) => `<use href="#fir" transform="translate(${38 + i * 18} ${319 + 24 * Math.sin(i / 3)}) scale(${0.31 + (i % 4) * 0.06})"/>`)}
  <path fill="#d2e7ff" d="M0 307Q330 360 640 261v340H0"/>
  <use href="#cottage" transform="translate(365 312) scale(.6)"/>
  <use href="#cottage" transform="translate(460 310) scale(.95)"/>
  <use href="#fir" transform="translate(548 356) scale(1.37)"/>
  <use href="#fir" transform="translate(86 368) scale(1.68)"/>
  <use href="#fir" transform="translate(146 343) scale(1.02)"/>
  <path fill="#fff" d="M0 356Q228 349 425 310Q535 286 640 365V601H0Z"/>
  <path fill="#c8e4ff" d="M0 354Q252 444 640 335V601H0Z"/>
  <path fill="#f3fcff" d="M0 462Q305 368 640 442V601H0Z"/>
  <ellipse cx="321" cy="482" rx="182" ry="23" fill="#96b9e8"/>
  <!-- Jurko's hat, scarf and mittens -->
  <g stroke="#452139" stroke-width="5" stroke-linejoin="round">
    <path fill="#e22332" d="M208 284Q162 259 123 278L145 286 127 306Q155 296 210 306"/>
    <path fill="#2079a8" d="M193 351Q188 268 237 283L313 322 297 362Z"/>
    <path fill="#ff4934" d="M194 299Q169 281 204 273L263 272Q279 287 261 301Z"/>
    <rect x="202" y="185" width="87" height="98" rx="40" fill="#ffbf86"/>
    <path fill="#84422e" d="M211 266Q176 259 195 199L267 199Q259 220 230 216L222 247Z"/>
    <circle cx="214" cy="246" r="12" fill="#ffaf7b"/>
    <path fill="url(#paint)" d="M185 207Q182 170 208 157Q176 158 150 188Q171 131 231 138Q274 138 284 195Z"/>
    <circle cx="152" cy="186" r="18" fill="white"/>
    <rect x="179" y="187" width="115" height="31" rx="15" transform="rotate(-8 236 202)" fill="#fff7e6"/>
    <path d="M252 257q10 10 20 -3" fill="none" stroke-linecap="round"/>
    <path d="M246 229v7M276 226v7" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="239" cy="247" rx="10" ry="6" fill="#ff8573" stroke="none"/>
    <path d="M268 360l37 -49m-18 -14l35 28" stroke="#202945" stroke-width="10" stroke-linecap="round"/>
    <path d="M225 321q29 23 62 -8" fill="none" stroke="#2496bf" stroke-width="26" stroke-linecap="round"/>
    <circle cx="291" cy="312" r="15" fill="#e72d39"/>
  </g>
  <!-- Tractor -->
  <g stroke="#381e38" stroke-width="6" stroke-linejoin="round">
    <path fill="#283858" d="M210 379h236v64H210z"/>
    <path fill="#435376" d="M374 333v-74l-10 -12 13 -8 14 15v79z"/>
    <rect x="323" y="316" width="150" height="103" rx="21" fill="url(#paint)"/>
    <path d="M328 342h139" stroke="#ffcd5e" stroke-width="8"/>
    <path d="M350 364v24m14 -24v24m14 -24v24" stroke-linecap="round"/>
    <rect x="433" y="350" width="40" height="54" rx="9" fill="#27304c"/>
    <path d="M442 362h22m-22 11h22m-22 11h22" stroke="#808aaa" stroke-width="4"/>
    <circle cx="466" cy="338" r="15" fill="#fff5b4"/>
    <path d="M131 394Q145 331 217 331Q299 330 315 413L289 419 138 410Z" fill="url(#paint)"/>
    <path d="M148 373Q177 327 247 346" fill="none" stroke="#ffac7b" stroke-linecap="round"/>
  </g>
  <circle cx="468" cy="338" r="56" fill="url(#light)" class="lamp"/>
  ${wheel(222, 420, 76)}${wheel(440, 442, 51)}
  <path fill="#fff" d="M0 463Q175 469 219 495Q277 480 356 492T640 452V610H0Z"/>
  <g class="flurry" fill="white">${repeat(90, (i) => `<circle cx="${46 + ((i * 121) % 544)}" cy="${36 + ((i * 77) % 515)}" r="${1 + (i % 4) * 0.63}"/>`)}</g>
  <circle cx="320" cy="301" r="277" fill="url(#glaze)"/>
  <path d="M91 239A239 239 0 0 1 173 116M197 100l13 -7M533 397q16 -31 20 -65" stroke="#fff" opacity=".6" stroke-width="15" stroke-linecap="round" fill="none"/>
</g>
<circle cx="320" cy="301" r="277" fill="none" stroke="#d7faff" stroke-width="5"/>
<g stroke="#491f36" stroke-width="5">
  <path d="M143 535H497L527 592Q320 629 113 592Z" fill="url(#paint)"/>
  <path d="M143 516Q320 547 497 516C518 512 522 538 502 541Q320 572 138 541C118 538 122 512 143 516Z" fill="url(#brass)"/>
  <path d="M114 581Q320 616 526 581C548 577 553 607 530 611Q320 648 110 611C87 607 92 577 114 581Z" fill="url(#brass)"/>
</g>
${repeat(13, (i) => `<use href="#glint" fill="#ffe585" transform="translate(${152 + i * 28} ${579 - (i - 6) ** 2 * 0.36}) scale(${i % 2 ? 0.42 : 0.85})"/>`)}
<path d="M320 521l12 24 27 4 -20 19 5 27 -24 -13 -24 13 5 -27 -20 -19 27 -4Z" fill="url(#brass)" stroke="#992436" stroke-width="5" stroke-linejoin="round"/>
<g fill="#fff9ba" class="sparkles">${[
  [98, 136],
  [547, 129],
  [588, 410],
  [64, 465],
  [393, 98],
  [283, 124],
  [34, 225],
  [505, 186],
]
  .map(
    ([x, y], i) =>
      `<use href="#glint" transform="translate(${x} ${y}) scale(${i < 4 ? 1.55 : 0.75})"/>`,
  )
  .join("")}</g>
</svg>`;
