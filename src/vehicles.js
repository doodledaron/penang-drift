import * as THREE from 'three';
import { LIVERY, colourOf, liveryOf } from './liveries.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, bendy, canvasTex, hash, lifeT, paintMat } from './lib.js';
import { motion, road, spring } from './motion.js';
import { PART, addHead, addPerson, makeAvatar, makeOfficer, Walker, WALKERS, TRAVELLERS, SKIN } from './characters.js';
import { CAB, fitCabin, pivots } from './cabin.js';
import { seatPose } from './board.js';
import { DIM as HIT } from './sim.js';

// Toy cars: soft hull, thin pillars, big clear windows and a big-headed driver. Every design is generic, no badges.
const RUB = '#2a262c', TRIM = '#4a4650', CREAM = '#fff3dc', STEEL = '#c9ccd2', TUB = '#a58873', WOOD = '#a8703f', TOMATO = '#e8402c';
const PAINT = ['#4b8fd0', '#f1ead8', '#93a3b0', '#2f9a86', '#a9c56a', '#8f5fb0', '#e79bb4', '#7a8fc9']; // no orange, yellow or red: those belong to the lamps and the player
const SIZE = { ...HIT, player: [0.85, 1.78], uncle: HIT.moto, tiny: [0.78, 1.6], taxi: [0.88, 2.08], vintage: [0.86, 1.86], ev: [0.85, 1.76], defender: [0.89, 1.84], racer: [0.9, 1.98], bicycle: HIT.bicycle || [0.34, 0.9], flymoto: HIT.flymoto || [0.36, 1.1] };
const KIDS = ['uncle', 'auntie', 'student', 'makcik', 'boss', 'hawker', 'nenek', 'tourist'];
const BIKE = new Set(['moto', 'uncle', 'bicycle', 'flymoto']);
export const PLAYER_CARS = ['player', 'tiny', 'sedan', 'mpv', 'taxi', 'vintage', 'ev', 'defender', 'racer'];
const OWN = { sedan: '#2f6cc0', mpv: '#7a55a8' }; // your own ones; traffic keeps the PAINT colours
// npc.variant picks the look; the first one is the default
export const VARIANTS = { moto: ['rider', 'delivery', 'family', 'uncle', 'gas'], bicycle: ['uncle', 'tourist', 'student'], trishaw: ['tourists', 'empty'] };
const kindOf = (model, v) => (VARIANTS[model] ? (VARIANTS[model].includes(v) ? v : VARIANTS[model][0]) : v === 'boot' || v === 'empty' ? v : ''); // cars: 'boot' = boot open, 'empty' = nobody inside

function wheels(b, w, zs, r = 0.33, wide = 0.28) {
  zs.forEach((z, i) => { for (const s of [-1, 1]) b.tag(i ? PART.wheelB + i - 1 : s < 0 ? PART.wheelL : PART.wheelR, [i ? 0 : s * (w - wide / 2), r, z], () => { b.cyl(r, wide, s * (w - wide / 2 + 0.02), r, z, RUB, 'x', 16); b.cyl(r * 0.56, 0.05, s * (w + 0.03), r, z, '#e9e6df', 'x', 10); for (let k = 0; k < 3; k++) b.box(0.02, r * 0.4, r * 0.17, s * (w + 0.055), r + Math.cos(k * 2.094) * r * 0.3, z + Math.sin(k * 2.094) * r * 0.3, '#6a6570', k * 2.094); }); });
  b.wheelR = r;
}
function wire(b, x, z, r) { b.wheelR = r; b.tag(x < 0 || (!x && z < 0) ? PART.wheelL : x > 0 ? PART.wheelR : PART.wheelB, [x, r, z], () => { b.ring(r - 0.05, 0.05, x, r, z, RUB, 0, Math.PI / 2, 18); b.ring(r - 0.1, 0.018, x, r, z, STEEL, 0, Math.PI / 2, 14); b.cyl(0.06, 0.12, x, r, z, STEEL, 'x', 8); for (let i = 0; i < 3; i++) b.box(0.014, (r - 0.1) * 2, 0.014, x, r, z, STEEL, i * 1.047); }); }
function discs(b, w, zs, r, c, dot) { zs.forEach((z, i) => { for (const s of [-1, 1]) b.tag(i ? PART.wheelB + i - 1 : s < 0 ? PART.wheelL : PART.wheelR, null, () => { b.cyl(r * 0.78, 0.05, s * (w + 0.055), r, z, c, 'x', 14); for (let k = 0; k < 4; k++) b.box(0.02, r * 0.34, 0.05, s * (w + 0.078), r + Math.cos(k * 1.571) * r * 0.46, z + Math.sin(k * 1.571) * r * 0.46, dot, k * 1.571); }); }); } // flush wheel covers
// glass: a tapered block, bottom corners and top corners given separately
function pane(w0, w1, y0, y1, zf0, zf1, zr0, zr1) {
  const g = new THREE.BoxGeometry(2, 1, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) > 0, f = p.getZ(i) < 0; p.setXYZ(i, p.getX(i) * (t ? w1 : w0), t ? y1 : y0, f ? (t ? zf1 : zf0) : (t ? zr1 : zr0)); }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}
function cabin(b, G, c, { hw, belt, top, zf, zft, zrt, zr, mid, roof = c, ins = 0.07, taper = 0.12, pil = 0.055 }) {
  if (ghost) { mid = [CAB[b.model].door[1] + 0.035, ...(mid || []).slice(1)]; b.cab = { hw, belt, top, zf, zft, zrt, zr, w0: hw - ins, w1: hw - ins - taper, frame: c }; } // a car you drive: the pillar stands behind its door
  const w0 = hw - ins, w1 = hw - ins - taper;
  b.loft([[zf + 0.08, w0 - 0.05, belt - 0.12, belt + 0.09, 0.04], [zr - 0.07, w0 - 0.05, belt - 0.12, belt + 0.09, 0.04]], TUB, 0, 1);
  b.loft([[zft - 0.05, w1 + 0.05, top - 0.03, top + 0.09, 0.06], [(zft + zrt) / 2, w1 + 0.06, top - 0.03, top + 0.13, 0.08], [zrt + 0.07, w1 + 0.05, top - 0.03, top + 0.09, 0.06]], roof, 0.07, 2);
  for (const s of [-1, 1]) {
    b.cap(pil, [s * w0, belt, zf], [s * w1, top, zft], c, 6); b.cap(pil * 1.15, [s * w0, belt, zr], [s * w1, top, zrt], c, 6);
    for (const m of mid || []) b.cap(pil * 0.9, [s * w0, belt, m], [s * w1, top, m], c, 6);
  }
  G.push(pane(w0 - 0.01, w1, belt, top, zf, zft, zr, zrt));
}
let nobody = false; // true while building a parked car with no one in it
let ghost = false; // true while building a car whose driver is a separate mesh (setDriver)
function crew(b, list, y, r = 0.3) { b.seat = [list[0][0], y, list[0][1], r]; if (nobody) list = []; else if (ghost) { b.riders = list.slice(1).map((a) => [...a, r, y]); return; } list.forEach(([x, z, st, sk], i) => { b.cap(r * 0.62, [x, y - r * 1.75, z], [x, y - r * 1.3, z], ['#fbf7ec', '#e07b35', '#5f8f6a', '#d8587a'][sk % 4], 8); b.tag(i ? PART.hull : PART.head, i ? null : [x, y - r * 1.1, z], () => addHead(b, { x, y, z, r, ry: Math.PI, style: st, skin: SKIN[sk % SKIN.length], seg: 12, back: true })); }); }
function tail(b, hw, hl, y, plateY = y) { // bumper and plate: Malaysian plates are black with white characters
  b.loft([[hl - 0.1, hw - 0.04, y - 0.12, y + 0.08, 0.08], [hl + 0.07, hw - 0.08, y - 0.12, y + 0.08, 0.08]], '#e4e0d6', 0.05, 2);
  b.rbox(0.6, 0.18, 0.05, 0, plateY, hl + 0.06, '#17151a', 0.03); for (let i = 0; i < 6; i++) b.box(0.05, 0.085, 0.02, -0.2 + i * 0.075 + (i > 2 ? 0.03 : 0), plateY, hl + 0.09, '#f7f5ee');
}
function face(b, hw, hl, y) { for (const s of [-1, 1]) b.orb(0.17, 0.15, 0.08, s * (hw - 0.28), y, -hl + 0.03, '#fff6da', 9); b.rbox(hw * 0.8, 0.12, 0.06, 0, y - 0.2, -hl + 0.02, TRIM, 0.04); }
const who = (i) => KIDS[Math.floor(hash(i * 13 + 3) * KIDS.length)];

