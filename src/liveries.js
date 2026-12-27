import * as THREE from 'three';
import { PART } from './characters.js';
// The look of the traffic per area: which of the paint colours drive there, and a livery or a load for some models.
// Looks only. Models, sizes and rules come from the sim; the sim's own `tint` number is only read. No red, orange or yellow bodies (lamps and the player own those), nothing in front of a lamp.
// Paint numbers (PAINT in vehicles.js): 0 blue 1 cream 2 grey 3 teal 4 lime 5 purple 6 pink 7 periwinkle
export const TINTS = { bridge: [1, 0, 7, 3], bayan: [1, 0, 1, 7], weld: [3, 1, 0, 1], pantai: [1, 0, 3, 1], armenian: [3, 1, 6, 4], chulia: [5, 6, 7, 0], penang: [0, 1, 3, 0], airitam: [4, 1, 0, 3], hill: [3, 1, 4, 1], gurney: [6, 0, 1, 5], ferringhi: [3, 1, 6, 0], balik: [4, 0, 1, 3] };
const WOOD = '#b98350', CREAM = '#fbf5e6', STEEL = '#c9ced6', GREENS = ['#6fae4a', '#8fc05a', '#4f8f4a'];
const load = (b, y, z, f) => b.tag(PART.load, [0, y, z], () => f(b)); // sways with the lorry
const recolour = (b, map) => { const m = Object.entries(map).map(([a, c]) => [new THREE.Color(a), new THREE.Color(c)]); for (const g of b.parts) { const a = g.attributes.color, q = m.find(([k]) => Math.abs(k.r - a.getX(0)) + Math.abs(k.g - a.getY(0)) + Math.abs(k.b - a.getZ(0)) < 0.004); if (q) for (let i = 0; i < a.count; i++) a.setXYZ(i, q[1].r, q[1].g, q[1].b); } };
const empty = (b) => { b.parts = b.parts.filter((g) => g.userData.bone !== PART.load); };
const rack = (b, y, z0, z1, w) => { for (const s of [-1, 1]) b.cap(0.03, [s * w, y, z0], [s * w, y, z1], STEEL, 5); for (const z of [z0, z1]) b.cap(0.025, [-w, y, z], [w, y, z], STEEL, 5); };
const basket = (b, x, y, z, r, cs) => { b.cyl(r * 0.82, r * 0.9, x, y + r * 0.45, z, WOOD, 'y', 9, r); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.ball(r * 0.42, x + Math.cos(a) * r * 0.5, y + r * 1.0, z + Math.sin(a) * r * 0.5, cs[i % cs.length], 1); } b.ball(r * 0.42, x, y + r * 1.2, z, cs[0], 1); };
const crate = (b, x, y, z, w, l, cs) => { b.rbox(w, 0.24, l, x, y + 0.12, z, WOOD, 0.03); for (let i = 0; i < 6; i++) b.ball(0.13, x + ((i % 3) - 1) * w * 0.3, y + 0.28, z + (i > 2 ? 0.22 : -0.22) * l, cs[i % cs.length], 1); };
const board = (b, x, y, z, l, c, d) => { b.orb(0.26, 0.055, l / 2, x, y, z, c, 10); b.orb(0.05, 0.06, l / 2 - 0.08, x, y + 0.008, z, d, 6); };
const band = (b, hw, z0, z1, y0, y1, c) => b.loft([[z0, hw + 0.012, y0, y1, 0.04], [z1, hw + 0.012, y0, y1, 0.04]], c, 0.015, 1);
const box = (b, c, stripe, mark) => { empty(b); load(b, 1.2, 0.9, () => { b.rbox(2.08, 1.36, 4.6, 0, 1.86, 0.92, c, 0.07); for (const z of [-0.9, 0, 0.9, 1.8]) for (const s of [-1, 1]) b.box(0.05, 1.16, 0.1, s * 1.045, 1.86, z + 0.45, stripe); b.box(1.9, 0.22, 0.05, 0, 2.1, 3.235, stripe); b.box(0.05, 1.2, 0.05, 0, 1.86, 3.24, '#6a7078'); mark && b.cyl(0.2, 0.04, 0.55, 1.62, 3.235, mark, 'z', 12); }); };
const pots = (b, y, zs, w) => { for (const z of zs) for (const x of [-w, w]) { b.cyl(0.16, 0.24, x, y + 0.12, z, '#a8694a', 'y', 8, 0.2); b.ball(0.29, x, y + 0.46, z, GREENS[Math.abs(Math.round(z * 3 + x * 5)) % 3], 1); } };
const cases = (b, y) => { b.rbox(0.62, 0.3, 0.85, -0.38, y + 0.16, 0.1, '#7a6aa8', 0.06); b.rbox(0.5, 0.26, 0.7, 0.34, y + 0.14, -0.1, '#4f8f88', 0.06); b.rbox(0.44, 0.24, 0.6, 0.3, y + 0.13, 0.68, '#a57a52', 0.05); b.box(0.64, 0.05, 0.08, -0.38, y + 0.32, 0.1, CREAM); };
// body = its paint. all = every one of them wears it; without it every second one
export const LIVERY = {
  bridge: { lorry: { all: 1, f: (b) => box(b, '#5b86ac', '#4a7296', CREAM) } },
  bayan: { // factory buses and vans, goods in plain boxes
    bus: { all: 1, f: (b) => { recolour(b, { '#1fa08a': '#2f66ac', '#17806c': '#24508a', '#ffc23d': '#8fc4e8' }); band(b, 1.15, -4.2, 4.3, 0.42, 0.56, '#8fc4e8'); } },
    lorry: { all: 1, f: (b) => { recolour(b, { '#3f86c0': '#e9edf0' }); box(b, '#eef2f4', '#c6d2da', '#2a9d8f'); } },
    van: { all: 1, body: '#eef2f4', f: (b) => { band(b, 0.915, -2.0, 2.2, 0.74, 0.92, '#2f66ac'); b.rbox(0.9, 0.2, 0.9, 0, 2.16, 0.6, '#d3d9de', 0.05); } } },
  weld: { // port: crates, sacks, iceboxes of fish
    lorry: { all: 1, f: (b) => { recolour(b, { '#3f86c0': '#4f8a80' }); empty(b); load(b, 1.2, 0.9, () => { [[-0.5, 2.6], [0.5, 2.55], [-0.5, 1.45], [0.5, 1.5], [0, 0.3], [-0.45, -0.8], [0.5, -0.75]].forEach(([x, z], i) => { b.rbox(0.92, 0.8, 0.96, x, 1.62, z, i % 2 ? '#a9764a' : '#c08d5a', 0.04); b.box(0.96, 0.08, 1.0, x, 1.62, z, '#8a5c38'); }); for (const [x, z] of [[-0.3, 2.0], [0.35, 1.9], [0, 0.9]]) b.rbox(0.9, 0.36, 0.7, x, 2.2, z, '#e0cfa8', 0.16); }); } },
    van: { all: 1, body: '#4f93b8', f: (b) => { rack(b, 2.12, -1.1, 1.8, 0.62); for (const [x, z] of [[-0.32, -0.5], [0.34, -0.45], [0, 0.6], [0.05, 1.35]]) { b.rbox(0.56, 0.32, 0.66, x, 2.3, z, '#f4f8fa', 0.05); b.rbox(0.58, 0.07, 0.68, x, 2.48, z, '#8fc4d8', 0.03); } } } },
  pantai: { // office cars
    sedan: { body: '#4a6cb0', f: (b) => { band(b, 0.88, -1.9, 1.9, 0.5, 0.55, '#e6e9ee'); for (const s of [-1, 1]) b.cap(0.02, [s * 0.86, 0.97, -1.0], [s * 0.86, 0.97, 1.3], '#e6e9ee', 4); } }, mpv: { body: '#d7dce4', f: (b) => band(b, 0.9, -1.9, 1.95, 0.52, 0.58, '#4a6cb0') } },
  armenian: { // old two-tone cars with a white roof, a suitcase on top
    sedan: { body: '#5f9f98', f: (b) => { b.rbox(1.34, 0.08, 1.24, 0, 1.69, 0.25, CREAM, 0.03); band(b, 0.88, -1.9, 1.9, 0.62, 0.8, CREAM); rack(b, 1.76, -0.2, 0.72, 0.5); b.rbox(0.72, 0.24, 0.46, -0.05, 1.89, 0.2, '#a57a52', 0.05); for (const x of [-0.27, 0.17]) b.box(0.06, 0.26, 0.48, x, 1.89, 0.2, '#6f4c34'); } },
    hatch: { body: '#9fc0b4', f: (b) => { b.rbox(1.28, 0.08, 1.66, 0, 1.77, 0.5, CREAM, 0.03); band(b, 0.85, -1.6, 1.6, 0.6, 0.76, CREAM); } }, van: { body: '#7fa8b8', f: (b) => { rack(b, 2.12, -1.2, 1.7, 0.62); for (const z of [-0.6, 0.2, 1.0]) b.cyl(0.17, 1.1, 0, 2.3, z, ['#c98fa8', '#5f9f98', '#e6d3a4'][Math.round(z + 1)] || '#e6d3a4', 'x', 10); } } },
  chulia: { // backpackers
    van: { all: 1, body: '#8a62b8', f: (b) => { rack(b, 2.12, -1.2, 1.8, 0.64); [['#4f8f88', -0.35, -0.7], ['#c86a98', 0.35, -0.5], ['#4b6fb0', -0.3, 0.3], ['#7fa84a', 0.32, 0.55], ['#8a6ab0', 0, 1.25]].forEach(([c, x, z]) => { b.orb(0.27, 0.22, 0.38, x, 2.32, z, c, 9); b.cyl(0.09, 0.5, x, 2.36, z + 0.36, CREAM, 'x', 8); }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.cyl(0.13, 0.03, s * 0.92, 0.84, -1.0 + i * 0.75, ['#f3b8d4', '#a8e0d0'][i % 2], 'x', 8); } },
    hatch: { body: '#d87fae', f: (b) => { rack(b, 1.76, -0.1, 1.1, 0.5); b.orb(0.26, 0.2, 0.36, -0.2, 1.93, 0.4, '#4f8f88', 9); b.orb(0.24, 0.2, 0.34, 0.3, 1.92, 0.6, '#6a5fa8', 9); } } },
  penang: { // town taxis in white and blue, shopping on the roof
    sedan: { body: '#f2efe6', f: (b) => { band(b, 0.88, -1.95, 1.95, 0.55, 0.8, '#2f7fb8'); b.rbox(0.5, 0.17, 0.2, 0, 1.68, 0.2, '#dff0f8', 0.05); } }, mpv: { body: '#5f8fc0', f: (b) => { [['#c86a98', -0.35, 0], ['#4f9a80', 0.3, 0.15], ['#e6d3a4', -0.1, 0.75]].forEach(([c, x, z]) => b.rbox(0.44, 0.34, 0.4, x, 2.2, z, c, 0.04)); } } },
  airitam: { // market lorries and vans
    lorry: { all: 1, f: (b) => { recolour(b, { '#3f86c0': '#5f9a58' }); empty(b); load(b, 1.2, 0.9, () => { for (let i = 0; i < 8; i++) basket(b, i % 2 ? 0.48 : -0.48, 1.42, 2.75 - (i >> 1) * 1.02, 0.44, [GREENS, ['#a56ab0', '#8a4f98'], ['#e8ecd8', '#d2dcb0'], GREENS][i % 4]); }); } },
    van: { all: 1, body: '#8fb86a', f: (b) => { rack(b, 2.12, -1.2, 1.8, 0.66); crate(b, -0.32, 2.12, -0.5, 0.58, 0.8, GREENS); crate(b, 0.34, 2.12, -0.4, 0.56, 0.8, ['#8a4f98', '#a56ab0']); crate(b, 0, 2.12, 0.75, 1.0, 0.8, ['#dfe8c0', '#8fc05a']); } } },
  hill: { // plants for the garden, bicycles for the climb
    lorry: { all: 1, f: (b) => { recolour(b, { '#3f86c0': '#3f7a5c' }); empty(b); load(b, 1.2, 0.9, () => { pots(b, 1.42, [-0.7, 0.4, 1.5, 2.6], 0.5); for (const z of [0, 1.9]) { b.cap(0.05, [0, 1.4, z], [0, 2.3, z], '#7a5c40', 5); b.ball(0.42, 0, 2.5, z, GREENS[z ? 0 : 1], 1); } }); } },
    mpv: { body: '#66b48e', f: (b) => { for (const x of [-0.35, 0.3]) { for (const z of [-0.2, 0.85]) b.ring(0.32, 0.03, x, 2.42, z, '#3a3a46', 0, Math.PI / 2, 14); b.cap(0.028, [x, 2.42, -0.2], [x, 2.42, 0.85], x < 0 ? '#8fc4d8' : CREAM, 5); b.cap(0.024, [x, 2.42, 0.32], [x, 2.76, 0.5], x < 0 ? '#8fc4d8' : CREAM, 5); } } }, van: { all: 1, body: '#5f9470', f: (b) => { rack(b, 2.12, -1.1, 1.7, 0.62); pots(b, 2.1, [-0.6, 0.4, 1.3], 0.36); } } },
  gurney: { // pearl and pink, flowers for the mall
    sedan: { body: '#e6dbe8', f: (b) => band(b, 0.88, -1.9, 1.9, 0.52, 0.58, '#c98fb0') }, van: { all: 1, body: '#e9a9c4', f: (b) => { rack(b, 2.12, -1.0, 1.7, 0.6); for (let i = 0; i < 6; i++) { b.cyl(0.13, 0.22, i % 2 ? 0.34 : -0.34, 2.24, -0.6 + (i >> 1) * 0.9, '#a8d8d0', 'y', 8, 0.17); b.ball(0.23, i % 2 ? 0.34 : -0.34, 2.48, -0.6 + (i >> 1) * 0.9, ['#ff9fc0', CREAM, '#c8a0e0'][i % 3], 1); } } }, bus: { all: 1, f: (b) => recolour(b, { '#1fa08a': '#a878b8', '#17806c': '#8a5f9c', '#ffc23d': '#f0c4da' }) } },
  ferringhi: { // hotel vans, surfboards, swim rings
    van: { all: 1, body: '#3fb0b0', f: (b) => { rack(b, 2.12, -1.4, 1.8, 0.66); cases(b, 2.12); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.orb(0.03, 0.09, 0.24, s * 0.92, 0.7, -1.7 + i * 0.6, CREAM, 6); } },
    hatch: { body: '#7fd0c8', f: (b) => { rack(b, 1.76, -0.2, 1.2, 0.52); board(b, -0.27, 1.85, 0.4, 2.5, '#fff3dc', '#e07fa0'); board(b, 0.3, 1.85, 0.5, 2.3, '#8fd0e8', CREAM); } }, mpv: { body: '#f0dfe0', f: (b) => { b.ring(0.38, 0.13, -0.05, 2.2, 0.1, '#f0a0c0', Math.PI / 2, 0, 14); b.ring(0.32, 0.12, 0.1, 2.36, 0.9, '#7fd0c8', Math.PI / 2, 0, 14); } }, bus: { all: 1, f: (b) => recolour(b, { '#1fa08a': '#38b4c8', '#17806c': '#2a8fa4', '#ffc23d': '#fff0c0' }) },
    lorry: { all: 1, f: (b) => { recolour(b, { '#3f86c0': '#4fb0b4' }); empty(b); load(b, 1.2, 0.9, () => { for (let i = 0; i < 7; i++) b.box(1.7, 0.07, 0.62, 0, 1.5 + (i % 4) * 0.13, -0.6 + (i >> 2) * 1.9 + (i % 4) * 0.08, i % 2 ? CREAM : '#8fd0e8', 0.1); for (const [x, c] of [[-0.6, '#e07fa0'], [0, '#7fd0c8'], [0.6, CREAM]]) b.cap(0.13, [x, 1.75, 0.2], [x, 2.0, 2.9], c, 7, 0.05); }); } } },
  balik: { // old vans and small cars full of fruit; the durian lorry is at home here
    van: { all: 1, body: '#6fa052', f: (b) => { recolour(b, { '#f3ead7': '#d8c49a' }); rack(b, 2.12, -1.3, 1.8, 0.66); basket(b, -0.33, 2.12, -0.7, 0.34, ['#a9b84a', '#8fa53a']); basket(b, 0.35, 2.12, -0.6, 0.33, ['#8a4f78', '#6f3f68']); basket(b, 0, 2.12, 0.3, 0.36, ['#a9b84a', '#c0b052']); basket(b, 0.1, 2.12, 1.2, 0.34, GREENS); } },
    hatch: { body: '#e6dcbc', f: (b) => { rack(b, 1.76, -0.1, 1.2, 0.54); basket(b, -0.2, 1.76, 0.25, 0.32, ['#8a4f78', '#a56a90']); basket(b, 0.28, 1.76, 0.8, 0.3, ['#a9b84a', '#8fa53a']); } }, sedan: { body: '#5f936c', f: (b) => { b.rbox(0.8, 0.07, 0.6, 0.02, 1.62, 0.3, '#8a6a4c', 0.02); basket(b, 0.05, 1.63, 0.3, 0.33, GREENS); } },
    moto: { all: 1, keep: 1, f: (b) => { for (const s of [-1, 1]) { b.cyl(0.13, 0.3, s * 0.27, 0.62, 0.42, WOOD, 'y', 8, 0.17); b.ball(0.13, s * 0.27, 0.8, 0.38, s < 0 ? '#a9b84a' : '#8a4f78', 1); b.ball(0.11, s * 0.27, 0.82, 0.52, s < 0 ? '#8fa53a' : '#a56a90', 1); } } } },
};
export const liveryOf = (z, model, tint) => { const l = LIVERY[z]?.[model]; return l && (l.all || tint % 2 === 0) ? z : ''; };
export const colourOf = (z, tint) => { const l = TINTS[z]; return l ? l[tint % l.length] : tint; };
