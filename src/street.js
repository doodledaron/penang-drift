import * as THREE from 'three';
import { Builder, bendy, canvasTex, hash, lerp, paintMat, wear } from './lib.js';
import { R, buildFacades, buildMurals } from './facades.js';
import { vehicleGeo, plane, softTex } from './vehicles.js';
import * as LEVELS from './levels.js';
import { STAGE } from './copy.js';
import { addPerson } from './characters.js';
import { SignGeo, buildSigns, buildMarks, litMat, markGeo, signGeo, signMat, AWAY, HOTEL, KILANG, PLATE, SIDE } from './signs.js';
import { Bridge, ferry } from './bridge.js';
import { Goal } from './places.js';
import { streetAtlas } from './shops.js';
import { Batch, flat } from './batch.js';
import { Stops } from './stops.js';
import { Bumps } from './bumps.js';
import { makeWater } from './effects.js';
import { shadowMat } from './lib.js';
import { road, setRoad } from './path.js';
import { calmOf, turnsOf } from './junctions.js';
import { Crossings } from './crossing.js';
import { BARE, HIGH, LAMP, NEON, REPS, WASH, forget, ground } from './areas.js';
import { ADD, ADD_BIG, ADD_ROOF, GATE, GATE_LIGHTS, GLOW, LIGHTS, Skyline } from './scenes.js';
import { TIMES, palettes, roofs, setRoof, U as SUN, SHADE_V, SHADE_F, castAll, aim, winMat, boxWindows } from './daylight.js';

export const W = 6.4, PER = 15; // one block = 15 slots = 96 m
const FRONT = 6.6, DEEP = 2.2, H1 = 3.4, H2 = 9;
const C = (h) => new THREE.Color(h);
// Order follows a plausible drive: heritage core, banks, waterfront, up to Penang Road, then Chulia at night.
export const ZONES = [
  { id: 'armenian', top: C('#5fb3d4'), bot: C('#ffe6c2'), fog: C('#f7dfc0'), sky: C('#fff6e6'), gnd: C('#b98f7a'), hemi: 2.1, sun: C('#fff0cf'), sunI: 2.0, night: 0.0, kom: [46, 1.0] },
  { id: 'pantai', top: C('#3f9ed6'), bot: C('#d9f0ee'), fog: C('#d5e9e6'), sky: C('#f4fbff'), gnd: C('#a8a294'), hemi: 2.2, sun: C('#ffffff'), sunI: 2.2, night: 0.0, kom: [-52, 0.95] },
  { id: 'weld', top: C('#4b6fae'), bot: C('#ffb46b'), fog: C('#f6b27c'), sky: C('#ffd9ac'), gnd: C('#8c6a78'), hemi: 1.8, sun: C('#ffb05c'), sunI: 2.3, night: 0.25, kom: [58, 0.9] },
  { id: 'bridge', top: C('#3b4f94'), bot: C('#ff9a76'), fog: C('#d98d86'), sky: C('#ffc9b0'), gnd: C('#6d5a7c'), hemi: 1.7, sun: C('#ff9a5c'), sunI: 1.9, night: 0.45, kom: [30, 0.62] },
  { id: 'penang', top: C('#2b2f6b'), bot: C('#f0718a'), fog: C('#a75a83'), sky: C('#c7a0d6'), gnd: C('#5b4468'), hemi: 1.55, sun: C('#ff8f8f'), sunI: 1.1, night: 0.75, kom: [9, 1.45] },
  { id: 'chulia', top: C('#0f1238'), bot: C('#3d3576'), fog: C('#2b2659'), sky: C('#b7a0c4'), gnd: C('#5a3d4a'), hemi: 1.4, sun: C('#ffd2a6'), sunI: 0.7, night: 1.0, kom: [-40, 1.15] },
  { id: 'gurney', top: C('#2c4a86'), bot: C('#ffab8f'), fog: C('#d79a98'), sky: C('#ffd0c0'), gnd: C('#6d5f7c'), hemi: 1.75, sun: C('#ffb48a'), sunI: 1.7, night: 0.5, kom: [-78, 0.5] },
  { id: 'airitam', top: C('#6fb3c4'), bot: C('#fff0cf'), fog: C('#dfe9d2'), sky: C('#fbfff2'), gnd: C('#8f9a7c'), hemi: 2.1, sun: C('#fff2cc'), sunI: 2.0, night: 0.08, kom: [130, 0.35], hill: 2.7 },
  // out of town. low = how far the tower blocks on the horizon sink away
  { id: 'bayan', top: C('#3f62a6'), bot: C('#ffbd8c'), fog: C('#e6ac90'), sky: C('#ffdfc6'), gnd: C('#7d7c86'), hemi: 1.8, sun: C('#ffbb7c'), sunI: 2.0, night: 0.35, kom: [170, 0.2], hill: 0.9 },
  { id: 'balik', top: C('#3f7390'), bot: C('#ffd592'), fog: C('#dcbd90'), sky: C('#fff2d0'), gnd: C('#7c8658'), hemi: 1.9, sun: C('#ffc67a'), sunI: 2.1, night: 0.28, kom: [170, 0.05], hill: 2.5, low: 0.95 },
  { id: 'ferringhi', top: C('#2f5496'), bot: C('#ff9f7a'), fog: C('#e29c88'), sky: C('#ffcfb6'), gnd: C('#7a6670'), hemi: 1.75, sun: C('#ffa46a'), sunI: 1.9, night: 0.45, kom: [-150, 0.1], hill: 1.7, low: 0.7 },
  { id: 'hill', top: C('#5f9fb0'), bot: C('#ffe9bc'), fog: C('#cfdec2'), sky: C('#f6ffe8'), gnd: C('#77895f'), hemi: 2.0, sun: C('#ffe8b4'), sunI: 1.9, night: 0.14, kom: [150, 0.2], hill: 3.3, low: 0.8 },
];
const NAMES = { bayan: ['Jalan Sultan Azlan Shah', 'Bayan Lepas', '峇六拜'], balik: ['Jalan Balik Pulau', 'Balik Pulau', '浮罗山背'], ferringhi: ['Jalan Batu Ferringhi', 'Batu Ferringhi', '峇都丁宜'], hill: ['Jalan Stesen Bukit Bendera', 'Penang Hill', '升旗山'] };
for (const z of ZONES) { const s = STAGE[z.id], n = NAMES[z.id] || [z.id, z.id, '']; Object.assign(z, { name: s?.name || n[0], en: s?.en || n[1], zh: s?.zh ?? n[2] }); } // signs and captions always agree
const { stageAt } = LEVELS;
const mod = (a, n) => ((a % n) + n) % n;
const ZI = Object.fromEntries(ZONES.map((z, i) => [z.id, i]));
export const zoneAt = (S) => ZI[stageAt(Math.max(0, S)).stage.zone];