function rider(b, { y = 0.84, z = 0.14, style = 'student', shirt, helmet, scale = 0.86, skin, skipArm, hat = 'none', pack, rig = true }) { // faces away from the camera
  const k = new Builder(); addPerson(k, { style, pose: 'ride', shirt, skin, hat: hat === 'own' ? null : hat, skipArm, back: true, rig });
  if (helmet) k.tag(rig ? PART.head : PART.hull, null, () => { k.shell(0.42, 0, 0.83, -0.01, helmet, { to: 1.72, ws: 16, hs: 6, rx: -0.22 }); k.shell(0.434, 0, 0.83, -0.01, helmet === '#fbf7ec' ? '#d8402f' : CREAM, { gap: Math.PI - 0.17, from: 0.05, to: 1.6, ws: 2, hs: 6, rx: -0.22 }); k.orb(0.3, 0.035, 0.14, 0, 0.98, 0.36, helmet, 10, 0.2); });
  if (pack) { k.rbox(0.38, 0.42, 0.2, 0, 0.3, -0.27, pack, 0.09, 2); k.rbox(0.26, 0.18, 0.08, 0, 0.22, -0.38, pack, 0.04); k.rbox(0.28, 0.03, 0.03, 0, 0.37, -0.375, CREAM, 0.01); }
  b.put(k, { y, z, ry: Math.PI, scale });
}
function underbone(b, c) { // the kapcai: leg shield, step-through frame, fat little tyres. Stands on y = 0 so it leans about the ground.
  b.wheelR = 0.3; for (const z of [-0.66, 0.64]) b.tag(z < 0 ? PART.wheelL : PART.wheelB, [0, 0.3, z], () => { b.cyl(0.3, 0.16, 0, 0.3, z, RUB, 'x', 16); b.cyl(0.16, 0.18, 0, 0.3, z, STEEL, 'x', 10); b.box(0.2, 0.28, 0.05, 0, 0.3, z, TRIM); });
  b.loft([[-0.35, 0.11, 0.36, 0.5, 0.07], [0.1, 0.16, 0.36, 0.7, 0.12], [0.5, 0.18, 0.44, 0.8, 0.12], [0.92, 0.13, 0.58, 0.82, 0.1]], c, 0.07);
  b.loft([[-0.62, 0.15, 0.42, 0.98, 0.12], [-0.36, 0.22, 0.32, 0.94, 0.12]], c, 0.08); b.rbox(0.2, 0.08, 0.42, 0, 0.63, -0.68, c, 0.04);
  b.rbox(0.36, 0.12, 0.84, 0, 0.83, 0.36, RUB, 0.06); b.cap(0.025, [-0.32, 1.06, -0.4], [0.32, 1.06, -0.4], TRIM, 6); b.orb(0.12, 0.11, 0.08, 0, 1.0, -0.62, '#fff6da', 8);
  b.cap(0.055, [0.2, 0.3, 0.1], [0.22, 0.38, 0.86], STEEL, 7);
  b.rbox(0.26, 0.17, 0.03, 0, 0.43, 0.93, '#17151a', 0.02); b.box(0.17, 0.065, 0.02, 0, 0.43, 0.95, '#f7f5ee');
  for (const s of [-1, 1]) { b.cap(0.012, [s * 0.3, 1.06, -0.4], [s * 0.36, 1.26, -0.4], STEEL, 4); b.orb(0.07, 0.05, 0.02, s * 0.37, 1.29, -0.4, '#aab4bd', 6); }
}
const HELMET = ['#fbf7ec', '#d8402f', '#3d4a68', '#ffc23d', '#3aa394'], TEE = ['#ff8a3c', '#4c9bd0', '#5fa35a', '#e06a8c', '#f0c65a'];
const MOTO = {
  rider(b, i) { rider(b, { style: ['student', 'auntie', 'hawker', 'student'][i % 4], shirt: TEE[i % 5], helmet: HELMET[i % 5], skin: SKIN[i % 5], pack: i % 3 === 1 ? '#3d7a4f' : null }); },
  delivery(b, i) { // food delivery box as wide as the bike allows, no brand
    const c = ['#2fa56f', '#ff8a2a', '#e0559a'][i % 3]; rider(b, { z: 0, style: 'student', shirt: c, helmet: HELMET[(i + 2) % 5], skin: SKIN[(i + 2) % 5] });
    b.rbox(0.68, 0.62, 0.54, 0, 1.22, 0.68, c, 0.08, 2); b.rbox(0.7, 0.07, 0.56, 0, 1.4, 0.68, CREAM, 0.03); b.orb(0.15, 0.13, 0.03, 0, 1.15, 0.955, CREAM, 10); for (const x of [-0.05, 0.05]) b.cap(0.012, [x, 1.08, 0.99], [x, 1.22, 0.99], c, 4);
  },
  family(b, i) { // ayah, kid, mak: one seat, three helmets
    rider(b, { z: -0.12, scale: 0.8, style: 'hawker', shirt: TEE[(i + 1) % 5], helmet: '#3d4a68', skin: SKIN[i % 5] });
    rider(b, { rig: false, z: 0.24, y: 0.86, scale: 0.55, style: 'student', shirt: '#ffc23d', helmet: '#ff9fc0', skin: SKIN[i % 5] });
    rider(b, { rig: false, z: 0.6, y: 0.88, scale: 0.8, style: 'makcik', shirt: TEE[(i + 3) % 5], helmet: '#fbf7ec', skin: SKIN[i % 5] });
  },
  uncle(b, i) { rider(b, { style: 'uncle', helmet: ['#fbf7ec', '#3aa394', '#8b8784'][i % 3], skin: SKIN[(i + 1) % 4], scale: 0.92 }); for (const s of [-1, 1]) b.orb(0.07, 0.025, 0.13, s * 0.14, 0.5, -0.2, '#3aa0e0', 7); b.rbox(0.3, 0.26, 0.24, 0, 0.72, -0.86, '#c9ccd2', 0.05); },
  gas(b, i) { // LPG cylinder strapped behind, lying across the seat would block the lane, so it stands
    const c = i % 2 ? '#d8402f' : '#2f9a55'; rider(b, { z: -0.06, style: 'hawker', shirt: '#93a3b0', helmet: HELMET[(i + 3) % 5], skin: SKIN[(i + 3) % 5] });
    b.cap(0.25, [0, 1.12, 0.66], [0, 1.42, 0.66], c, 14); b.cyl(0.21, 0.08, 0, 0.88, 0.66, c, 'y', 14); b.ring(0.13, 0.025, 0, 1.76, 0.66, c, Math.PI / 2, 0, 12); b.cyl(0.05, 0.14, 0, 1.7, 0.66, '#e0b34a', 'y', 8); b.rbox(0.3, 0.16, 0.02, 0, 1.27, 0.915, CREAM, 0.01); b.cyl(0.257, 0.04, 0, 1.05, 0.66, TRIM, 'y', 14);
  },
};
const BUILD = {
  hatch(b, c, i, G, o = {}) {
    b.loft([[-1.76, 0.76, 0.3, 0.8, 0.2], [-0.95, 0.83, 0.24, 0.98, 0.2], [0.4, 0.85, 0.24, 1.0, 0.18], [1.74, 0.81, 0.28, 0.98, 0.2]], c, 0.16);
    cabin(b, G, c, { hw: 0.85, belt: 0.96, top: 1.66, zf: -0.82, zft: -0.3, zrt: 1.32, zr: 1.58, mid: [0.5], ...o });
    crew(b, o.crew || [[0.36, 0.95, who(i), i], ...(i % 3 ? [] : [[-0.36, 0.95, who(i + 40), i + 2]])], 1.27, 0.29);
    wheels(b, 0.85, [-1.1, 1.1]); tail(b, 0.85, 1.74, 0.42, 0.62); face(b, 0.85, 1.76, 0.66);
  },
  tiny(b, c, i, G) {
    b.loft([[-1.58, 0.7, 0.28, 0.84, 0.24], [-0.8, 0.77, 0.24, 0.98, 0.22], [1.56, 0.75, 0.28, 0.98, 0.24]], '#7fcdbb', 0.2);
    cabin(b, G, '#7fcdbb', { hw: 0.78, belt: 0.95, top: 1.7, zf: -0.86, zft: -0.45, zrt: 1.2, zr: 1.42, mid: [0.35], roof: CREAM });
    crew(b, [[0.32, 0.7, 'auntie', 1]], 1.33, 0.3); wheels(b, 0.78, [-1.0, 1.0], 0.3); tail(b, 0.78, 1.56, 0.42, 0.62); face(b, 0.78, 1.58, 0.66);
  },
  sedan(b, c, i, G) {
    b.loft([[-2.06, 0.78, 0.3, 0.78, 0.2], [-1.1, 0.86, 0.25, 0.94, 0.2], [0.9, 0.88, 0.25, 0.98, 0.18], [2.04, 0.83, 0.28, 0.94, 0.2]], c, 0.17);
    cabin(b, G, c, { hw: 0.88, belt: 0.93, top: 1.58, zf: -0.95, zft: -0.35, zrt: 0.85, zr: 1.38, mid: [0.28] });
    crew(b, [[0.38, 0.45, who(i + 5), i + 1], ...(i % 2 ? [[-0.38, 0.45, who(i + 21), i + 3]] : [])], 1.26, 0.28);
    wheels(b, 0.88, [-1.3, 1.28]); tail(b, 0.88, 2.04, 0.42, 0.6); face(b, 0.88, 2.06, 0.64);
  },
  mpv(b, c, i, G) {
    b.loft([[-2.12, 0.8, 0.3, 0.86, 0.2], [-1.3, 0.88, 0.25, 1.08, 0.2], [0.8, 0.9, 0.25, 1.1, 0.18], [2.1, 0.86, 0.28, 1.08, 0.2]], c, 0.16);
    cabin(b, G, c, { hw: 0.9, belt: 1.06, top: 1.88, zf: -1.3, zft: -0.7, zrt: 1.72, zr: 1.94, mid: [0.05, 1.0] });
    for (const s of [-1, 1]) b.cap(0.035, [s * 0.6, 2.06, -0.4], [s * 0.6, 2.06, 1.4], STEEL, 5);
    crew(b, [[0.38, -0.3, who(i + 9), i + 2], [-0.36, 1.25, 'student', i], [0.36, 1.25, 'student', i + 1]], 1.42, 0.28); // kids in the third row
    wheels(b, 0.9, [-1.35, 1.35], 0.35); tail(b, 0.9, 2.1, 0.44, 0.64); face(b, 0.9, 2.12, 0.72);
  },
  van(b, c, i, G) {
    b.loft([[-2.26, 0.84, 0.32, 1.0, 0.18], [-1.7, 0.91, 0.27, 1.24, 0.2], [2.24, 0.89, 0.3, 1.24, 0.16]], c, 0.14);
    b.loft([[-2.0, 0.915, 0.74, 0.92, 0.05], [2.2, 0.915, 0.74, 0.92, 0.05]], '#f3ead7', 0.02, 1);
    cabin(b, G, c, { hw: 0.92, belt: 1.22, top: 2.02, zf: -1.95, zft: -1.45, zrt: 2.02, zr: 2.14, mid: [-0.7, 0.75], roof: '#f7f1e2', taper: 0.07 });
    b.cap(0.04, [0, 1.24, 2.15], [0, 2.02, 2.04], c, 6); crew(b, [[0.4, -1.0, who(i + 2), i], [-0.42, 1.5, 'makcik', i + 1], [0.42, 1.5, 'uncle', i + 3]], 1.56, 0.29);
    wheels(b, 0.92, [-1.4, 1.45], 0.35); tail(b, 0.92, 2.24, 0.44, 0.66); face(b, 0.92, 2.26, 0.78);
  },
  lorry(b, c, i, G) { // durian run
    b.loft([[-3.26, 0.96, 0.42, 1.2, 0.16], [-1.55, 1.02, 0.4, 1.3, 0.14]], c, 0.12);
    cabin(b, G, c, { hw: 1.02, belt: 1.27, top: 2.1, zf: -3.08, zft: -2.75, zrt: -1.7, zr: -1.62, taper: 0.08 }); crew(b, [[0.45, -2.35, 'uncle', 2]], 1.66, 0.31);
    b.rbox(2.04, 0.2, 4.76, 0, 0.72, 0.88, TRIM, 0.06);
    for (const y of [0.98, 1.26, 1.54]) { b.box(2.1, 0.2, 0.09, 0, y, 3.22, y === 1.26 ? '#f2b63c' : WOOD); for (const s of [-1, 1]) b.box(0.09, 0.2, 4.7, s * 1.02, y, 0.9, y === 1.26 ? '#f2b63c' : WOOD); }
    for (const x of [-0.95, 0, 0.95]) b.box(0.12, 0.92, 0.12, x, 1.24, 3.27, '#7d5030'); for (const s of [-1, 1]) for (const z of [-1.2, 0.2, 1.7]) b.box(0.1, 0.92, 0.14, s * 1.05, 1.24, z, '#7d5030');
    b.box(1.9, 0.1, 4.5, 0, 1.15, 0.9, '#5b4030');
    b.tag(PART.load, [0, 1.2, 0.9], () => { for (let k = 0; k < 19; k++) { // durian: every face of a ball pulled out into a thorn
      const f = new THREE.IcosahedronGeometry(0.33, 1).attributes.position, p = [], v = [0, 1, 2].map(() => new THREE.Vector3()), t = new THREE.Vector3();
      for (let q = 0; q < f.count; q += 3) { v.forEach((o, m) => o.fromBufferAttribute(f, q + m)); t.copy(v[0]).add(v[1]).add(v[2]).setLength(0.45); for (let m = 0; m < 3; m++) p.push(...v[m].toArray(), ...v[(m + 1) % 3].toArray(), ...t.toArray()); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const up = k > 14, n = up ? k - 15 : k;
      b.add(g, ['#8fa53a', '#a9b84a', '#c0b052'][k % 3], up ? (n % 2 ? 0.34 : -0.34) : ((n % 3) - 1) * 0.64, up ? 1.98 : 1.5, 2.8 - (up ? (n >> 1) * 0.95 + 0.4 : Math.floor(n / 3) * 0.86), k, k * 2);
    } });
    wheels(b, 1.06, [-2.4, 1.6, 2.45], 0.42, 0.32); tail(b, 1.02, 3.26, 0.5, 0.52); face(b, 1.0, 3.26, 0.82);
  },
  bus(b, c, i, G) {
    b.loft([[-4.58, 1.06, 0.34, 1.5, 0.2], [-4.0, 1.14, 0.3, 1.58, 0.2], [4.56, 1.13, 0.32, 1.58, 0.18]], '#f7efdd', 0.14);
    b.loft([[-4.3, 1.155, 0.62, 1.2, 0.08], [4.4, 1.155, 0.62, 1.2, 0.08]], '#1fa08a', 0.03, 1); b.box(1.9, 0.12, 0.05, 0, 1.36, 4.57, '#ffc23d');
    cabin(b, G, '#f7efdd', { hw: 1.15, belt: 1.56, top: 2.72, zf: -4.4, zft: -4.3, zrt: 4.36, zr: 4.46, mid: [-2.4, -0.4, 1.6, 3.2], taper: 0.04, pil: 0.08, roof: '#fbf5e6' });
    b.rbox(1.6, 0.34, 0.16, 0, 2.62, 4.42, '#211d26', 0.08); for (let k = 0; k < 9; k++) b.box(0.09, 0.12, 0.03, -0.55 + k * 0.137, 2.62, 4.51, k === 3 ? '#211d26' : '#ffb52e');
    crew(b, [[-0.62, 3.7, 'auntie', 1], [0.02, 3.7, 'student', 3], [0.64, 3.7, 'uncle', 0], [0.6, 1, 'makcik', 2], [-0.6, 0.4, 'boss', 4]], 2.02, 0.32); b.rbox(1.7, 0.3, 3, 0, 2.95, 0.5, '#e2d8c2', 0.12);
    b.rbox(1.3, 0.36, 0.06, 0, 0.98, 4.56, '#17806c', 0.05); wheels(b, 1.13, [-3, 2.9], 0.48, 0.34); tail(b, 1.13, 4.54, 0.46, 0.5); face(b, 1.1, 4.58, 0.86);
  },
  trishaw(b, c, i, G, o, variant) { // passengers sit in FRONT, the rider pedals behind
    const full = variant !== 'empty';
    const red = '#d8402f', gold = '#ffc23d', F = ['#ff5f7e', '#ffc23d', '#ff9fc0', '#fff3dc', '#b07bd0'];
    b.rbox(1.06, 0.16, 0.74, 0, 0.6, -0.7, red, 0.07); b.rbox(1.08, 0.7, 0.14, 0, 0.95, -0.3, red, 0.07); b.rbox(1.0, 0.1, 0.34, 0, 0.34, -1.16, gold, 0.04);
    for (const s of [-1, 1]) { wire(b, s * 0.6, -0.62, 0.38); b.rbox(0.09, 0.32, 0.8, s * 0.52, 0.86, -0.7, gold, 0.04); if (full) b.cap(0.022, [s * 0.5, 1.2, -0.28], [s * 0.06, 2.45, -0.42], STEEL, 5); }
    if (full) { for (const [x, style, shirt] of [[-0.27, 'student', '#a8e0d0'], [0.27, 'auntie', '#ffd34d']]) addPerson(b, { x, y: 0.74, z: -0.62, ry: Math.PI, style, shirt, skin: SKIN[0], pose: 'ride', scale: 0.74, back: true }); b.cap(0.035, [-0.46, 1.2, -0.7], [-0.62, 1.52, -0.72], SKIN[0], 5); b.rbox(0.2, 0.15, 0.11, -0.63, 1.6, -0.72, '#3a3040', 0.04); }
    if (full) for (let k = 0; k < 8; k++) { const t = new THREE.SphereGeometry(0.78, 3, 4, (k / 8) * 6.2832, 0.7854, 0, 1.15); b.add(t.scale(1, 0.75, 1), k % 2 ? gold : red, 0, 1.96, -0.45); } else b.cyl(0.16, 1.1, 0, 1.34, -0.2, '#2f9a86', 'x', 10); // hood folded down
    for (let k = 0; k < 9; k++) b.ball(0.1, -0.54 + k * 0.135, 1.3 + (k % 2) * 0.06, -0.22, F[k % 5], 1); for (let k = 0; k < 7; k++) b.ball(0.085, -0.5 + k * 0.167, 0.56, -0.24, F[(k + 2) % 5], 1);
    wire(b, 0, 1.0, 0.35); b.cap(0.035, [0, 0.5, -0.3], [0, 0.55, 0.62], '#2c6bb0', 6); b.cap(0.035, [0, 0.35, 1.0], [0, 0.55, 0.62], '#2c6bb0', 6); b.cap(0.03, [0, 0.5, 0.6], [0, 0.94, 0.68], '#2c6bb0', 6); b.cap(0.025, [-0.3, 1.2, 0.2], [0.3, 1.2, 0.2], STEEL, 6);
    b.orb(0.17, 0.07, 0.2, 0, 0.96, 0.68, RUB, 8); rider(b, { y: 0.98, z: 0.64, style: 'uncle', skin: SKIN[3], hat: full ? 'hat' : 'cap', scale: 0.78 });
  },
  moto(b, c, i, G, o, variant) { underbone(b, c); MOTO[variant](b, i); },
  // Superman style: belly on the seat, legs straight out behind, loose shirt flapping (legL and legR are the two shirt tails here)
  flymoto(b, c, i) {
    underbone(b, c); const T = TEE[(i + 1) % 5], H = HELMET[(i + 2) % 5], k = SKIN[i % 4], P = '#3d4a68';
    b.tag(PART.load, [0, 0.92, 0.3], () => { b.cap(0.2, [0, 1.06, 0.42], [0, 1.13, -0.1], T, 12, 0.19); for (const s of [-1, 1]) { b.cap(0.07, [s * 0.18, 1.13, -0.12], [s * 0.38, 1.05, -0.24], T, 6); b.cap(0.055, [s * 0.38, 1.05, -0.24], [s * 0.3, 1.08, -0.42], k, 6); b.ball(0.075, s * 0.3, 1.08, -0.43, k, 1); b.cap(0.105, [s * 0.1, 1.04, 0.46], [s * 0.14, 1.07, 0.86], P, 8, 0.085); b.cap(0.065, [s * 0.14, 1.07, 0.86], [s * 0.17, 1.12, 1.18], k, 6); b.orb(0.075, 0.13, 0.05, s * 0.17, 1.1, 1.29, '#3aa0e0', 8, 0.25); } });
    b.tag(PART.head, [0, 1.16, -0.2], () => { b.ball(0.27, 0, 1.29, -0.42, k, 2); b.orb(0.33, 0.31, 0.34, 0, 1.36, -0.36, H, 14); b.orb(0.25, 0.13, 0.1, 0, 1.28, -0.64, '#24303a', 10); b.orb(0.336, 0.05, 0.346, 0, 1.36, -0.36, H === '#fbf7ec' ? '#d8402f' : CREAM, 14, 0.5); });
    for (const [bone, s] of [[PART.legL, -1], [PART.legR, 1]]) b.tag(bone, [0, 1.24, 0.2], () => { b.rbox(0.23, 0.035, 0.36, s * 0.115, 1.25, 0.38, T, 0.015); b.rbox(0.2, 0.03, 0.26, s * 0.125, 1.27, 0.66, T, 0.012); });
  },
  bicycle(b, c, i, G, o, variant) { // tall, thin, upright: a different outline from every motorbike
    const col = { uncle: '#2f7a55', tourist: '#ff9fc0', student: '#4b8fd0' }[variant]; for (const z of [-0.54, 0.54]) wire(b, 0, z, 0.36);
    b.cap(0.028, [0, 0.36, 0.54], [0, 0.44, 0.06], col, 5); b.cap(0.028, [0, 0.44, 0.06], [0, 0.96, 0.24], col, 5); b.cap(0.028, [0, 0.44, 0.06], [0, 0.88, -0.38], col, 5); b.cap(0.028, [0, 0.36, -0.54], [0, 1.12, -0.36], col, 5); b.cap(0.02, [0, 0.36, 0.54], [0, 0.86, 0.22], col, 5);
    b.cap(0.02, [-0.28, 1.14, -0.3], [0.28, 1.14, -0.3], STEEL, 5); b.orb(0.15, 0.06, 0.19, 0, 0.98, 0.26, RUB, 8); b.rbox(0.36, 0.26, 0.26, 0, 0.98, -0.62, '#c98a54', 0.05); b.rbox(0.38, 0.05, 0.28, 0, 1.1, -0.62, '#e0b070', 0.02); b.rbox(0.2, 0.04, 0.4, 0, 0.8, 0.62, STEEL, 0.015); b.orb(0.07, 0.2, 0.02, 0, 0.58, 0.905, '#fbf7ec', 7);
    const p = { y: 1.0, z: 0.2, scale: 0.84 };
    if (variant === 'uncle') { rider(b, { ...p, style: 'uncle', skin: SKIN[2], hat: 'hat' }); b.rbox(0.3, 0.2, 0.3, 0, 0.92, 0.66, '#e8402c', 0.05); }
    else if (variant === 'tourist') { rider(b, { ...p, style: 'tourist', skin: SKIN[0], shirt: '#a8e0d0', hat: 'own' }); b.cap(0.018, [-0.16, 1.38, 0.34], [0.17, 1.12, 0.4], '#3a3040', 5); b.rbox(0.2, 0.15, 0.13, 0.24, 1.1, 0.34, '#3a3040', 0.04); b.cyl(0.05, 0.08, 0.24, 1.1, 0.43, STEEL, 'z', 8); }
    else rider(b, { ...p, style: 'student', skin: SKIN[1], hat: 'own', pack: '#e8503c' });
  },
  taxi(b, c, i, G) { // old Malaysian teksi colours: black body, yellow roof
    const k = '#35313c', y = '#ffc93c';
    b.loft([[-2.04, 0.8, 0.3, 0.82, 0.12], [-1.0, 0.87, 0.25, 0.95, 0.13], [0.9, 0.88, 0.25, 0.97, 0.13], [2.02, 0.85, 0.28, 0.95, 0.12]], k, 0.11); b.loft([[-1.8, 0.885, 0.6, 0.7, 0.03], [1.85, 0.885, 0.6, 0.7, 0.03]], y, 0.01, 1);
    cabin(b, G, y, { hw: 0.88, belt: 0.93, top: 1.6, zf: -0.88, zft: -0.45, zrt: 1.0, zr: 1.32, mid: [0.28], taper: 0.09 }); crew(b, [[0.38, 0.55, 'uncle', 2]], 1.28, 0.29);
    b.rbox(0.96, 0.32, 0.2, 0, 1.9, 0.3, '#fff6da', 0.07); const F = ['11101110101011010', '01001000101010010', '01001100110010010', '01001000101001010', '01001110101011010']; // TEKSI in little blocks
    F.forEach((row, q) => { for (const m of row.matchAll(/1+/g)) b.add(new THREE.BoxGeometry(m[0].length * 0.046, 0.038, 0.02), '#c8372d', -0.391 + (m.index + (m[0].length - 1) / 2) * 0.046, 1.98 - q * 0.038, 0.405); });
    wheels(b, 0.88, [-1.3, 1.28]); tail(b, 0.88, 2.0, 0.42, 0.6); face(b, 0.88, 2.04, 0.64);
  },
  vintage(b, c, i, G) { // rounded fifties shape with fat wings
    const k = '#8cc4dc'; b.loft([[-1.84, 0.4, 0.36, 0.86, 0.25], [-1.2, 0.56, 0.28, 1.02, 0.3], [-0.3, 0.72, 0.26, 1.04, 0.3], [0.9, 0.74, 0.26, 1.06, 0.3], [1.82, 0.62, 0.32, 0.92, 0.3]], k, 0.2, 4);
    for (const s of [-1, 1]) for (const z of [-1.1, 1.12]) b.orb(0.25, 0.42, 0.62, s * 0.62, 0.5, z, CREAM, 12); for (const s of [-1, 1]) b.rbox(0.14, 0.08, 1.2, s * 0.74, 0.32, 0, TRIM, 0.04);
    cabin(b, G, k, { hw: 0.8, belt: 0.99, top: 1.62, zf: -0.7, zft: -0.3, zrt: 0.98, zr: 1.36, mid: [0.35], taper: 0.15, roof: CREAM, pil: 0.07 }); b.orb(0.56, 0.16, 0.7, 0, 1.68, 0.34, CREAM, 14); crew(b, [[0.31, 0.6, 'nenek', 0], [-0.31, 0.6, 'uncle', 1]], 1.33, 0.28);
    wheels(b, 0.85, [-1.1, 1.12], 0.34, 0.2); tail(b, 0.76, 1.8, 0.4, 0.6); face(b, 0.88, 1.7, 0.66);
  },
  ev(b, c, i, G) { // one smooth pebble: closed nose, dark glass roof, a light bar from side to side
    const k = '#f3f6f0', mint = '#6fd6bd', ink = '#2c3440';
    b.loft([[-1.76, 0.78, 0.32, 0.76, 0.2], [-1.25, 0.86, 0.26, 0.95, 0.28], [-0.6, 0.87, 0.24, 1.0, 0.3], [0.6, 0.86, 0.24, 1.06, 0.3], [1.74, 0.79, 0.3, 1.06, 0.26]], k, 0.2, 4);
    b.loft([[-1.5, 0.79, 0.2, 0.36, 0.06], [1.5, 0.82, 0.2, 0.36, 0.06]], ink, 0.08, 1); for (const s of [-1, 1]) b.rbox(0.04, 0.035, 2.1, s * 0.85, 0.44, 0.02, mint, 0.015);
    cabin(b, G, k, { hw: 0.85, belt: 1.0, top: 1.64, zf: -1.12, zft: -0.34, zrt: 1.1, zr: 1.6, mid: [0.42], roof: ink, taper: 0.17, pil: 0.05 }); crew(b, [[0.35, 0.9, 'student', 1]], 1.3, 0.29);
    b.loft([[1.02, 0.6, 1.68, 1.76, 0.03], [1.42, 0.57, 1.64, 1.7, 0.03]], k, 0.03, 1); b.prof([[-0.98, 1.74], [-0.72, 1.74], [-0.94, 1.88]], 0.05, k, 0, 0.012);
    b.rbox(1.5, 0.3, 0.06, 0, 0.84, 1.75, ink, 0.05); b.rbox(1.26, 0.1, 0.05, 0, 0.6, -1.755, ink, 0.04); b.rbox(1.16, 0.045, 0.05, 0, 0.6, -1.775, '#ffffff', 0.02); b.rbox(0.8, 0.08, 0.05, 0, 0.42, -1.745, ink, 0.035); // nose: a thin smile of light, no grille
    for (const s of [-1, 1]) { b.rbox(0.05, 0.25, 0.27, s * 0.845, 0.72, -0.56, ink, 0.02); b.rbox(0.05, 0.19, 0.21, s * 0.855, 0.72, -0.56, mint, 0.02); for (const [y, z] of [[0.76, -0.6], [0.76, -0.52], [0.68, -0.56]]) b.cyl(0.022, 0.05, s * 0.87, y, z, ink, 'x', 6); }
    wheels(b, 0.84, [-1.1, 1.1], 0.34, 0.26); discs(b, 0.84, [-1.1, 1.1], 0.34, k, mint); tail(b, 0.82, 1.7, 0.42, 0.56);
  },
  defender(b, c, i, G) { // the strong one: square, upright, spare wheel on the back door
    const k = '#76876a', roof = '#f7f3e6', ink = '#33323a', R = 0.4;
    b.box(1.3, 0.24, 3.4, 0, 0.46, 0, ink); b.loft([[-0.8, 0.84, 0.5, 1.12, 0.09], [1.74, 0.84, 0.5, 1.12, 0.09]], k, 0.07, 2); b.loft([[-1.72, 0.62, 0.56, 1.08, 0.08], [-0.7, 0.64, 0.56, 1.1, 0.08]], k, 0.06, 2); b.rbox(0.8, 0.04, 0.8, 0, 1.1, -1.18, '#87977a', 0.02);
    for (const s of [-1, 1]) { b.rbox(0.36, 0.34, 1.08, s * 0.7, 0.78, -1.2, k, 0.07); for (const z of [-1.16, 1.14]) { b.box(0.13, 0.13, 1.06, s * 0.84, 0.86, z, ink); for (const e of [-1, 1]) b.box(0.13, 0.32, 0.12, s * 0.84, 0.7, z + e * 0.49, ink, e * -0.3); }
      b.box(0.16, 0.07, 1.16, s * 0.84, 0.42, 0, ink); b.box(0.3, 0.36, 0.04, s * 0.73, 0.32, 1.64, ink); b.box(0.2, 0.05, 0.05, s * 0.73, 0.24, 1.65, '#e8402c'); // step and mud flaps
      b.cap(0.035, [s * 0.86, 0.98, -0.62], [s * 0.98, 1.1, -0.66], ink, 5); b.box(0.07, 0.2, 0.05, s * 0.99, 1.2, -0.66, ink); }
    b.loft([[-0.74, 0.848, 1.03, 1.075, 0.02], [1.72, 0.848, 1.03, 1.075, 0.02]], roof, 0.01, 1);
    cabin(b, G, k, { hw: 0.87, belt: 1.12, top: 1.88, zf: -0.72, zft: -0.6, zrt: 1.6, zr: 1.68, mid: [0.2, 1.0], roof, taper: 0.05, pil: 0.06 }); crew(b, [[0.38, 0.62, 'uncle', 2]], 1.46, 0.3);
    for (const s of [-1, 1]) b.cap(0.03, [s * 0.66, 2.13, -0.35], [s * 0.66, 2.13, 1.45], ink, 6); for (let q = 0; q < 5; q++) b.box(1.3, 0.04, 0.04, 0, 2.12, -0.35 + q * 0.45, ink); for (const s of [-1, 1]) for (const z of [-0.3, 1.4]) b.cap(0.024, [s * 0.66, 1.98, z], [s * 0.66, 2.13, z], ink, 5);
    b.cap(0.13, [-0.42, 2.28, 0.98], [0.2, 2.28, 0.98], '#c9955c', 10); for (const x of [-0.3, 0.08]) b.cyl(0.138, 0.05, x, 2.28, 0.98, '#6b4a33', 'x', 10); b.box(0.2, 0.34, 0.3, 0.46, 2.31, 0.98, '#e8402c'); b.cyl(0.035, 0.07, 0.46, 2.5, 0.9, ink, 'y', 7); // rolled mat and a jerrycan
    b.cap(0.05, [0.8, 1.06, -0.86], [0.8, 1.96, -0.66], ink, 7); b.box(0.14, 0.14, 0.16, 0.8, 2.0, -0.68, ink); // breathing pipe for banjir
    b.cyl(0.36, 0.22, 0, 0.98, 1.86, RUB, 'z', 16); b.cyl(0.21, 0.05, 0, 0.98, 1.97, roof, 'z', 14); b.cyl(0.08, 0.05, 0, 0.98, 2.0, ink, 'z', 8); for (let q = 0; q < 4; q++) b.cyl(0.026, 0.04, Math.sin(q * 1.571 + 0.785) * 0.14, 0.98 + Math.cos(q * 1.571 + 0.785) * 0.14, 2.0, ink, 'z', 6);
    b.box(1.72, 0.17, 0.18, 0, 0.44, 1.78, ink); b.box(0.6, 0.18, 0.05, 0, 0.45, 1.875, '#17151a'); for (let q = 0; q < 6; q++) b.box(0.05, 0.085, 0.02, -0.2 + q * 0.075 + (q > 2 ? 0.03 : 0), 0.45, 1.905, '#f7f5ee');
    b.box(1.76, 0.18, 0.2, 0, 0.5, -1.82, ink); b.box(1.12, 0.3, 0.05, 0, 0.85, -1.73, ink); for (const s of [-1, 1]) { b.cyl(0.125, 0.07, s * 0.4, 0.85, -1.76, '#fff6da', 'z', 14); b.box(0.16, 0.1, 0.05, s * 0.72, 0.86, -1.75, '#ff9d2e'); b.cap(0.035, [s * 0.36, 0.5, -1.92], [s * 0.36, 0.72, -1.92], ink, 6); b.cyl(0.05, 0.05, s * 0.6, 0.5, -1.93, '#e8402c', 'z', 8); } b.cap(0.035, [-0.36, 0.72, -1.92], [0.36, 0.72, -1.92], ink, 6);
    wheels(b, 0.9, [-1.16, 1.14], R, 0.32); for (const [q, z] of [[0, -1.16], [1, 1.14]]) for (const s of [-1, 1]) b.tag(q ? PART.wheelB : s < 0 ? PART.wheelL : PART.wheelR, null, () => { for (let m = 0; m < 10; m++) b.box(0.3, 0.05, 0.09, s * 0.76, R + Math.cos(m * 0.6283) * R, z + Math.sin(m * 0.6283) * R, RUB, m * 0.6283); }); // knobbly tread
  },
  racer(b, c, i, G) { // the neighbour's boy's car: wing, stripes, two big pipes
    const k = '#ffc81e', ink = '#2b2830', hot = '#ff4d2e';
    b.loft([[-1.98, 0.82, 0.24, 0.62, 0.14], [-1.3, 0.87, 0.2, 0.74, 0.16], [-0.6, 0.87, 0.2, 0.84, 0.16], [0.8, 0.88, 0.2, 0.88, 0.16], [1.9, 0.83, 0.26, 0.92, 0.15]], k, 0.13);
    for (const s of [-1, 1]) for (const z of [-1.24, 1.2]) b.orb(0.17, 0.4, 0.56, s * 0.76, 0.46, z, k, 12); for (const s of [-1, 1]) { b.loft([[-0.78, 0.07, 0.16, 0.3, 0.03], [0.74, 0.07, 0.16, 0.3, 0.03]], ink, 0.02, 1); b.parts.at(-1).translate(s * 0.86, 0, 0); }
    cabin(b, G, k, { hw: 0.84, belt: 0.86, top: 1.42, zf: -0.78, zft: -0.16, zrt: 0.8, zr: 1.42, mid: [0.38], roof: k, taper: 0.17, pil: 0.055 }); crew(b, [[0.33, 0.62, 'student', 1]], 1.14, 0.27);
    for (const s of [-1, 1]) for (const list of [[[-1.84, 0.12, 0.56, 0.645, 0.01], [-1.3, 0.12, 0.7, 0.762, 0.01], [-0.7, 0.12, 0.78, 0.85, 0.01]], [[-0.2, 0.12, 1.46, 1.522, 0.02], [0.32, 0.12, 1.5, 1.562, 0.02], [0.86, 0.12, 1.46, 1.522, 0.02]]]) { b.loft(list, ink, 0, 1); b.parts.at(-1).translate(s * 0.18, 0, 0); }
    b.box(1.66, 0.06, 0.4, 0, 0.22, -1.82, ink); b.box(1.0, 0.15, 0.06, 0, 0.37, -1.975, ink); b.box(0.44, 0.09, 0.4, 0, 0.8, -1.12, ink); // chin, mouth, bonnet scoop
    for (const s of [-1, 1]) { b.rbox(0.36, 0.13, 0.08, s * 0.54, 0.54, -1.93, '#fff6da', 0.05, 1, 0, 0, s * 0.22); b.box(0.4, 0.05, 0.1, s * 0.54, 0.625, -1.9, ink, 0, 0, s * 0.22); b.cyl(0.11, 0.05, s * 0.89, 0.6, 0.52, CREAM, 'x', 12); }
    b.box(1.56, 0.3, 0.06, 0, 0.7, 1.9, ink); b.box(1.6, 0.2, 0.2, 0, 0.32, 1.86, ink); for (let q = -2; q < 3; q++) b.box(0.035, 0.18, 0.14, q * 0.13, 0.25, 1.96, '#4a4650');
    b.box(0.5, 0.15, 0.05, 0, 0.5, 1.94, '#17151a'); for (let q = 0; q < 6; q++) b.box(0.042, 0.075, 0.02, -0.165 + q * 0.062 + (q > 2 ? 0.025 : 0), 0.5, 1.97, '#f7f5ee');
    for (const s of [-1, 1]) for (const x of [0.46]) { b.cyl(0.115, 0.26, s * x, 0.31, 1.96, STEEL, 'z', 14); b.cyl(0.08, 0.03, s * x, 0.31, 2.085, '#1a171c', 'z', 12); }
    for (const s of [-1, 1]) { b.box(0.06, 0.5, 0.2, s * 0.5, 1.12, 1.66, ink, -0.2); b.rbox(0.06, 0.32, 0.56, s * 0.88, 1.4, 1.74, hot, 0.028); } b.box(1.74, 0.07, 0.46, 0, 1.4, 1.74, ink, 0.14); b.rbox(1.72, 0.05, 0.12, 0, 1.47, 1.93, hot, 0.02); // the wing
    wheels(b, 0.89, [-1.24, 1.2], 0.35, 0.32); for (const [q, z] of [[0, -1.24], [1, 1.2]]) for (const s of [-1, 1]) b.tag(q ? PART.wheelB : s < 0 ? PART.wheelL : PART.wheelR, null, () => b.ring(0.235, 0.028, s * 0.925, 0.35, z, hot, 0, Math.PI / 2, 16));
  },
  player(b, c, i, G) {
    BUILD.hatch(b, TOMATO, 0, G, { roof: CREAM, crew: [[0.36, 0.95, 'student', 1]] });
    for (const z of [0.05, 0.95]) b.cap(0.03, [-0.62, 1.83, z], [0.62, 1.83, z], TRIM, 6); // balik kampung luggage from KL
    b.tag(PART.bag, [-0.22, 2.0, 0.5], () => { b.rbox(0.68, 0.3, 0.86, -0.22, 2.0, 0.5, '#2a9d8f', 0.09); for (const z of [0.25, 0.75]) b.rbox(0.71, 0.32, 0.07, -0.22, 2.0, z, '#ffc23d', 0.03); b.cap(0.025, [-0.34, 2.02, 0.95], [-0.1, 2.02, 0.95], TRIM, 5); });
    b.tag(PART.load, [0.4, 1.85, 0.6], () => { b.rbox(0.42, 0.34, 0.44, 0.4, 2.02, 0.72, '#c9955c', 0.04); b.rbox(0.09, 0.35, 0.45, 0.4, 2.02, 0.72, '#ead7a8', 0.02); b.cyl(0.13, 0.5, 0.4, 1.97, 0.2, '#e07fa0', 'x', 10); });
  },
  uncle(b) { // small scooter, white singlet, one slipper in the air
    underbone(b, '#3f7fc4'); rider(b, { style: 'uncle', skin: SKIN[1], hat: 'bald', skipArm: 0, scale: 0.92 });
  },
};

export const softTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const plane = new THREE.PlaneGeometry(1, 1), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const glow = (c, o = 0.9) => bendy(new THREE.MeshBasicMaterial({ color: c, map: softTex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
const solid = (c) => bendy(new THREE.MeshBasicMaterial({ color: c, fog: false }));
// car shadow: solid under the body, soft at the rim, so it still shows around the wheels
const pad = canvasTex(64, 64, (g) => { const d = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const a = Math.abs(x - 31.5) / 32, b = Math.abs(y - 31.5) / 32, q = Math.hypot(Math.max(0, a - 0.45), Math.max(0, b - 0.45)) / 0.55, t = Math.max(0, 1 - q), i = (y * 64 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * t * t * (3 - 2 * t); } g.putImageData(d, 0, 0); });
const M = {
  shadow: bendy(new THREE.MeshBasicMaterial({ color: 0x1c0f22, map: pad, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
  amber: solid('#ffa212'), amberG: glow('#ff8c08', 0.62), hazard: glow('#ffa01c', 0.8), blue: glow('#2f7dff', 1), red: solid('#ff3324'), redDim: solid('#8a1a1c'), redG: glow('#ff2a18', 0.7), white: solid('#ffffff'), whiteG: glow('#ffd494'),
  revG: glow('#e8f0ff', 0.75), // own material: street.js fades whiteG with the time of day
  beam: glow('#ffe7b0', 0.35), flash: glow('#f2f6ff', 0.85),
  flare: bendy(new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, '255,255,255,1'], [0.2, '255,253,235,1'], [0.3, '255,226,110,.95'], [0.5, '255,205,70,.42'], [1, '255,190,50,0']].forEach(([k, c]) => r.addColorStop(k, `rgba(${c})`)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, opacity: 1, depthWrite: false, fog: false, side: THREE.DoubleSide })), dust: bendy(new THREE.MeshBasicMaterial({ color: '#d9bd93', map: softTex, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })), wind: bendy(new THREE.MeshBasicMaterial({ color: '#f4fbff', map: softTex, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })),
};
// Flying motor: a rolling dust trail and white wind streaks behind it, and a big head lamp, so he is seen from far off. Two meshes, shared by all of them.
let trailGeo; const trail = () => (trailGeo ||= (() => { const at = (g, x, y, z) => g.translate(x, y, z), P = (w, h) => new THREE.PlaneGeometry(w, h), F = (w, l) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2);
  return [mergeGeometries([at(F(1.5, 9), 0, 0.07, 5.2), ...[[1.4, 1.3, 0.42], [2.6, 1.8, 0.6], [4.1, 2.3, 0.75], [6.0, 2.6, 0.8]].map(([z, w, y], i) => at(P(w, w * 0.72), (i % 2 ? 0.16 : -0.16), y, z))]),
    mergeGeometries([at(P(2.6, 2.4), 0, 1.02, -1.0), ...[[-0.52, 1.5, 7], [0.55, 1.15, 6], [-0.3, 0.5, 8], [0.34, 1.75, 5]].flatMap(([x, y, l]) => [at(F(0.16, l), x, y, l / 2 + 0.3), at(P(l, 0.12).rotateY(Math.PI / 2), x, y, l / 2 + 0.3)])])]; })());
const glassMat = bendy(new THREE.MeshPhongMaterial({ color: 0xa9d3e2, transparent: true, opacity: 0.13, shininess: 60, specular: 0x99a8b0, depthWrite: false }));

// rear lamp layout per model: [x, y, width, height, z] for indicator, brake, reverse. z defaults to the tail.
function lampSpec(model) {
  const [hw, hl] = SIZE[model] || SIZE.hatch, z = hl - 0.01;
  if (model === 'bicycle') return { z: 0.9, ind: [0.23, 0.82, 0.17, 0.17], brk: [[0, 0.66, 0.19, 0.17]], rev: [], g: 1.35 };
  if (BIKE.has(model)) return { z: 0.95, ind: [0.3, 0.76, 0.21, 0.19], brk: [[0, 0.61, 0.29, 0.17]], rev: [], g: 1.5 };
  if (model === 'trishaw') return { z: 1.34, ind: [0.25, 0.62, 0.2, 0.18], brk: [[0, 0.62, 0.22, 0.16]], rev: [], g: 1.4 };
  if (model === 'bus') return { z: hl, ind: [0.93, 1.38, 0.34, 0.34], brk: [[0.9, 0.86, 0.4, 0.4]], rev: [[0.5, 0.74, 0.24, 0.2]], g: 2.9 };
  if (model === 'lorry') return { z: hl + 0.06, ind: [0.86, 0.98, 0.32, 0.3], brk: [[0.84, 0.64, 0.36, 0.26]], rev: [[0.46, 0.64, 0.22, 0.2]], g: 2.7 };
  if (model === 'ev') return { z: 1.77, ind: [0.6, 0.77, 0.28, 0.13], brk: [[0, 0.92, 1.5, 0.08]], rev: [[0.28, 0.77, 0.24, 0.1, undefined, 0.6]], g: 2.2 };
  if (model === 'defender') return { z: 1.74, ind: [0.69, 1.0, 0.22, 0.2], brk: [[0.69, 0.75, 0.24, 0.22], [0, 1.94, 0.5, 0.08, 1.67]], rev: [[0.46, 0.68, 0.14, 0.17]], g: 2.2 };
  if (model === 'racer') return { z: 1.91, ind: [0.68, 0.7, 0.2, 0.2], brk: [[0.42, 0.7, 0.24, 0.2], [0, 1.4, 0.7, 0.06, 1.95]], rev: [[0.17, 0.7, 0.16, 0.12, undefined, 0.5]], g: 2.2 };
  const up = model === 'van' ? 0.12 : model === 'mpv' ? 0.06 : 0; // the third brake lamp sits on the roof edge
  const [ry, rz] = { van: [2.04, 2.1], mpv: [1.9, 1.82], sedan: [1.6, 0.94], tiny: [1.72, 1.3], taxi: [1.62, 1.09], vintage: [1.64, 1.07] }[model] || [1.69, 1.41];
  return { z, ind: [hw - 0.17, 0.85 + up, 0.29, 0.25], brk: [[hw - 0.2, 0.6 + up, 0.34, 0.21], [0, ry, 0.5, 0.08, rz]], rev: [[hw - 0.5, 0.6 + up, 0.2, 0.19]], g: 2.2 };
}
const lampGeos = new Map();
function lampGeo(model) {
  if (lampGeos.has(model)) return lampGeos.get(model);
  const L = lampSpec(model), bulb = ([x, y, w, h, z]) => { const b = new Builder(); b.rbox(w, h, 0.13, x, y, (z ?? L.z) + 0.02, '#fff', 0.05); return b.parts[0]; };
  const halo = ([x, y, w, , z, k = 1], s) => { const g = w > 1 ? new THREE.PlaneGeometry(w * 1.8, s * 0.75) : new THREE.PlaneGeometry(s * k, s * 0.9 * k); // a light bar glows along its whole length
    g.translate(x, y, (z ?? L.z) + 0.16); return g; };
  const flip = (a, s) => [a[0] * s, ...a.slice(1)], both = (list) => list.flatMap((a) => (a[0] ? [flip(a, 1), flip(a, -1)] : [a]));
  const mk = (list, s) => (list.length ? [mergeGeometries(list.map(bulb)), mergeGeometries(list.map((a) => halo(a, a[4] ? s * 0.7 : s)))] : null);
  const r = { bl: mk([flip(L.ind, -1)], L.g), br: mk([L.ind], L.g), brk: mk(both(L.brk), L.g * 0.68), rev: mk(both(L.rev), L.g * 0.55) }; lampGeos.set(model, r); return r;
}
// Boot up and shopping still inside: lid [half width, hinge y, hinge z, length, lean], hole [bottom, top, z]
const BOOTS = { sedan: [0.76, 1.0, 1.42, 1.0, 0.32, 0.72, 0.98, 2.06], hatch: [0.68, 1.72, 1.36, 0.95, 1.12, 0.74, 1.02, 1.76], mpv: [0.72, 1.94, 1.76, 1.05, 1.12, 0.8, 1.12, 2.12], van: [0.74, 2.06, 2.08, 1.1, 1.12, 0.86, 1.28, 2.26] };
function openBoot(b, model, c) {
  const [w, y, z, L, a, y0, y1, hz] = BOOTS[model] || BOOTS.hatch, dy = Math.cos(a) * L, dz = Math.sin(a) * L; b.rbox(w * 2, 0.09, L, 0, y + dy / 2, z + dz / 2, c, 0.04, 1, a - Math.PI / 2); b.rbox(w * 1.7, 0.05, L * 0.82, 0, y + dy / 2 - Math.sin(a) * 0.05, z + dz / 2 + Math.cos(a) * 0.06, '#e9e2d2', 0.02, 1, a - Math.PI / 2);
  for (const s of [-1, 1]) b.cap(0.022, [s * w * 0.86, y1 - 0.05, hz - 0.12], [s * w * 0.86, y + dy * 0.6, z + dz * 0.6], STEEL, 5); b.rbox(w * 1.6, y1 - y0, 0.08, 0, (y0 + y1) / 2, hz, '#2b2430', 0.03);
  b.rbox(0.46, 0.36, 0.34, -0.3, y1 + 0.12, hz - 0.2, '#c9955c', 0.04); b.rbox(0.09, 0.37, 0.35, -0.3, y1 + 0.12, hz - 0.2, '#ead7a8', 0.02); b.rbox(0.3, 0.32, 0.26, 0.24, y1 + 0.1, hz - 0.18, '#e85a4a', 0.08, 2); b.cap(0.03, [0.2, y1 + 0.2, hz - 0.18], [0.12, y1 + 0.46, hz - 0.14], '#5fa84a', 5); b.cap(0.03, [0.28, y1 + 0.2, hz - 0.18], [0.36, y1 + 0.42, hz - 0.12], '#8fc05a', 5);
}
// One mesh with moving parts: rigid bones, so spinning wheels, turning heads and loose luggage cost no extra draw calls.
// The plain geometry stays as it was for street props; the rigged twin shares its buffers.
function rigged(g, b) {
  const n = g.attributes.position.count, ix = new Uint8Array(n * 4), w = new Uint8Array(n * 4); let at = 0; for (const p of b.parts) { const k = p.userData.bone || 0, c = p.attributes.position.count; for (let i = at; i < at + c; i++) { ix[i * 4] = k; w[i * 4] = 255; } at += c; }
  const r = new THREE.BufferGeometry(); for (const k in g.attributes) r.setAttribute(k, g.attributes[k]); r.setIndex(g.index); r.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); r.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.userData.rig = r; g.userData.piv = b.piv; g.userData.wheel = b.wheelR || 0.33;
}
const NB = Object.keys(PART).length;
function rigMesh(g) { // -> SkinnedMesh with .bones; every part turns about its own pivot
  const m = new THREE.SkinnedMesh(g.userData.rig, paintMat), P = g.userData.piv, bones = Array.from({ length: NB }, () => new THREE.Bone()); m.frustumCulled = false;
  bones.forEach((o, i) => { if (P[i]) o.position.copy(P[i]); (i >= PART.wheelL && i <= PART.wheelC ? bones[PART.axle] : m).add(o); }); for (const i of [PART.wheelL, PART.wheelR]) bones[i].rotation.order = 'YXZ'; m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); m.bones = bones; return m;
}
const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const geos = new Map();
export function vehicleGeo(model, tint = 0, variant, noDriver = false, area = '') { // area: the livery it wears there (liveries.js)
  variant = kindOf(model, variant);
  const fixed = ['bus', 'trishaw', 'player', 'uncle', 'tiny', 'lorry', 'taxi', 'vintage', 'ev', 'defender', 'racer', 'bicycle'].includes(model), n = PAINT.length, wear = LIVERY[area]?.[model], t = fixed || (wear && !wear.keep) ? 0 : tint % n, key = model + t + variant + (noDriver ? '!' : '') + (wear ? area : '');
  if (!geos.has(key)) {
    const b = new Builder(), G = []; b.model = model; ghost = noDriver; nobody = variant === 'empty' || variant === 'boot'; (BUILD[model] || BUILD.hatch)(b, model === 'lorry' ? '#3f86c0' : (ghost && OWN[model]) || wear?.body || PAINT[t], t, G, undefined, variant); if (ghost) { fitCabin(b, G, model, DOOR_C[model] || OWN[model], b.riders); for (const [, , st, sk, r, y, at] of b.riders.map((a) => [...a, a.at])) addHead(b, { x: at[0], y, z: at[1], r, ry: Math.PI, style: st, skin: SKIN[sk % SKIN.length], seg: 12, back: true }); } pivots(model, b.piv); ghost = nobody = false; if (variant === 'boot') openBoot(b, model, wear?.body || PAINT[t]); wear?.f(b);
    const L = lampSpec(model), dull = (a, col) => { for (const s of a[0] ? [-1, 1] : [0]) b.rbox(a[2], a[3], 0.1, a[0] * s, a[1], (a[4] ?? L.z) + 0.01, col, 0.04); };
    dull(L.ind, '#b8732c'); L.brk.forEach((a) => dull(a, '#a3231f')); L.rev.forEach((a) => dull(a, '#d9d6d0'));
    const g = b.build(); rigged(g, b); g.userData.seat = b.seat; geos.set(key, [g, G.length ? mergeGeometries(G) : null]);
  }
  return geos.get(key);
}
const quad = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; return m; };

