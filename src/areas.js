import * as THREE from 'three';
import { canvasTex, hash, wear } from './lib.js';
// What makes each area look like itself: road, kerb and pavement surfaces, air and light, lamp posts, neon, and the title when you cross over.
// Looks only. The three lanes, the lane lines and the kerb stand in the same place on every surface. Buildings and gates: scenes.js. Cars: liveries.js.

// ---- surfaces. A strip is 9.7 m of road in 1024 px, or 2.4 m of kerb / pavement. Everything wraps along the road.
let grit; const stones = () => (grit ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; wear(c.getContext('2d'), 1024, 1024, { stones: 15000, stains: 16, seed: 4, wrap: true }); return c; })());
const crack = (g, x, y, n, len, seed, col = 'rgba(26,18,32,.42)') => { g.strokeStyle = col; let r = seed * 131; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { x += (hash(r++) - 0.5) * len * 1.1; y += len * (0.35 + hash(r++) * 0.6); g.lineTo(x, y); if (hash(r++) < 0.3) { g.lineTo(x + (hash(r++) - 0.5) * len * 1.8, y + hash(r++) * len * 0.5); g.moveTo(x, y); } } g.stroke(); };
const blot = (g, x, y, r, col, H = 512) => { for (const o of [-H, 0, H]) { const c = g.createRadialGradient(x, y + o, 0, x, y + o, r); c.addColorStop(0, col); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(x - r, y + o - r, r * 2, r * 2); } };
const fringe = (g, cols, w, n, seed, tall = 6) => { for (let i = 0; i < n; i++) { const s = i & 1, d = hash(i + seed) ** 1.7 * w, y = hash(i + seed + 900) * 512, k = 2 + hash(i + seed + 70) * tall; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(s ? 512 - d : d, y, k, k * 1.3, 0, 0, 7); g.fill(); } }; // grass, sand or moss creeping in from both edges
// c tar colour, line lane-line colour, dash [start, length, start, length], edge paint, track how polished the wheel paths are
const ROAD = {
  // the city's own: dark tar, chipped paint, double yellow
  penang: { c: '#605d69', edge: 'yy', track: 0.2, patch: [[352, 90, 92, 150]], cracks: 3 },
  // night-market street, dug up and patched again and again
  chulia: { c: '#4b4456', edge: 'yy', track: 0.12, cracks: 4, patch: [[30, 60, 100, 128, '#5e5666'], [186, 250, 120, 96, '#3b3545'], [352, 90, 92, 150, '#625a68'], [372, 330, 84, 120, '#3b3545'], [60, 380, 76, 90, '#3f394a']] },
  // granite setts
  armenian: { c: '#85695c', edge: 'y', track: 0.1, setts: ['#8f7465', '#7c6257', '#997e6c', '#86705f', '#74594f'] },
  // smooth slate tar with a pale granite gutter: the bank street
  pantai: { c: '#6b7784', edge: 'yy', track: 0.1, gutter: '#c3c6c4' },
  // concrete quay slabs, oil and rust
  weld: { c: '#7a8180', line: '#fffaf0', edge: 'w', track: 0.16, slabs: '#5d584f', oil: 7 },
  // damp market road with pale concrete repairs
  airitam: { c: '#6a6f60', edge: 'y', track: 0.16, cracks: 2, patch: [[196, 40, 110, 130, '#85897a'], [34, 290, 90, 120, '#565b4f']], damp: 8 },
  // new and wide: blue-black tar, crisp white lines, road studs
  bayan: { c: '#515c6a', edge: 'W', track: 0.08, studs: true },
  gurney: { c: '#736a80', edge: 'W', track: 0.08, studs: true, band: '#d9d0d6' },
  // sun-bleached, sand blown in from the beach
  ferringhi: { c: '#968672', edge: 'w', track: 0.12, cracks: 1, sand: true },
  // always in the shade: green-black, moss and fallen leaves
  hill: { c: '#45554e', edge: 'w', track: 0.14, cracks: 2, moss: true },
  // village road: pale chippings, black tar patches, edges eaten by grass, no edge line at all
  balik: { c: '#85867a', line: '#fffbe8', edge: '', track: 0.2, cracks: 3, dash: [70, 120, 326, 120], grass: true, patch: [[210, 40, 74, 96, '#5b5449'], [58, 210, 88, 70, '#4f4a41'], [380, 300, 96, 118, '#5b5449'], [246, 400, 60, 60, '#6b6354']] },
};
function road(z) { const o = ROAD[z] || ROAD.penang; return canvasTex(1024, 1024, (g) => {
  g.fillStyle = o.c; g.fillRect(0, 0, 1024, 1024); g.save(); g.scale(2, 2);
  if (o.setts) for (let j = 0; j < 52; j++) for (let i = -1; i < 27; i++) { const h = 512 / 52, x = i * 19.7 + (j % 2) * 9.8, y = j * h; g.fillStyle = 'rgba(48,30,34,.5)'; g.fillRect(x, y, 19.7, h); g.fillStyle = o.setts[Math.floor(hash(((i + 27) % 26) * 71 + j * 13) * 5)]; g.fillRect(x + 0.8, y + 0.8, 18, h - 1.6); g.fillStyle = 'rgba(255,236,214,.16)'; g.fillRect(x + 1.2, y + 1, 17, 1.6); }
  for (const x of [58, 122, 224, 288, 390, 454]) { const t = g.createLinearGradient(x - 24, 0, x + 24, 0); t.addColorStop(0, 'rgba(26,18,32,0)'); t.addColorStop(0.5, `rgba(26,18,32,${o.track})`); t.addColorStop(1, 'rgba(26,18,32,0)'); g.fillStyle = t; g.fillRect(x - 24, 0, 48, 512); }
  if (o.slabs) for (const y of [0, 256]) { for (const x of [0, 171, 341]) { g.fillStyle = hash(x + y) < 0.5 ? 'rgba(255,250,230,.09)' : 'rgba(60,50,40,.1)'; g.fillRect(x, y, 171, 256); } g.fillStyle = o.slabs; g.fillRect(0, y + 1, 512, 4); g.fillStyle = 'rgba(255,250,235,.3)'; g.fillRect(0, y + 5, 512, 1.6); }
  for (let i = 0; i < (o.oil || 0); i++) blot(g, [90, 256, 422][i % 3] + (hash(i + 7) - 0.5) * 60, hash(i + 90) * 512, 14 + hash(i) * 26, i % 3 ? 'rgba(34,28,30,.26)' : 'rgba(150,84,44,.3)');
  for (let i = 0; i < (o.damp || 0); i++) blot(g, hash(i + 4) * 512, hash(i + 60) * 512, 34 + hash(i + 9) * 50, i % 2 ? 'rgba(28,40,40,.34)' : 'rgba(170,190,180,.16)');
  for (const [x, y, w, h, c] of o.patch || []) { g.fillStyle = c || 'rgba(30,24,40,.2)'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(20,14,28,.45)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
  [[72, 20, 9, 26, 3], [246, 300, 6, 24, 8], [408, 330, 7, 20, 5], [150, 210, 8, 24, 11]].slice(0, o.cracks || 0).forEach((c) => crack(g, ...c));
  if (o.gutter || o.band) for (const x of [0, 488]) { g.fillStyle = o.gutter || o.band; g.fillRect(x, 0, 24, 512); g.fillStyle = 'rgba(60,60,70,.45)'; if (o.gutter) for (let i = 0; i < 12; i++) g.fillRect(x, i * 42.67, 24, 1.6); g.fillRect(x ? x : 22.4, 0, 1.6, 512); }
  const D = o.dash || [40, 190, 296, 190]; g.fillStyle = 'rgba(30,24,40,.3)'; for (const x of [171, 341]) for (const q of [0, 2]) g.fillRect(x - 7, D[q] - 2, 14, D[q + 1] + 4); // a thin dark rim keeps the lane lines clear on pale roads
  g.fillStyle = o.line || '#fbf3df'; for (const x of [171, 341]) { g.fillRect(x - 5, D[0], 10, D[1]); g.fillRect(x - 5, D[2], 10, D[3]); }
  const e = o.gutter || o.band ? 26 : 8; if (o.edge[0] === 'y') { g.fillStyle = '#ffc23d'; for (const x of o.edge === 'yy' ? [e, e + 14] : [e + 5]) { g.fillRect(x, 0, 6, 512); g.fillRect(506 - x, 0, 6, 512); } } else if (o.edge) { g.fillStyle = o.edge === 'W' ? '#fffaf0' : 'rgba(255,248,232,.72)'; for (const x of [e + 6, 497 - e]) g.fillRect(x, 0, o.edge === 'W' ? 9 : 7, 512); }
  if (o.studs) for (const x of [171, 341]) for (const y of [12, 268]) { g.fillStyle = '#2b2f3a'; g.fillRect(x - 6, y - 5, 12, 11); g.fillStyle = '#ffe9a0'; g.fillRect(x - 4, y - 3, 8, 6); }
  if (o.sand) { for (let i = 0; i < 22; i++) blot(g, i % 2 ? 512 - hash(i) * 10 : hash(i) * 12, hash(i + 30) * 512, 24 + hash(i + 8) * 40, 'rgba(240,214,160,.62)'); fringe(g, ['rgba(244,220,170,.5)', 'rgba(228,198,146,.45)'], 44, 150, 11, 4); }
  if (o.moss) { for (let i = 0; i < 18; i++) blot(g, i % 2 ? 512 - hash(i) * 8 : hash(i) * 8, hash(i + 30) * 512, 24 + hash(i + 8) * 30, 'rgba(96,142,74,.6)'); for (let i = 0; i < 80; i++) { const x = i % 4 ? (i % 2 ? 512 - hash(i) ** 2 * 120 : hash(i) ** 2 * 120) : hash(i) * 512; g.save(); g.translate(x, hash(i + 200) * 500 + 6); g.rotate(hash(i + 5) * 6); g.fillStyle = ['#a8843c', '#7f9a44', '#8a5a34', '#b89a4c'][i % 4]; g.beginPath(); g.ellipse(0, 0, 4.4, 1.9, 0, 0, 7); g.fill(); g.restore(); } }
  if (o.grass) { fringe(g, ['#a08a5a', '#8f7a50'], 26, 130, 31, 7); fringe(g, ['#7fa648', '#94b957', '#6b9440'], 20, 170, 57, 5); }
  g.restore(); const [a, b, c] = new THREE.Color(o.c).getStyle().match(/\d+/g);
  for (let i = 0; i < (o.edge === 'W' ? 200 : 520); i++) { const x = [342, 682, 22, 50, 974, 1002][i % 6] + (hash(i + 31) - 0.5) * 24; g.fillStyle = `rgba(${a},${b},${c},.6)`; g.fillRect(x, hash(i + 77) * 1024, 1 + hash(i + 5) * 4, 1 + hash(i + 6) * 5); } // paint worn by tyres
  g.drawImage(stones(), 0, 0); }); }
// the same tar without lane lines, for the middle of a junction (crossing.js). 9.7 m a side
export const tar = (z) => { const o = ROAD[z] || ROAD.penang, t = canvasTex(1024, 1024, (g) => { g.fillStyle = o.c; g.fillRect(0, 0, 1024, 1024);
  if (o.setts) for (let j = 0; j < 52; j++) for (let i = -1; i < 27; i++) { const h = 1024 / 52, x = i * 39.4 + (j % 2) * 19.6, y = j * h; g.fillStyle = 'rgba(48,30,34,.5)'; g.fillRect(x, y, 39.4, h); g.fillStyle = o.setts[Math.floor(hash(((i + 27) % 26) * 71 + j * 13) * 5)]; g.fillRect(x + 1.6, y + 1.6, 36, h - 3.2); }
  g.drawImage(stones(), 0, 0); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const joints = (g, col, w, xs, ys) => { g.fillStyle = col; for (const x of xs) g.fillRect(x, 0, w, 256); for (const y of ys) g.fillRect(0, y, 256, w); };
const PAVE = {
  penang(g) { g.fillStyle = '#c9a994'; g.fillRect(0, 0, 256, 256); // fired tiles, every one a little different
    for (let i = 0; i < 9; i++) for (const y of [0, 128]) { const x = i * 64 - (y ? 32 : 0), t = hash((i % 4) + y * 3 + 11); g.fillStyle = t < 0.5 ? `rgba(110,60,50,${(0.5 - t) * 0.42})` : `rgba(255,236,210,${(t - 0.5) * 0.4})`; g.fillRect(x, y, 64, 128); g.fillStyle = 'rgba(255,244,225,.3)'; g.fillRect(x + 3, y + 3, 58, 3); } g.strokeStyle = 'rgba(60,30,40,.5)'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.strokeRect(i * 64, 0, 64, 128); g.strokeRect(i * 64 - 32, 128, 64, 128); } },
  armenian(g) { // five-foot-way tiles: our own eight-petal flower in teal, brick red and cream
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 64, y = j * 64; g.save(); g.translate(x + 32, y + 32); g.fillStyle = '#f3dfb8'; g.fillRect(-32, -32, 64, 64); g.fillStyle = '#2f8478'; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(a * 32, b * 32); g.arc(a * 32, b * 32, 15, 0, 7); g.fill(); } for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * 0.785); g.fillStyle = k % 2 ? '#d98c3a' : '#b9432f'; g.beginPath(); g.ellipse(0, -14, 5.4, 11, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#f3dfb8'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.restore(); } joints(g, 'rgba(70,40,40,.4)', 2, [0, 64, 128, 192], [0, 64, 128, 192]); },
  pantai(g) { g.fillStyle = '#cfcfca'; g.fillRect(0, 0, 256, 256); for (const [x, y, t] of [[0, 0, 0.1], [128, 0, 0.02], [0, 128, 0.04], [128, 128, 0.14]]) { g.fillStyle = `rgba(70,80,100,${t})`; g.fillRect(x, y, 128, 128); } joints(g, 'rgba(70,74,90,.55)', 4, [0, 128], [0, 128]); },
  weld(g) { for (let i = 0; i < 8; i++) { g.fillStyle = ['#a38a6c', '#947b60', '#b0967a', '#8b745b'][Math.floor(hash(i + 3) * 4)]; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(50,34,28,.65)'; g.fillRect(0, i * 32, 256, 3.4); g.fillStyle = 'rgba(60,40,30,.2)'; for (let k = 0; k < 4; k++) g.fillRect(hash(i * 7 + k) * 200, i * 32 + 6 + k * 6, 60 + hash(k + i) * 60, 1.5); g.fillStyle = '#4c4038'; for (const x of [14, 236]) g.fillRect(x, i * 32 + 14, 5, 5); } }, // quay planks
  chulia(g) { g.fillStyle = '#a89c98'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c2604a'; g.fillRect(96, 0, 64, 128); g.fillStyle = '#5f9a8c'; g.fillRect(160, 128, 96, 64); g.fillStyle = '#e2cf9e'; g.fillRect(96, 192, 64, 64); joints(g, 'rgba(50,34,46,.5)', 3, [96, 160], [0, 64, 128, 192]); g.save(); crack(g, 40, 10, 6, 34, 4); crack(g, 210, 20, 5, 30, 9); g.restore(); }, // concrete mended with whatever tiles were left
  airitam(g) { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? '#dfe3c8' : '#4f9272'; g.fillRect(i * 32, j * 32, 32, 32); } joints(g, 'rgba(40,60,50,.35)', 1.5, [0, 32, 64, 96, 128, 160, 192, 224], [0, 32, 64, 96, 128, 160, 192, 224]); blot(g, 90, 90, 80, 'rgba(30,50,50,.35)', 256); blot(g, 200, 190, 60, 'rgba(235,245,240,.3)', 256); }, // wet-market tiles
  gurney(g) { g.fillStyle = '#f0ebe4'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4b4658'; for (const y of [0, 128]) { g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + 34 + Math.sin((x / 256) * 6.283 * 2) * 22); for (let x = 256; x >= 0; x -= 8) g.lineTo(x, y + 86 + Math.sin((x / 256) * 6.283 * 2) * 22); g.fill(); } }, // promenade waves
  ferringhi(g) { g.fillStyle = '#e9cf9c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 18; i++) blot(g, hash(i) * 256, hash(i + 50) * 256, 20 + hash(i + 9) * 40, i % 2 ? 'rgba(255,240,205,.5)' : 'rgba(186,144,92,.3)', 256); g.strokeStyle = 'rgba(176,136,88,.4)'; g.lineWidth = 3; for (let j = 0; j < 8; j++) { g.beginPath(); for (let x = 0; x <= 256; x += 16) g.lineTo(x, j * 32 + 12 + Math.sin(x / 40.75 + j * 2) * 6); g.stroke(); } }, // sand
  bayan(g) { g.fillStyle = '#b9bfc4'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(60,76,100,${0.04 + hash(i + j * 9) * 0.14})`; g.fillRect(i * 64 - (j % 2) * 32, j * 64, 62, 62); } joints(g, 'rgba(66,76,92,.5)', 3, [], [0, 64, 128, 192]); g.fillStyle = '#e6b93c'; g.fillRect(96, 0, 40, 256); g.fillStyle = 'rgba(120,86,20,.5)'; for (let i = 0; i < 8; i++) for (const x of [104, 118]) g.fillRect(x, i * 32 + 8, 8, 16); }, // grey pavers with the yellow guide strip
  hill(g) { g.fillStyle = '#5e7f49'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) blot(g, hash(i) * 256, hash(i + 40) * 256, 14 + hash(i + 7) * 34, ['rgba(128,168,84,.6)', 'rgba(52,84,52,.6)', 'rgba(110,92,62,.5)'][i % 3], 256); for (let i = 0; i < 60; i++) { g.save(); g.translate(hash(i + 3) * 256, hash(i + 99) * 256); g.rotate(hash(i) * 6); g.fillStyle = ['#a8843c', '#9cc060', '#8a5a34'][i % 3]; g.fillRect(-6, -1.6, 12, 3.2); g.restore(); } },
  balik(g) { g.fillStyle = '#93b85c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) blot(g, hash(i) * 256, hash(i + 40) * 256, 14 + hash(i + 7) * 30, ['rgba(176,206,110,.6)', 'rgba(96,140,62,.5)', 'rgba(176,138,90,.5)'][i % 3], 256); },
};
const pave = (z) => canvasTex(256, 256, (g) => { (PAVE[z] || PAVE.penang)(g); wear(g, 256, 256, { stones: 2600, stains: 7, k: 0.8, seed: 9, wrap: true }); });
const stripes = (a, b) => (g) => { g.fillStyle = a; g.fillRect(0, 0, 32, 128); g.fillStyle = b; g.fillRect(0, 128, 32, 128); };
const blocks = (c, j, n, moss) => (g) => { g.fillStyle = c; g.fillRect(0, 0, 32, 256); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(40,36,48,${hash(i + n) * 0.18})`; g.fillRect(0, (i * 256) / n, 32, 256 / n); g.fillStyle = j; g.fillRect(0, (i * 256) / n, 32, 4); } if (moss) for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(110,150,76,.75)' : 'rgba(74,112,58,.7)'; g.beginPath(); g.ellipse(hash(i) * 32, hash(i + 60) * 256, 3 + hash(i + 7) * 5, 3 + hash(i + 8) * 7, 0, 0, 7); g.fill(); } };
const KERB = {
  penang: stripes('#fff3dc', '#2b2533'), weld: stripes('#f2bd3a', '#2b2930'), // town black and white, dockside yellow and black
  armenian: blocks('#b7a698', 'rgba(60,40,44,.7)', 3), pantai: blocks('#e3e3dd', 'rgba(70,74,90,.6)', 2), gurney: blocks('#f6f1ec', 'rgba(110,100,124,.5)', 2), ferringhi: blocks('#efe2c4', 'rgba(150,120,80,.5)', 2), hill: blocks('#7d8676', 'rgba(38,48,42,.8)', 4, true),
  chulia(g) { blocks('#9a918f', 'rgba(40,30,40,.7)', 4)(g); g.fillStyle = '#2a2430'; for (let i = 0; i < 4; i++) for (const y of [18, 32, 46]) g.fillRect(6, i * 64 + y, 20, 6); }, // slotted slabs over the drain
  airitam(g) { g.fillStyle = '#a9ad9a'; g.fillRect(0, 0, 32, 256); g.fillStyle = '#27302e'; g.fillRect(9, 0, 15, 256); g.fillStyle = 'rgba(120,170,160,.5)'; g.fillRect(12, 0, 5, 256); g.fillStyle = '#b7bba8'; for (const y of [0, 128]) g.fillRect(4, y, 24, 26); }, // open drain with little bridges
  bayan(g) { g.fillStyle = '#d3d6d6'; g.fillRect(0, 0, 32, 256); g.fillStyle = 'rgba(60,70,84,.6)'; for (const y of [0, 128]) g.fillRect(0, y, 32, 4); },
  balik(g) { g.fillStyle = '#a58c5c'; g.fillRect(0, 0, 32, 256); for (let i = 0; i < 90; i++) { g.fillStyle = ['#8fb556', '#7da247', '#a9c96b', '#94794a'][i % 4]; g.beginPath(); g.ellipse(hash(i) * 32, hash(i + 90) * 256, 3 + hash(i + 4) * 4, 3 + hash(i + 5) * 5, 0, 0, 7); g.fill(); } }, // no kerb: earth and grass
};
const kerb = (z) => canvasTex(32, 256, (g) => { (KERB[z] || KERB.penang)(g); wear(g, 32, 256, { stones: 420, stains: 6, k: 1.2, seed: 6 }); });
const cache = {}; // the areas of this trip; the rest is let go, a phone has little memory
export const forget = (need) => { for (const z in cache) if (!need.has(z)) { cache[z].forEach((q) => q.dispose()); delete cache[z]; } };
export const ground = (z) => (cache[z] ||= [road(z), pave(z), kerb(z)].map((t, i) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 170 / (i ? 2.4 : 9.7)); return t; }));

// ---- air. Morning, noon and night lean this far towards the area's own sky; the evening colours are those in street.js.
// fog = [near, far] times the hour's own. n = colour of the night. leaf = the ridge.
const A = (top, bot, fog, sky, gnd, sun, n, haze = [1, 1], leaf = '#4d7a70') => ({ top, bot, fog, sky, gnd, sun, n, haze, leaf });
export const AIR = {
  bridge: A('#4fa9dc', '#e4f1f0', '#d3e6e8', '#f4fbff', '#9fb4bc', '#fffaf0', '#2f4a86', [0.85, 1.05], '#5f8a94'),
  bayan: A('#3f8bd0', '#dbe8f2', '#d2dfe9', '#f4faff', '#a9b2b8', '#fbfcff', '#34507e', [1.15, 1.1], '#64859a'),
  weld: A('#58a3b4', '#f3e2ba', '#e8d8b4', '#fff4dc', '#b09c80', '#fff0cc', '#3f4c6c', [0.8, 0.95], '#7d8a78'),
  pantai: A('#1566cf', '#c4e6ff', '#d9ecf8', '#ffffff', '#b4b8c0', '#ffffff', '#27407c', [1.25, 1.1], '#5c8296'),
  armenian: A('#5db4c4', '#ffe4b0', '#f8dcae', '#fff2d8', '#c08e70', '#ffecc0', '#5a3a5c', [0.85, 0.95], '#8a8f68'),
  chulia: A('#6a7fca', '#fbd3c4', '#ecc6bc', '#fff0ea', '#a88088', '#ffe6d2', '#4a2868', [0.8, 0.95], '#8d7f8c'),
  penang: A('#2a90cc', '#fff0a8', '#f3e3aa', '#fffbe6', '#b8a884', '#fff6c8', '#6a3050', [0.9, 1], '#7f9068'),
  airitam: A('#62b4a4', '#eef4c4', '#d9e8bc', '#fbffe6', '#94a374', '#fff8cc', '#2f5a58', [0.8, 0.95], '#4f8a5c'),
  hill: A('#5aa59a', '#c6e6c8', '#aed4b6', '#e4fbe4', '#6a8a5c', '#eefbd0', '#1f5050', [0.6, 0.85], '#35704e'),
  gurney: A('#6d8fe0', '#ffdce0', '#ecd6e2', '#fff4f8', '#a898b0', '#fff0ea', '#4c3a80', [1.1, 1.05], '#7a80a4'),
  ferringhi: A('#12a4d4', '#fff0c8', '#fde4b8', '#fff8e4', '#c4a67c', '#fff0c0', '#2c5078', [1.05, 1.05], '#3f8f6a'),
  balik: A('#46b4e4', '#f2f8b4', '#e0eeac', '#fdffe2', '#9ab464', '#fff8c0', '#2c5a48', [1.2, 1.1], '#4f9a50'),
};
const LEANS = { morning: 0.38, noon: 0.72, evening: 0.12, night: 0.5 }, col = (h) => new THREE.Color(h);
export function tune(o, t) { // o = one light of daylight.js
  const a = AIR[o.id], k = LEANS[t]; if (!a) return o; o.leaf = col(a.leaf); o.near *= a.haze[0]; o.far *= a.haze[1];
  if (t === 'night') { const n = col(a.n); o.bot.lerp(n, k); o.fog.lerp(n.clone().multiplyScalar(0.8), k); o.top.lerp(n.clone().multiplyScalar(0.3), k * 0.7); o.sky.lerp(n.clone().lerp(col('#ffffff'), 0.5), 0.3); return o; }
  for (const q of ['top', 'bot', 'fog', 'sky', 'gnd', 'sun']) o[q].lerp(col(a[q]), q === 'sun' && t === 'morning' ? 0.15 : k); return o;
}
// how much shop neon lies on the wet road at night
export const NEON = { chulia: 1, penang: 0.9, armenian: 0.5, airitam: 0.55, weld: 0.45, pantai: 0.3, gurney: 0.5, ferringhi: 0.35, bayan: 0.12, hill: 0, balik: 0, bridge: 0.2 };
// lamp post, shop colour wash, houses without awnings, house heights (index of TALL in street.js), how often one real name comes back
export const LAMP = { bayan: 'lampM', gurney: 'lampM', weld: 'lampM', hill: 'lampG', ferringhi: 'lampG', balik: 'lampK' };
export const WASH = { armenian: '#fff0dc', pantai: '#f2f7ff', weld: '#f0dcc0', chulia: '#f4dcec', penang: '#fff4d4', airitam: '#dcecc4', gurney: '#fff0f4', ferringhi: '#fff2d0', hill: '#d4e8d0', bayan: '#e6f0fa', balik: '#fff0c4' };
export const BARE = new Set(['pantai', 'weld', 'bayan']), HIGH = { armenian: [2, 4, 2, 4, 0], pantai: [1, 3, 1, 3, 0], penang: [1, 3, 0, 1, 3], hill: [2, 4], balik: [2, 4], ferringhi: [2, 4, 0] }, REPS = { hill: 1, ferringhi: 2, gurney: 2 };

// ---- the title when you cross over: the area's own name on a painted plate, with its pavement pattern as a border
const TITLE = { bridge: ['#2f6f9a', '#fff3dc'], bayan: ['#2b5f94', '#ffd34d'], weld: ['#8a4a2c', '#ffd98a'], pantai: ['#1f4f86', '#ffffff'], armenian: ['#a5342a', '#ffe08a'], chulia: ['#6a2a78', '#ffb8e0'], penang: ['#c23a2c', '#ffe25c'], airitam: ['#2c7356', '#ffe9a0'], hill: ['#28584a', '#c9f0b0'], gurney: ['#54427c', '#ffd6e4'], ferringhi: ['#0f7f94', '#ffe4a4'], balik: ['#4f7a26', '#fff2a0'] };
export function areaTitle(el, z, c, esc = (t) => t) {
  const [bg, ink] = TITLE[z] || TITLE.penang, t = z === 'bridge' ? null : ground(z)[1].image; let tile = ''; try { tile = t ? `background-image:url(${t.toDataURL('image/jpeg', 0.8)})` : ''; } catch {}
  el.innerHTML = `<section class="area" style="--bg:${bg};--ik:${ink}"><i style="${tile}"></i><b>${esc(c.name)}</b><span>${esc(c.zh || c.en || '')}</span><i style="${tile}"></i></section>`;
}
