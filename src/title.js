// The title and the menu icons, drawn as SVG. All our own artwork: painted signboard letters, a George Town street plate for the tagline.
const INK = '#2b1420';
const layers = (id, deep, side) => { // one word as a thick block: outline, side, face, shine
  let s = `<use href="#${id}" y="${deep + 7}" fill="${INK}" stroke="${INK}" stroke-width="30" opacity=".35"/><use href="#${id}" y="${deep}" fill="${INK}" stroke="${INK}" stroke-width="24"/><use href="#${id}" fill="${INK}" stroke="${INK}" stroke-width="24"/>`;
  for (let y = deep; y > 0; y -= 3) s += `<use href="#${id}" y="${y}" fill="${side}" stroke="${side}" stroke-width="9"/>`; return s;
};
const letters = 'PENANG'.split('').map((c, i) => { const q = i - 2.5; return `<text x="${(320 + q * 91).toFixed(0)}" y="${(142 + q * q * 5).toFixed(0)}" transform="rotate(${(q * 4.2).toFixed(1)} ${(320 + q * 91).toFixed(0)} ${(142 + q * q * 5).toFixed(0)})">${c}</text>`; }).join('');
const fan = [-1, 1].map((s) => { const x = 320 + s * 118; let c = ''; for (let i = 0; i < 8; i++) c += `M${x} ${-50 + i * 9}L${x + s * (48 + i * 0) + s * (7 - i) * 27} 96M${x} ${-50 + i * 9}L${x - s * (14 + (7 - i) * 14)} 96`; return `<path d="${c}" stroke="${INK}" stroke-width="7" opacity=".55"/><path d="${c}" stroke="#fff3dc" stroke-width="3.500"/><path d="M${x} -62V110" stroke="${INK}" stroke-width="24"/><path d="M${x} -60V110" stroke="#fff3dc" stroke-width="13"/><path d="M${x} -62V-46" stroke="#e8392b" stroke-width="13"/>`; }).join('');
const notch = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 0 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + r} ${y}Z`;
export const title = (sub) => `<svg class="logo" viewBox="0 -70 640 522" role="img" aria-label="Penang Drift. ${sub}"><defs>
<linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff6e0"/><stop offset="1" stop-color="#ffd98a"/></linearGradient>
<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe45c"/><stop offset=".5" stop-color="#ffb52b"/><stop offset="1" stop-color="#ff7a1f"/></linearGradient>
<g id="w1" font-size="124" text-anchor="middle" stroke-linejoin="round">${letters}</g>
<g id="w2" font-size="172" text-anchor="middle" stroke-linejoin="round"><text x="320" y="318" textLength="520" lengthAdjust="spacingAndGlyphs" transform="translate(66 0) skewX(-12)">DRIFT</text></g>
<clipPath id="cs"><path d="M0 0H640V262Q320 238 0 268Z"/></clipPath></defs>
<g class="l0">${fan}</g>
<g class="l1">${layers('w1', 15, '#c8291f')}<use href="#w1" fill="url(#gp)" stroke="#fff" stroke-width="2"/></g>
<g class="l2"><path d="M8 252h52M0 282h40M14 312h30" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M8 252h52M0 282h40M14 312h30" stroke="#fff3dc" stroke-width="8" stroke-linecap="round"/>${layers('w2', 21, '#b3221c')}<use href="#w2" fill="url(#gd)"/><use href="#w2" fill="#fff" opacity=".28" clip-path="url(#cs)"/></g>
<g class="l3"><path d="M170 330v40M470 330v40" stroke="${INK}" stroke-width="7"/><path d="${notch(92, 356, 456, 88, 17)}" fill="${INK}"/><path d="${notch(97, 361, 446, 78, 15)}" fill="#fff"/><path d="${notch(102, 366, 436, 68, 13)}" fill="#0b8457"/>
<text x="320" y="405" font-size="31" text-anchor="middle" textLength="392" lengthAdjust="spacingAndGlyphs" fill="#fff">${sub.toUpperCase()}</text><g class="pl" font-size="14.500" fill="#fff"><text x="126" y="425">GEORGE TOWN</text><text x="514" y="425" text-anchor="end">10200 P. PINANG</text></g></g></svg>`;

const ic = (body) => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="${INK}" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
// our own coin: a gold disc with a pinang (areca nut) on it. Not any real money
export const COIN = `<svg class="coin" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#ffc22e" stroke="${INK}" stroke-width="3"/><circle cx="20" cy="20" r="12.800" fill="#f39a1b"/><circle cx="20" cy="21" r="12.300" fill="#ffd75a"/><path d="M20 11c6 3 7.500 8 5.500 13-1.500 3.500-9.500 3.500-11 0C12.500 19 14 14 20 11z" fill="#e8602b" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/><path d="M14.200 19.500c1-5.500 3.300-7.500 5.800-9.500 2.500 2 4.800 4 5.800 9.500-2-1.800-3.300-1.800-5.800 0-2.500-1.800-3.800-1.800-5.800 0z" fill="#3f9b52" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/><path d="M7 14a14.500 14.500 0 0 1 8-7.500" fill="none" stroke="#fff6cf" stroke-width="2.800" stroke-linecap="round"/></svg>`;
export const ICON = {
  cast: ic('<path d="M10 60c1-13 9-18 22-18s21 5 22 18z" fill="#fff"/><path d="M27 42l5 7 5-7" fill="none"/><circle cx="32" cy="30" r="14" fill="#f2b98a"/><path d="M4 25C12 21 20 8 32 8s20 13 28 17c-14 5-42 5-56 0z" fill="#ffd257"/><path d="M19 17c8 3 18 3 26 0" fill="none" stroke="#e8392b" stroke-width="4"/><path d="M27 33v1M37 33v1M28 38c2 2 6 2 8 0" fill="none"/>'),
  garage: ic('<path d="M17 12h14v8H17zM33 9h13v11H33z" fill="#ffd257"/><path d="M14 36l5-15h26l5 15z" fill="#bfe9f2"/><path d="M32 21v15"/><path d="M6 38c0-2 3-4 6-4h40c3 0 6 2 6 4v13H6z" fill="#e8392b"/><circle cx="14" cy="43" r="4" fill="#fff3dc"/><circle cx="50" cy="43" r="4" fill="#fff3dc"/><path d="M24 44h16"/><path d="M11 51h10v7H11zM43 51h10v7H43z" fill="#4a3440"/>'),
  licence: ic('<path d="M32 5l28 49H4z" fill="#ffd257"/><circle cx="32" cy="37" r="12" fill="#f2b98a"/><path d="M24 31l5 3M40 31l-5 3" stroke-width="4"/><path d="M27 38v1M37 38v1M27 45c3-3 7-3 10 0" fill="none"/>'),
  food: ic('<path d="M25 24c-4-5 4-8 0-14M37 24c-4-5 4-8 0-14" fill="none" stroke="#fff"/><path d="M56 8L36 32M61 14L41 33" stroke="#8a4a2a" stroke-width="4"/><path d="M12 32c2-8 38-8 40 0z" fill="#ff8a3c"/><circle cx="24" cy="29" r="4" fill="#ffd257"/><path d="M5 32h54c0 13-8 20-15 22v5H20v-5C13 52 5 45 5 32z" fill="#fff"/><path d="M10 40c10 4 34 4 44 0" fill="none" stroke="#2c7fb8" stroke-width="4"/>'),
  pin: ic('<path d="M32 60C18 42 12 34 12 24a20 20 0 0 1 40 0c0 10-6 18-20 36z" fill="#e8392b"/><circle cx="32" cy="24" r="8" fill="#fff3dc"/>'),
};