// driver's door: [side x, bottom, belt, front hinge z, rear edge z, window top]
const DOORS = { player: [0.86, 0.36, 0.95, -0.7, 0.5, 1.6], hatch: [0.86, 0.36, 0.95, -0.7, 0.5, 1.6], tiny: [0.78, 0.36, 0.94, -0.74, 0.36, 1.64], sedan: [0.89, 0.36, 0.92, -0.84, 0.28, 1.52], mpv: [0.91, 0.38, 1.05, -1.1, 0.06, 1.8], taxi: [0.89, 0.36, 0.92, -0.78, 0.28, 1.54], vintage: [0.75, 0.38, 0.97, -0.56, 0.42, 1.56], van: [0.93, 0.4, 1.2, -1.75, -0.68, 1.94], ev: [0.86, 0.38, 1.0, -0.66, 0.42, 1.56], defender: [0.85, 0.5, 1.1, -0.66, 0.2, 1.82], racer: [0.88, 0.34, 0.86, -0.64, 0.38, 1.36] };
const DOOR_C = { player: TOMATO, tiny: '#7fcdbb', taxi: '#35313c', vintage: '#8cc4dc', ev: '#f3f6f0', defender: '#76876a', racer: '#ffc81e' };
export class Vehicle extends THREE.Group {
  constructor(model, variant) {
    super(); this.model = model; this.rotation.order = 'YXZ'; this.variant = kindOf(model, variant);
    const [hw, hl] = SIZE[model] || SIZE.hatch;
    this.body = new THREE.Group(); this.add(this.body); // rolls and leans about ground level
    this.half = [hw, hl]; const g0 = vehicleGeo(model, 0, this.variant)[0]; this.mesh = rigMesh(g0); this.bones = this.mesh.bones; this.wheelR = g0.userData.wheel; this.bag = !!g0.userData.piv[PART.bag]; this.free = 0; this.s = new Float64Array(12); this.reset(); this.glass = quad(undefined, glassMat); this.glass.renderOrder = 1; this.body.add(this.mesh, this.glass); this.paint(0);
    this.shade = quad(flat, M.shadow); this.shade.position.set(0.12, 0.03, -0.06); this.shade.scale.set(hw * 2 + (BIKE.has(model) ? 0.45 : 0.95), 1, hl * 2 + (BIKE.has(model) ? 0.6 : 1.0)); this.shade.renderOrder = -1; this.add(this.shade);
    const G = lampGeo(model), set = (g, a, b) => { const o = new THREE.Group(); if (g) { const h = quad(g[1], b); h.renderOrder = 2; o.add(quad(g[0], a), h); } this.body.add(o); return o; };
    this.bl = set(G.bl, M.amber, M.amberG); this.br = set(G.br, M.amber, M.amberG); this.brakes = set(G.brk, M.red, M.redG); this.revs = set(G.rev, M.white, M.revG);
    if (model === 'uncle') { // pivot at the shoulder, arm and slipper point up; main.js swings it
      const b = new Builder(), k = SKIN[1]; b.cap(0.065, [0, 0, 0], [0.05, 0.26, 0], k, 7); b.cap(0.058, [0.05, 0.26, 0], [0.02, 0.52, 0.03], k, 7); b.ball(0.085, 0.02, 0.56, 0.03, k, 1);
      b.orb(0.15, 0.31, 0.05, 0.02, 0.84, 0.04, '#3aa0e0', 12); b.orb(0.135, 0.29, 0.03, 0.02, 0.84, 0.085, CREAM, 12); b.cap(0.025, [0.02, 1.0, 0.12], [-0.09, 0.82, 0.11], TOMATO, 5); b.cap(0.025, [0.02, 1.0, 0.12], [0.13, 0.82, 0.11], TOMATO, 5);
      this.arm = quad(b.build(), paintMat); this.arm.position.set(0.19, 1.24, 0.14); this.body.add(this.arm);
    }
    if ([...PLAYER_CARS, 'van', 'trishaw', 'lorry'].includes(model)) { this.beam = quad(flat, M.beam); this.beam.position.set(0, 0.05, -hl - 5); this.beam.scale.set(5, 1, 11); this.beam.visible = false; this.add(this.beam); }
    if (model === 'flymoto') { const [a, c] = trail(); this.dust = quad(a, M.dust); this.wind = quad(c, M.wind); this.flare = quad(plane, M.flare); this.flare.position.set(0, 1.15, -1.15); this.dust.renderOrder = 1; this.wind.renderOrder = 2; this.flare.renderOrder = 3; this.add(this.dust, this.wind, this.flare); }
    this.lights(0, false, false, 0);
  }
  paint(tint = 0) { if (this.tint !== tint) { for (const k of ['door', 'hole', 'walker']) if (this[k]) { this[k].removeFromParent(); this[k] = null; } this.tint = tint; } const [g, k] = vehicleGeo(this.model, tint, this.variant, !!this.driver, this.area); this.mesh.geometry = g.userData.rig; this.glass.visible = !!k; if (k) this.glass.geometry = k; }
  reset() { this.s.fill(0); this.last = null; this.vx = 0; this.sp = 0; this.roll = 0; this.pedal = 0; this.glance = 0; this.wheelA = 0; this.body.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0); this.body.scale.set(1, 1, 1); this.rotation.x = this.rotation.z = 0; for (const o of this.bones) { o.rotation.set(0, 0, 0); if (this.dust) o.scale.set(1, 1, 1); } this.fallT = 0; if (this.faller) this.faller.visible = false; if (this.dust) this.dust.visible = this.wind.visible = true; this.free = 0; if (this.bag) this.bones[PART.bag].position.set(-0.22, 2.0, 0.5); }
  // travelled = metres rolled so far (goes down as the car goes forward), null = leave the spin alone. steer in radians, + = left.
  // Past 13 m/s the eye can't follow a wheel and it would seem to turn backwards, so main's distance is slowed down there.
  wheels(travelled, steer, v = 0) {
    const B = this.bones; if (travelled !== null) { const a = this.rolled === undefined ? 0 : travelled - this.rolled, k = Math.min(1, 13 / Math.max(13, Math.abs(v))); this.rolled = travelled; if (Math.abs(a) < 5) this.wheelA = (this.wheelA + (a * k) / this.wheelR) % 6.2832; for (let i = PART.wheelL; i <= PART.wheelC; i++) B[i].rotation.x = this.wheelA; }
    if (!BIKE.has(this.model)) { B[PART.wheelL].rotation.y = steer; if (this.model !== 'trishaw') B[PART.wheelR].rotation.y = steer; } if (this.driver) this.hold(steer);
  }
  hold(steer) { // hands on the wheel, and the wheel turns with the road
    if (!this.driver) return; const c = CAB[this.model]; this.bones[PART.steer].quaternion.setFromAxisAngle(_p.set(0, Math.sin(c.tilt), Math.cos(c.tilt)), steer * 2.1); if (this.driver.visible) seatPose(this, this.driver, steer, this.nod || 0);
  }
  luggage(roll, pitch) { const a = this.bones[PART.bag], b = this.bones[PART.load]; if (!this.free) { a.rotation.set(pitch * 0.7, 0, roll * 0.7); a.position.x = -0.22 - roll * 0.5; a.position.z = 0.5 + pitch * 0.5; } b.rotation.set(pitch, 0, roll); }
  lean(a) { this.nod = a; if (this.driver) return; this.bones[PART.head].rotation.z = a; }
  loose(k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { // the suitcase leaves the roof: a place in the world, k = 0..1 how much it has let go
    if (!this.bag) return; this.free = k; if (!k) { const b = this.bones[PART.bag]; b.rotation.set(0, 0, 0); b.position.set(-0.22, 2.0, 0.5); b.scale.set(1, 1, 1); b.matrixAutoUpdate = true; return; } (this.fly ||= new THREE.Matrix4()).compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(1, 1, 1));
  }
  updateMatrixWorld(force) { // springs move the hull, the wheels stay on the road. Done here so it is right whoever moved the body last.
    lifeT.value.set(road.t, motion.calm ? 0 : 1); const b = this.body, B = this.bones;
    if (B && !BIKE.has(this.model) && this.model !== 'trishaw') { const a = B[PART.axle]; b.updateMatrix(); a.matrixAutoUpdate = false; a.matrix.copy(b.matrix).invert(); a.matrixWorldNeedsUpdate = true; }
    if (this.free > 0) { const g = B[PART.bag]; this.updateMatrix(); g.matrixAutoUpdate = false; _m.multiplyMatrices(this.matrix, b.matrix).invert().multiply(this.fly); if (this.free < 1) { _w.copy(_m); _w.decompose(_p, _q, _s); g.position.set(-0.22, 2.0, 0.5).lerp(_p, this.free); g.matrix.compose(g.position, _q, _s.set(1, 1, 1)); } else g.matrix.copy(_m); g.matrixWorldNeedsUpdate = true; }
    super.updateMatrixWorld(force);
  }
  // Traffic: how the body follows what the sim already decided. Reads x, d, yaw, roll, brake; never changes where it goes or where it points.
  drive(n, dt) {
    const s = this.s, B = this.bones, M = this.model, bike = BIKE.has(M), big = M === 'bus' || M === 'lorry', A = motion.calm ? 0.2 : 1, t = road.t + n.id * 1.7; if (!this.last) { this.last = { x: n.x, d: n.d }; this.sp = road.v; }
    if (dt > 0) { const f = 1 - Math.exp(-dt * 9), v = Math.max(-40, Math.min(40, (n.x - this.last.x) / dt)), d = (n.d - this.last.d) / dt; this.ax = (v - this.vx) * 9; this.vx += (v - this.vx) * f; const w = Math.abs(d) < 90 ? Math.max(-8, Math.min(42, road.v + d)) : this.sp; this.sp += (w - this.sp) * f; this.last.x = n.x; this.last.d = n.d; }
    let sp = this.sp; if (Math.abs(sp) < 0.7 || n.still) sp = 0; const go = Math.min(1, Math.abs(sp) / 6), vx = this.vx, ax = Math.max(-60, Math.min(60, this.ax || 0));
    // 0 roll, 2 pitch, 4 luggage, 6 head
    const pitch = spring(s, 2, n.brake ? (big ? -0.02 : bike ? -0.03 : -0.05) : 0, big ? 6 : 11, 0.38, dt);
    if (bike) { const want = n.roll ? n.roll : Math.max(-0.42, Math.min(0.42, -vx * 0.055)); this.roll = (spring(s, 0, want, 9, 0.62, dt) - n.roll + Math.sin(t * 2.3) * 0.022 * go); }
    else this.roll = (spring(s, 0, Math.max(-0.1, Math.min(0.1, ax * (big ? 0.0028 : 0.0018) + vx * 0.004)), big ? 4.6 : 12, big ? 0.24 : 0.36, dt) + (big ? Math.sin(t * 1.55) * 0.012 + Math.sin(t * 2.7 + 1) * 0.005 : Math.sin(t * 8.3) * 0.0035) * go) * A;
    this.body.rotation.x = (pitch + Math.sin(t * 6.7) * 0.0025 * go) * A; this.body.position.y = (Math.sin(t * 15.1) * 0.006 * go + (sp ? 0 : Math.sin(t * 40) * 0.002 * (n.role === 'double' ? 0 : 1))) * A; this.body.scale.set(1, 1, 1);
    this.wheels((this.rolled ?? 0) - sp * dt, Math.max(-0.5, Math.min(0.5, -vx * 0.05)), sp);
    const lug = spring(s, 4, Math.max(-0.05, Math.min(0.05, ax * 0.001)) + (n.brake ? 0.02 : 0), 15, 0.18, dt); B[PART.load].rotation.set(lug * 0.4 * A, 0, lug * A);
    if (M === 'trishaw' || M === 'bicycle') { this.pedal = (this.pedal + Math.min(8.5, Math.abs(sp) * 0.9) * dt) % 6.2832; const a = Math.sin(this.pedal), k = Math.min(1, Math.abs(sp) / 1.5); B[PART.legL].rotation.x = a * 0.34 * k; B[PART.legR].rotation.x = -a * 0.34 * k; if (M === 'bicycle') this.roll += a * 0.028 * k * A; else this.roll += a * 0.01 * k * A; }
    if (M === 'flymoto') return this.flying(n, dt);
    // heads: a glance now and then, straight ahead while they actually move across
    const slot = Math.floor(t / 1.9), h = hash(slot * 31 + n.id * 7), look = Math.abs(vx) > 0.6 || n.acted ? 0 : h < 0.3 ? 1 : h > 0.7 ? -1 : 0; const y = spring(s, 6, look * (bike ? 0.75 : 0.45), 8, 0.75, dt); B[PART.head].rotation.set(-Math.abs(y) * 0.08 - pitch * 0.8, y, bike ? -(n.roll + this.roll) * 0.6 : 0);
  }
  flying(n, dt) { // flat out: shirt tails whip, he bounces on the seat. When you hit him the bike goes down and he rolls off, sits up and tells you off
    const B = this.bones, t = road.t * 1.3 + n.id, C = motion.calm ? 0.25 : 1, down = n.state === 'tumble', still = down ? 0 : 1;
    B[PART.legL].rotation.x = -(0.34 + Math.sin(t * 31) * 0.3 * C) * still; B[PART.legR].rotation.x = -(0.34 + Math.sin(t * 31 + 1.9) * 0.3 * C) * still; B[PART.load].rotation.x += Math.sin(t * 17) * 0.02 * C * still; B[PART.head].rotation.set(0.05 + Math.sin(t * 13) * 0.03 * C, 0, -(n.roll + this.roll) * 0.7);
    const w = 1 + Math.sin(t * 23) * 0.08 * C; const far = n.from === 'ahead' ? Math.max(0, Math.min(1, n.d / 100)) : 0; this.dust.scale.set(w * (1 + far * 1.6), (1 + Math.sin(t * 19 + 1) * 0.1 * C) * (1 + far * 1.8), 1 + Math.sin(t * 11) * 0.06 * C); // cloud and lamp are drawn bigger far away, so he can be read in time
    this.flare.visible = !down && far > 0.02; this.flare.scale.setScalar((1.8 + far * 8.5) * (motion.calm || Math.sin(t * 24) > -0.3 ? 1 : 0.7)); this.wind.scale.set(1, 1, 1 + Math.sin(t * 27) * 0.16 * C); this.dust.visible = this.wind.visible = !down; if (!down) return;
    if (!this.faller) { const b = new Builder(), i = Math.abs(this.tint || 0), k = SKIN[i % 4], H = HELMET[(i + 2) % 5]; addPerson(b, { style: 'student', pose: 'sit', shirt: TEE[(i + 1) % 5], skin: k, hat: 'none' }); b.shell(0.42, 0, 1.24, -0.01, H, { to: 1.72, ws: 16, hs: 6, rx: -0.22 }); b.shell(0.434, 0, 1.24, -0.01, H === '#fbf7ec' ? '#d8402f' : CREAM, { gap: Math.PI - 0.17, from: 0.05, to: 1.6, ws: 2, hs: 6, rx: -0.22 }); this.faller = new THREE.Group(); this.faller.rotation.order = 'YXZ'; this.faller.add(b.mesh()); this.faller.children[0].position.y = -0.55; this.add(this.faller); }
    const T = (this.fallT += dt), side = n.x > 1 ? 1 : -1, q = Math.min(1, T / 0.85), e = 1 - (1 - q) ** 2, s = Math.min(1, T / 0.5), yaw = n.yaw || 0; for (const i of [PART.load, PART.head, PART.legL, PART.legR]) B[i].scale.setScalar(0.001);
    this.roll = 1.42 * Math.sign(Math.cos(yaw) || 1) * side * (s * s * (3 - 2 * s)) - n.roll; // bike flat on its side, away from where he lands (kerb side, so the police car has room)
    // world offsets: he flies up over the bars, two turns, lands on his bottom beside the bike, facing you. Turned back by the bike's own heading
    const X = side * 2.25 * e, Z = 1.1 * e, up = Math.sin(q * Math.PI) * 1.5 * (motion.calm ? 0.5 : 1) + (q < 1 ? 0 : Math.max(0, Math.sin((T - 0.85) * 15)) * 0.16 * Math.exp(-(T - 0.85) * 6)), c = Math.cos(yaw), d = Math.sin(yaw), F = this.faller; F.visible = true;
    F.position.set(X * c + Z * d, 0.12 + (1 - e) * 0.95 + up, Z * c - X * d); F.rotation.set((1 - e) * -12.566 * C, yaw - side * 0.35 + (q < 1 ? 0 : Math.sin(T * 7) * 0.12 * C), q < 1 ? 0 : Math.sin(T * 14) * 0.05 * C * (T < 3.4 ? 1 : 0));
  }
  setDriver(look) { // the chosen character sits behind the wheel
    if (!PLAYER_CARS.includes(this.model)) return; if (this.driver) { this.body.remove(this.driver); this.driver.userData.free(); }
    this.cab = CAB[this.model]; this.driver = makeAvatar(look); this.driver.children[0].visible = false; this.body.add(this.driver); this.paint(0); this.hold(0);
  }
  setSignal(dir) { this.signal = Math.sign(dir || 0); } // the player's own blinker; lights(0, ...) then keeps showing it
  // Driver's door, on the RIGHT. k = 0 shut .. 1 wide open. out = 0..1 also brings the driver out onto the road (habit `door`).
  setDoor(k, out = 0, side = -1) { if (this.driver) return this.doorTo(k * 1.15); // side = 1: parked at the right kerb, so the LEFT door opens instead, towards the traffic
    const D = DOORS[this.model]; if (!D || (!k && !out && !this.door)) return; const [x, y0, y1, z0, z1, top] = D;
    if (!this.door) {
      const c = DOOR_C[this.model] || (this.driver && OWN[this.model]) || LIVERY[this.area]?.[this.model]?.body || PAINT[(this.tint || 0) % PAINT.length], h = new Builder(), b = new Builder(), L = z1 - z0; h.rbox(0.05, y1 - y0, L, x - 0.005, (y0 + y1) / 2, (z0 + z1) / 2, '#4a3a40', 0.02); h.rbox(0.05, 0.1, L * 0.8, x + 0.01, y0 + 0.03, (z0 + z1) / 2, '#c9ccd2', 0.02);
      b.rbox(0.09, y1 - y0, L, 0, (y0 + y1) / 2, L / 2, c, 0.04); b.rbox(0.05, (y1 - y0) * 0.7, L * 0.8, -0.04, (y0 + y1) / 2, L / 2, '#c9a88c', 0.03); b.cap(0.03, [0, y1, 0.06], [-0.1, top, 0.34], c, 6); b.cap(0.03, [-0.1, top, 0.34], [-0.1, top, L - 0.04], c, 6); b.cap(0.03, [-0.1, top, L - 0.04], [0, y1, L - 0.05], c, 6); b.rbox(0.04, 0.05, 0.16, 0.055, y1 - 0.12, L - 0.2, '#e9e6df', 0.018);
      this.door = quad(b.build(), paintMat); this.door.position.set(x + 0.02, 0, z0); this.hole = quad(h.build(), paintMat); this.body.add(this.door, this.hole);
    }
    const f = side === 1 ? -1 : 1; this.door.visible = this.hole.visible = k > 0.01; this.door.scale.x = this.hole.scale.x = f; this.door.position.x = f * (x + 0.02); this.door.rotation.y = f * k * 1.15;
    if (out > 0 && !this.walker) { const b = new Builder(); addPerson(b, { style: ['uncle', 'boss', 'auntie'][(this.tint || 0) % 3], skin: SKIN[(this.tint || 0) % 4], ry: 0.5 }); this.walker = b.mesh(); this.add(this.walker); }
    if (this.walker) { const t = Math.min(1, Math.max(0, out)); this.walker.visible = t > 0.02; this.walker.position.set(f * (x - 0.35 + t * 1.15), Math.sin(Math.min(1, t * 1.4) * Math.PI) * 0.22, z1 - 0.15); this.walker.scale.setScalar(0.7 + 0.3 * Math.min(1, t * 2)); }
  }
  doorTo(a) { this.bones[PART.door].rotation.y = a; } // a car with a real door, in radians
  // Headlamps seen from behind: light thrown on the road ahead. mode 0 off, 1 steady, 2 impatient flashing (habit `highbeam`).
  setHeadlamps(mode, time = 0) {
    if (!mode && !this.flash) return;
    if (!this.flash) { const [hw, hl] = SIZE[this.model] || SIZE.hatch, g = []; for (const s of [-1, 1]) { const f = flat.clone(); f.scale(2.6, 1, 13); f.translate(s * hw * 0.7, 0.07, -hl - 5.4); g.push(f); const p = plane.clone(); p.scale(2.4, 2.0, 1); p.translate(s * (hw - 0.05), 0.85, -hl - 0.1); g.push(p); } this.flash = quad(mergeGeometries(g), M.flash); this.flash.renderOrder = 3; this.add(this.flash); }
    this.flash.visible = mode === 1 || (mode === 2 && (time * 3.6) % 1 < 0.5 && (time * 0.9) % 1 < 0.72);
  }
  setHazard(on) { // double-parked: the pair of ambers gets a wide extra glow you can read from far off
    if (!on && !this.haz) return; if (!this.haz) { const [x, y, , , z] = lampSpec(this.model).ind, L = lampSpec(this.model), g = [-1, 1].map((s) => { const p = new THREE.PlaneGeometry(3.4, 2.7); p.translate(s * (x + 0.1), y + 0.1, (z ?? L.z) + 0.3); return p; }); this.haz = quad(mergeGeometries(g), M.hazard); this.haz.renderOrder = 3; this.body.add(this.haz); } this.hazOn = on; this.haz.visible = false;
  }
  lights(blink, brake, rev, time) { // main.js has just set the sim's roll: the springs go on top
    if (this.roll) { this.body.rotation.z += this.roll; this.roll = 0; }
    const on = (time * 2.6) % 1 < 0.58; if (!blink) blink = this.signal || 0;
    this.bl.visible = on && (blink === -1 || blink === 2); this.br.visible = on && (blink === 1 || blink === 2);
    this.brakes.visible = !!brake; this.revs.visible = !!rev; if (this.haz) this.haz.visible = on && this.hazOn && blink === 2 && this.position.z < -20;
  }
}
export class VehiclePool {
  constructor(scene) { this.scene = scene; this.free = {}; this.live = new Map(); this.todo = []; }
  get(n, sim) { // called every frame, so doors, headlamps and people follow the sim here
    let v = this.live.get(n.id);
    if (!v) {
      const who = n.model === 'person', kind = who ? (n.group ? WALKERS + (n.mind % TRAVELLERS) : Math.abs(Math.floor(n.mind ?? n.tint ?? 0)) % WALKERS) : kindOf(n.model, n.role === 'double' && !n.variant ? ['', 'boot', 'empty'][Math.abs(n.tint || 0) % 3] : n.variant);
      v = (this.free[n.model + kind] ||= []).pop() || (who ? Object.assign(new Walker(kind), { model: 'person', variant: kind }) : new Vehicle(n.model, kind)); v.visible = true; v.reset();
      if (!who) { const q = Math.abs(n.tint || 0), z = sim?.trip?.legs?.findLast((l) => l.start <= Math.max(0, sim.S + n.d))?.zone, a = n.role === 'gas' ? '' : liveryOf(z, n.model, q); if (a !== v.area) { v.tint = undefined; v.area = a; } v.paint(n.role === 'gas' ? 5 : colourOf(z, q)); v.setSignal(0); v.setDoor(0); v.setHeadlamps(0); v.setHazard(n.role === 'double' || n.role === 'door'); } this.scene.add(v); this.live.set(n.id, v);
    }
    const now = road.on ? road.t : performance.now() / 1000, dt = Math.max(0, Math.min(0.1, now - (v.at ?? now))); v.at = now; if (n.model === 'person') v.pose(n, now, dt); else { v.drive(n, dt); if (n.door !== undefined) v.setDoor(n.door, n.step, n.side); if (n.beam) v.setHeadlamps(2, now); }
    return v;
  }
  sweep(ids, legs) { // legs of this trip: the liveries it needs are built beforehand, one a frame
    if (legs && legs !== this.legs) { this.legs = legs; this.todo = [...new Set(legs.map((l) => l.zone))].flatMap((z) => Object.keys(LIVERY[z] || {}).filter((m) => m !== 'moto').map((m) => [m, z])); } const w = this.todo.shift(); if (w) vehicleGeo(w[0], 0, '', false, w[1]);
    for (const [id, v] of this.live) if (!ids.has(id)) { this.live.delete(id); this.scene.remove(v); v.at = undefined; this.free[v.model + v.variant].push(v); } }
}
export { M as lampMats, plane, flat };