class Quads { // textured quads, corners given as the viewer sees them
  constructor(tw = 512, th = 640) { this.p = []; this.u = []; this.tw = tw; this.th = th; }
  q(bl, br, tr, tl, [x, y, w, h]) {
    this.p.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
    const a = x / this.tw, b = (x + w) / this.tw, c = 1 - (y + h) / this.th, d = 1 - y / this.th;
    this.u.push(a, c, b, c, b, d, a, c, b, d, a, d); return this;
  }
  build(tint = [1, 1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.p.map((_, i) => tint[i % 3]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); return g; }
}
// s = +1 right side of the road, -1 left
function houseGeo(s, tall, tint, rolled) {
  const k = new Quads(), h = W / 2, X = (d) => s * (FRONT + d), L = -s * h, Rr = s * h, T = H2 + tall;
  const face = (d, y0, y1, r, a = L, b = Rr) => k.q([X(d), y0, a], [X(d), y0, b], [X(d), y1, b], [X(d), y1, a], r);
  const back = (x0, x1, y0, y1, z, r) => k.q([Math.min(x0, x1), y0, z], [Math.max(x0, x1), y0, z], [Math.max(x0, x1), y1, z], [Math.min(x0, x1), y1, z], r); // faces the camera
  face(0, H1, T, R.up); face(DEEP, 0.2, H1, R.ground);
  k.q([X(DEEP), H1, L], [X(DEEP), H1, Rr], [X(0), H1, Rr], [X(0), H1, L], R.dark);
  k.q([X(0), 0.2, L], [X(0), 0.2, Rr], [X(DEEP), 0.2, Rr], [X(DEEP), 0.2, L], R.floor); face(0, 0, 0.2, R.trim);
  back(X(DEEP), X(9), 0, T, h, R.plaster); back(X(0), X(DEEP), H1, T, h, R.plaster);
  k.q([X(-0.5), T - 0.1, L], [X(-0.5), T - 0.1, Rr], [X(4.5), T + 2.1, Rr], [X(4.5), T + 2.1, L], R.roof); back(X(0), X(4.5), T, T + 0.9, h, R.plaster);
  for (const z of [-h + 0.28, h - 0.28]) { face(0, 0.2, H1, R.trim, z - s * 0.28, z + s * 0.28); back(X(0), X(0.56), 0.2, H1, z + 0.28, R.trim); }
  // five-foot-way awning: sloped cloth, front valance and triangular ends, so neighbours meet cleanly
  const A = 0.985, lo = H1 - 0.35, hi = H1 + 0.25, w1 = (z) => { const p = [[X(-1.0), lo, z], [X(0), lo, z], [X(0), hi, z], [X(-1.0), lo, z]]; s > 0 ? k.q(...p, R.awn) : k.q(p[1], p[0], p[0], p[2], R.awn); };
  if (rolled) { face(-0.2, H1 - 0.02, hi, R.awn, L * A, Rr * A); back(Math.min(X(-0.2), X(0)), Math.max(X(-0.2), X(0)), H1 - 0.02, hi, h * A, R.awn); } else {
  k.q([X(-1.0), lo, L * A], [X(-1.0), lo, Rr * A], [X(0), hi, Rr * A], [X(0), hi, L * A], R.awn); face(-1.0, lo - 0.24, lo, R.awn, L * A, Rr * A); w1(h * A); }
  for (let i = 0; i < 3; i++) { const z = (i - 1) * 2.03; for (const e of [-0.68, 0.68]) back(X(-0.42), X(0), H1 + 2.4, H1 + 4.2, z + e, R.shutter); } // open shutters stick out
  return k.build(tint);
}

// the walls you never see in a row: both ends and the back, with windows. For houses at a junction
function sidesGeo(s, tint) {
  const k = new Quads(), h = W / 2 + 0.02, a = FRONT + 0.6, b = FRONT + 9, m = (a + b) / 2, X = (x) => s * x;
  const end = (z, d) => { for (const [x0, x1] of [[a, m], [m, b]]) { const l = d * s > 0 ? x0 : x1, r = d * s > 0 ? x1 : x0; k.q([X(l), H1 + 0.3, z], [X(r), H1 + 0.3, z], [X(r), H2 - 0.2, z], [X(l), H2 - 0.2, z], R.up); } k.q([X(d * s > 0 ? m + 0.4 : b - 0.6), 0.15, z], [X(d * s > 0 ? b - 0.6 : m + 0.4), 0.15, z], [X(d * s > 0 ? b - 0.6 : m + 0.4), H1 - 0.3, z], [X(d * s > 0 ? m + 0.4 : b - 0.6), H1 - 0.3, z], R.ground); };
  end(h, 1); end(-h, -1); const x = X(b + 0.02), L = s * h; k.q([x, 0, L], [x, 0, -L], [x, H2, -L], [x, H2, L], R.plaster).q([x + s * 0.02, H1, L], [x + s * 0.02, H1, -L], [x + s * 0.02, H2 - 0.2, -L], [x + s * 0.02, H2 - 0.2, L], R.up);
  const p = s > 0 ? b : FRONT, q = s > 0 ? FRONT : b; k.q([X(p), 0, -h + 0.03], [X(q), 0, -h + 0.03], [X(q), H2, -h + 0.03], [X(p), H2, -h + 0.03], R.plaster);
  return k.build(tint);
}
// name board over the shop and the blade that hangs over the pavement; uv is the whole cell
function boardGeo(s, tall) { const k = new Quads(1, 1), T = H2 + tall, y = (v) => H1 + (T - H1) * (1 - v / 400), z = (v) => -s * W / 2 + s * W * (v / 384), d = s * (FRONT - 0.04); return k.q([d, y(390), z(28)], [d, y(390), z(356)], [d, y(338), z(356)], [d, y(338), z(28)], [0, 0, 1, 1]).build(); }
function bladeGeo(s) { const a = Math.min(s * (FRONT - 1.42), s * (FRONT - 0.1)), b = Math.max(s * (FRONT - 1.42), s * (FRONT - 0.1)); return new Quads(1, 1).q([a, 4.3, 1.9], [b, 4.3, 1.9], [b, 8.0, 1.9], [a, 8.0, 1.9], [0, 0, 1, 1]).build(); }

// Street furniture. x = 0 is the middle of the pavement, s points away from the road. Nothing may reach the road (x * s < -0.9).
const stool = (b, x, z, c = '#e23b2e') => { b.cyl(0.19, 0.4, x, 0.2, z, c, 'y', 10, 0.14); b.cyl(0.18, 0.05, x, 0.42, z, c, 'y', 10); };
const tissue = (b, x, y, z) => { b.box(0.2, 0.1, 0.13, x, y + 0.05, z, '#3aa05a'); b.box(0.08, 0.06, 0.03, x, y + 0.12, z, '#fffaf0'); };
const bowl = (b, x, y, z, soup) => { b.cyl(0.08, 0.08, x, y + 0.04, z, '#fff6e6', 'y', 10, 0.14); b.cyl(0.115, 0.02, x, y + 0.08, z, soup, 'y', 10); };
const cup = (b, x, y, z) => { b.cyl(0.1, 0.02, x, y + 0.01, z, '#fff6e6', 'y', 10); b.cyl(0.055, 0.09, x, y + 0.06, z, '#fff6e6', 'y', 8, 0.07); b.cyl(0.058, 0.01, x, y + 0.105, z, '#2b1710', 'y', 8); };
const meja = (b, x, z, top = '#f4efe6') => { b.cyl(0.5, 0.06, x, 0.72, z, top, 'y', 16); b.cyl(0.07, 0.68, x, 0.36, z, '#4a3a38'); b.cyl(0.26, 0.05, x, 0.03, z, '#4a3a38', 'y', 10); };
// cart: steel top, side box, canopy and an uncle or auntie cooking behind it, facing the camera
function cart(b, s, c, who, top) {
  b.box(1.35, 0.72, 0.85, 0, 0.62, 0, c); b.box(1.46, 0.07, 0.98, 0, 1.0, 0, '#d5dade'); b.box(1.2, 0.05, 0.06, 0, 0.72, 0.44, '#d5dade'); for (const x of [-0.45, 0.45]) b.cyl(0.2, 0.08, x, 0.2, 0.38, '#24262e', 'z', 12);
  for (const x of [-0.66, 0.66]) b.cyl(0.03, 1.8, x, 1.9, -0.34, '#aeb6bc', 'y', 6); b.box(1.6, 0.07, 1.25, 0, 2.86, 0, '#cfd6da'); b.box(1.62, 0.09, 0.1, 0, 2.83, 0.62, c);
  addPerson(b, { x: s * 0.12, y: 0.12, z: -0.75, style: who, pose: 'cook', scale: 1.12 }); b.cyl(0.13, 0.5, s * 0.52, 0.25, -0.75, '#e9b23a', 'y', 10); top(b);
}
const wok = (b, x, z, c) => { b.cyl(0.2, 0.14, x, 1.1, z, '#2b2830', 'y', 14, 0.33); b.cyl(0.28, 0.03, x, 1.17, z, c, 'y', 14); for (let i = 0; i < 5; i++) b.ball(0.05, x + Math.cos(i * 1.3) * 0.16, 1.2, z + Math.sin(i * 1.3) * 0.13, i % 2 ? '#f58f6b' : '#6fae4a', 0); };
const pot = (b, x, z, c, r = 0.22) => { b.cyl(r, 0.36, x, 1.2, z, '#b9c1c7', 'y', 14); b.cyl(r * 0.88, 0.02, x, 1.39, z, c, 'y', 14); };
export const PROP = {
  lamp(b, s) { b.cyl(0.07, 5.4, 0, 2.7, 0, '#24413c'); b.cyl(0.16, 0.5, 0, 0.25, 0, '#24413c'); b.box(1.2, 0.08, 0.08, -s * 0.55, 5.6, 0, '#24413c'); b.cyl(0.07, 0.6, 0, 5.4, 0, '#24413c'); b.cyl(0.24, 0.3, -s * 1.0, 5.72, 0, '#fff0c0', 'y', 8, 0.14); },
  plants(b) { for (const [x, z, c] of [[0, -0.5, '#3d8a4f'], [0.1, 0.2, '#5aa05a'], [-0.1, 0.9, '#2f7a4a']]) { b.cyl(0.24, 0.4, x, 0.2, z, '#b5553a', 'y', 8, 0.3); b.ball(0.36, x, 0.72, z, c, 1); b.ball(0.1, x + 0.2, 0.95, z + 0.16, '#f58fb0', 1); } },
  // --- hawkers (lightbox text comes from the sign atlas, see LIT)
  ckt(b, s) { cart(b, s, '#c9372c', 'uncle', (k) => { wok(k, -0.2, 0.1, '#8a5030'); for (let i = 0; i < 6; i++) k.orb(0.06, 0.075, 0.06, 0.34 + (i % 3) * 0.12, 1.1, -0.12 + Math.floor(i / 3) * 0.14, '#cfe3e0', 6); k.box(0.3, 0.16, 0.24, 0.45, 1.12, 0.3, '#3d8a4f'); }); },
  hokkien(b, s) { cart(b, s, '#a8322e', 'auntie', (k) => { pot(k, -0.38, 0, '#d8482a', 0.26); pot(k, 0.2, -0.1, '#c98f4a'); bowl(k, 0.05, 1.04, 0.32, '#d8482a'); bowl(k, 0.38, 1.04, 0.3, '#d8482a'); }); },
  curry(b, s) { cart(b, s, '#d1702f', 'auntie', (k) => { pot(k, -0.35, 0, '#f0a13a', 0.26); pot(k, 0.22, -0.05, '#f6e4c0'); bowl(k, 0.1, 1.04, 0.33, '#f0a13a'); k.cyl(0.07, 0.1, 0.5, 1.09, 0.3, '#a3221c', 'y', 8); }); },
  wantan(b, s) { cart(b, s, '#2f7f74', 'boss', (k) => { pot(k, -0.3, 0, '#e8dcc0', 0.24); for (let i = 0; i < 4; i++) k.orb(0.07, 0.2, 0.06, 0.08 + i * 0.16, 1.75, -0.2, '#9a2f22', 7); k.box(0.7, 0.03, 0.03, 0.3, 1.98, -0.2, '#8f979f'); bowl(k, 0.25, 1.04, 0.3, '#7a4a28'); }); },
  koaykak(b, s) { cart(b, s, '#8a4a2c', 'nenek', (k) => { k.cyl(0.5, 0.06, 0, 1.08, 0, '#2b2830', 'y', 16); for (let i = 0; i < 12; i++) k.box(0.1, 0.07, 0.1, Math.cos(i * 2.4) * 0.09 * Math.sqrt(i + 1), 1.14, Math.sin(i * 2.4) * 0.08 * Math.sqrt(i + 1), i % 3 ? '#8a5030' : '#e9d3a0', 0, i, 0); }); },
  apom(b, s) { cart(b, s, '#e0a23a', 'makcik', (k) => { for (let i = 0; i < 4; i++) { k.cyl(0.13, 0.1, -0.45 + i * 0.3, 1.1, 0.12, '#33303a', 'y', 10, 0.15); k.cyl(0.11, 0.02, -0.45 + i * 0.3, 1.16, 0.12, '#f3cf82', 'y', 10); } k.cyl(0.13, 0.26, 0.5, 1.16, -0.2, '#5aa9c9', 'y', 10); }); },
  lok(b, s) { cart(b, s, '#b8246e', 'hawker', (k) => { pot(k, 0, 0, '#d9b98a', 0.24); for (let i = 0; i < 10; i++) { const x = -0.6 + i * 0.13; if (Math.abs(x) < 0.26) continue; k.cyl(0.012, 0.42, x, 1.24, 0.24, '#e9d3a0', 'y', 4); k.ball(0.055, x, 1.42, 0.24, ['#f0913a', '#fff3dc', '#e0533d', '#6fae4a'][i % 4], 1); } }); },
  // chendol: nobody sits, everybody stands on the pavement and slurps
  cendol(b, s) { cart(b, s, '#2f8f4a', 'hawker', (k) => { k.box(0.36, 0.3, 0.36, -0.42, 1.19, 0, '#dff3f8'); k.cyl(0.17, 0.3, 0.05, 1.19, 0, '#b9c1c7', 'y', 12); k.cyl(0.15, 0.02, 0.05, 1.35, 0, '#5fbf4a', 'y', 12); k.cyl(0.13, 0.26, 0.45, 1.17, 0, '#5a2f1a', 'y', 12); }); for (const [x, z, st] of [[-s * 0.35, 1.25, 'student'], [s * 0.5, 1.55, 'tourist'], [s * 0.2, 2.35, 'auntie']]) { addPerson(b, { x, z, ry: 0.5 * s, style: st }); bowl(b, x + 0.1, 0.62, z + 0.36, '#e9f3d8'); } },
  laksa(b, s) { cart(b, s, '#1f7f74', 'makcik', (k) => { pot(k, -0.3, 0, '#b8562c', 0.27); bowl(k, 0.2, 1.04, 0.2, '#b8562c'); bowl(k, 0.5, 1.04, 0.2, '#b8562c'); k.ball(0.09, 0.4, 1.12, -0.15, '#e85a8a', 1); k.ball(0.06, 0.2, 1.1, -0.2, '#6fae4a', 1); }); addPerson(b, { x: s * 0.45, z: 1.5, ry: s, style: 'student' }); },
  // nasi kandar: the queue is the landmark
  kandar(b, s) { cart(b, s, '#2b6d3f', 'boss', (k) => { for (let i = 0; i < 4; i++) { k.box(0.28, 0.08, 0.3, -0.5 + i * 0.33, 1.08, 0.1, '#b9c1c7'); k.box(0.24, 0.04, 0.26, -0.5 + i * 0.33, 1.12, 0.1, ['#b5441f', '#d98a2a', '#6b2a17', '#8a9a3a'][i]); } }); ['tourist', 'student', 'tourist', 'uncle'].forEach((st, i) => addPerson(b, { x: s * (0.05 + (i % 2) * 0.12), z: 1.15 + i * 0.72, ry: Math.PI + 0.3 * s, style: st })); },
  rojak(b, s) { cart(b, s, '#7b3f8f', 'hawker', (k) => { for (let i = 0; i < 9; i++) k.box(0.24, 0.13, 0.2, -0.45 + (i % 3) * 0.42, 1.1, -0.25 + Math.floor(i / 3) * 0.25, ['#e0913a', '#c9562f', '#f3cf82'][i % 3], 0, i, 0); }); },
  tst(b, s) { b.box(1.3, 0.8, 0.7, 0, 0.4, 0, '#8a2f2a'); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { b.box(0.36, 0.24, 0.36, -0.42 + i * 0.42, 0.92 + j * 0.25, 0.05, j ? '#ffd25c' : '#e23b2e'); b.box(0.2, 0.12, 0.02, -0.42 + i * 0.42, 0.92 + j * 0.25, 0.24, '#fff6e6'); } addPerson(b, { x: s * 0.1, y: 0.1, z: -0.7, style: 'nenek', scale: 1.1 }); addPerson(b, { x: s * 0.4, z: 1.2, ry: Math.PI - 0.5, style: 'tourist' }); for (const x of [-0.7, 0.7]) b.cyl(0.03, 2.8, x, 1.4, -0.3, '#aeb6bc', 'y', 6); },
  // --- people at tables
  meja1(b, s) { meja(b, 0, 0); for (const [z, st] of [[0.82, 'boss'], [-0.82, 'uncle']]) { stool(b, 0, z); addPerson(b, { x: 0, z, ry: z > 0 ? Math.PI * 0.72 * -s : s * 0.3, style: st, pose: 'sit' }); } cup(b, -0.18, 0.75, 0.12); cup(b, 0.2, 0.75, -0.1); tissue(b, 0.04, 0.75, 0.24); b.box(0.42, 0.012, 0.3, -0.05, 0.76, -0.24, '#e8e4da', 0, 0.4, 0); },
  meja2(b, s) { meja(b, 0, 0.1, '#e23b2e'); for (const [z, st] of [[1.0, 'student'], [-0.75, 'auntie']]) { stool(b, 0, z, '#2f6fb5'); addPerson(b, { x: 0, z, ry: z > 0 ? Math.PI * 0.72 * -s : s * 0.3, style: st, pose: 'sit' }); } bowl(b, -0.15, 0.75, 0.25, '#d8482a'); bowl(b, 0.16, 0.75, -0.12, '#f0a13a'); tissue(b, 0.24, 0.75, 0.24); stool(b, s * 0.62, 0.15, '#2f6fb5'); },
  // five-foot way: uncle in singlet on a plastic chair reading the paper, kopi-o in a plastic bag hanging off the chair
  uncle(b, s) { const x = s * 1.35, c = '#d9d4c8'; b.box(0.56, 0.07, 0.52, x, 0.42, 0, c); b.box(0.56, 0.6, 0.07, x, 0.74, -0.27, c); for (const q of [-0.24, 0.24]) for (const z of [-0.2, 0.2]) b.cyl(0.03, 0.42, x + q, 0.21, z, c, 'y', 5); addPerson(b, { x, z: 0.04, ry: -s * 0.35, style: 'uncle', pose: 'sit' }); b.box(0.5, 0.36, 0.02, x - s * 0.1, 0.78, 0.42, '#f1ede2', -0.3, -s * 0.35); for (let i = 0; i < 3; i++) b.box(0.4, 0.03, 0.03, x - s * 0.1, 0.68 + i * 0.09, 0.45 - i * 0.027, '#8f8a86', -0.3, -s * 0.35); b.orb(0.08, 0.13, 0.08, x - s * 0.36, 0.42, 0.24, '#5a2f1a', 7); b.box(0.02, 0.16, 0.02, x - s * 0.36, 0.6, 0.24, '#e23b2e'); b.orb(0.16, 0.05, 0.3, x - s * 0.5, 0.05, 0.3, '#2f6fb5', 7); },
  tourists(b, s) { addPerson(b, { x: 0.05, z: 0.4, ry: Math.PI * 0.8 * s, style: 'tourist' }); b.box(0.24, 0.16, 0.12, 0.05 + s * 0.16, 0.72, 0.1, '#24262e'); addPerson(b, { x: s * 0.4, z: -0.9, ry: -0.3 * s, style: 'student', pose: 'wave' }); addPerson(b, { x: -s * 0.1, z: -1.5, ry: 0.4 * s, style: 'tourist', shirt: '#f0c65a' }); },
  aunties(b, s) { addPerson(b, { x: 0, z: 0.4, ry: 2.4 * s, style: 'auntie' }); addPerson(b, { x: s * 0.42, z: -0.3, ry: -0.7 * s, style: 'nenek' }); b.box(0.24, 0.3, 0.14, -s * 0.32, 0.22, 0.45, '#e23b2e'); b.box(0.22, 0.26, 0.13, s * 0.75, 0.2, -0.2, '#8fd0e8'); },
  // red pavement altar: joss sticks, oranges, three giant joss behind
  altar(b, s) { const x = s * 0.55; b.box(0.62, 0.5, 0.5, x, 0.25, 0, '#c4202c'); b.box(0.66, 0.62, 0.36, x, 0.82, -0.08, '#c4202c'); b.box(0.46, 0.42, 0.06, x, 0.8, 0.1, '#ffc93c'); b.box(0.82, 0.08, 0.56, x, 1.17, -0.04, '#2f8f5a', 0.1); b.box(0.86, 0.06, 0.1, x, 1.24, 0.2, '#ffc93c'); b.cyl(0.09, 0.12, x, 0.56, 0.18, '#d9a53a', 'y', 8); for (const q of [-0.03, 0, 0.03]) { b.cyl(0.008, 0.3, x + q, 0.76, 0.18, '#b5553a', 'y', 4); b.ball(0.014, x + q, 0.92, 0.18, '#ff8a3a', 0); } for (const q of [-0.2, 0.2]) b.ball(0.07, x + q, 0.57, 0.18, '#f08a24', 1); for (let i = 0; i < 3; i++) { b.cyl(0.045, 2.0 + i * 0.12, x + (i - 1) * 0.2, 1.0, -0.55, ['#e23b2e', '#ffc93c', '#e85a8a'][i], 'y', 7); } },
  tree(b) { b.cyl(0.2, 3.4, 0, 1.7, 0, '#6b4a35', 'y', 7, 0.13); for (const [x, y, z, r] of [[0, 5.4, 0, 1.5], [0.5, 4.8, 0.8, 1.0], [-0.1, 5.0, -0.8, 1.1]]) b.ball(r, x, y, z, y > 5.2 ? '#5aa05a' : '#3d8a4f', 1); b.cyl(0.1, 1.6, 0, 3.7, 0, '#6b4a35', 'y', 6, 0.08); },
  bench(b, s) { b.box(0.62, 0.09, 1.7, 0, 0.46, 0, '#9a6538'); for (const z of [-0.66, 0.66]) b.box(0.5, 0.42, 0.12, 0, 0.21, z, '#4a3a38'); b.orb(0.15, 0.15, 0.32, 0, 0.64, 0.05, '#f0913a', 8); b.ball(0.15, 0, 0.8, 0.36, '#f0913a', 1); for (const q of [-0.07, 0.07]) b.box(0.05, 0.1, 0.04, q, 0.95, 0.36, '#f0913a'); b.cyl(0.03, 0.34, 0.1, 0.7, -0.36, '#f0913a', 'y', 5); },
  // bus stop with a queue, and a phone-staring student
  halt(b, s) { b.box(1.2, 0.1, 3.4, s * 0.1, 2.72, 0, '#2f6fb5'); for (const z of [-1.5, 1.5]) b.cyl(0.05, 2.7, s * 0.55, 1.35, z, '#c8ced3', 'y', 6); b.box(0.06, 1.3, 2.8, s * 0.6, 1.5, 0, '#bfe0ea'); b.box(0.4, 0.08, 2.4, s * 0.35, 0.46, 0, '#e0a23a'); addPerson(b, { x: s * 0.32, z: -0.7, ry: -s * 0.8, style: 'nenek', pose: 'sit' }); addPerson(b, { x: 0, z: 0.8, ry: -0.2 * s, style: 'student' }); addPerson(b, { x: s * 0.1, z: 1.5, ry: 0.5 * s, style: 'makcik' }); },
  // roti man: bread tricycle, brass bell, crisps hanging in strips
  roti(b, s) { for (const [x, z] of [[-0.4, 0.5], [0.4, 0.5], [0, -1.1]]) { b.ring(0.27, 0.04, x, 0.3, z, '#24262e', 0, Math.PI / 2, 14); b.cyl(0.05, 0.1, x, 0.3, z, '#c8ced3', 'x', 8); } b.box(1.0, 0.95, 0.8, 0, 1.0, 0.45, '#e9e4d8'); b.box(0.9, 0.7, 0.04, 0, 1.05, 0.86, '#8a5a33'); for (let i = 0; i < 9; i++) b.orb(0.13, 0.09, 0.07, -0.28 + (i % 3) * 0.28, 0.82 + Math.floor(i / 3) * 0.23, 0.9, i % 2 ? '#e0a050' : '#c97b35', 7); b.box(1.2, 0.07, 1.0, 0, 1.55, 0.45, '#e0533d'); for (const x of [-0.55, 0.55]) for (let i = 0; i < 4; i++) b.box(0.04, 0.17, 0.16, x, 1.35 - i * 0.2, 0.8, ['#ffc93c', '#e85a8a', '#6fae4a', '#5fd0d8'][i]); b.cap(0.03, [0, 0.5, 0], [0, 0.85, -0.9], '#2f6fb5', 6); b.ball(0.07, 0.3, 1.66, 0.7, '#e0b040', 1); for (const x of [-0.5, 0.5]) b.cyl(0.025, 0.95, x, 2.0, 0.5, '#aeb6bc', 'y', 5); addPerson(b, { x: 0, y: 0.85, z: -0.8, style: 'hawker', pose: 'ride' }); },
  // Chingay practice in a side street: a giant flagpole balanced on somebody's forehead
  chingay(b, s) { addPerson(b, { x: 0, z: 0, ry: 0.4, style: 'student', shirt: '#e23b2e' }); addPerson(b, { x: 1.4, z: 0.3, ry: -1, style: 'uncle', pose: 'wave' }); addPerson(b, { x: -1.4, z: -0.4, ry: 1, style: 'student', shirt: '#ffc93c', pose: 'wave' }); b.cyl(0.07, 10, 0.05, 6.5, 0.3, '#c9a45a', 'y', 7, 0.04); for (let i = 0; i < 9; i++) b.box(0.42, 3.2 - i * 0.32, 0.05, s * (0.28 + i * 0.4), 9.6 - i * 0.13, 0.3 + Math.sin(i) * 0.08, i % 3 === 1 ? '#ffc93c' : '#e23b2e'); },
  hydrant(b) { b.cyl(0.14, 0.6, 0, 0.3, 0, '#e0533d'); b.ball(0.16, 0, 0.62, 0, '#e0533d', 1); b.box(0.5, 0.14, 0.14, 0, 0.42, 0, '#ffc23d'); },
  // stool and paint tin left out to "chope" the parking space
  chope(b, s) { stool(b, -s * 0.3, 0); b.cyl(0.2, 0.36, -s * 0.2, 0.18, 1.1, '#e8e4da', 'y', 10); b.cyl(0.025, 1.0, -s * 0.2, 0.75, 1.1, '#8a5a33', 'y', 5); b.box(0.3, 0.22, 0.02, -s * 0.2, 1.15, 1.12, '#fff6e6'); addPerson(b, { x: s * 0.35, z: 0.3, ry: -0.7 * s, style: 'boss' }); },
  fisher(b, s) { addPerson(b, { x: -0.45, z: 0, ry: -1.9, style: 'uncle' }); b.cap(0.02, [-0.7, 0.4, 0.1], [-2.4, 2.1, 0.5], '#8a5a33', 5); b.cyl(0.17, 0.32, -0.2, 0.16, 0.7, '#5aa9c9', 'y', 10); b.orb(0.05, 0.04, 0.16, -0.2, 0.34, 0.7, '#c9d2d8', 6); },
  // seafront and hill-foot
  casu(b, s) { b.cyl(0.17, 4.4, s * 0.3, 2.2, 0, '#6b4a35', 'y', 7, 0.1); for (const [y, r, x] of [[3.1, 1.25, 0.1], [4.1, 1.2, 0.3], [5.0, 1.05, 0], [5.9, 0.9, 0.2], [6.8, 0.7, 0.05], [7.6, 0.45, 0.12]]) b.ball(r, s * (0.6 + x), y, x - 0.1, y > 5.5 ? '#6f9a72' : '#557f62', 1); },
  palm(b, s) { b.cap(0.15, [s * 0.5, 0, 0], [s * 0.1, 6.2, 0.2], '#9a7a58', 7, 0.1); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.box(0.36, 0.07, 2.4, s * 0.1 + Math.sin(a) * 1.0, 6.05, 0.2 + Math.cos(a) * 1.0, i % 2 ? '#4f9a55' : '#3b8350', 0.42, a, 0); } for (const q of [-0.2, 0.2]) b.ball(0.17, s * 0.1 + q, 5.85, 0.4, '#8fae3e', 1); },
  brolly(b, s) { const x = s * 3.2, y = -0.75; b.cyl(0.05, 2.5, x, y + 1.25, 0, '#fff6e6', 'y', 6); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.box(0.62, 0.08, 1.15, x + Math.sin(a) * 0.62, y + 2.42, Math.cos(a) * 0.62, i % 2 ? '#fff6e6' : '#e0533d', 0.32, a, 0); } for (const z of [-0.9, 0.9]) { b.box(1.5, 0.14, 0.6, x, y + 0.3, z, '#5aa9c9'); } addPerson(b, { x: x + 0.2, y: y + 0.1, z: 1.7, ry: 0.6, style: 'tourist' }); },
  // hillside or garden where there is no shop: fence, bushes, tall trees behind
  green(b, s) { b.box(8.4, 0.2, W, s * 5.6, -0.06, 0, '#86ad62'); b.box(0.24, 0.55, W, s * 1.35, 0.2, 0, '#e6dccb'); for (let i = 0; i < 4; i++) b.ball(0.5, s * 2.1, 0.45, (i - 1.5) * 1.6, i % 2 ? '#4f9a55' : '#3b8350', 1); b.ball(0.16, s * 1.75, 0.95, 0.9, '#f58fb0', 1); for (const [x, z, r, c] of [[5, -1.4, 2.3, '#5f9d58'], [8.4, 1.4, 2.9, '#3c8052']]) { b.cyl(0.26, 4.2, s * x, 2.1, z, '#6b4a35', 'y', 7, 0.16); b.orb(r, r, r, s * x, 5.4 + r * 0.5, z, c, 11); b.ball(r * 0.6, s * (x - 1.1), 4.8, z + 0.9, '#74b065', 1); } },
  // night-market stall: striped tent, shirts on a rail
  tent(b, s) { const x = s * 1.9; for (const q of [-1.2, 1.2]) for (const z of [-1.3, 1.3]) b.cyl(0.04, 2.5, x + q, 1.25, z, '#c8ced3', 'y', 6); for (let i = 0; i < 6; i++) b.box(2.8, 0.1, 0.48, x, 2.6, -1.2 + i * 0.48, i % 2 ? '#fff6e2' : '#2f6fb5', 0, 0, s * -0.16); b.box(2.2, 0.8, 0.9, x, 0.4, -0.6, '#c4303a'); for (let i = 0; i < 6; i++) b.box(0.3, 0.52, 0.09, x - 0.95 + i * 0.38, 1.85, 0.9, ['#ffc93c', '#e85a8a', '#5fd0d8', '#fff6e2', '#4f9a55', '#e0533d'][i]); b.box(2.4, 0.04, 0.04, x, 2.14, 0.9, '#c8ced3'); addPerson(b, { x, z: -1.35, ry: -s * 0.5, style: 'hawker' }); b.orb(0.14, 0.17, 0.14, x, 2.3, 0, '#ffe9a8', 8); },
  // wet-market table: crates of greens, chillies and oranges
  pasar(b, s) { for (let i = 0; i < 3; i++) { b.box(0.92, 0.5, 0.8, s * 0.2, 0.25, (i - 1) * 0.95, '#a9743f'); for (let j = 0; j < 6; j++) b.ball(0.13, s * 0.2 - 0.28 + (j % 3) * 0.28, 0.58, (i - 1) * 0.95 - 0.16 + (j > 2 ? 0.32 : 0), ['#5fa04a', '#e23b2e', '#f0913a'][i], 1); } addPerson(b, { x: s * 1.0, z: 0, ry: -s * 1.2, style: 'auntie', pose: 'wave' }); b.cyl(0.04, 2.3, s * 0.75, 1.15, -1.2, '#c8ced3', 'y', 6); b.box(1.7, 0.09, 3, s * 0.35, 2.34, 0, '#e0533d', 0, 0, s * 0.12); },
  // side-street scenes, placed inside junction mouths
  durian(b, s) { b.box(2.2, 0.16, 4.4, 0, 0.92, 0, '#4a4a54'); b.box(2.0, 1.5, 1.4, 0, 1.45, -2.8, '#2f6fb5'); b.box(1.8, 0.6, 0.1, 0, 1.9, -2.08, '#24303a'); for (const x of [-1, 1]) for (const z of [-2.7, 1.2]) b.cyl(0.42, 0.26, x, 0.42, z, '#24262e', 'x', 14); for (const x of [-1.06, 1.06]) b.box(0.08, 0.5, 4.3, x, 1.24, 0, '#2f6fb5');
    for (let i = 0; i < 30; i++) { const x = (hash(i) - 0.5) * 1.7, z = hash(i + 40) * 3.8 - 1.8; b.orb(0.21, 0.24, 0.21, x, 1.2 + hash(i + 80) * 0.5, z, i % 3 ? '#8f9a3a' : '#a8a044', 7); } for (const x of [-1, 1]) b.cyl(0.03, 2, x, 2, 1.9, '#aeb6bc', 'y', 5); addPerson(b, { x: 0.9, z: 3.0, ry: -0.4, style: 'boss', pose: 'cook', scale: 1.1 }); meja(b, -0.6, 3.6, '#e23b2e'); for (let i = 0; i < 3; i++) b.orb(0.13, 0.1, 0.16, -0.75 + i * 0.17, 0.82, 3.6, '#ffd25c', 6); stool(b, -1.3, 3.6); stool(b, -0.6, 4.4); addPerson(b, { x: -1.3, z: 3.6, ry: 1.2, style: 'uncle', pose: 'sit' }); },
  // Hungry Ghost month getai: the front row of red chairs stays empty, it is reserved
  getai(b, s) { b.box(7, 0.9, 3, 0, 0.45, 0, '#c4202c'); for (let i = 0; i < 9; i++) b.box(0.78, 0.5, 0.04, -3.1 + i * 0.78, 0.6, 1.53, i % 2 ? '#ffc93c' : '#e85a8a'); b.box(7, 3.6, 0.1, 0, 2.7, -1.45, '#7b2f9a'); for (let i = 0; i < 7; i++) b.cyl(0.3, 0.06, -3 + i, 3.1 + (i % 2) * 0.5, -1.36, ['#ffc93c', '#5fd0d8', '#ff7ab0'][i % 3], 'z', 12); for (const x of [-3.4, 3.4]) b.box(0.16, 4.6, 0.16, x, 2.3, 1.4, '#ffc93c'); b.box(7.4, 0.16, 3.2, 0, 4.7, 0, '#e23b2e'); addPerson(b, { x: 0, y: 0.9, z: 0.5, style: 'auntie', pose: 'wave', scale: 1.3, shirt: '#ff5a9e' }); b.cyl(0.02, 1, 0.3, 1.5, 0.95, '#24262e', 'y', 5);
    const chair = (x, z) => { b.box(0.42, 0.06, 0.4, x, 0.42, z, '#e23b2e'); b.box(0.42, 0.44, 0.05, x, 0.68, z + 0.2, '#e23b2e'); for (const q of [-0.17, 0.17]) b.box(0.05, 0.42, 0.36, x + q, 0.21, z, '#c4202c'); }; for (let i = 0; i < 6; i++) { chair(-2.6 + i * 1.04, 3); chair(-2.6 + i * 1.04, 4.5); if (i % 2) addPerson(b, { x: -2.6 + i * 1.04, z: 4.4, ry: Math.PI, style: ['uncle', 'nenek', 'auntie'][i >> 1], pose: 'sit' }); } },
  // black spaghetti overhead: a pole, sagging lines along the street and one set across it
  wires(b, s) { const X = s * 6.35, c = '#2d2a35', n = 6, L = W * 5; b.cyl(0.11, 8.6, X, 4.3, W / 2, '#8d857c', 'y', 7, 0.09); b.box(1.3, 0.09, 0.09, X, 8.2, W / 2, '#6a5f58'); b.cyl(0.2, 0.55, X + s * 0.1, 7.2, W / 2, '#9aa0a6', 'y', 8);
    for (const [dx, y, sag] of [[-0.5, 8.2, 0.7], [0, 8.2, 0.95], [0.5, 8.2, 0.6], [0.05, 7.5, 1.0], [-0.05, 7.3, 0.85]]) for (let i = 0; i < n; i++) { const f = (t) => [X + dx, y - sag * 4 * t * (1 - t), W / 2 - L * t]; b.cap(0.022, f(i / n), f((i + 1) / n), c, 3); }
    for (let i = 0; i < 6; i++) { const f = (t) => [X * (1 - 2 * t), 8.1 - 0.5 * 4 * t * (1 - t), W / 2 - 1.5 * t]; b.cap(0.022, f(i / 6), f((i + 1) / 6), c, 3); } },
  // --- Bayan Lepas: grass, a clipped hedge, rain trees, factories
  lawn(b, s) { b.box(34, 0.2, W, s * 17.8, -0.06, 0, '#8fb866'); b.rbox(0.62, 0.62, W - 0.5, s * 1.5, 0.32, 0, '#4f9a55', 0.2); b.ball(0.13, s * 1.36, 0.68, 1.3, '#f58fb0', 0); b.ball(0.13, s * 1.36, 0.68, -1.6, '#ffc93c', 0); },
  rain(b, s) { const x = s * 3.7; b.cap(0.34, [x, 0, 0], [x + s * 0.2, 3.4, 0.1], '#7a5a44', 8, 0.26); for (const [dx, y, z] of [[-1.9, 6.2, 0.7], [1.8, 6.3, -0.8], [0.2, 6.5, 1.9], [0.3, 6.4, -2]]) b.cap(0.17, [x + s * 0.2, 3.2, 0.1], [x + dx, y, z], '#7a5a44', 6, 0.09); // umbrella crown: flat clouds of leaves
    for (const [dx, y, z, w, h, c] of [[0, 7.2, 0, 3.3, 1.05, '#4f9a55'], [-1.7, 6.7, 1.3, 1.9, 0.75, '#3f8a4c'], [1.9, 6.8, -1.3, 2.1, 0.8, '#3f8a4c'], [0.6, 7.7, -0.5, 2.0, 0.7, '#76b565']]) b.orb(w, h, w * 0.95, x + dx * s, y, z, c, 10); },
  kilang(b, s) { const L = W * 4, z0 = W / 2 - 1.2, X = s * 15, c = '#f1ece0', d = '#dfe5e6'; b.box(34, 0.2, W * 5, s * 17.8, -0.06, -W * 2, '#c9c4bb'); // yard; then hall with saw-tooth roof, office front, loading doors, fence
    b.box(13, 7, L, X, 3.6, z0 - L / 2, d); b.box(13.1, 0.9, L + 0.1, X, 5.6, z0 - L / 2, '#2a9d8f'); for (let i = 0; i < 4; i++) { const z = z0 - W * (i + 0.5); b.box(12.6, 0.22, W * 1.04, X, 8.1, z, '#b9c6cc', 0.34); b.box(12.6, 1.9, 0.12, X, 8.0, z + W * 0.48, '#7fa3b8'); }
    b.box(8.4, 4.6, 5, s * 8.2, 2.4, z0 - 3.4, c); b.box(8.6, 0.3, 5.3, s * 8.2, 4.8, z0 - 3.4, '#fffaf0'); for (const y of [1.6, 3.5]) { b.box(7.4, 1.0, 0.1, s * 8.2, y, z0 - 0.87, '#5f87a0'); b.box(0.1, 1.0, 4.2, s * 3.97, y, z0 - 3.4, '#5f87a0'); }
    for (let i = 0; i < 3; i++) { const z = z0 - 9.5 - i * 5.4; b.box(0.14, 3.2, 3.6, s * 8.46, 1.7, z, '#8fa3ad'); for (const y of [0.9, 1.7, 2.5]) b.box(0.18, 0.06, 3.6, s * 8.44, y, z, '#6f838d'); b.box(1.6, 0.16, 4.2, s * 7.8, 3.6, z, '#e0a23a'); }
    b.rbox(2.4, 2.4, 6, s * 5.7, 1.5, z0 - 20.5, '#2f7fa8', 0.08); for (let i = 0; i < 5; i++) b.box(0.06, 2.1, 0.5, s * 4.47, 1.5, z0 - 18.4 - i * 1.05, '#266a8e');
    for (let i = 0; i <= 10; i++) b.cyl(0.04, 1.5, s * 1.5, 0.8, W / 2 - 0.2 - i * W * 0.49, '#aeb6bc', 'y', 5); for (const y of [0.5, 1.0, 1.5]) b.box(0.05, 0.05, W * 5, s * 1.5, y, -W * 2, '#c8ced3'); b.cyl(0.05, 6, s * 2.6, 3, z0 - 0.6, '#dfe5e6', 'y', 6); b.box(0.05, 0.75, 1.2, s * 2.6, 5.5, z0, '#2f6fb5'); },
  // --- Balik Pulau: grass right up to the kerb, houses on stilts, paddy, orchards, fruit by the road
  verge(b, s) { b.box(1.7, 0.1, W, s * 0.08, 0.02, 0, '#93b85c'); for (let i = 0; i < 7; i++) { const x = s * (hash(i + 3) * 1.1 - 0.4), z = (hash(i + 21) - 0.5) * W; b.cyl(0.09, 0.26, x, 0.18, z, i % 2 ? '#6fa04a' : '#aac96e', 'y', 4, 0.01); } b.ball(0.07, s * 0.5, 0.2, 1.1, '#fff3dc', 0); b.ball(0.07, -s * 0.1, 0.2, -1.9, '#ffc93c', 0); },
  kampung(b, s) { rumah(b, s, '#c98f5e', '#a8703f', '#2a9d8f'); }, kampung2(b, s) { rumah(b, s, '#9cc4b4', '#7ba595', '#fff3dc', 1); },
  padi(b, s) { b.box(38, 0.12, W, s * 19.8, -0.14, 0, '#8fb0a0'); b.box(38, 0.26, 0.5, s * 19.8, -0.02, W / 2 - 0.25, '#b08a5a'); b.box(0.6, 0.3, W, s * 1.15, 0, 0, '#b08a5a'); // water, bunds, then rows of young rice
    for (let i = 0; i < 9; i++) b.box(36.6, 0.3 + hash(i) * 0.08, 0.36, s * 20, 0.02, W / 2 - 0.95 - i * 0.62, i % 3 ? '#8cc152' : '#a9d468'); for (let i = 0; i < 16; i++) b.cyl(0.13, 0.5, s * (1.9 + (i % 4) * 0.8 + hash(i) * 0.3), 0.3, W / 2 - 1.1 - Math.floor(i / 4) * 1.5, i % 2 ? '#9fd05e' : '#7fb547', 'y', 4, 0.01); },
  bangau(b, s) { for (const [x, z, k] of [[4.4, 0.6, 1], [6.8, -1.2, 0.85]]) { const X = s * x; b.orb(0.17 * k, 0.17 * k, 0.32 * k, X, 0.86 * k, z, '#fffaf0', 8); b.cap(0.05 * k, [X, 0.95 * k, z + 0.24 * k], [X, 1.42 * k, z + 0.3 * k], '#fffaf0', 5); b.ball(0.085 * k, X, 1.46 * k, z + 0.33 * k, '#fffaf0', 1); b.cyl(0.03 * k, 0.24 * k, X, 1.44 * k, z + 0.5 * k, '#e0a23a', 'z', 4, 0.005); for (const q of [-0.06, 0.06]) b.cyl(0.018, 0.7 * k, X + q, 0.38 * k, z, '#4a3a38', 'y', 4); } }, // egrets
  kebun(b, s) { b.box(38, 0.2, W, s * 19.8, -0.06, 0, '#86a858'); for (let i = 0; i < 3; i++) { b.cyl(0.07, 1.2, s * 1.5, 0.6, (i - 1) * 2.1, '#8a6a4a', 'y', 5); } for (const y of [0.55, 1.0]) b.box(0.05, 0.05, W, s * 1.5, y, 0, '#a58a68'); // durian trees with fruit hanging off the branches
    for (const [x, z, r, c] of [[4.6, 0.4, 2.1, '#4a8a4a'], [10.4, -1.2, 2.6, '#3b7a45'], [17, 1, 3, '#4a8a4a']]) { b.cyl(0.24, 4.4, s * x, 2.2, z, '#7a5a44', 'y', 7, 0.15); b.ball(r, s * x, 4.4 + r * 0.7, z, c, 1); b.ball(r * 0.72, s * x, 4.4 + r * 1.55, z, '#6aa556', 1); } for (const [dx, y, z] of [[-1.1, 3.5, 1.3], [0.4, 3.2, 1.7], [1.2, 3.6, 0.9], [-0.3, 3.8, -1.1]]) { b.cyl(0.015, 0.5, s * (4.6 + dx), y + 0.4, z, '#7a5a44', 'y', 3); b.orb(0.24, 0.29, 0.24, s * (4.6 + dx), y, z, '#8f9a3a', 6); } },
  gerai(b, s) { for (const x of [-1.25, 1.25]) for (const z of [-0.9, 0.9]) b.cyl(0.06, 2.6, x, 1.3, z, '#8a5a33', 'y', 6); b.box(3.1, 0.12, 1.5, 0, 2.75, 0.62, '#c9a45a', 0.3); b.box(3.1, 0.12, 1.5, 0, 2.75, -0.62, '#b08d48', -0.3); b.box(2.5, 0.1, 1.1, 0, 0.72, 0.35, '#a9743f'); b.box(2.5, 0.62, 0.08, 0, 0.36, 0.86, '#8a5a33'); // attap hut: durian, rambutan, mangosteen
    for (let i = 0; i < 15; i++) b.orb(0.19, 0.22, 0.19, -1.0 + (i % 5) * 0.24, 0.94 + Math.floor(i / 10) * 0.26, 0.1 + (Math.floor(i / 5) % 2) * 0.36, i % 3 ? '#a3a63a' : '#8f9a3a', 6); for (let i = 0; i < 12; i++) b.ball(0.09, 0.4 + (i % 4) * 0.17, 0.85, 0.05 + Math.floor(i / 4) * 0.2, '#d8453a', 0); for (let i = 0; i < 6; i++) b.ball(0.09, 1.08, 0.85, -0.05 + i * 0.13, '#6b2f5a', 0); for (const x of [-0.9, -0.3]) { b.cyl(0.012, 0.6, x, 2.2, 0.8, '#7a5a44', 'y', 3); b.orb(0.17, 0.2, 0.17, x, 1.82, 0.8, '#a3a63a', 6); }
    addPerson(b, { x: 0.3, z: -0.5, ry: 0.2, style: 'makcik', pose: 'wave', scale: 1.1 }); addPerson(b, { x: -s * 0.9, z: 1.7, ry: Math.PI - 0.5, style: 'uncle' }); },
  // headland and jungle: a deep block of land with trees far out, where the sea stops or the hill comes down to the road
  grove(b, s) { b.box(38, 2.4, W, s * 19.8, -1.16, 0, '#7fa65a'); for (let i = 0; i < 4; i++) b.ball(0.55, s * 2.1, 0.5, (i - 1.5) * 1.6, i % 2 ? '#4f9a55' : '#3b8350', 1); for (const [x, z, r, c] of [[5, 1.2, 2.3, '#5f9d58'], [9.6, -1.6, 2.9, '#3c8052'], [15, 1.4, 3.2, '#5f9d58'], [22, -1, 3.8, '#3c8052'], [31, 1, 4.4, '#4f8f55']]) { b.cyl(0.26, 4.4, s * x, 2.2, z, '#6b4a35', 'y', 6, 0.16); b.ball(r, s * x, 4.6 + r * 0.6, z, c, 1); } },
};
Object.assign(PROP, ADD); // buildings and furniture of single areas: scenes.js
function rumah(b, s, wall, line, trim, zinc) { // wooden kampung house on stilts, steps and porch towards the road
  const X = s * 6.4, y0 = 1.05, c = zinc ? '#b9c6cc' : '#a8553c'; b.box(38, 0.2, W, s * 19.8, -0.06, 0, '#93b464'); for (const x of [-2.2, 0, 2.2]) for (const z of [-1.8, 1.8]) { b.cyl(0.13, y0, X + x, y0 / 2, z, '#7a5a44', 'y', 6); b.box(0.42, 0.16, 0.42, X + x, 0.1, z, '#cfc8bb'); }
  b.box(5, 2.5, 4.2, X, y0 + 1.25, 0, wall); b.box(6.6, 0.16, 4.5, X - s * 0.8, y0, 0, '#8a5a33'); for (let i = 0; i < 4; i++) { b.box(5.04, 0.05, 4.24, X, y0 + 0.5 + i * 0.55, 0, line); }
  for (const e of [-1, 1]) b.box(6.9, 0.16, 3.1, X - s * 0.55, y0 + 3.35, e * 1.32, c, e * 0.52); b.box(6.95, 0.18, 0.3, X - s * 0.55, y0 + 4.1, 0, trim); b.prof([[-2.1, y0 + 2.45], [2.1, y0 + 2.45], [0, y0 + 3.9]], 5, wall, X, 0);
  for (const x of [-1.3, 1.3]) { b.box(1.0, 1.1, 0.08, X + x, y0 + 1.45, 2.13, '#3a4a5a'); for (const q of [-0.72, 0.72]) b.box(0.42, 1.14, 0.1, X + x + q, y0 + 1.45, 2.16, trim); } b.box(0.1, 1.9, 1.0, X - s * 2.53, y0 + 1.0, 0.5, trim); for (const z of [-2.0, 2.0]) b.cyl(0.07, 2.5, X - s * 3.8, y0 + 1.25, z, trim, 'y', 6); b.box(0.08, 0.08, 2.4, X - s * 3.9, y0 + 0.75, -0.9, trim);
  for (let i = 0; i < 3; i++) b.box(0.4, 0.14, 1.1, X - s * (4.3 + i * 0.36), y0 - 0.22 - i * 0.3, 0.9, '#cfc8bb'); for (const [x, z, k] of [[2.1, 1.9, '#4f9a55'], [2.0, -2.1, '#3b8350']]) b.ball(0.45, s * x, 0.4, z, k, 1); b.ball(0.12, s * 1.9, 0.85, 2.1, '#e85a8a', 0);
  b.cap(0.14, [s * 11, 0, -1.4], [s * 10.2, 7.2, -1.1], '#9a7a58', 6, 0.1); for (let i = 0; i < 7; i++) { const a = i * 0.9; b.box(0.36, 0.07, 2.4, s * 10.2 + Math.sin(a), 7.05, -1.1 + Math.cos(a), i % 2 ? '#4f9a55' : '#3b8350', 0.42, a, 0); }
}
// stall -> [lightbox art, x, z, [panel x, y, z, width]]
const LIT = Object.fromEntries(['ckt', 'hokkien', 'curry', 'wantan', 'koaykak', 'apom', 'lok', 'cendol', 'laksa', 'kandar', 'rojak', 'tst', 'roti'].map((k) => [k, [k, 5.98, 0, [0, 2.52, 0.7, 1.55]]]));
LIT.durian = ['durian', 9.4, -W * 0.7, [0, 3.1, 1.95, 2.6]]; LIT.getai = ['getai', 11.4, -W * 0.9, [0, 4.3, 1.66, 3.4]]; LIT.gerai = ['durian', 7.9, 0, [0, 2.95, 1.5, 1.9]];
// what each street puts on its pavement
const PAVE = {
  armenian: ['trishaw', 'tourists', 'plants', 'meja1', 'uncle', 'tst', 'bench', 'altar', 'roti', 'tourists', 'apom'],
  pantai: ['tree', 'uncle', 'moto', 'roti', 'tree', 'aunties', 'chope', 'hydrant', 'tree', 'plants'],
  weld: ['moto', 'uncle', 'hokkien', 'meja1', 'chope', 'altar', 'aunties', 'roti', 'moto'],
  penang: ['cendol', 'kandar', 'aunties', 'moto', 'rojak', 'uncle', 'chope', 'halt', 'laksa', 'cendol'],
  gurney: ['tourists', 'rojak', 'bench', 'uncle', 'laksa', 'moto', 'aunties', 'lok'], ferringhi: ['tent', 'tourists', 'moto', 'tent', 'plants', 'tent'], hill: ['aunties', 'plants', 'moto', 'uncle', 'cendol'],
  airitam: ['pasar', 'curry', 'aunties', 'moto', 'pasar', 'uncle', 'laksa', 'chope', 'altar', 'pasar', 'plants'],
  chulia: ['ckt', 'meja2', 'wantan', 'meja1', 'curry', 'meja2', 'lok', 'tourists', 'hokkien', 'meja2', 'koaykak', 'altar'],
  bayan: ['moto', 'aunties', 'uncle', 'hydrant', 'meja1', 'plants', 'chope'], balik: ['uncle', 'moto', 'aunties', 'meja1', 'roti', 'plants', 'laksa'],
};
const SIGNS = {
  armenian: ['seni', 'sehala', 'nopark', 'jSlip', 'cross', 'awas', 'jUncle'], pantai: ['sp50', 'park', 'jam', 'nopark', 'sehala', 'jSignal', 'yield'],
  gurney: ['sFood', 'sp50', 'park', 'jSignal', 'nopark', 'cross'], ferringhi: ['sBeach', 'sp50', 'sNight', 'awas', 'jHorn', 'park'], airitam: ['sKek', 'sp50', 'nopark', 'sHill', 'cross', 'bas'], hill: ['sHill', 'laju', 'jMonyet', 'awas', 'sp50', 'park'],
  weld: ['jeti', 'laju', 'sp50', 'jKopi', 'moto', 'awas', 'jHorn'], penang: ['basLane', 'sehala', 'nopark', 'jSignal', 'cross', 'sp50', 'noentry'], chulia: ['sehala', 'jUncle', 'nopark', 'laju', 'jKopi', 'stop', 'jHorn'],
  bayan: ['sp70', 'bas', 'jSignal', 'park', 'jHorn', 'cross', 'nopark'], balik: ['jAyam', 'sp50', 'jDurian', 'laju', 'awas', 'jUncle', 'sp50'],
};
const GANTRY = { pantai: 'gPantai', weld: 'gWeld', penang: 'gPenang', gurney: 'gGurney', ferringhi: 'gFerringhi', airitam: 'gAiritam', hill: 'gHill', bayan: 'gBayan', balik: 'gBetong' };
// the board over the road depends on where you are going: [street][destination]
const TOWARDS = { bayan: { chewjetty: 'gUtara', sampoh: 'gMaung', warmuseum: 'gMaung' }, weld: { chewjetty: 'gJeti' }, balik: { balikpulau: 'gBalik' }, hill: { botanic: 'gBotani', gurney: 'gTurun' }, ferringhi: { entopia: 'gBahang', natpark: 'gBahang', balikpulau: 'gBahang' } };
// places that stand on land although their street runs along the sea, and the other way round. The change comes COVE slots before the end
const INLAND = new Set(['watchaya', 'burmese', 'tikus', 'spicegarden', 'entopia']), SEASIDE = { queensbay: 'sea', sampoh: 'sea', pasirpanjang: 'beach' }, COVE = 24;
const BIG = new Set(['wires', 'durian', 'getai', 'chingay', 'tree', 'lamp', 'casu', 'palm', 'green', 'lawn', 'rain', 'kilang', 'verge', 'kampung', 'kampung2', 'padi', 'kebun', 'grove', 'gerai', ...ADD_BIG]), MX = new THREE.Matrix4(), SMALL = (k) => k === 'moto' || k === 'trishaw' || (PROP[k] && !BIG.has(k)) || (k[0] === '#' && k !== '#lights' && k[1] !== 'g');
const ROOF = { ...ADD_ROOF, green: 6, grove: 6, rain: 5, kebun: 5, kampung: 3, kampung2: 3 }, NEW = new Set(['bayan', 'balik', 'ferringhi', 'hill']);
const LONG = { junction: 2, gate: 3, jetty: 2, clock: 2, getai: 2, durian: 2, chingay: 2, wires: 5, _box: 1, '#lights': 2, ferry: 3, kilang: 5, rain: 1 }; // slots an object reaches past its own
const ONE = { sea: -1, water: -1, jetty: -1, boat: -1, ferry: -1, fisher: -1, clock: 1, lanterns: 1, '#lights': -1, '#gPantai': 1, '#gWeld': 1, '#gPenang': 1, '#gGurney': 1, '#gFerringhi': 1, '#gAiritam': 1, '#gHill': 1, beach: -1, casu: -1, brolly: -1, tent: 1, bulbs: 1, flags: 1, boulder: -1, godown: 1, godown2: 1, _box: 1, _zebra: 1, _slow: 1, _bas: 1, _arrows: 1, _ups: 1 };
const TINT = [[1, 1, 1], [1, 0.93, 0.84], [0.86, 0.95, 1], [1, 0.88, 0.9], [0.9, 1, 0.88]], TALL = [0, 0.7, -0.6, 0.3, -0.3];
export function clockTower(b) { // four-storey Moorish tower: square base, octagonal upper stage, golden cupola
  const c = '#fffaf0', d = '#e3d3b4', g = '#3c4f66';
  b.box(5.4, 1, 5.4, 0, 0.5, 0, d); b.box(4.6, 5, 4.6, 0, 3.5, 0, c); b.box(5.1, 0.4, 5.1, 0, 6.1, 0, d); b.box(4.0, 4.4, 4.0, 0, 8.4, 0, c); b.box(4.5, 0.35, 4.5, 0, 10.7, 0, d);
  b.cyl(2.1, 3.6, 0, 12.6, 0, c, 'y', 8); b.cyl(2.5, 0.35, 0, 14.5, 0, d, 'y', 8); b.cyl(1.7, 1.8, 0, 15.5, 0, c, 'y', 8); b.add(new THREE.SphereGeometry(1.75, 12, 8, 0, 6.3, 0, 1.6), '#e0a93a', 0, 16.4, 0); b.cyl(0.08, 1.6, 0, 18.8, 0, '#e0a93a');
  for (const y of [2.6, 7.9]) for (const x of [-1, 0, 1]) { b.box(0.8, 2, 0.1, x * 1.2, y, y < 5 ? 2.31 : 2.01, g); b.cyl(0.4, 0.1, x * 1.2, y + 1, y < 5 ? 2.31 : 2.01, g, 'z', 10); }
  b.cyl(1.15, 0.14, 0, 12.7, 1.98, d, 'z', 18); b.cyl(0.98, 0.18, 0, 12.7, 2.0, '#fffdf5', 'z', 18); b.box(0.09, 0.75, 0.05, 0, 13.0, 2.13, '#1d1626'); b.box(0.5, 0.09, 0.05, 0.22, 12.7, 2.13, '#1d1626');
  for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) b.cyl(0.25, 1.4, x, 11.4, z, d, 'y', 6, 0.05);
}
export function jetty(b) { // timber walkway straight out to sea, stilt houses both sides
  b.box(44, 0.18, 2.4, -28, 0.1, 0, '#a37a52'); for (let i = 0; i < 22; i++) b.box(0.08, 0.2, 2.4, -7 - i * 2, 0.12, 0, '#7b5a3c');
  const col = ['#7fb7a3', '#e9b872', '#d98d79', '#9db7dc', '#f1e3c6', '#a7c28b'];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const x = -12 - i * 6.4, z = s * 3.5, c = col[(i * 2 + (s > 0 ? 1 : 0)) % 6];
    b.box(5.2, 2.9, 4.0, x, 1.75, z, c); b.box(5.6, 0.16, 2.5, x, 3.75, z - 1.05, '#8d6a5a', 0.42); b.box(5.6, 0.16, 2.5, x, 3.75, z + 1.05, '#a57c66', -0.42);
    b.box(1.1, 0.9, 0.06, x - 1.2, 2.0, z + 2.03, '#33405a'); b.box(1.1, 0.9, 0.06, x + 1.2, 2.0, z + 2.03, '#33405a'); b.box(5.2, 0.16, 0.08, x, 1.25, z + 2.04, '#fff3dc');
    for (const p of [-2.2, 0, 2.2]) for (const q of [-1.7, 1.7]) b.cyl(0.11, 2.4, x + p, -0.8, z + q, '#5a4232', 'y', 5);
    b.ball(0.24, x + 2.3, 2.6, s * 1.35, '#e0332a', 0);
  }
  b.box(0.3, 4.2, 0.3, -7.2, 2.1, -1.5, '#c43d3d'); b.box(0.3, 4.2, 0.3, -7.2, 2.1, 1.5, '#c43d3d'); b.box(0.5, 0.35, 4.6, -7.2, 4.2, 0, '#c43d3d'); b.box(0.7, 0.2, 5.4, -7.2, 4.6, 0, '#1fa187'); b.box(0.1, 0.7, 2.4, -7.0, 3.6, 0, '#ffc23d');
}
function boat(b) { b.prof([[-1.9, 0.2], [-2.2, 0.75], [2.4, 0.95], [1.7, 0.2]], 1.3, '#2c6bb0'); b.box(1.36, 0.12, 4.2, 0, 0.8, 0, '#e0533d'); b.box(0.9, 0.7, 1.2, 0, 1.2, 0.6, '#fff3dc'); b.box(1.1, 0.1, 1.5, 0, 1.6, 0.6, '#1fa187'); }

