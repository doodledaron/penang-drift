import * as THREE from 'three';
import { bendy, canvasTex, hash, wear } from './lib.js';
import { SHOPS } from './copy.js';
// Every shophouse is one 512x640 painted canvas: upper floor, five-foot-way wall, blade sign, roof tiles, colour swatches.
// Depth is painted as soft light and shadow, never as outlines, so it sits with the rounded 3D toys.
export const R = { up: [0, 0, 384, 400], ground: [0, 400, 384, 208], blade: [388, 4, 120, 392], roof: [384, 400, 128, 208], plaster: [8, 612, 48, 24], dark: [72, 612, 48, 24], trim: [136, 612, 48, 24], shutter: [200, 612, 48, 24], floor: [264, 612, 48, 24], awn: [328, 612, 48, 24] };
export const INK = '#4a3440';
const CJK = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif', CREAM = '#fff3dc';
let seed = 1; const r = () => hash(seed++);
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const dk = (c, t = 0.25) => mix(c, '#3a1f35', t), lt = (c, t = 0.25) => mix(c, '#fffaf0', t);

export function line(g, pts, w = 3, close = false, col = INK) {
  g.strokeStyle = col; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.stroke();
}
export const fit = (g, t, x, y, max, size, font = 'Nunito', col = CREAM) => {
  const wt = /Nunito/.test(font) ? '900 ' : /Barlow/.test(font) ? '600 ' : ''; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  do g.font = `${wt}${size}px ${font}, ${CJK}`; while (g.measureText(t).width > max && --size > 8); g.fillText(t, x, y);
};
const drop = (g, blur, oy, a, fn, ox = 0) => { g.save(); g.shadowColor = `rgba(50,22,45,${a})`; g.shadowBlur = blur; g.shadowOffsetY = oy; g.shadowOffsetX = ox; fn(); g.restore(); };
const rr = (g, x, y, w, h, q, fill) => { g.beginPath(); g.roundRect(x, y, w, h, q); if (fill) { g.fillStyle = fill; g.fill(); } };
const grad = (g, x, y, w, h, a, b) => { const k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(x, y, w, h); };
const ledge = (g, x, y, w, h, c) => drop(g, 9, 6, 0.4, () => { rr(g, x, y, w, h, Math.min(5, h / 2), c); }) || grad(g, x + 1, y + 1, w - 2, h * 0.4, 'rgba(255,255,255,.45)', 'rgba(255,255,255,0)');
const archPath = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
const vertical = (g, t, x, y, h, col) => { const ch = [...t], s = Math.min(84, h / ch.length); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${s * 0.84}px ${CJK}`; ch.forEach((c, i) => g.fillText(c, x, y + (h - s * ch.length) / 2 + s * (i + 0.5))); };
function weather(g, x, y, w, h) { // sun-faded, rain-streaked plaster, kept faint
  for (let i = 0; i < 10; i++) { const a = r() < 0.5, k = g.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, a ? 'rgba(255,250,235,.16)' : 'rgba(90,50,80,.10)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x + r() * w, y + r() * h); g.scale(30 + r() * 70, 20 + r() * 50); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore(); }
  for (let i = 0; i < 6; i++) { const sx = x + r() * w, sh = 20 + r() * h * 0.35; grad(g, sx, y, 4 + r() * 9, sh, 'rgba(80,45,70,.14)', 'rgba(80,45,70,0)'); }
}
function tiles(g, x, y, w, h, a, b, s = 20) { // Nyonya tiles: a four-petal flower with quarter circles in the corners
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let j = 0; j < h / s; j++) for (let i = 0; i < w / s; i++) {
    const X = x + i * s, Y = y + j * s; g.fillStyle = lt(b, 0.5); g.fillRect(X, Y, s, s); g.fillStyle = a; for (const [p, q] of [[0, 0], [s, 0], [0, s], [s, s]]) { g.beginPath(); g.moveTo(X + p, Y + q); g.arc(X + p, Y + q, s * 0.3, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.rect(X, Y, s, s); g.clip(); g.fillStyle = '#e0607a'; for (let k = 0; k < 4; k++) { const t = k * 1.571 + 0.785; g.beginPath(); g.ellipse(X + s / 2 + Math.cos(t) * s * 0.17, Y + s / 2 + Math.sin(t) * s * 0.17, s * 0.17, s * 0.1, t, 0, 7); g.fill(); } g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(X + s / 2, Y + s / 2, s * 0.09, 0, 7); g.fill(); g.restore();
    g.strokeStyle = 'rgba(120,90,90,.28)'; g.lineWidth = 1; g.strokeRect(X + 0.5, Y + 0.5, s - 1, s - 1);
  } g.restore(); grad(g, x, y, w, h * 0.5, 'rgba(60,25,50,.22)', 'rgba(60,25,50,0)');
}
function louvre(g, x, y, w, h, c) { // a pair of timber shutters, each slat lit from above
  drop(g, 6, 3, 0.35, () => rr(g, x, y, w, h, 4, c)); const half = w / 2;
  for (const s of [0, 1]) { const X = x + s * half + 4, ww = half - 8; g.fillStyle = dk(c, 0.35); g.fillRect(X, y + 6, ww, h - 12); for (let j = 0; j < (h - 14) / 8; j++) grad(g, X, y + 7 + j * 8, ww, 6, lt(c, 0.28), dk(c, 0.08)); g.fillStyle = c; g.fillRect(X, y + h * 0.5 - 4, ww, 8); }
  g.fillStyle = dk(c, 0.4); g.fillRect(x + half - 1, y + 2, 2, h - 4);
}
function flower(g, x, y, s, c) { drop(g, 3, 2, 0.35, () => { g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = i * 1.047; g.beginPath(); g.arc(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.62, 0, 7); g.fill(); } }); g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(x, y, s * 0.55, 0, 7); g.fill(); }
function swag(g, x, y, w, c) { drop(g, 3, 2, 0.35, () => { g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + 22, x + w, y); g.stroke(); }); flower(g, x + w / 2, y + 11, 5, c); }
// painted vinyl people inside the shops
const HAIR = ['#33282b', '#3a3233', '#8b8784', '#d8402f'], SK = ['#f3cda6', '#e3ae80', '#cf9164', '#a96c45'];
function bust(g, x, y, q, shirt) {
  const c = SK[Math.floor(r() * 4)], bald = r() < 0.4, hc = HAIR[Math.floor(r() * 4)]; g.fillStyle = shirt; rr(g, x - q * 0.62, y + q * 0.7, q * 1.24, q * 1.3, q * 0.5, shirt);
  const k = g.createRadialGradient(x - q * 0.35, y - q * 0.4, q * 0.1, x, y, q * 1.1); k.addColorStop(0, lt(c, 0.35)); k.addColorStop(1, dk(c, 0.12)); g.fillStyle = k; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill();
  g.fillStyle = hc; if (bald) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * q * 0.9, y - q * 0.05, q * 0.22, q * 0.45, 0, 0, 7); g.fill(); } } else { g.beginPath(); g.arc(x, y - q * 0.04, q * 1.06, Math.PI * 1.03, -0.09); g.quadraticCurveTo(x, y - q * 0.62, x - q * 1.05, y - q * 0.12); g.fill(); }
  g.fillStyle = '#2a1f22'; for (const s of [-1, 1]) { g.fillRect(x + s * q * 0.36 - q * 0.17, y + q * 0.02, q * 0.34, Math.max(1.5, q * 0.09)); g.fillRect(x + s * q * 0.36 - q * 0.2, y - q * 0.25, q * 0.4, Math.max(1.5, q * 0.1)); } g.fillStyle = dk(c, 0.12); g.beginPath(); g.arc(x, y + q * 0.18, q * 0.13, 0, 7); g.fill();
}
function common(g, o) {
  g.fillStyle = o.wall; g.fillRect(0, 0, 512, 640); const [x, y, w, h] = R.roof; g.fillStyle = '#b4583f'; g.fillRect(x, y, w, h);
  for (let j = 0; j < 13; j++) for (let i = 0; i < 9; i++) { const k = 0.1 + hash(i * 31 + j * 7) * 0.22, X = x + i * 14.3, Y = y + j * 16; grad(g, X, Y, 13, 16, lt('#c8694a', k), dk('#b4583f', k)); g.fillStyle = 'rgba(70,20,40,.28)'; g.fillRect(X + 11.5, Y, 2.8, 16); g.fillRect(X, Y + 14, 14, 2); }
  for (const [k, c] of [['plaster', o.wall], ['dark', '#5b4550'], ['trim', o.trim], ['shutter', o.shutter], ['floor', '#c98f78'], ['awn', o.awn || o.signBg]]) { const q = R[k]; g.fillStyle = c; g.fillRect(q[0] - 8, q[1] - 4, 64, 32); }
}
function blade(g, zh, bg, col) { const [x, y, w, h] = R.blade; g.fillStyle = '#c9ccd2'; g.fillRect(x, y, w, h); grad(g, x + 7, y + 7, w - 14, h - 14, lt(bg, 0.14), dk(bg, 0.08)); vertical(g, zh, x + w / 2, y + 16, h - 32, col); }
function sign(g, t, zh, bg, col) { // lightbox: steel frame, glowing face
  drop(g, 10, 7, 0.5, () => rr(g, 22, 334, 340, 60, 6, '#c9ccd2')); grad(g, 28, 340, 328, 48, lt(bg, 0.16), dk(bg, 0.06)); const n = [...zh].length, cw = Math.min(110, n * 28);
  fit(g, zh, 38 + cw / 2, 365, cw, 28, 'Nunito', col); fit(g, t, 44 + cw + (302 - cw) / 2, 366, 290 - cw, 32, 'Nunito', col);
}
function ground(g, o) {
  const y = 400; grad(g, 0, y, 384, 208, dk(o.wall, 0.32), dk(o.wall, 0.12)); const warm = (x, w) => { grad(g, x, y + 16, w, 192, '#ffdf9c', '#d98f52'); };
  if (o.shop === 'kopi' || o.shop === 'open') warm(14, 356);
  if (o.shop === 'kopi') { // open coffee shop: tiled wall, stall, red stools, regulars
    tiles(g, 14, y + 104, 356, 40, o.shutter, o.trim, 16); for (let i = 0; i < 3; i++) { rr(g, 40 + i * 44, y + 30, 34, 26, 2, '#fff6e2'); g.fillStyle = ['#d8402f', '#2f9a55', '#e8a020'][i]; g.fillRect(44 + i * 44, y + 35, 26, 5); g.fillStyle = '#b89a80'; g.fillRect(44 + i * 44, y + 44, 20, 3); }
    drop(g, 8, 4, 0.35, () => rr(g, 236, y + 84, 116, 96, 5, '#cfd3d6')); grad(g, 240, y + 88, 108, 30, '#fff7d8', '#f3c97c'); for (let i = 0; i < 6; i++) { g.fillStyle = ['#c8372d', '#8a4a2c', '#d99a4a'][i % 3]; g.beginPath(); g.ellipse(252 + i * 17, y + 101, 5, 11, 0, 0, 7); g.fill(); } rr(g, 236, y + 30, 116, 26, 4, '#d8402f'); fit(g, '炒粿条', 294, y + 44, 90, 19, 'Nunito', '#ffe27a'); bust(g, 268, y + 72, 17, '#fbf7ec');
    for (const [x, a, b] of [[74, '#fbf7ec', '#4c9bd0'], [178, '#e88aa0', '#fbf7ec']]) { bust(g, x - 27, y + 112, 19, a); bust(g, x + 27, y + 116, 19, b); drop(g, 7, 5, 0.4, () => { g.fillStyle = '#e02f22'; g.beginPath(); g.ellipse(x, y + 158, 47, 11, 0, 0, 7); g.fill(); }); g.fillStyle = '#7fce3c'; g.fillRect(x - 8, y + 143, 16, 11); g.fillStyle = '#efe9de'; g.fillRect(x - 3, y + 169, 6, 34); for (const s of [-1, 1]) rr(g, x + s * 44 - 14, y + 172, 28, 34, 5, '#c42a20'); }
  } else if (o.shop === 'open') { // stacked shelves and a dozing shopkeeper
    for (let j = 0; j < 3; j++) { for (let i = 0; i < 13; i++) { const c = ['#e8503c', '#ffc93c', '#2f9a86', '#f08fb0', '#fff3dc', '#4b8fd0', '#8fb84a'][Math.floor(r() * 7)], hh = 22 + r() * 16, X = 24 + i * 26; rr(g, X, y + 64 + j * 52 - hh, 21, hh, 4, c); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X + 3, y + 64 + j * 52 - hh + 3, 4, hh - 6); } drop(g, 5, 4, 0.4, () => rr(g, 18, y + 64 + j * 52, 348, 7, 2, '#a8703f')); }
    drop(g, 8, 4, 0.4, () => rr(g, 128, y + 142, 128, 66, 7, '#c98a54')); tiles(g, 134, y + 152, 116, 50, o.shutter, o.trim, 16); bust(g, 192, y + 112, 22, '#fbf7ec');
  } else if (o.shop === 'roll') { // steel roller shutter
    drop(g, 8, 4, 0.4, () => rr(g, 20, y + 14, 344, 200, 4, '#aab3b9')); for (let i = 0; i < 16; i++) grad(g, 24, y + 20 + i * 12, 336, 11, '#cbd2d6', '#8f999f'); drop(g, 4, 2, 0.3, () => rr(g, 122, y + 84, 140, 44, 5, '#fff6e2')); fit(g, 'TUTUP', 192, y + 108, 120, 28, 'Nunito', '#c8372d');
  } else { // carved double door with barred windows and tiled dado
    drop(g, 9, 4, 0.4, () => rr(g, 130, y + 12, 124, 200, 5, o.trim)); for (let i = 0; i < 2; i++) { rr(g, 138 + i * 56, y + 20, 52, 190, 3, o.shutter); for (let j = 0; j < 3; j++) { rr(g, 145 + i * 56, y + 30 + j * 56, 38, 46, 4, dk(o.shutter, 0.22)); rr(g, 149 + i * 56, y + 35 + j * 56, 30, 36, 3, lt(o.shutter, 0.12)); } } g.fillStyle = '#ffd25a'; for (const x of [184, 200]) { g.beginPath(); g.arc(x, y + 118, 4, 0, 7); g.fill(); }
    for (const x of [22, 274]) { drop(g, 6, 3, 0.35, () => rr(g, x - 5, y + 30, 98, 104, 5, o.trim)); grad(g, x, y + 36, 88, 92, '#ffd890', '#c9854a'); for (let i = 1; i < 7; i++) { g.fillStyle = dk(o.shutter, 0.2); g.fillRect(x + i * 12.6 - 2, y + 36, 4, 92); } tiles(g, x - 5, y + 144, 98, 64, o.shutter, o.trim); }
  }
  grad(g, 0, y, 384, 46, 'rgba(45,18,45,.5)', 'rgba(45,18,45,0)');
}
const lamps = (g, o, wins) => { for (const w of wins) if (r() < 0.5) o.lit.push(w); };
function shophouse(o) { return (g) => {
  common(g, o); grad(g, 0, 0, 384, 400, lt(o.wall, 0.12), dk(o.wall, 0.05)); weather(g, 0, 30, 384, 290);
  for (const x of [0, 122, 244, 366]) { drop(g, 7, 2, 0.3, () => rr(g, x, 30, 18, 306, 2, o.trim), 3); grad(g, x + 4, 60, 3, 262, 'rgba(120,80,90,.22)', 'rgba(120,80,90,.1)'); grad(g, x + 11, 60, 3, 262, 'rgba(120,80,90,.22)', 'rgba(120,80,90,.1)'); ledge(g, x - 4, 46, 26, 9, o.trim); ledge(g, x - 3, 252, 24, 7, o.trim); }
  ledge(g, 0, 0, 384, 15, o.trim); ledge(g, 0, 17, 384, 9, lt(o.wall, 0.4)); for (let i = 0; i < 27; i++) rr(g, 3 + i * 14.4, 28, 8, 10, 2, o.trim);
  for (let i = 0; i < 3; i++) { const x = 30 + i * 122, on = r() < 0.55;
    drop(g, 9, 4, 0.4, () => { archPath(g, x - 5, 54, 90, 198); g.fillStyle = o.trim; g.fill(); }); archPath(g, x + 3, 62, 74, 60); g.fillStyle = on ? '#ffe0a0' : '#86a9b8'; g.fill(); g.strokeStyle = o.trim; g.lineWidth = 4; for (const a of [-2.36, -1.571, -0.785]) { g.beginPath(); g.moveTo(x + 40, 100); g.lineTo(x + 40 + Math.cos(a) * 38, 100 + Math.sin(a) * 38); g.stroke(); } g.fillStyle = o.trim; g.beginPath(); g.arc(x + 40, 101, 9, Math.PI, 0); g.fill(); ledge(g, x - 2, 100, 84, 8, o.trim);
    louvre(g, x + 2, 109, 76, 138, o.shutter); if (on) o.lit.push([x + 3, 62, 74, 40, 0.9], [x + 6, 112, 68, 130, 0.35]);
    ledge(g, x - 6, 248, 92, 9, o.trim); swag(g, x + 8, 266, 64, o.trim); tiles(g, x - 2, 290, 84, 32, o.shutter, o.trim, 16); flower(g, x + 40, 50, 4.5, o.trim);
  }
  ledge(g, 0, 324, 384, 10, o.trim); grad(g, 0, 334, 384, 66, o.trim, dk(o.trim, 0.14)); sign(g, o.sign, o.zh, o.signBg, o.signCol); ground(g, o); blade(g, o.zh, o.signBg, o.signCol);
}; }
function colonial(o) { return (g) => {
  common(g, o); grad(g, 0, 0, 384, 400, lt(o.wall, 0.15), dk(o.wall, 0.04)); weather(g, 0, 30, 384, 290); for (let j = 0; j < 9; j++) { g.fillStyle = 'rgba(120,80,90,.10)'; g.fillRect(0, 52 + j * 31, 384, 2); }
  ledge(g, 0, 0, 384, 18, o.trim); for (let i = 0; i < 16; i++) rr(g, 5 + i * 24, 20, 13, 16, 3, o.trim); ledge(g, 0, 37, 384, 7, o.trim);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = 46 + i * 172, y = 60 + j * 136, on = r() < 0.5; drop(g, 9, 4, 0.4, () => { archPath(g, x, y, 116, 116); g.fillStyle = o.trim; g.fill(); }); archPath(g, x + 11, y + 11, 94, 104); g.fillStyle = on ? '#ffdc98' : '#6f8fa3'; g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x + 30, y + 110); g.lineTo(x + 60, y + 18); g.lineTo(x + 78, y + 18); g.lineTo(x + 48, y + 110); g.fill(); g.fillStyle = o.trim; g.fillRect(x + 55, y + 11, 6, 104); g.fillRect(x + 11, y + 60, 94, 6); ledge(g, x - 6, y + 112, 128, 9, o.trim); rr(g, x + 50, y - 6, 16, 22, 3, o.trim); if (on) o.lit.push([x + 14, y + 30, 88, 80, 0.8]); }
  for (const x of [2, 176, 350]) { drop(g, 8, 2, 0.35, () => rr(g, x, 44, 32, 288, 3, o.trim), 4); for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(120,80,90,.18)'; g.fillRect(x + 7 + i * 8, 66, 3, 244); } ledge(g, x - 5, 48, 42, 11, o.trim); ledge(g, x - 4, 312, 40, 10, o.trim); }
  ledge(g, 0, 324, 384, 10, o.trim); grad(g, 0, 334, 384, 66, o.trim, dk(o.trim, 0.12)); sign(g, o.sign, o.zh, o.signBg, o.signCol); ground(g, o); blade(g, o.zh, o.signBg, o.signCol);
}; }
function modern(o) { return (g) => { // sixties block: ribbon windows, sun fins, aircon boxes, somebody's laundry
  common(g, o); grad(g, 0, 0, 384, 400, lt(o.wall, 0.12), dk(o.wall, 0.05)); weather(g, 0, 10, 384, 310);
  for (let j = 0; j < 3; j++) { const y = 22 + j * 102; g.fillStyle = dk(o.wall, 0.35); g.fillRect(8, y, 368, 64);
    for (let i = 0; i < 6; i++) { const x = 11 + i * 61, on = r() < 0.5; grad(g, x + 2, y + 3, 55, 58, on ? '#ffe6ac' : '#9dbdc9', on ? '#f0b866' : '#6f90a4'); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 8, y + 3, 9, 58); if (on) { o.lit.push([x + 2, y + 3, 55, 58, 0.8]); g.fillStyle = 'rgba(200,90,70,.4)'; g.fillRect(x + 2, y + 3, 14, 58); } }
    grad(g, 8, y, 368, 18, 'rgba(50,20,45,.45)', 'rgba(50,20,45,0)'); ledge(g, 0, y - 10, 384, 10, o.trim); ledge(g, 0, y + 64, 384, 12, o.trim);
    for (let i = 0; i < 6; i++) if (r() < 0.36) { const x = 18 + i * 61; drop(g, 6, 5, 0.4, () => rr(g, x, y + 42, 42, 27, 4, '#f3efe6')); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(110,100,110,.35)'; g.fillRect(x + 5, y + 48 + k * 5, 22, 2); } g.fillStyle = '#b9b7b4'; g.beginPath(); g.arc(x + 34, y + 55, 5, 0, 7); g.fill(); }
    if (r() < 0.6) for (let i = 0; i < 5; i++) { const x = 40 + r() * 40 + i * 52; rr(g, x, y + 78, 17, 20, 3, ['#e8503c', '#fff6e2', '#4b8fd0', '#ffc93c', '#f08fb0'][i]); } }
  for (const x of [0, 126, 252, 372]) drop(g, 7, 2, 0.35, () => rr(g, x, 0, 12, 330, 3, o.trim), 4);
  grad(g, 0, 334, 384, 66, o.trim, dk(o.trim, 0.14)); sign(g, o.sign, o.zh, o.signBg, o.signCol); ground(g, o); blade(g, o.zh, o.signBg, o.signCol);
}; }
// [style, wall, trim, shutter, sign face, sign text]. Generic trades only, no real business names; names come from copy.js.
const Y = '#ffe27a', RED = '#d8362a', GRN = '#1f8a55', YEL = '#ffcb3d', BLU = '#2b6fb0', H = shophouse, C = colonial, D = modern;
const PAL = {
  armenian: [[H, '#f0b8a0', '#fff6e6', '#2a8a7d', RED, Y], [H, '#9fd0c0', '#fff6e6', '#c4513f', GRN, '#fff6e2'], [H, '#f6d98c', '#fffaf0', '#3a78a8', YEL, '#b3261c'], [H, '#a9c3e4', '#fff6e6', '#8a4a72', BLU, '#fff6e2'], [H, '#f8eed6', '#f0c98a', '#458a58', RED, '#fff6e2'], [H, '#e39c86', '#ffeccb', '#3d6080', GRN, Y]],
  pantai: [[C, '#f6ecd4', '#fffaf0', '#4f7386', BLU, '#fff6e2'], [C, '#ecd6b0', '#fff6e2', '#8a5a45', RED, Y], [C, '#dfe8de', '#ffffff', '#3f7a66', GRN, '#fff6e2'], [C, '#f2cda8', '#fff6e2', '#99523c', YEL, '#b3261c'], [C, '#cfdfe6', '#fffaf0', '#4a6a8a', RED, '#fff6e2'], [C, '#f4dcc8', '#fffaf0', '#7a5a7a', GRN, Y]],
  weld: [[H, '#cfe0d4', '#fff6e6', '#3480a0', BLU, '#fff6e2'], [D, '#e8d8bc', '#f8f0de', '#4d7a66', GRN, Y], [H, '#f2c68c', '#fff6e6', '#9a4a3c', RED, Y], [D, '#b8d0d6', '#f4f0e6', '#4a6a7a', BLU, '#fff6e2'], [H, '#e2a890', '#fffaf0', '#5f5288', YEL, '#b3261c'], [D, '#dccfd2', '#f8f0e6', '#7a5a5a', GRN, '#fff6e2']],
  penang: [[D, '#e6dac8', '#f8f0de', '#3f669a', GRN, '#fff6e2'], [D, '#c4d8cc', '#f4f0e2', '#8a4a72', RED, Y], [H, '#eec09c', '#fff6e6', '#35807a', YEL, '#b3261c'], [D, '#d2d4e2', '#f8f4ea', '#b8503f', RED, '#fff6e2'], [D, '#f0c6b4', '#fff2dc', '#3a7a86', YEL, '#b3261c'], [H, '#dda38c', '#ffeccb', '#3a6a7a', BLU, '#fff6e2']],
  chulia: [[H, '#dba08a', '#fae4ba', '#35807a', RED, Y], [H, '#98bcbe', '#ffeccb', '#9a4656', YEL, '#b3261c'], [H, '#e4c07c', '#fff2d2', '#4a6a9c', GRN, '#fff6e2'], [D, '#b6a2c8', '#ffe8d6', '#35806a', BLU, '#fff6e2'], [H, '#d6c8b0', '#fff6e2', '#b8503f', RED, '#fff6e2'], [H, '#c99aa6', '#ffeccb', '#4f7a5a', GRN, Y]],
};
const SPARE = [{ sign: 'KEDAI KOPI', zh: '咖啡店', kind: 'kopi' }, { sign: 'KEDAI RUNCIT', zh: '杂货', kind: 'open' }, { sign: 'TUKANG JAHIT', zh: '裁缝', kind: 'door' }, { sign: 'STOR BERAS', zh: '米粮', kind: 'roll' }, { sign: 'UBAT & HERBA', zh: '药材', kind: 'open' }];
export const facadeMats = [];
export function buildFacades() {
  const out = {};
  for (const [zone, list] of Object.entries(PAL)) out[zone] = list.map(([style, wall, trim, shutter, signBg, signCol], i) => {
    seed = 1 + facadeMats.length * 977; const shops = SHOPS?.[zone]?.length ? SHOPS[zone] : SPARE, s = shops[i % shops.length], o = { wall, trim, shutter, signBg, signCol, sign: s.sign, zh: s.zh, shop: s.kind, lit: [] };
    const map = canvasTex(512, 640, (g) => { style(o)(g); // old lime plaster: pores, damp patches and rain marks
      wear(g, 512, 640, { stones: 5200, stains: 20, k: 0.6, seed: 50 + i }); for (let j = 0; j < 34; j++) { const x = hash(j + i * 91) * 384, y = hash(j + i * 91 + 40) * 300, l = 24 + hash(j + 7) * 90, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(62,44,52,.17)'); q.addColorStop(1, 'rgba(62,44,52,0)'); g.fillStyle = q; g.fillRect(x, y, 1.5 + hash(j + 9) * 4, l); } });
    if (o.shop !== 'roll') o.lit.push(...(o.shop === 'door' ? [[22, 436, 88, 92, 0.75], [274, 436, 88, 92, 0.75]] : [[14, 416, 356, 192, 0.7]])); o.lit.push([28, 340, 328, 48, 0.95], [395, 11, 106, 378, 0.85]);
    const em = canvasTex(256, 320, (e) => { e.fillStyle = '#000'; e.fillRect(0, 0, 256, 320); e.scale(0.5, 0.5); for (const [x, y, w, h, a] of o.lit) { e.globalAlpha = a; e.drawImage(map.image, x, y, w, h, x, y, w, h); } });
    const m = bendy(new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0 })); facadeMats.push(m); return m;
  });
  return out;
}

// Original wall paintings. None of these copy George Town's actual murals.
const wall = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const k = g.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, r() < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(110,60,80,.12)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(r() * w, r() * h); g.scale(60 + r() * 120, 40 + r() * 80); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore(); } for (let i = 0; i < 20; i++) rr(g, r() * 90 + (r() < 0.5 ? 0 : w - 120), h - 20 - Math.floor(r() * 9) * 15, 32, 12, 3, ['#b5694f', '#a65b43', '#c47a5c'][i % 3]); };
const blob = (g, pts, fill, w = 0) => { g.beginPath(); pts.forEach((p, i) => (i ? (p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p))); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = w ? dk(fill, 0.3) : fill; g.lineWidth = w || 6; g.lineJoin = 'round'; g.stroke(); };
const dot = (g, x, y, a, b, f) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = f; g.fill(); };
const MURALS = [
  (g, w, h) => { // mind-reading kopitiam cat
    wall(g, w, h, '#f3dcb8'); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; line(g, [[515 + Math.cos(a) * 270, 250 + Math.sin(a) * 160], [515 + Math.cos(a) * 335, 250 + Math.sin(a) * 210]], 16, false, i % 2 ? '#2f9a86' : '#ffc93c'); }
    blob(g, [[250, 690], [230, 380, 330, 330], [512, 270, 690, 330], [800, 380, 780, 690]], '#e8843a'); blob(g, [[330, 340], [310, 110], [450, 210], [580, 210], [720, 110], [700, 340], [660, 480, 512, 480], [370, 480, 330, 340]], '#f7a552'); blob(g, [[350, 190], [345, 150], [400, 195]], '#f9c0a0'); blob(g, [[680, 190], [685, 150], [630, 195]], '#f9c0a0');
    for (const x of [430, 600]) { dot(g, x, 330, 44, 13, INK); line(g, [[x - 48, 285], [x + 48, 285]], 12, false, INK); } dot(g, 515, 242, 38, 25, '#fffaf0'); dot(g, 515, 242, 16, 16, '#2f9a86'); dot(g, 521, 236, 5, 5, '#fff');
    dot(g, 515, 378, 17, 12, '#d8506a'); line(g, [[515, 390], [490, 412], [468, 402]], 7); line(g, [[515, 390], [540, 412], [562, 402]], 7); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[515 + s * 90, 385 + i * 15], [515 + s * 200, 372 + i * 24]], 5, false, '#fff6e2'); dot(g, 400, 385, 30, 18, 'rgba(232,100,90,.5)'); dot(g, 630, 385, 30, 18, 'rgba(232,100,90,.5)');
    blob(g, [[430, 560], [600, 560], [580, 680], [450, 680]], '#fffaf0'); line(g, [[600, 585], [645, 600], [630, 650], [588, 645]], 15, false, '#fffaf0'); dot(g, 515, 562, 84, 16, '#5a2f22'); line(g, [[440, 610], [592, 610]], 9, false, '#2f9a55'); },
  (g, w, h) => { // noodle dragon rising from a wok
    wall(g, w, h, '#c4dccc'); for (let k = 0; k < 5; k++) { const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60; p.push([300 + t * 470 + Math.sin(t * 9) * 40, 540 - t * 340 + Math.sin(t * 11) * 85 + k * 21 - 10]); } line(g, p, 22, false, k % 2 ? '#fbe6b0' : '#eebb5c'); line(g, p.map(([x, y]) => [x, y - 5]), 5, false, 'rgba(255,255,255,.45)'); }
    blob(g, [[770, 125], [740, 50], [800, 112]], '#ffc93c'); blob(g, [[830, 112], [830, 40], [870, 115]], '#ffc93c'); blob(g, [[720, 230], [720, 110, 840, 105], [970, 125, 970, 210], [900, 222], [970, 255], [900, 305, 800, 295], [730, 290, 720, 230]], '#e0503a'); line(g, [[790, 165], [850, 170]], 12, false, INK); line(g, [[785, 140], [852, 142]], 9, false, INK); dot(g, 930, 180, 9, 7, dk('#e0503a', 0.4)); dot(g, 780, 210, 24, 15, 'rgba(255,190,150,.6)');
    for (let i = 0; i < 6; i++) blob(g, [[190 + i * 55, 750], [170 + i * 55, 690, 208 + i * 55, 655], [246 + i * 55, 700, 222 + i * 55, 750]], i % 2 ? '#ffc93c' : '#ff8a2a'); blob(g, [[125, 520], [565, 520], [545, 690, 345, 690], [145, 690, 125, 520]], '#4a4654'); blob(g, [[550, 530], [720, 490], [728, 522], [555, 566]], '#a8703f'); dot(g, 345, 522, 218, 26, '#6a6474'); dot(g, 230, 510, 34, 20, '#f59a78'); dot(g, 400, 506, 32, 18, '#8fc05a'); dot(g, 315, 516, 26, 15, '#fbe6b0'); },
  (g, w, h) => { // a whale giving a trishaw a lift
    wall(g, w, h, '#f8d2bc'); dot(g, 830, 150, 78, 78, '#ffc93c'); blob(g, [[110, 470], [160, 270, 480, 280], [760, 290, 850, 420], [900, 380, 880, 280], [960, 330, 985, 270], [1000, 420, 900, 500], [760, 650, 460, 640], [170, 630, 110, 470]], '#4b8fc4'); blob(g, [[125, 510], [300, 565, 520, 555], [470, 640, 330, 622], [180, 605, 125, 510]], '#e4f3f2'); line(g, [[205, 432], [258, 432]], 11, false, INK); line(g, [[200, 402], [262, 398]], 9, false, INK); dot(g, 290, 470, 26, 15, 'rgba(245,140,140,.6)');
    for (const x of [420, 640]) { dot(g, x, 245, 56, 56, '#3a3040'); dot(g, x, 245, 43, 43, '#fbeedd'); for (let i = 0; i < 4; i++) line(g, [[x - 44 * Math.cos(i * 0.8), 245 - 44 * Math.sin(i * 0.8)], [x + 44 * Math.cos(i * 0.8), 245 + 44 * Math.sin(i * 0.8)]], 4, false, '#a99a9a'); dot(g, x, 245, 9, 9, '#e0503a'); } blob(g, [[380, 225], [380, 130], [420, 130], [430, 190], [520, 190], [520, 225]], '#e0503a'); line(g, [[430, 100], [430, 190]], 8, false, '#8a7a80'); blob(g, [[340, 112], [440, 15, 560, 104], [340, 112]], '#2f9a86'); line(g, [[520, 205], [640, 245], [620, 160], [670, 150]], 12, false, '#8a4a72');
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(90 + i * 215, 740, 95, Math.PI, 0); g.strokeStyle = i % 2 ? '#7cc4c0' : '#2f9a86'; g.lineWidth = 18; g.lineCap = 'round'; g.stroke(); } },
];
export const buildMurals = () => MURALS.map((d, i) => { seed = 5000 + i * 99; return bendy(new THREE.MeshLambertMaterial({ map: canvasTex(1024, 768, d) })); });