// Patrol car, forward -z, white with blue stripes and the one word POLIS. userData.flash(t) runs the bar, userData.officer stands at the driver's side facing back at you.
export function makePolice() {
  const g = new THREE.Group(), b = new Builder(), blue = '#2456b8', [hw, hl] = SIZE.sedan; BUILD.sedan(b, '#f7f5ee', 0, []); b.loft([[-1.9, 0.895, 0.56, 0.78, 0.04], [1.9, 0.895, 0.56, 0.78, 0.04]], blue, 0.02, 1); b.loft([[-1.9, 0.898, 0.47, 0.51, 0.015], [1.9, 0.898, 0.47, 0.51, 0.015]], '#7fb4f0', 0.01, 1); b.rbox(0.5, 0.05, 1.0, 0, 0.965, -1.5, blue, 0.02);
  const L = lampSpec('sedan'); for (const s of [-1, 1]) { b.rbox(0.29, 0.22, 0.1, s * L.ind[0], L.ind[1], L.z + 0.01, '#b8732c', 0.04); b.rbox(0.34, 0.21, 0.1, s * L.brk[0][0], L.brk[0][1], L.z + 0.01, '#c8332c', 0.04); }
  const P = ['111 111 1   1 111', '1 1 1 1 1   1 1  ', '111 1 1 1   1 111', '1   1 1 1   1   1', '1   111 111 1 111'], word = (u, col, put) => P.forEach((row, j) => { for (const m of row.matchAll(/1+/g)) put(m[0].length * u, u, (m.index + m[0].length / 2 - 8.5) * u, (2 - j) * u, col); });
  b.rbox(1.0, 0.3, 0.05, 0, 0.84, hl + 0.02, blue, 0.03); word(0.047, '#ffffff', (w, h, x, y, c) => b.add(new THREE.BoxGeometry(w, h, 0.03), c, x, 0.84 + y, hl + 0.045)); for (const s of [-1, 1]) word(0.05, '#ffffff', (w, h, x, y, c) => b.add(new THREE.BoxGeometry(0.02, h, w), c, s * (hw + 0.03), 0.67 + y * 0.72, 0.1 - s * x));
  b.rbox(1.24, 0.07, 0.34, 0, 1.73, 0.25, TRIM, 0.03); for (const s of [-1, 1]) b.rbox(0.52, 0.2, 0.3, s * 0.34, 1.85, 0.25, '#2f6fe0', 0.07, 2); b.rbox(0.14, 0.16, 0.28, 0, 1.83, 0.25, '#e9eef6', 0.04);
  const shade = quad(flat, M.shadow); shade.position.set(0.12, 0.03, -0.06); shade.scale.set(hw * 2 + 0.95, 1, hl * 2 + 1); shade.renderOrder = -1;
  const lamp = (s) => { const c = new THREE.PlaneGeometry(3.0, 2.3), n = new THREE.PlaneGeometry(1.1, 0.8), f = flat.clone(); c.translate(s * 0.34, 1.88, 0.5); n.translate(s * 0.34, 1.86, 0.52); f.scale(5, 1, 6); f.translate(s * 1.6, 0.06, 0.4); const m = quad(mergeGeometries([c, n, f]), M.blue); m.renderOrder = 3; return m; }, a = lamp(-1), z = lamp(1);
  const officer = makeOfficer(); officer.scale.setScalar(1.22); officer.position.set(hw + 0.75, 0, 1.2); const geo = b.build(); rigged(geo, b); const hull = rigMesh(geo), spr = new Float64Array(2); let last = null, was = 0, spd = 0, roll = 0; g.add(hull, shade, a, z, officer);
  const move = (t) => { // it rolls up, the nose dips as it stops, and only then the officer walks over
    const dt = Math.max(0, Math.min(0.1, t - was)); was = t; const v = last === null || !dt ? 0 : Math.max(-30, Math.min(30, (g.position.z - last) / dt)), dv = dt ? (v - spd) / dt : 0; last = g.position.z; spd = v; roll = (roll + (v * dt * Math.min(1, 13 / Math.max(13, Math.abs(v)))) / 0.33) % 6.2832;
    for (let i = PART.wheelL; i <= PART.wheelC; i++) hull.bones[i].rotation.x = roll; const p = spring(spr, 0, Math.max(-0.05, Math.min(0.02, -Math.abs(dv) * 0.004)), 10, 0.35, dt) * (motion.calm ? 0.2 : 1); hull.rotation.x = p; hull.updateMatrix(); const x = hull.bones[PART.axle]; x.matrixAutoUpdate = false; x.matrix.copy(hull.matrix).invert(); officer.act(officer.visible && g.visible ? dt : -1, t); };
  g.userData = { officer, flash(t) { move(t); officer.position.x = (g.position.x > 0 ? -1 : 1) * (hw + 0.75); const k = (t * 2.2) % 1, d = (k * 4) % 1 < 0.62; a.visible = k < 0.5 && d; z.visible = k >= 0.5 && d; } }; g.userData.flash(0); return g;
}