const FLOAT = new Set(['wires', 'chingay', 'getai', 'durian', 'green', 'halt', 'brolly', 'lawn', 'kilang', 'verge', 'kampung', 'kampung2', 'padi', 'kebun', 'grove', 'rain', 'bangau', ...ADD_BIG.filter((k) => !k.startsWith('lamp'))]), TREE = new Set(['tree', 'lamp', 'lampM', 'lampG', 'lampK', 'casu', 'palm']);
const TOWN = new Set(['armenian', 'pantai', 'weld', 'penang', 'chulia', 'airitam']);
const WIDE = new Set(['condo', 'kilang', 'lawn', 'padi', 'kebun', 'kampung', 'kampung2', 'grove', 'green', 'bukit', 'taman', 'tebing', 'durian', 'getai', 'chingay', 'clock']); // reaches far back from the road
const FAC = { position: 3, normal: 3, color: 3, uv: 2 };
export class Street {
  constructor(scene) {
    this.scene = scene; this.root = new THREE.Group(); scene.add(this.root); this.live = new Map(); this.free = {}; this.geo = {}; this.seen = new Set(); this.close = new Set(); this.frames = 0; this.time = 'evening'; this.light = palettes(ZONES); castAll();
    this.mats = buildFacades(); this.murals = buildMurals(); this.atlas = {};
    this.house = {}; for (const s of [1, -1]) this.house[s] = { body: [false, true].flatMap((up) => TALL.map((h, i) => flat(houseGeo(s, h, TINT[i], up), FAC))), board: TALL.map((h) => flat(boardGeo(s, h), FAC)), blade: flat(bladeGeo(s), FAC), sides: flat(sidesGeo(s, TINT[1]), FAC) };
    this.water = makeWater({ shoreX: -7.15 }); this.sea = this.water.material; this.asphalt = bendy(new THREE.MeshLambertMaterial({ color: 0x5d5a66 }));
    this.scene.fog = new THREE.Fog(0xffffff, 45, 135); this.#road(); this.#backdrop(); this.#lights();
    buildSigns(); buildMarks(); const PN = { position: 3, normal: 3 }, B = (m, cap, attrs, order) => this.bat.set(m, new Batch(this.root, m, cap, attrs, order)); this.bat = new Map(); this.tpl = {};
    B(paintMat, 640000, { ...PN, color: 3 }); B(signMat, 9000, { ...PN, uv: 2 }); B(litMat, 1200, { ...PN, uv: 2 }); B(buildMarks(), 900, { ...PN, uv: 2 }, -2); B(this.sea, 9000, { position: 3 }); B(this.asphalt, 120, PN); B(winMat, 6000, { position: 3 }, 1); B(shadowMat(), 1500, { ...PN, uv: 2 }, -1); for (const m of this.murals) B(m, 60, { ...PN, uv: 2 });

    // all lamp halos and warm stall light: one instanced draw call
    this.halo = bendy(new THREE.MeshBasicMaterial({ color: '#ffc873', map: softTex, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 'face');
    this.glows = new THREE.InstancedMesh(plane, this.halo, 96); this.glows.frustumCulled = false; this.glows.count = 0; this.glows.renderOrder = 2; this.root.add(this.glows);
    this.bridge = new Bridge(this.root, this.halo); this.goal = new Goal(this.root, this.murals, this.halo); this.stops = new Stops(this.root, this.halo); this.bumps = new Bumps(this.root); this.#warm(); this.cross = new Crossings(this); this.gap.value = this.cross.gap.value; this.reset(); this.#light();
  }
  #road() {
    const strip = (x0, x1, y, mat, rep, face = 0) => { const len = 170, g = new THREE.PlaneGeometry(x1 - x0, len, face ? 2 : 1, 70); g.rotateX(-Math.PI / 2); if (face) { const p = g.attributes.position, n = g.attributes.normal, e = (x1 - x0) / 2; for (let i = 0; i < p.count; i++) { const q = p.getX(i) * face; if (q < -0.01) { p.setY(i, -y); n.setXYZ(i, -face * 0.8, 0.6, 0); } else if (q < 0.01) p.setX(i, -face * e); } } // face: the kerb has a front, down to the road
      const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, -len / 2 + 18); m.frustumCulled = false; mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; mat.map.repeat.set(1, len / rep); this.scene.add(m); return { mat, rep }; };
    const [road, pave, kerb] = ground('armenian'); // one set per area: areas.js. Two are on the strip at once while a border is in sight
    this.edge = { value: 1e6 }; this.next = [road, pave, kerb].map((value) => ({ value }));
    this.bay = { value: new THREE.Vector2(1e6, 1e6) }; this.gap = { value: null }; this.cut = { value: new THREE.Vector2(1e6, 1e6) }; // stretch of road (metres ahead) that Penang Bridge draws itself
    const L = (map, i) => { const m = bendy(new THREE.MeshLambertMaterial({ map })), base = m.onBeforeCompile; m.customProgramCacheKey = () => 'strip'; m.onBeforeCompile = (q, r) => { base(q, r); q.uniforms.uCut = this.cut; q.uniforms.uGap = this.gap; q.uniforms.uBay = this.bay; q.uniforms.uEdge = this.edge; q.uniforms.uNext = this.next[i]; Object.assign(q.uniforms, SUN);
      q.vertexShader = SHADE_V + 'varying float vAhead, vSide;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = (modelMatrix * vec4(position, 1.0)).xyz; vAhead = -(modelMatrix * vec4(position, 1.0)).z; vSide = (modelMatrix * vec4(position, 1.0)).x;');
      q.fragmentShader = SHADE_F + 'uniform sampler2D uNext; uniform float uEdge; uniform vec2 uCut, uBay; uniform vec4 uGap; varying float vAhead, vSide;\n' + q.fragmentShader.replace('#include <map_fragment>', 'if (vAhead > uCut.x && vAhead < uCut.y || vAhead > uGap.x && vAhead < uGap.y || vAhead > uGap.z && vAhead < uGap.w || vSide < -4.86 && vAhead > uBay.x && vAhead < uBay.y) discard;\n#include <map_fragment>\nif (uEdge < 170.0) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uNext, vMapUv).rgb, smoothstep(-2.5, 2.5, vAhead - uEdge + sin(vSide * 2.3) * 0.7 + sin(vSide * 7.1) * 0.35));\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.46, 0.66), vAhead > uCut.x && vAhead < uCut.y ? 0.0 : roofShade() * smoothstep(0.0, 9.0, min(max(uGap.x - vAhead, vAhead - uGap.y), max(uGap.z - vAhead, vAhead - uGap.w))));'); }; return m; };
    this.scroll = [strip(-4.85, 4.85, 0, L(road, 0), 9.7)]; const pm = L(pave, 1), km = L(kerb, 2);
    for (const s of [-1, 1]) { const a = strip(s > 0 ? 5.1 : -6.7, s > 0 ? 6.7 : -5.1, 0.17, pm, 2.4), k = strip(s > 0 ? 4.8 : -5.15, s > 0 ? 5.15 : -4.8, 0.18, km, 2.4, s); if (s > 0) this.scroll.push(a, k); }
  }
  #backdrop() {
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, n: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 a,b; uniform float n; float h(vec2 v){return fract(sin(dot(v,vec2(12.98,78.2)))*43758.5);}
      void main(){ vec3 d=normalize(p); float t=smoothstep(-.02,.55,d.y); vec3 c=mix(b,a,t); vec2 g=d.xy*150., q=floor(g); g=g-q-.5; c+=step(.996,h(q))*smoothstep(.34,.1,length(g))*n*t*1.1;
      float cl=smoothstep(.5,.62,.5+.28*sin(d.x*9.+sin(d.y*26.)*1.4)+.2*sin(d.x*21.+d.y*31.))*smoothstep(.06,.16,d.y)*smoothstep(.46,.28,d.y); c=mix(c,mix(b,vec3(1.),.55*(1.-n)),cl*.55);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` })); this.sky.renderOrder = -10; this.scene.add(this.sky);
    // KOMTAR: tall many-sided shaft, vertical fins, crown. Kept as a hazy silhouette with lit floors at night.
    const kt = (em) => canvasTex(256, 1024, (g) => { g.fillStyle = em ? '#000' : '#e8e4e0'; g.fillRect(0, 0, 256, 1024); for (let y = 0; y < 68; y++) for (let x = 0; x < 24; x++) { if (em) { if (hash(x * 71 + y * 131) < 0.38) { g.fillStyle = hash(x + y * 7) < 0.7 ? '#ffd890' : '#bfe6ff'; g.fillRect(x * 10.7 + 3, y * 15 + 4, 5, 7); } } else { g.fillStyle = '#7f8ca6'; g.fillRect(x * 10.7 + 3, y * 15 + 4, 5, 7); } } });
    this.round = new THREE.Group(); this.far = new THREE.Group(); this.scene.add(this.round, this.far); // they turn when the road turns. far: the landmarks
    this.kom = new THREE.Group(); this.komMat = new THREE.MeshBasicMaterial({ map: kt(false), fog: false }); this.komLit = new THREE.MeshBasicMaterial({ map: kt(true), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.komFoot = { value: new THREE.Color() }; for (const m of [this.komMat, this.komLit]) m.onBeforeCompile = (h) => { // its foot melts into the mist, or it seems to hang in the air when the road turns
      h.uniforms.uFoot = this.komFoot; h.vertexShader = h.vertexShader.replace('void main() {', 'varying float vFoot; void main() { vFoot = (modelMatrix * vec4(position, 1.0)).y;');
      h.fragmentShader = h.fragmentShader.replace('void main() {', 'varying float vFoot; uniform vec3 uFoot; void main() {').replace('#include <opaque_fragment>', `float ft = smoothstep(4.0, 24.0, vFoot); ${m === this.komLit ? 'diffuseColor.a *= ft;' : 'outgoingLight = mix(uFoot, outgoingLight, ft);'}\n#include <opaque_fragment>`); };
    this.komCap = new THREE.MeshBasicMaterial({ fog: false }); const sh = new THREE.CylinderGeometry(8.5, 8.5, 82, 12, 1, true); this.kom.add(new THREE.Mesh(sh, this.komMat), new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 82, 12, 1, true), this.komLit));
    const cap = (r, h, y, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 12), this.komCap); m.position.y = y; this.kom.add(m); }; cap(9.3, 3.5, 42); cap(7.2, 4, 45.5); cap(0.35, 11, 52, 0.1); cap(9.2, 1.6, 12); this.far.add(this.kom);
    // Penang Hill ridge and some generic mid-rise blocks
    // the strip bends around you, so a wide screen never sees where it ends
    const sil = (fn, z, n = 40) => { const p = []; n *= 2; const half = -Math.PI * z; const bend = (x) => [Math.sin(x / -z) * -z, -z - Math.cos(x / z) * -z]; for (let i = 0; i < n; i++) { const s0 = -half + (i / n) * 2 * half, s1 = -half + ((i + 1) / n) * 2 * half, a = fn(s0), b = fn(s1), [x0, z0] = bend(s0), [x1, z1] = bend(s1); p.push(x0, -60, z0, x1, -60, z1, x1, b, z1, x0, -60, z0, x1, b, z1, x0, a, z0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide })); m.position.z = z; m.material.onBeforeCompile = (q) => { q.uniforms.uMist = { value: this.scene.fog.color }; q.vertexShader = 'varying float vUp;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;'); q.fragmentShader = 'uniform vec3 uMist; varying float vUp;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(uMist, diffuseColor.rgb, smoothstep(-6.0, 15.0, vUp));'); }; // the feet melt into the haze, for when a bend opens the view
      this.round.add(m); return m; };
    this.hill = sil((x) => 14 + 13 * Math.sin((x * 4) / 300 + 1.2) + 5 * Math.sin((x * 12) / 300) + 2 * Math.sin((x * 33) / 300), -300, 110);
    // the bridge run heads west for the island, so the sun goes down straight ahead behind Penang Hill
    const sd = canvasTex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(0.3, 'rgba(255,214,150,.75)'); r.addColorStop(0.6, 'rgba(255,150,110,.25)'); r.addColorStop(1, 'rgba(255,120,110,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(210, 150), new THREE.MeshBasicMaterial({ map: sd, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); this.glow.position.set(-16, 26, -312);
    this.sunset = new THREE.Mesh(new THREE.CircleGeometry(13, 40), new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, fog: false, depthWrite: false })); this.sunset.position.set(-16, 30, -311); this.glow.renderOrder = this.sunset.renderOrder = -9; this.round.add(this.glow, this.sunset);
    this.blocks = sil((x) => 1 + Math.floor(hash(Math.floor(x / 13) + 40) * 17), -250, 242); this.skyline = new Skyline(this.far);
  }
  #lights() { this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 2); this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.position.set(-6, 12, 9); this.scene.add(this.hemi, this.sun); }

  // ---- content is a pure function of the slot number, so streets are endless and need no storage
  // What is open: shutters are down on most shops at night and half way up in the morning; coffee shops start early.
  #front(kind, r) { const t = this.time; return t === 'morning' ? (kind === 'o' ? (r < 0.45 ? 'h' : r < 0.65 ? 'r' : 'o') : kind === 'd' && r < 0.35 ? 'r' : kind) : t === 'night' ? (kind === 'o' ? (r < 0.5 ? 'r' : r < 0.62 ? 'h' : 'o') : kind !== 'r' && r < 0.25 ? 'r' : kind) : kind; }
  // Night hawkers set up in the evening, the wet market packs up after dark, and mornings belong to the coffee-shop tables.
  #stall(key, z, r) {
    const t = this.time, day = t === 'morning' || t === 'noon', swap = (l) => l[Math.floor(r * 97) % l.length];
    if (day && ((z === 'chulia' && (LIT[key] || key === 'meja2')) || key === 'lok' || key === 'tent')) return swap(z === 'ferringhi' ? ['plants', 'tourists', 'moto'] : ['meja1', 'aunties', 'uncle', 'moto', 'plants', 'roti']);
    if (t === 'morning' && (key === 'tourists' || key === 'chope' || key === 'rojak') && r < 0.75) return 'meja1'; return t === 'night' && key === 'pasar' ? swap(['meja1', 'moto', 'meja2']) : key;
  }
  #content(k, s) { const at = stageAt(Math.max(0, k * W + 0.1)).stage.zone, z = LAMP[at], l = this.#clear(this.#slot(k, s), k, s, at); return z ? l.map((q) => (q === 'lamp' ? z : q)) : l; }
  #clear(l, k, s, z) { // nothing of the street stands in a real junction, and nothing long or deep reaches into one
    const X = this.cross; if (!X?.list.length) return l; const sea = l.includes('sea') || l.includes('beach') || l.includes('water');
    if (X.shut(k, W)) return sea ? ['water'] : []; if (!X.by(k, W, 48)) return l; const deep = X.by(k, W, 8, 48), side = X.by(k, W, 32), hole = !l.some((q) => q[0] === 'h' && q[1] === ':') && (l.includes('junction') || mod(k, PER) === 1) && TOWN.has(z) && !sea && !(s < 0 && (this.stops.taken(k) || k >= this.gk - 8));
    return l.filter((q) => { const c = q.split(':')[0], reach = LONG[q] || LONG[c] || 0; for (let i = 1; i <= reach; i++) if (X.shut(k + i, W)) return false; return !((deep && WIDE.has(c)) || (side && (c === '#lights' || c === 'junction' || c === 'n' || c[0] === '_')) || (c[0] === '#' && s > 0)); }).concat(hole && side ? [`h:${mod(k * 5 + s, 6)}:${this.#high(z, mod(k, 5))}:-1`] : []); // no minor side road right next to a real one: a house instead
  }
  bits(key, s) { return this.#tpl(key, s).parts; }
  front(z, s, n) { // a plain house for a side road
    const other = { pantai: n % 3 ? 'bank2' : 'bank', weld: n % 2 ? 'godown' : 'godown2' }[z]; if (other && (n % 10 < 7) && !(ONE[other] && ONE[other] !== s)) return this.#tpl(other, s).parts;
    const A = this.atlas[z] || Object.values(this.atlas)[0], f = this.#front(['r', 'd', 'o'][n % 3], hash(n)), c = A.byKind[f], v = this.#high(z, n % 5); return [[A.bat, this.house[s].body[v + this.#rolled(f, z)], A.cells[c[n % c.length]].uv], [A.bat, this.house[s].sides, A.cells[c[n % c.length]].uv]];
  }
  #slot(k, s) {
    const out = [], st = stageAt(Math.max(0, k * W + 0.1)), z = st.stage.zone, j = mod(k, PER), q = hash(k * 2 + (s > 0 ? 1 : 0)), block = Math.floor(st.into / W / PER), last = st.left < PER * W, gate = !j && st.into < W && this.gates.has(k);
    if (z === 'bridge') return out; // the bridge draws itself. A trip that starts in a street has houses behind the start too
    const goal = s < 0 && k >= this.gk - 2 && k <= this.gk + 5, near = this.gk < 1e8 && AWAY.some((m) => Math.abs(this.total - m - (k + 0.5) * W) < 16) || (k > this.gk - 16 && k < this.gk + 5);
    const old = z === 'armenian' || z === 'chulia', end = k >= this.gk - COVE, id = this.goal.id, coast = end && SEASIDE[id] ? true : (z === 'weld' || z === 'gurney' || z === 'ferringhi') && !(end && INLAND.has(id)), sea = s < 0 && coast, edge = (end && SEASIDE[id]) || (z === 'ferringhi' ? 'beach' : 'sea'), wild = z === 'bayan' || z === 'balik';
    if (s < 0 && k === this.gk - COVE - (SEASIDE[id] ? 1 : 0) && (SEASIDE[id] || INLAND.has(id)) && !this.stops.taken(k)) return ['grove']; // headland where the sea begins or ends
    if (goal) return coast ? ['water'] : out; // the destination stands here
    if (s < 0 && k >= this.gk - 7 && k < this.gk) return coast ? [edge, 'lamp'] : k === this.gk - 5 ? ['lamp'] : out; // open ground before it, so it shows from far away
    
    if (s < 0 && this.stops.taken(k)) return sea ? ['water'] : out; // a food stop stands here
    if (s > 0) { // one-per-road things
      if (gate) out.push('gate:' + z);
      if (j === 0) { if (old) out.push('_zebra'); else if (![-1, 0, 1, 2].some((e) => this.stops.taken(k + e))) out.push('_box'); }; if (j === 13 && !old) out.push('_arrows'); if (j === 10 && (old || coast || z === 'hill' || z === 'balik')) out.push('_slow'); if (j === 5) out.push(z === 'penang' ? '_bas' : '_ups');
      if ((GANTRY[z] && j === 8 && !near && (block % 2 || last)) && !AWAY.some((q) => Math.abs(this.total - k * W - q) < 60)) out.push('#' + (TOWARDS[z]?.[id] || GANTRY[z]));
      const clear = st.next.zone === z || st.left > 5 * W; if (z === 'armenian' && j % 3 === 2 && clear) out.push('lanterns'); if (z === 'chulia' && j % 3 === 1 && clear) out.push('bulbs'); if (z === 'penang' && j % 4 === 2 && clear) out.push('flags'); // nothing hangs in front of the next gate
    } else if (j === 0 && !old && !gate) out.push('#lights');
    if (j % 5 === 0 && !gate && z !== 'pantai' && z !== 'bayan' && z !== 'hill' && !(z === 'ferringhi' && s < 0) && !(coast && z !== 'weld') && !sea && !(s < 0 && k > this.gk - 13 && k < this.gk + 6)) out.push('wires');
    const slot = s > 0 ? [2, 9, 13].indexOf(j) : [3, 7, 11].indexOf(j), sign = slot < 0 ? null : z === 'pantai' && last && s > 0 && slot === 1 ? 'jam' : z === 'armenian' && !block && s < 0 && !slot ? 'seni' : id && s > 0 && slot === 1 && NEW.has(z) && block % 2 && k < this.gk - 20 ? 'd_' + id : SIGNS[z][mod(block * 3 + slot * 2 + (s > 0 ? 1 : 0), SIGNS[z].length)];
    if (sea && z !== 'weld') { // seafront: casuarinas and a rail at Gurney, palms and sand at Batu Ferringhi
      out.push(edge); if (j % 5 === 0) out.push('lamp'); else if (j % 3 === 1) out.push(z === 'gurney' ? 'casu' : edge === 'beach' ? 'palm' : 'casu'); if (sign) out.push('#' + sign); else if (edge === 'beach') { if (j % 5 === 3) out.push('boulder'); else if (j % 3 === 2 && q < 0.8 && this.time !== 'night') out.push('brolly'); } else if (j % 3 === 2) out.push(q < 0.4 ? 'fisher' : q < 0.75 ? 'bench' : 'tourists');
      if (z === 'gurney' && j === 6 && block % 2 === 0) out.push('boat'); return out;
    }
    if (sea) {
      out.push('sea'); const c = mod(k, 5); if (c === 2) out.push('jetty'); else if (c === 4 || c === 0) out.push('boat'); if (j === 6 && block % 2 === 0) out.push('ferry');
      if (j % 5 === 0) out.push('lamp'); else if (sign) out.push('#' + sign); else if (c !== 2 && q < 0.45) out.push('fisher'); return out;
    }
    if (j === 0 && !(s < 0 && [1, 2].some((q) => this.stops.taken(k + q)))) {
      out.push('junction'); if (!gate) { const side = SIDE[z]; out.push('n:' + (s < 0 && st.into >= W && side ? side[mod(block, side.length)] : z)); } // left: the side road's own plate. Right: the road you are on
      if (z === 'pantai' && s > 0 && last && this.goal.id !== 'clocktower') out.push('clock'); else if (z === 'chulia' && s > 0 && block % 3 === 1) { if (this.time === 'evening' || this.time === 'night') out.push('getai'); } else if ((z === 'weld' || z === 'penang' || z === 'chulia') && q > 0.5) out.push('durian'); else if (z === 'penang' && q < 0.4) out.push('chingay');
      return out;
    }
    if (j === 1 && !(s < 0 && this.stops.taken(k + 1))) return out;
    if (wild) return this.#wild(out, k, s, j, q, z, sign);
    // each real name is used at most three times on a street; the houses between are plain ones, or gardens and towers out of town
    const A = this.atlas[z], L = A.names.length, reps = REPS[z] || 3, share = Math.min(1, (reps * L * W) / (2 * st.stage.len)), n = 2 * Math.floor(st.into / W) + (s > 0 ? 1 : 0), at = Math.floor((n + 1) * share), v = this.#high(z, Math.floor(hash(k * 7 + s) * 5)), open = z === 'gurney' || z === 'ferringhi' || z === 'hill';
    if (at <= reps * L && at > Math.floor(n * share)) { const id = (at - 1) % L, f = this.#front(A.names[id].kind, hash(k * 11 + s)), c = A.byKind[f]; out.push(`h:${c[Math.floor(hash(k * 3 + s) * c.length)]}:${v + this.#rolled(f, z)}:${id}`); }
    else if (open) { out.push({ gurney: 'taman', ferringhi: 'bukit' }[z] || 'tebing'); if (z === 'hill' && mod(k + (s > 0 ? 2 : 0), 4) === 1) out.push('dahan'); if (HOTEL[z] && s > 0 && mod(k, 4) === 1) out.push(`condo:${HOTEL[z][mod(Math.floor(k / 4), HOTEL[z].length)]}`); }
    else if (z === 'pantai') out.push(mod(Math.floor(k / 2) + (s > 0 ? 1 : 0), 3) ? 'bank2' : 'bank'); else if (z === 'weld' && s > 0) out.push(mod(Math.floor(k / 2), 2) ? 'godown' : 'godown2'); else if (z === 'armenian' && q < 0.3) out.push('kongsi');
    else { const f = this.#front(q < 0.6 ? 'r' : 'd', hash(k * 11 + s)), c = A.byKind[f]; out.push(`h:${c[Math.floor(hash(k * 3 + s) * c.length)]}:${v + this.#rolled(f, z)}:-1`); }
    if (z === 'airitam' && hash(k * 5 + s) < 0.62) out.push(['tarp', 'tarp2', 'tarp3'][mod(k + (s > 0 ? 1 : 0), 3)]);
    if (j % 4 === (s > 0 ? 3 : 1)) out.push('lamp'); else if (sign) out.push('#' + sign);
    else if (q < (z === 'chulia' ? 0.95 : 0.72)) out.push(this.#stall(PAVE[z][mod(Math.floor(k * 0.5) * 2 + k + (s > 0 ? 4 : 0) + block, PAVE[z].length)], z, hash(k * 13 + s)));
    return out;
  }
  // Bayan Lepas and Balik Pulau: no wall of shophouses. Each block and side is a short scene, so shops, homes and open land come in clumps.
  #wild(out, k, s, j, q, z, sign) {
    const B = Math.floor(k / PER), id = this.goal.id, m = mod(B * 2 + (s > 0 ? 1 : 0) + Math.floor(B / 3), z === 'bayan' ? 3 : 4), n = z === 'balik' && k > this.gk - 34 ? (id === 'paddy' ? 1 + (m % 2) : id === 'balikpulau' ? m : 3) : m, A = this.atlas[z], L = A.names.length, free = (a) => { for (let i = 0; i <= a; i++) if (s < 0 && (this.stops.taken(k + i) || k + i >= this.gk - COVE)) return false; return true; };
    const town = z === 'balik' && id === 'balikpulau' && k > this.gk - 40, shop = z === 'bayan' ? (n === 0 ? j >= 2 && j <= 6 : n === 2 ? j >= 10 && j <= 13 : false) : town || (n === 0 && j >= 2 && j <= 6);
    if (shop) { const w = mod(B * 9 + j * 2 + (s > 0 ? 1 : 0), L), f = this.#front(A.names[w].kind, hash(k * 11 + s)), c = A.byKind[f]; out.push(`h:${c[Math.floor(hash(k * 3 + s) * c.length)]}:${this.#high(z, Math.floor(hash(k * 7 + s) * 5)) + this.#rolled(f, z)}:${w}`); }
    else if (z === 'bayan') {
      const from = n === 1 ? j - 2 : -1, H = HOTEL.bayan, at = mod(k - from, 1e6); // a factory covers five slots
      if (from >= 0 && from < 5 && (s > 0 || [0, 1, 2, 3, 4].every((i) => !this.stops.taken(at + i) && at + i < this.gk - COVE))) { if (!from) out.push('kilang:' + KILANG[mod(B, KILANG.length)]); }
      else { out.push('lawn'); if ((n === 0 && j === 10) || (n === 1 && j === 11) || (n === 2 && (j === 4 || j === 8))) out.push('condo:' + H[mod(B + j, H.length)]); else if (j % 3 === (n === 2 ? 0 : 2)) out.push('rain'); }
    } else {
      const house = n === 0 ? j === 8 || j === 12 : n === 1 ? j === 4 || j === 6 || j === 11 : n === 2 ? j === 3 : j === 9 || j === 13; // paddy on n 1 and 2, orchard on 0 and 3
      out.push('verge', house ? (k % 2 ? 'kampung' : 'kampung2') : n === 1 || n === 2 ? 'padi' : 'kebun'); if (!house && (n === 1 || n === 2) && j % 4 === 2) out.push('bangau'); if (n === 2 && j % 5 === 4) out.push('palm'); if (!sign && ((n === 3 && j === 6) || (n === 0 && j === 10))) { out.push('gerai'); return out; }
    }
    if (j % 4 === (s > 0 ? 3 : 1)) out.push('lamp'); else if (sign) out.push('#' + sign); else if (z === 'bayan' && !shop && j === 7) out.push('halt'); else if (q < (shop ? 0.8 : 0.3)) out.push(this.#stall(PAVE[z][mod(k * 3 + (s > 0 ? 4 : 0) + B, shop ? 7 : 4)], z, hash(k * 13 + s)));
    return out;
  }
  #high(z, v) { const l = HIGH[z]; return l ? l[v % l.length] : v; }
  #rolled(f, z) { return BARE.has(z) || ((this.time === 'morning' || this.time === 'night') && (f === 'r' || f === 'h')) ? 5 : 0; } // awnings: all down at noon and in the evening
  #g(key, make) { return (this.geo[key] ||= make()); }
  #make(key, s) {
    const M = (g, m) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; return x; };
    const P = (fn, ry = 0) => M(this.#g(fn + s, () => { const b = new Builder(); PROP[fn](b, s); return b.build(); }), paintMat);
    const g = new THREE.Group(); const at = (o, x, z = 0, y = 0.17) => { o.position.set(x, y, z); g.add(o); return o; };
    if (key.startsWith('n:')) at(M(new SignGeo().street(key.slice(2)).build(), signMat), s * 6.1, -W * 1.4, 0);
    else if (key.startsWith('gate:')) { const z = key.slice(5), y = -W * 1.52, n = { hill: 7.9, gurney: 8.4, ferringhi: 8.6, penang: 8.12, bayan: 8.25, balik: 8.15, chulia: 7.45, weld: 9.05 }[z] || 8.1; at(M(this.#g(key, () => { const b = new Builder(); GATE[z](b); return b.build(); }), paintMat), 0, y, 0); at(M(new SignGeo().panel('n_' + z, 0, n, y + 1.0, z === 'chulia' ? 3.4 : 4.2).build(), signMat), 0, 0, 0); if (GATE_LIGHTS[z]) at(M(GATE_LIGHTS[z](), winMat), 0, y, 0); } // the border: scenes.js
    else if (key.startsWith('kilang:')) { at(P('kilang'), s * 5.95); at(M(new SignGeo().panel('h_' + key.slice(7), s * (5.95 + 15), 6.9, W / 2 - 1.05, 9).build(), litMat), 0, 0, 0); }
    else if (key.startsWith('condo:')) { const n = key.slice(6), low = HOTEL.ferringhi.includes(n), flats = n.startsWith('PANGSA'), H = low ? 15 : flats ? 21 : 30 + (n.length % 4) * 4, x = s * (low ? 21 : 24), w = low ? 11 : 9, l = flats ? 17 : 11, zc = flats ? -5 : -2; // hotel, tower or flats set back from the road
      at(M(this.#g(key + s, () => { const b = new Builder(), c = ['#f3e6d4', '#e8d3c4', '#dfe5e6', '#f0dcc0'][n.length % 4]; b.box(w, H, l, 0, H / 2, 0, c); for (let y = 2.4; y < H - 1; y += 2.6) { b.box(w + 0.5, 0.35, l + 0.6, 0, y, 0, '#fffaf0'); b.box(w - 0.8, 1.2, 0.12, 0, y + 1.3, l / 2, '#6b8ba3'); b.box(0.12, 1.2, l - 1, -s * (w / 2 + 0.02), y + 1.3, 0, '#6b8ba3'); if (flats) for (let i = 0; i < 6; i++) if (hash(y * 10 + i) < 0.5) b.box(0.05, 0.75, 0.55, -s * (w / 2 + 0.55), y + 0.75, -6.4 + i * 2.5, ['#5fb0d0', '#fff3dc', '#e8a0b8', '#8fc3b4', '#e0a23a'][(i + Math.round(y)) % 5]); } b.box(w * 0.6, 1.8, 6, 0, H + 0.9, 0, '#d9d3ca'); return b.build(); }), paintMat), x, zc, 0); const g2 = boxWindows(w, l, H, n.length); if (s < 0) g2.scale(-1, 1, 1); at(M(g2, winMat), x, zc, 0); at(M(new SignGeo().panel('h_' + n, x, H - 1.3, l / 2 + 0.25 + zc, w + 1.4).build(), litMat), 0, 0, 0); }
    else if (key[0] === '#') { const n = key.slice(1); at(M(this.#g('sg' + n + s, () => signGeo(n, s)), buildSigns()), n === 'lights' || n[0] === 'g' ? 0 : s * 5.72, n === 'lights' ? -W * 1.4 : 0, 0.1); }
    else if (key[0] === '_') { const m = at(M(this.#g('mk' + key, () => markGeo(key.slice(1))), buildMarks()), 0, 0, 0); m.renderOrder = -2; }
    else if (LIT[key]) { // hawker stall: painted parts plus a glowing lightbox
      const [art, lx, lz, [x, y, z, w]] = LIT[key]; at(P(key), s * lx, lz); at(M(this.#g('lb' + key, () => new SignGeo().panel('b_' + art, x, y, z, w).build()), litMat), s * lx, lz);
      g.userData.glow = [s * lx, 1.9, lz - 0.9, 4.2];
    }
    else if (key === 'wires') at(P(key), 0, 0, 0); else if (key === 'chingay') at(P(key), s * 9.5, -W * 0.7, 0.1);
    else if (PROP[key]) { const q = GLOW[key]; at(P(key), ONE[key] === 1 && LIGHTS[key] || key === 'flags' ? 0 : s * (q ? 5.35 : 5.95), 0, key === 'flags' || LIGHTS[key] ? 0 : 0.17); if (q) g.userData.glow = [s * q[0], q[1], 0.3, q[2]]; if (LIGHTS[key]) at(M(LIGHTS[key](), winMat), 0, 0, 0); }
    else if (key === 'moto' || key === 'trishaw') { const o = at(M(vehicleGeo(key, 3)[0], paintMat), s * 5.95); o.rotation.y = s * 0.35; }
    else if (key === 'lanterns') { at(M(this.#g('lan', () => { const b = new Builder(), Y = (i) => 7.9 + i * i * 0.09; for (let i = -4; i < 4; i++) b.cap(0.025, [i * 1.6, Y(i), 0], [i * 1.6 + 1.6, Y(i + 1), 0], '#3a2430', 5); for (let i = -4; i <= 4; i++) { const y = Y(i); b.orb(0.36, 0.31, 0.36, i * 1.6, y - 0.4, 0, '#e8372c', 10); b.cyl(0.15, 0.08, i * 1.6, y - 0.08, 0, '#ffc23d', 'y', 8); b.cyl(0.05, 0.3, i * 1.6, y - 0.86, 0, '#ffc23d', 'y', 5); } return b.build(); }), paintMat), 0, 0, 0); }
    else if (key === 'clock') at(M(this.#g('clock', () => { const b = new Builder(); clockTower(b); return b.build(); }), paintMat), s * 11.6, -W * 0.5, 0.1).scale.setScalar(1.35);
    else if (key === 'sea' || key === 'water' || key === 'beach') {
      at(M(this.#g('sea', () => new THREE.PlaneGeometry(170, W, 34, 1).rotateX(-Math.PI / 2).translate(-92, -1.7, 0)), this.sea), 0, 0, 0);
      if (key === 'beach') at(M(this.#g('sand', () => { const b = new Builder(); b.box(10.4, 0.5, W, -11.7, -1.28, 0, '#f0d7a4', 0, 0, 0.2); b.box(0.5, 0.5, W, -6.75, 0, 0, '#e6dccb'); return b.build(); }), paintMat), 0, 0, 0);
      if (key === 'sea') at(M(this.#g('wall', () => { const b = new Builder(); b.box(0.5, 2.2, W, -6.9, -0.9, 0, '#9a8a80'); for (let i = 0; i < 4; i++) b.box(0.1, 1, 0.1, -6.6, 0.6, (i - 1.5) * 1.6, '#fff3dc'); b.box(0.08, 0.08, W, -6.6, 1.1, 0, '#fff3dc'); b.box(0.06, 0.06, W, -6.6, 0.7, 0, '#fff3dc'); return b.build(); }), paintMat), 0, 0, 0);
    } else if (key === 'ferry') { const o = at(M(this.#g('ferry', () => { const b = new Builder(); ferry(b, 0, 0, 0, true); return b.build(); }), paintMat), -40, 0, -1.7); g.userData.boat = o; }
    else if (key === 'jetty') at(M(this.#g('jetty', () => { const b = new Builder(); jetty(b); return b.build(); }), paintMat), 0, 0, 0);
    else if (key === 'boat') { const o = at(M(this.#g('boat', () => { const b = new Builder(); boat(b); return b.build(); }), paintMat), -12, 0, -1.8); o.rotation.y = 0.5; o.scale.setScalar(1.3); g.userData.boat = o; }
    return g;
  }
  #warm() { // flatten every piece once at load; boats move, so they stay real objects and are drawn behind the camera first
    const keys = ['clock', 'sea', 'water', 'beach', 'jetty', 'moto', 'trishaw', 'lanterns', '#lights', '_box', '_zebra', '_slow', '_bas', '_arrows', '_ups', ...Object.keys(PROP)];
    for (const z in PLATE) keys.push('n:' + z); for (const [z, l] of Object.entries(SIGNS)) keys.push(...l.map((k) => '#' + k), ...(GANTRY[z] ? ['#' + GANTRY[z]] : [])); for (const o of Object.values(TOWARDS)) for (const g of Object.values(o)) keys.push('#' + g); for (const n of Object.values(HOTEL).flat()) keys.push('condo:' + n); for (const n of KILANG) keys.push('kilang:' + n); for (const z in GATE) keys.push('gate:' + z);
    for (const k of new Set(keys)) for (const s of k[1] === 'g' && k[0] === '#' ? [1] : k.startsWith('condo') && !HOTEL.bayan.includes(k.slice(6)) ? [1] : k.startsWith('gate') ? [1] : ONE[k] ? [ONE[k]] : [-1, 1]) this.#tpl(k, s); this.geo = {};
    this.warmed = ['boat', 'ferry'].map((k) => { const o = this.#make(k, -1); o.position.z = 90; this.scene.add(o); return [k + -1, o]; });
  }
  #tpl(key, s) {
    if (this.tpl[key + s]) return this.tpl[key + s]; const g = this.#make(key, s), parts = []; g.updateMatrixWorld(true);
    g.traverse((m) => { if (m.isMesh) { const b = this.bat.get(m.material); parts.push([b, flat(m.geometry, b.attrs, m.matrixWorld)]); } });
    if ((PROP[key] && !FLOAT.has(key)) || key === 'moto' || key === 'trishaw' || (key[0] === '#' && key[1] !== 'g' && key !== '#lights')) { const o = new THREE.Box3().setFromObject(g), thin = key[0] === '#' || TREE.has(key), x = thin ? s * (GLOW[key] ? 5.35 : 5.75) : (o.min.x + o.max.x) / 2, z = thin ? 0 : (o.min.z + o.max.z) / 2, a = thin ? 0.22 : Math.min(1.1, (o.max.x - o.min.x) / 2), b = thin ? 0.22 : (o.max.z - o.min.z) / 2, h = Math.min(4, Math.max(1.6, o.max.y)); // soft shadow on the pavement
      parts.push([this.bat.get(shadowMat()), { n: 4, ix: Uint32Array.of(0, 1, 2, 0, 2, 3), position: Float32Array.of(x - a, 0.2, z + b, x + a, 0.2, z + b, x + a, 0.2, z - b, x - a, 0.2, z - b), normal: Float32Array.of(0, h, 0, 0, h, 0, 0, h, 0, 0, h, 0), uv: Float32Array.of(0, 0, 1, 0, 1, 1, 0, 1) }]); } return (this.tpl[key + s] = { parts, glow: g.userData.glow });
  }
  #junction(k, s) { // side road, a mural on the corner wall, more houses down the lane
    const J = (this.corner ||= {}), m = this.bat.get(this.murals[Math.floor(hash(k * 5 + s) * 97) % 3]), v = stageAt(Math.max(0, k * W + 0.1)).stage.zone, A = this.atlas[v], z = -(k + 0.5) * W, a = this.bat.get(this.asphalt);
    const t = (J[s] ||= (() => { const x0 = s > 0 ? FRONT : -FRONT - 10.4, x1 = s > 0 ? FRONT + 10.4 : -FRONT, f = new Quads();
      for (let i = 0; i < 4; i++) { const q = s > 0 ? FRONT + 10.6 + i * W : -FRONT - 10.6 - (i + 1) * W; f.q([q, H1, 0], [q + W, H1, 0], [q + W, H2, 0], [q, H2, 0], R.up).q([q, 0, 0], [q + W, 0, 0], [q + W, H1, 0], [q, H1, 0], R.ground); }
      return [flat(new Quads().q([s > 0 ? 4.9 : -46, 0, W * 1.5], [s > 0 ? 46 : -4.9, 0, W * 1.5], [s > 0 ? 46 : -4.9, 0, -W / 2], [s > 0 ? 4.9 : -46, 0, -W / 2], R.dark).build(), a.attrs), flat(new Quads(1, 1).q([x0, 0.2, 0], [x1, 0.2, 0], [x1, 8, 0], [x0, 8, 0], [0, 0, 1, 1]).build(), m.attrs), flat(f.build(), FAC)]; })());
    if (v === 'bayan' || v === 'balik' || v === 'hill') return [[a, a.add(t[0], 0, 0.19, z - W)]]; // out of town the side road runs off between fields: no shop wall, no mural
    return [[a, a.add(t[0], 0, 0.19, z - W)], [m, m.add(t[1], 0, 0, z - W * 1.5 + 0.06)], [A.bat, A.bat.add(t[2], 0, 0, z - W * 1.5 + 0.05, A.cells[mod(k, 8)].uv)]];
  }
  #put(e) {
    const { key, s, k } = e, z = -(k + 0.5) * W; let glow = null;
    if (key.startsWith('h:')) { const [, c, v, n] = key.split(':').map(Number), A = this.atlas[stageAt(Math.max(0, k * W + 0.1)).stage.zone], H = this.house[s]; e.h = [[A.bat, A.bat.add(H.body[v], 0, 0, z, A.cells[c].uv)]]; if (this.cross.by(k, W, 13)) e.h.push([A.bat, A.bat.add(H.sides, 0, 0, z, A.cells[c].uv)]); if (n >= 0) e.h.push([A.bat, A.bat.add(H.board[v % 5], 0, 0, z, A.names[n].board)], [A.bat, A.bat.add(H.blade, 0, 0, z, A.names[n].blade)]); }
    else if (key === 'junction') e.h = this.#junction(k, s);
    else if (key === 'boat' || key === 'ferry') { e.o = (this.free[key + s] ||= []).pop() || this.#make(key, s); e.o.position.z = z; this.root.add(e.o); return; }
    else { const t = this.#tpl(key, s); e.h = t.parts.map(([b, q]) => [b, b.add(q, 0, 0, z)]); glow = t.glow; }
    e.o = { position: { z }, userData: { glow } };
  }
  #drop(e) { if (e.h) { for (const [b, h] of e.h) if (h) b.del(h); } else { this.root.remove(e.o); (this.free[e.key + e.s] ||= []).push(e.o); } }
  reset(trip = LEVELS.getTrip()) {
    setRoad(trip?.total ?? 3000, trip ? turnsOf(trip) : [], trip ? calmOf(trip) : []); this.home = null;
    for (const e of this.live.values()) this.#drop(e); this.live.clear(); this.seen.clear(); this.close.clear();
    const total = trip?.total ?? stageAt(0).total ?? 1e9; let at = -1, len = 0; for (let S = 0, i = 0; i < 12 && S < Math.min(total, 9000);) { const q = stageAt(S + 0.1); if (q.stage.zone === 'bridge') { at = S; len = q.stage.len; break; } S += q.stage.len; i++; }
    this.bridge.place(at, len); const dest = trip && (trip.dest?.id || trip.dest); this.cross.place(trip); this.goal.place(dest, total, (m) => this.cross.by(Math.round((total - m) / W), W, 9)); this.stops.place(trip?.stops); this.bumps.place(trip?.bumps); this.gk = this.goal.id ? Math.round(total / W) : 1e9; this.total = total; this.gates = new Set((trip?.legs || []).filter((l, i, L) => i && L[i - 1].zone !== l.zone && GATE[l.zone]).map((l) => Math.round(l.start / W)));
    // one shop texture per street of this trip, others are let go
    const need = new Set((trip?.legs || []).map((l) => l.zone).filter((z) => z !== 'bridge')); for (const z of Object.keys(this.atlas)) if (!need.has(z)) { this.atlas[z].bat.dispose(); this.atlas[z].dispose(); delete this.atlas[z]; }
    for (const z of need) if (!this.atlas[z]) { const a = (this.atlas[z] = streetAtlas(z, this.mats)); if (WASH[z]) a.mat.color.set(WASH[z]); a.bat = new Batch(this.root, a.mat, 26000, FAC); }
    forget(need); this.prep = [...need].map(ground); this.skyline.need(need); // painted now, sent to the GPU one a frame
  }
  // 'morning' | 'noon' | 'evening' | 'night'. Colours are ready-made, so a change only refills the visible slots once.
  setTime(t) { if (!TIMES.includes(t) || t === this.time) return; this.time = t; for (const e of this.live.values()) this.#drop(e); this.live.clear(); this.seen.clear(); this.close.clear(); this.cross.redo(); this.#light(); }
  #light() {
    const p = this.light[this.time][0], moon = this.time === 'night'; aim(p); this.sun.position.set(...p.key);
    this.sunset.scale.setScalar(moon ? 0.42 : 1); this.glow.scale.setScalar(moon ? 0.42 : 1); this.sunset.material.color.set(moon ? '#f4f6ff' : '#fff0c0'); this.glow.material.color.set(moon ? '#8fa6ff' : '#ffffff'); this.sunset.position.x = this.glow.position.x = moon ? -54 : -16;
    for (const [w, x] of [[this.water, -0.5], [this.bridge.sea, -0.05]]) w.material.uniforms.uSun.value.x = moon ? -0.17 : this.time === 'evening' ? x : this.time === 'morning' ? 1.6 : -0.9; // glitter path under the sun or moon
  }
  #turnFar(S) { // hills and roofs turn with the road. The landmarks do too, sink away when they leave the picture and come up again ahead
    const h = road.heading; if (this.home === null) { this.home = h; this.dip = 0; this.lastS = S; } let rel = h - this.home; this.dip = Math.max(0, this.dip - Math.abs(S - this.lastS) / 130); this.lastS = S; if (Math.abs(rel) > 1.05) { this.home = h; this.dip = 1; rel = 0; }
    const t = Math.max(0, Math.min(1, (Math.abs(rel) - 0.45) / 0.6)), d = Math.max(this.dip, t); this.round.rotation.y = h; this.far.rotation.y = rel; this.far.position.y = -95 * d * d * (3 - 2 * d);
  }
  stopGlow(on) { this.stops.glow(on); }
  update(S, time) {
    const lo = Math.floor((S - 16) / W), hi = Math.floor((S + 138) / W);
    if (this.frames++ === 3) for (const [k, o] of this.warmed) { this.scene.remove(o); (this.free[k] ||= []).push(o); }
    let dirty = false; const near = hi - 5; // small pavement props join later, deep in the haze: fewer draw calls
    for (const id of this.seen) if (id >> 1 < lo || id >> 1 > hi) this.seen.delete(id);
    for (const [id, e] of this.live) if (e.k < lo - (LONG[e.key] || (e.key.startsWith('gate') ? 3 : e.key.startsWith('kilang') ? 5 : e.key[0] === 'n' || e.key[0] === 'c' ? 3 : 0)) || e.k > hi) { this.live.delete(id); this.#drop(e); }
    for (const id of this.close) if (id >> 1 < lo || id >> 1 > near) this.close.delete(id);
    for (let k = lo; k <= hi; k++) for (const s of [-1, 1]) {
      const id = k * 2 + (s > 0 ? 1 : 0), big = !this.seen.has(id), small = k <= near && !this.close.has(id); if (!big && !small) continue; if (big) this.seen.add(id); if (small) this.close.add(id); dirty = true;
      const list = this.#content(k, s); if (big) { let h = s < 0 && this.stops.taken(k) ? 8.2 : 0; for (const q of list) h = Math.max(h, q[0] === 'h' && q[1] === ':' ? H2 + TALL[+q.split(':')[2] % 5] : ROOF[q] || (q.startsWith('kilang') ? 3 : 0)); setRoof(k, s, h); roofs.needsUpdate = true; }
      list.forEach((key, i) => {
        if (SMALL(key) ? !small : !big) return;
        const e = { k, s, key }; this.#put(e); this.live.set(`${k}|${s}|${i}`, e);
      });
    }
    this.cross.update(S); SUN.uGo.value = S % 409.6; this.root.position.z = S; for (const b of this.bat.values()) b.tick(); for (const z in this.atlas) this.atlas[z].bat.tick();
    if (dirty) { let i = 0; for (const e of this.live.values()) { const q = e.o.userData.glow; if (q && i < 96) this.glows.setMatrixAt(i++, MX.makeScale(q[3], q[3], 1).setPosition(q[0], q[1], e.o.position.z + q[2])); } this.glows.count = i; this.glows.instanceMatrix.needsUpdate = true; }
    for (const e of this.live.values()) if (e.o.userData.boat) { e.o.userData.boat.position.y = -1.75 + Math.sin(time * 1.4 + e.k) * 0.12; e.o.userData.boat.rotation.z = Math.sin(time + e.k) * 0.05; }
    { // the road underfoot and the one after the next border. The surface changes just past the junction, under the gate
      const q = stageAt(Math.max(0, S - 31)), to = q.next.zone, from = q.stage.zone === 'bridge' ? to : q.stage.zone, away = from === to ? 1e6 : q.stage.start + q.stage.len + 12 - S, A = ground(from), B = this.prep.pop() || (away < 170 ? ground(to) : A);
      this.edge.value = away; this.scroll.forEach(({ mat, rep }, i) => { mat.map = A[i]; this.next[i].value = B[i]; mat.map.offset.y = (S / rep) % 1; });
    }
    const [ca, cb] = this.bridge.update(S, time); this.cut.value.set(ca, cb); this.goal.update(S, time); this.stops.update(S, time); this.bumps.update(S); this.#turnFar(S); this.bay.value.set(...(this.goal.id ? [this.total - S - 7, this.total - S + 7] : [1e6, 1e6]));
    // blend the light over the last 70 m of each street
    const st = stageAt(Math.max(0, S)), P = this.light[this.time], a = P[ZI[st.stage.zone]], b = P[ZI[st.next.zone]], t = S >= this.total - 71 ? 0 : Math.max(0, 1 - st.left / 70), e = t * t * (3 - 2 * t);
    const mix = (k, to) => to.copy(a[k]).lerp(b[k], e), n = lerp(a.night, b.night, e);
    const u = this.sky.material.uniforms; mix('top', u.a.value); mix('bot', u.b.value); u.n.value = n;
    mix('fog', this.scene.fog.color); this.scene.fog.near = lerp(a.near, b.near, e); this.scene.fog.far = lerp(a.far, b.far, e); this.neon = lerp(NEON[a.id], NEON[b.id], e); mix('sky', this.hemi.color); mix('gnd', this.hemi.groundColor); mix('sun', this.sun.color); this.hemi.intensity = lerp(a.hemi, b.hemi, e); this.sun.intensity = lerp(a.sunI, b.sunI, e);
    for (const z in this.atlas) this.atlas[z].mat.emissiveIntensity = n * 1.15; winMat.opacity = Math.max(0, n - 0.1); this.halo.opacity = 0.03 + n * 0.45;
    this.kom.position.set(lerp(a.kom[0], b.kom[0], e), -6 + 41 * lerp(a.kom[1], b.kom[1], e) - 41 * (1 - 1), -235); this.kom.scale.setScalar(lerp(a.kom[1], b.kom[1], e)); this.kom.visible = !(this.goal.id === 'komtar' && this.goal.on);
    const f = this.scene.fog.color; this.komFoot.value.copy(f); this.komMat.color.set('#ffffff').lerp(f, 0.35 + n * 0.4).multiplyScalar(1 - n * 0.35); this.komCap.color.set('#d9dbe6').lerp(f, 0.45).multiplyScalar(1 - n * 0.4); this.komLit.opacity = n; this.komLit.visible = n > 0.02;
    this.hill.scale.y = lerp(a.hill || 1, b.hill || 1, e); this.hill.material.color.copy(a.leaf).lerp(b.leaf, e).lerp(f, a.mist).lerp(u.a.value, n * (this.time === 'night' ? 0.6 : 0.35)); this.blocks.material.color.set('#8fa0ae').lerp(f, 0.62).multiplyScalar(1 - n * 0.25);
    this.skyline.update(a.id, b.id, a.id === b.id ? 0 : e, f, n, a.mist * 0.62);
    const br = (a.id === 'bridge' ? 1 - e : 0) + (b.id === 'bridge' ? e : 0); const moon = this.time === 'night', sky = moon ? 1 : this.time === 'evening' ? br : 0; this.sunset.visible = this.glow.visible = sky > 0.02; this.sunset.material.opacity = sky; this.glow.material.opacity = sky * 0.75; const low = lerp(ZONES[ZI[a.id]].low || 0, ZONES[ZI[b.id]].low || 0, e); this.blocks.scale.y = (1 - 0.5 * br) * (1 - low); this.blocks.position.set(0, -20 * br - 6 * low, -250 + 24 * br); this.hill.position.y = -30 * br; this.kom.position.y -= 22 * br; this.sunset.position.y = moon ? 104 : 30 - 22 * br; this.glow.position.y = moon ? 104 : 26 - 20 * br; // the sea horizon sits lower than a street's
    this.night = n; return st;
  }
}
