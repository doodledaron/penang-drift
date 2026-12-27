import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { motion, road, spring } from './motion.js';
import { Builder, hash, paintMat, shadowMat } from './lib.js';
import * as COPY from './copy.js';
import { joints } from './joints.js';
// Vinyl-toy Penangites. ry = 0 faces +z (the camera). About 1.45 m tall at scale 1, the head is nearly half of that.
// y is the ground, except pose 'ride' where y is the seat. Pose 'sit' expects a 0.42 m stool under the person.
export const SKIN = ['#f3cda6', '#e3ae80', '#cf9164', '#a96c45', '#7d4c32'];
const INK = '#2a1f22';
const L = {
  uncle: { hair: 'bald', hc: '#3a3233', top: 'singlet', shirt: '#fbf7ec', pants: '#34405c', glasses: 1, belly: 1.12 },
  boss: { hair: 'bald', hc: '#8b8784', top: 'tee', shirt: '#f4efe2', pants: '#2d2b33', glasses: 1, belly: 1.2, apron: '#c8372d' },
  auntie: { hair: 'perm', hc: '#33282b', top: 'dress', shirt: '#e88aa0', pants: '#7b3f64', lady: 1 },
  makcik: { hair: 'tudung', hc: '#4aa394', top: 'dress', shirt: '#f0c65a', pants: '#b5613c', lady: 1 },
  tourist: { hair: 'hat', hc: '#a8703a', top: 'tee', shirt: '#4c9bd0', pants: '#cdb07c', pack: '#e07b35' },
  hawker: { hair: 'cap', hc: '#d8402f', top: 'tee', shirt: '#5b6b62', pants: '#2f3040', apron: '#d8402f' },
  student: { hair: 'full', hc: '#251d20', top: 'stripe', shirt: '#fbf7ec', pants: '#2f4d86', pack: '#3d7a4f' },
  nenek: { hair: 'bun', hc: '#d9d5cf', top: 'dress', shirt: '#9f86c0', pants: '#5a4a7a', glasses: 1, lady: 1, brow: '#a09a94' },
};
// Head centred on x,y,z with radius r, face to +z. hat: null keeps the style's hair, 'none' leaves it off (helmets).
export function addHead(b, { x = 0, y = 0, z = 0, r = 0.33, ry = 0, style = 'uncle', skin, hat = null, seg = 13, back = false } = {}) {
  const s = L[style] || L.uncle, k = new Builder(), c = skin || SKIN[1], h = hat || s.hair, R = r;
  k.orb(R, R * 0.98, R * 0.96, 0, 0, 0, c, seg); // back = true drops the face for people only ever seen from behind
  for (const e of [-1, 1]) {
    if (h !== 'tudung') k.orb(R * 0.13, R * 0.2, R * 0.15, e * R * 0.99, -R * 0.06, 0, c, 6);
    if (back) continue;
    k.orb(R * 0.17, R * 0.045, R * 0.05, e * R * 0.36, -R * 0.02, R * 0.9, INK, 6, 0, e * 0.38); // sleepy eye
    k.orb(R * 0.19, R * 0.05, R * 0.05, e * R * 0.36, R * 0.24, R * 0.89, s.brow || INK, 6, -0.2, e * 0.38, e * -0.1); // dash brow
    if (s.glasses) k.ring(R * 0.235, R * 0.028, e * R * 0.36, -R * 0.03, R * 0.99, '#5a5a62', 0, e * 0.3, 10);
    if (s.lady) k.orb(R * 0.13, R * 0.08, R * 0.04, e * R * 0.56, -R * 0.26, R * 0.77, '#e8836f', 6, 0, e * 0.65);
  }
  if (s.glasses && !back) k.cap(R * 0.024, [-R * 0.13, 0, R * 1.04], [R * 0.13, 0, R * 1.04], '#5a5a62', 4);
  if (!back) k.orb(R * 0.13, R * 0.12, R * 0.12, 0, -R * 0.15, R * 0.98, c, 6);
  if (!back) k.orb(R * 0.17, R * 0.035, R * 0.05, 0, -R * 0.42, R * 0.86, '#6b2f2a', 6, 0.4);
  const H = R * 1.07;
  if (h === 'bald') k.shell(H, 0, 0, 0, s.hair === 'bald' ? s.hc : '#3a3233', { gap: 1.12, from: 0.98, to: 2.05, ws: 12, hs: 3 });
  if (h === 'full' || h === 'bun') k.shell(H, 0, R * 0.03, -R * 0.02, s.hc, { to: 1.72, ws: 14, hs: 6, rx: -0.5 });
  if (h === 'bun') k.ball(R * 0.36, 0, R * 0.95, -R * 0.55, s.hc, 1);
  if (h === 'perm') { k.shell(H * 1.04, 0, R * 0.06, -R * 0.04, s.hc, { to: 1.8, ws: 12, hs: 5, rx: -0.5 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.ball(R * 0.36, Math.sin(a) * R * 0.78, R * (0.55 + 0.1 * Math.cos(a)), Math.cos(a) * R * 0.6 - R * 0.22, s.hc, 1); } }
  if (h === 'tudung') { k.shell(H * 1.05, 0, 0, -R * 0.03, s.hc, { gap: 0.86, from: 0.62, to: 2.62, ws: 12, hs: 6 }); k.shell(H * 1.05, 0, 0, -R * 0.03, s.hc, { to: 0.66, ws: 12, hs: 2 }); k.orb(R * 0.86, R * 0.42, R * 0.78, 0, -R * 0.98, R * 0.02, s.hc, 10); }
  if (h === 'cap') { k.shell(H * 1.02, 0, R * 0.08, 0, s.hc, { to: 1.42, ws: 14, hs: 5, rx: -0.12 }); k.orb(R * 0.62, R * 0.07, R * 0.5, 0, R * 0.3, R * 0.92, s.hc, 10, 0.18); k.shell(H, 0, 0, 0, '#2b2224', { gap: 1.2, from: 1.2, to: 2.0, ws: 10, hs: 2 }); }
  if (h === 'hat') { k.shell(H, 0, 0, 0, s.hc, { gap: 1.05, from: 1.0, to: 2.1, ws: 10, hs: 3 }); k.cyl(R * 1.5, R * 0.12, 0, R * 0.52, 0, '#e9d3a0', 'y', 16); k.shell(R * 0.98, 0, R * 0.42, 0, '#e9d3a0', { to: 1.5, ws: 12, hs: 4 }); k.cyl(R * 1.05, R * 0.16, 0, R * 0.63, 0, '#c8372d', 'y', 12, R * 1.0); }
  return b.put(k, { x, y, z, ry });
}
function torso(k, s, c, pose, skip = -1) { // torso and arms, hips at the local origin
  const w = 0.2 * (s.belly || 1), sh = s.shirt;
  if (s.top === 'dress') k.cyl(0.27, 0.5, 0, 0.17, 0, sh, 'y', 12, 0.15); else k.cap(w * 1.04, [0, 0.12, 0], [0, 0.31, 0], sh, 10, w * 0.82);
  if (s.top === 'singlet') for (const e of [-1, 1]) k.orb(0.07, 0.07, 0.09, e * 0.17, 0.4, 0, c, 6);
  if (s.top === 'stripe') for (const y of [0.06, 0.17, 0.28]) k.cyl(w * 1.085 - y * 0.05, 0.045, 0, y, 0, '#2f5f9e', 'y', 12);
  if (s.apron) k.rbox(0.27, 0.36, 0.08, 0, 0.13, w * 0.86, s.apron, 0.04, 1, -0.06);
  if (s.pack && pose !== 'ride') k.rbox(0.3, 0.36, 0.18, 0, 0.23, -0.25, s.pack, 0.08);
  const sl = s.top === 'singlet' ? c : sh, S = [[-0.19, 0.38, 0], [0.19, 0.38, 0]];
  const arm = (i, el, hd) => { if (i === skip) return; k.cap(0.062, S[i], el, sl, 5, 0.055); k.cap(0.055, el, hd, c, 5); k.ball(0.075, ...hd, c, 0); };
  if (pose === 'ride') { arm(0, [-0.29, 0.25, 0.2], [-0.26, 0.24, 0.44]); arm(1, [0.29, 0.25, 0.2], [0.26, 0.24, 0.44]); }
  else if (pose === 'cook') { arm(0, [-0.27, 0.2, 0.14], [-0.14, 0.22, 0.34]); arm(1, [0.31, 0.3, 0.14], [0.2, 0.42, 0.36]); k.cap(0.018, [0.2, 0.42, 0.36], [0.06, 0.2, 0.56], '#c9ccd2', 5); k.orb(0.09, 0.03, 0.09, 0.04, 0.17, 0.59, '#c9ccd2', 7); }
  else if (pose === 'wave') { arm(0, [-0.29, 0.2, 0.02], [-0.3, 0.04, 0.06]); arm(1, [0.36, 0.5, 0.05], [0.44, 0.76, 0.08]); }
  else if (pose === 'sit') { arm(0, [-0.27, 0.22, 0.12], [-0.15, 0.2, 0.33]); arm(1, [0.27, 0.22, 0.12], [0.15, 0.2, 0.33]); }
  else { arm(0, [-0.28, 0.2, 0.02], [-0.29, 0.03, 0.06]); arm(1, [0.28, 0.2, 0.02], [0.29, 0.03, 0.06]); }
}
let n = 0;
export const PART = { hull: 0, axle: 1, wheelL: 2, wheelR: 3, wheelB: 4, wheelC: 5, head: 6, legL: 7, legR: 8, bag: 9, load: 10, door: 11, steer: 12 }; // moving parts of a vehicle
export function addPerson(b, { x = 0, y = 0, z = 0, ry = 0, style = 'uncle', pose = 'stand', scale = 1, skin, shirt, hat, skipArm, back, rig } = {}) { // rig: head and legs become moving parts (a rider)
  const i = n++, s = { ...(L[style] || L.uncle) }, k = new Builder(), c = skin || SKIN[Math.floor(hash(i * 31 + 7) * SKIN.length)];
  if (shirt) s.shirt = shirt;
  const seated = pose === 'sit' || pose === 'ride', t = new Builder(); torso(t, s, c, pose, skipArm);
  const hip = pose === 'sit' ? 0.46 : pose === 'ride' ? 0.05 : 0.33, shoe = '#7a4a30', shin = s.top === 'dress' ? s.pants : c;
  k.put(t, { y: hip }); const h0 = k.parts.length; k.tag(rig ? PART.head : undefined, rig && [0, hip + 0.48, 0], () => addHead(k, { y: hip + 0.76, r: 0.36, style, skin: c, hat, back })); const h1 = k.parts.length;
  for (const e of [-1, 1]) k.tag(rig ? (e < 0 ? PART.legL : PART.legR) : undefined, rig && [e * 0.1, hip, 0], () => {
    if (seated) { const f = hip - 0.38; k.cap(0.085, [e * 0.1, hip + 0.02, 0.02], [e * 0.13, hip, 0.27], s.pants, 5); k.cap(0.06, [e * 0.13, hip, 0.28], [e * 0.13, f + 0.08, 0.3], shin, 5); k.orb(0.07, 0.05, 0.12, e * 0.13, f + 0.03, 0.35, shoe, 6); }
    else { k.cap(0.085, [e * 0.1, 0.36, 0], [e * 0.1, 0.2, 0], s.pants, 5); k.cap(0.06, [e * 0.1, 0.18, 0], [e * 0.1, 0.07, 0], shin, 5); k.orb(0.075, 0.05, 0.12, e * 0.1, 0.045, 0.045, shoe, 6); }
  });
  if (pose !== 'ride') { // bystanders shift their weight and look about, in the vertex shader (see lib.js)
    const ph = hash(i * 17 + 5) * 40, up = pose === 'wave' ? 0.09 * scale : 0; k.parts.forEach((g, j) => { const q = g.attributes.position, l = new Float32Array(q.count * 4), H = j >= h0 && j < h1; for (let v = 0; v < q.count; v++) { const y = q.getY(v) - (seated ? hip : 0), sway = Math.max(0, y) * 0.035; l[v * 4] = ((H ? q.getZ(v) * 0.42 : 0) + sway) * scale; l[v * 4 + 1] = up; l[v * 4 + 2] = (H ? -q.getX(v) * 0.42 : 0) * scale; l[v * 4 + 3] = ph; } g.setAttribute('life', new THREE.BufferAttribute(l, 4)); });
    k.shadow(0, 0.04, 0.46);
  }
  return b.put(k, { x, y, z, ry, scale });
}
// ---- the character you play: a `look` of option ids. Unknown ids fall back, so copy.js and saved games can never crash this.
export const TONE = { light: '#f3cda6', honey: '#e3ae80', tan: '#cf9164', brown: '#a96c45', deep: '#7d4c32' };
export const DYE = { tomato: '#e8402c', orange: '#f28a3a', yellow: '#ffc93c', green: '#3f9a5a', teal: '#2a9d8f', sky: '#5fb4e0', blue: '#2f64b0', purple: '#8f62b8', pink: '#ef87a6', maroon: '#8f2f45', white: '#fbf7ec', black: '#3a3640' };
export const LOOK = {
  base: ['slim', 'round', 'petite', 'sturdy'],
  skin: Object.keys(TONE),
  hair: ['short', 'spiky', 'wavy', 'bob', 'long', 'ponytail', 'braid', 'bun', 'perm', 'greyshort', 'greybun', 'bald', 'greybald', 'tudung', 'songkok', 'kopiah', 'turban', 'cap', 'strawhat'],
  top: ['tee', 'singlet', 'polo', 'stripe', 'jersey', 'batik', 'bajumelayu', 'bajukurung', 'kebaya', 'cheongsam', 'saree', 'kurta', 'office', 'uniform', 'hoodie', 'apron'],
  color: Object.keys(DYE),
  bottom: ['shorts', 'jeans', 'slacks', 'sarong', 'skirt', 'track'],
  extra: ['none', 'glasses', 'sunglasses', 'moustache', 'lanyard', 'backpack', 'camera', 'towel', 'teh', 'pasar', 'flower'],
};
const ALIAS = { fair: 'light', medium: 'honey', dark: 'deep', red: 'tomato', cream: 'white', gold: 'yellow', navy: 'blue', magenta: 'pink', turquoise: 'teal', baju_kurung: 'bajukurung', kurung: 'bajukurung', baju_melayu: 'bajumelayu', melayu: 'bajumelayu', sari: 'saree', shirt: 'office', officeshirt: 'office', schooluniform: 'uniform', school: 'uniform', football: 'jersey', tshirt: 'tee', stripes: 'stripe', batikshirt: 'batik', trousers: 'slacks', pants: 'slacks', hijab: 'tudung', hat: 'strawhat', curly: 'wavy', afro: 'wavy', full: 'short', plait: 'braid', balding: 'bald', grey: 'greyshort', gray: 'greyshort', spec: 'glasses', specs: 'glasses', spectacles: 'glasses', bag: 'backpack', kopi: 'teh', plasticbag: 'pasar', basket: 'pasar', hibiscus: 'flower', mustache: 'moustache' };
const strHash = (s) => { let h = 7; for (const c of String(s ?? '')) h = (Math.imul(h, 31) + c.codePointAt(0)) | 0; return h; };
export function fixLook(look) {
  const o = look && typeof look === 'object' ? look : {}, out = {};
  for (const k of Object.keys(LOOK)) { let v = o[k]; if (Number.isInteger(v)) v = LOOK[k][Math.abs(v) % LOOK[k].length]; if (typeof v === 'string' && !LOOK[k].includes(v)) { const n = v.toLowerCase().replace(/[^a-z_]/g, ''), a = LOOK[k].includes(n.replace(/_/g, '')) ? n.replace(/_/g, '') : ALIAS[n] ?? ALIAS[n.replace(/_/g, '')]; v = LOOK[k].includes(a) ? a : null; } out[k] = v || LOOK[k][k === 'skin' ? 1 : k === 'color' ? 4 : k === 'bottom' ? 1 : 0]; }
  return out;
}
export function defaultLook(castId) {
  const c = (COPY.CAST || []).find((p) => p.id === castId); if (c?.look) return fixLook(c.look);
  const h = strHash(castId), at = (k, i) => LOOK[k][Math.floor(hash(h + i * 77) * LOOK[k].length)]; // anyone else gets a steady everyday outfit
  return fixLook({ base: at('base', 1), skin: at('skin', 2), hair: ['short', 'spiky', 'wavy', 'ponytail', 'cap'][Math.abs(h) % 5], top: ['tee', 'polo', 'stripe', 'batik'][Math.abs(h >> 3) % 4], color: at('color', 5), bottom: ['jeans', 'shorts', 'slacks'][Math.abs(h >> 5) % 3] });
}
const tint = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const DARK = '#2b2326', GREY = '#aaa49e', GOLD = '#f0c04a', WHITE = '#fbf7ec';
const DRESS = { bajukurung: 1, kebaya: 1, saree: 1, cheongsam: 1 };
function wardrobe(look) {
  const l = fixLook(look); // the saved choice stays as picked; what is drawn follows how people really wear it
  if (l.hair === 'tudung') { if (l.top === 'singlet' || l.top === 'cheongsam') l.top = 'tee'; if (l.bottom === 'shorts') l.bottom = 'track'; if (l.bottom === 'skirt' && l.top !== 'uniform') l.bottom = 'sarong'; }
  if (l.hair === 'tudung' && l.extra === 'moustache') l.extra = 'none';
  const c = DYE[l.color], pale = l.color === 'white', acc = pale ? '#3f86c0' : l.color === 'yellow' || l.color === 'orange' ? '#8f2f45' : l.color === 'black' ? GOLD : '#ffe2a0';
  const w = { slim: 0.2, round: 0.238, petite: 0.188, sturdy: 0.222 }[l.base], main = l.top === 'singlet' || l.top === 'uniform' ? WHITE : l.top === 'office' ? tint(c, WHITE, pale ? 0 : 0.55) : c;
  const plain = { shorts: '#4a5570', jeans: '#4a74a8', slacks: '#3d3a48', sarong: '#7a4a66', skirt: '#4a5f8a', track: '#39404f' }[l.bottom];
  const leg = l.top === 'bajumelayu' || l.top === 'bajukurung' ? c : l.top === 'kurta' ? WHITE : l.top === 'uniform' ? (l.bottom === 'skirt' ? '#3fa7b8' : '#4f6b4a') : l.top === 'singlet' && l.bottom === 'shorts' ? c : plain;
  return { l, c, acc, w, main, leg, skin: TONE[l.skin], scarf: pale ? '#9fc6d8' : tint(c, WHITE, 0.42), long: !!DRESS[l.top] || l.bottom === 'sarong' || l.bottom === 'skirt' };
}
const EYES = 11;
function avHead(k, W, R, back) { // centred on the origin, facing +z
  const { l, c, skin } = W, h = l.hair, H = R * 1.07, grey = h.startsWith('grey'), hc = grey ? GREY : DARK, x = l.extra;
  k.orb(R, R * 0.98, R * 0.96, 0, 0, 0, skin, back ? 13 : 20);
  for (const e of [-1, 1]) {
    if (h !== 'tudung') k.orb(R * 0.13, R * 0.2, R * 0.15, e * R * 0.99, -R * 0.06, 0, skin, 8); if (back) continue;
    k.tag(EYES, null, () => k.orb(R * 0.165, R * 0.05, R * 0.05, e * R * 0.36, -R * 0.02, R * 0.9, INK, 8, 0, e * 0.38)); k.orb(R * 0.19, R * 0.05, R * 0.05, e * R * 0.36, R * 0.24, R * 0.89, grey ? '#8d8781' : INK, 8, -0.2, e * 0.38, e * -0.08);
    if (l.base === 'petite' || DRESS[l.top]) k.orb(R * 0.13, R * 0.08, R * 0.04, e * R * 0.57, -R * 0.26, R * 0.765, tint(skin, '#e8604f', 0.45), 8, 0, e * 0.65);
    if (x === 'glasses') k.ring(R * 0.235, R * 0.028, e * R * 0.36, -R * 0.03, R * 1.0, '#4a4650', 0, e * 0.3, 14); if (x === 'sunglasses') k.orb(R * 0.25, R * 0.19, R * 0.06, e * R * 0.35, -R * 0.02, R * 0.97, '#2f2b36', 12, 0, e * 0.34);
    if (l.top === 'saree' || l.top === 'kebaya') k.ball(R * 0.07, e * R * 1.04, -R * 0.3, R * 0.05, GOLD, 1);
  }
  if (!back) {
    if (x === 'glasses' || x === 'sunglasses') k.cap(R * 0.026, [-R * 0.13, 0, R * 1.05], [R * 0.13, 0, R * 1.05], '#4a4650', 5);
    k.orb(R * 0.13, R * 0.12, R * 0.12, 0, -R * 0.15, R * 0.98, skin, 9); if (l.top === 'saree') k.orb(R * 0.055, R * 0.055, R * 0.03, 0, R * 0.2, R * 0.965, '#b3202a', 8);
    const m = tint(skin, '#6b1f24', 0.72); k.cap(R * 0.034, [-R * 0.14, -R * 0.4, R * 0.89], [0, -R * 0.44, R * 0.88], m, 6); k.cap(R * 0.034, [0, -R * 0.44, R * 0.88], [R * 0.14, -R * 0.4, R * 0.89], m, 6);
    if (x === 'moustache') for (const e of [-1, 1]) k.orb(R * 0.17, R * 0.055, R * 0.06, e * R * 0.13, -R * 0.31, R * 0.93, hc, 8, 0, e * 0.15, e * -0.22);
  }
  const mop = (to = 1.72, rx = -0.5, s = 1) => k.shell(H * s, 0, R * 0.03, -R * 0.02, hc, { to, ws: 18, hs: 7, rx }), nape = () => k.shell(H, 0, 0, 0, hc, { gap: 1.1, from: 0.98, to: 1.98, ws: 14, hs: 3 });
  if (h === 'short' || h === 'greyshort') mop(1.66);
  else if (h === 'spiky') { mop(1.6); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.15 + (i / 9) * 0.6; k.add(new THREE.ConeGeometry(R * 0.2, R * 0.42, 7), hc, Math.sin(a) * R * q, R * (1.2 - q * 0.35), Math.cos(a) * R * q * 0.8 - R * 0.05, Math.cos(a) * q * 0.7, 0, -Math.sin(a) * q * 0.8); } }
  else if (h === 'wavy') { mop(1.72); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = Math.sqrt(i / 12); k.ball(R * 0.31, Math.sin(a) * R * 0.8 * q, R * (1.0 - q * 0.42), Math.cos(a) * R * 0.72 * q - R * 0.14, hc, 1); } }
  else if (h === 'bob') { mop(1.75); k.shell(H * 1.04, 0, 0, 0, hc, { gap: 0.86, from: 0.7, to: 2.28, ws: 16, hs: 5 }); }
  else if (h === 'long') { mop(1.75); k.shell(H * 1.03, 0, 0, 0, hc, { gap: 0.9, from: 0.7, to: 2.0, ws: 16, hs: 4 }); k.orb(R * 0.8, R * 1.05, R * 0.32, 0, -R * 0.75, -R * 0.62, hc, 14, 0.12); }
  else if (h === 'ponytail') { mop(1.8); k.ring(R * 0.2, R * 0.07, 0, R * 0.42, -R * 1.05, c, 0.4, 0, 12); k.orb(R * 0.3, R * 0.68, R * 0.28, 0, -R * 0.12, -R * 1.3, hc, 12, -0.22); }
  else if (h === 'braid') { mop(1.8); for (let i = 0; i < 7; i++) k.orb(R * (0.23 - i * 0.012), R * 0.19, R * 0.19, (i % 2 ? 1 : -1) * R * 0.035, -R * (0.25 + i * 0.27), -R * (1.02 - Math.max(0, i - 1) * 0.055), hc, 9); k.ball(R * 0.1, 0, -R * 2.02, -R * 0.75, c, 1); for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; k.ball(R * 0.1, Math.sin(a) * R * 0.36, -R * 0.02 - Math.cos(a) * R * 0.18, -R * 1.1, '#fffdf4', 1); } } // jasmine
  else if (h === 'bun' || h === 'greybun') { mop(1.75); k.ball(R * 0.36, 0, R * 0.5, -R * 1.02, hc, 2); k.cap(R * 0.03, [-R * 0.42, R * 0.66, -R * 1.05], [R * 0.42, R * 0.4, -R * 1.05], GOLD, 5); }
  else if (h === 'perm') { mop(1.75, -0.5, 1.03); for (let i = 0; i < 16; i++) { const a = (i % 8) * 0.785 + (i > 7 ? 0.4 : 0), u = i > 7; k.ball(R * 0.34, Math.sin(a) * R * (u ? 0.5 : 0.84), R * (u ? 0.94 : 0.46 + 0.14 * Math.cos(a)), Math.cos(a) * R * (u ? 0.45 : 0.62) - R * 0.24, hc, 1); } }
  else if (h === 'bald' || h === 'greybald') nape();
  else if (h === 'tudung') { k.shell(H * 1.05, 0, 0, -R * 0.03, W.scarf, { gap: 0.8, from: 0.6, to: 2.62, ws: 18, hs: 7 }); k.shell(H * 1.05, 0, 0, -R * 0.03, W.scarf, { to: 0.66, ws: 18, hs: 3 }); k.orb(R * 0.84, R * 0.36, R * 0.76, 0, -R * 0.96, 0, W.scarf, 14); if (!back) k.ball(R * 0.06, R * 0.32, -R * 0.93, R * 0.68, GOLD, 1); }
  else if (h === 'songkok') { nape(); k.add(new THREE.CylinderGeometry(R * 0.78, R * 0.9, R * 0.56, 22).scale(0.94, 1, 1.08), '#2c2833', 0, R * 0.78, -R * 0.06, -0.06); k.add(new THREE.CylinderGeometry(R * 0.72, R * 0.78, R * 0.05, 22).scale(0.94, 1, 1.08), '#3d3846', 0, R * 1.08, -R * 0.08, -0.06); }
  else if (h === 'kopiah') { nape(); k.add(new THREE.CylinderGeometry(R * 0.72, R * 0.9, R * 0.4, 20), WHITE, 0, R * 0.72, -R * 0.05); k.orb(R * 0.73, R * 0.13, R * 0.73, 0, R * 0.92, -R * 0.05, WHITE, 18); k.ring(R * 0.87, R * 0.03, 0, R * 0.62, -R * 0.05, '#cfc6b4', Math.PI / 2, 0, 20); }
  else if (h === 'turban') { // neat wrapped folds meeting in the middle, with a trimmed beard
    const d = tint(c, '#2a1f33', 0.16); k.orb(R * 1.06, R * 0.62, R * 1.06, 0, R * 0.68, -R * 0.06, c, 18); k.shell(H * 1.03, 0, 0, 0, c, { gap: 0.9, from: 0.85, to: 1.85, ws: 16, hs: 3 });
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.cap(R * 0.105, [e * R * 0.98, R * (0.22 + i * 0.17), R * 0.18], [e * R * 0.02, R * (0.42 + i * 0.2), R * (0.98 - i * 0.14)], i % 2 ? d : c, 7); if (!back && !DRESS[l.top]) { k.shell(R * 1.03, 0, 0, 0, DARK, { from: 1.98, to: 2.7, ws: 16, hs: 3 }); }
  } else if (h === 'cap') { nape(); k.shell(H * 1.02, 0, R * 0.08, 0, c, { to: 1.42, ws: 18, hs: 5, rx: -0.12 }); k.orb(R * 0.62, R * 0.07, R * 0.52, 0, R * 0.32, R * 0.92, tint(c, '#2a1f33', 0.2), 14, 0.18); k.ball(R * 0.08, 0, R * 1.14, -R * 0.1, W.acc, 1); }
  else if (h === 'strawhat') { nape(); k.cyl(R * 1.5, R * 0.1, 0, R * 0.52, 0, '#e9d3a0', 'y', 26); k.shell(R * 0.98, 0, R * 0.42, 0, '#e9d3a0', { to: 1.5, ws: 18, hs: 5 }); k.cyl(R * 1.03, R * 0.17, 0, R * 0.63, 0, c, 'y', 22, R * 0.98); }
  if (x === 'flower' && h !== 'tudung') { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.orb(R * 0.15, R * 0.15, R * 0.06, R * (0.92 + Math.cos(a) * 0.13), R * (0.42 + Math.sin(a) * 0.15), R * 0.48, '#e8343c', 7, 0, 0.9); } k.cap(R * 0.03, [R * 0.98, R * 0.42, R * 0.5], [R * 1.12, R * 0.5, R * 0.68], '#ffd25a', 5); } // bunga raya behind the ear
}
function avTorso(k, W) { // hips at the origin, ground at y = -0.33
  const { l, c, acc, w, main, leg, skin } = W, T = l.top, lt = tint(main, WHITE, 0.4), dk = tint(main, '#2a1530', 0.25);
  const rad = (y) => w * (1.04 - 0.22 * Math.max(0, Math.min(1, (y - 0.12) / 0.19))), on = (y, a, s, col, r = rad(y), sy = s) => k.orb(s, sy, 0.014, Math.sin(a) * r, y, Math.cos(a) * r, col, 7, 0, a);
  const strip = (y0, y1, a, t, col, r = rad) => k.cap(t, [Math.sin(a) * r(y0), y0, Math.cos(a) * r(y0)], [Math.sin(a) * r(y1), y1, Math.cos(a) * r(y1)], col, 5);
  const bloom = (y, a, col, r, s = 0.026) => { for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.4; on(y + Math.sin(t) * s, a + (Math.cos(t) * s) / (r || rad(y)), s * 0.8, col, r); } on(y, a, s * 0.55, GOLD, (r || rad(y)) + 0.008); };
  const collar = (col) => { for (const e of [-1, 1]) k.rbox(0.12, 0.055, 0.03, e * 0.062, 0.385, 0.145, col, 0.014, 1, -0.5, e * 0.35, e * -0.45); k.ring(0.12, 0.024, 0, 0.42, -0.005, col, Math.PI / 2 - 0.2, 0, 16); };
  const cone = (y0, y1, r0, r1, col) => k.cyl(r0, y1 - y0, 0, (y0 + y1) / 2, 0, col, 'y', 20, r1), coneR = (y0, y1, r0, r1) => (y) => r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + 0.004;
  k.cap(w * 1.04, [0, 0.12, 0], [0, 0.31, 0], T === 'saree' ? tint(c, '#2a1530', 0.32) : T === 'uniform' && l.bottom === 'skirt' ? WHITE : main, 16, w * 0.82);
  if (!DRESS[T] && !(T === 'bajumelayu' || T === 'kurta')) {
    if (l.bottom === 'skirt') cone(-0.16, 0.1, 0.27, w * 1.06, leg);
    else if (l.bottom === 'sarong') { cone(-0.24, 0.1, 0.215, w * 1.08, leg); const r = coneR(-0.24, 0.1, 0.215, w * 1.08); for (const y of [-0.18, -0.09, 0]) k.ring(r(y), 0.008, 0, y, 0, '#e8c9a0', Math.PI / 2, 0, 20); for (let i = 0; i < 9; i++) strip(-0.23, 0.08, i * 0.698 + 0.3, 0.007, '#c98aa0', r); }
    else k.shell(w * 1.07, 0, 0.12, 0, leg, { from: 1.72, to: 3.1, ws: 16, hs: 4 });
  }
  if (T === 'singlet') { for (const e of [-1, 1]) { k.orb(0.075, 0.075, 0.1, e * 0.17, 0.4, 0, skin, 8); k.orb(0.05, 0.05, 0.05, e * 0.09, 0.42, 0.09, skin, 8); } k.orb(0.09, 0.05, 0.05, 0, 0.4, 0.125, skin, 10); }
  if (T === 'tee') { k.ring(0.13, 0.016, 0, 0.41, 0, dk, Math.PI / 2 - 0.2, 0, 16); k.cap(0.045, [-0.05, 0.2, rad(0.2) - 0.03], [0.05, 0.2, rad(0.2) - 0.03], acc, 8); }
  if (T === 'polo') { collar(lt); strip(0.26, 0.37, 0, 0.017, lt); on(0.33, 0, 0.012, WHITE, rad(0.33) + 0.014); on(0.28, 0, 0.012, WHITE, rad(0.28) + 0.014); on(0.27, 0.5, 0.02, acc); }
  if (T === 'stripe') for (const y of [0.05, 0.15, 0.25, 0.34]) k.cyl(rad(y) + 0.008, 0.045, 0, y, 0, c === DYE.white ? '#3f86c0' : WHITE, 'y', 20);
  if (T === 'jersey') { for (const e of [-1, 1]) { strip(0.03, 0.34, e * 1.35, 0.028, acc); } k.ring(0.13, 0.018, 0, 0.41, 0, acc, Math.PI / 2 - 0.2, 0, 16); const px = (s, ox) => s.forEach((r, j) => [...r].forEach((q, i) => q === '1' && k.box(0.027, 0.034, 0.02, ox - i * 0.026, 0.31 - j * 0.033, -rad(0.31 - j * 0.033) - 0.004, acc))); px(['01', '11', '01', '01', '01'], 0.085); px(['111', '101', '101', '101', '111'], 0.02); on(0.27, 0.5, 0.024, acc); }
  if (T === 'batik') { collar(main); strip(0.02, 0.36, 0, 0.012, dk); for (let i = 0; i < 13; i++) bloom(0.05 + (i % 3) * 0.12, 0.45 + i * 0.483, i % 2 ? acc : lt); }
  if (T === 'office') { collar(WHITE); strip(0.0, 0.36, 0, 0.013, lt); for (const y of [0.08, 0.17, 0.26]) on(y, 0, 0.011, '#8d8781', rad(y) + 0.012); k.rbox(0.09, 0.09, 0.02, 0.095, 0.24, rad(0.24) * 0.9, lt, 0.01, 1, 0, 0.5); k.cap(0.009, [0.1, 0.26, rad(0.24) * 0.95], [0.1, 0.32, rad(0.3) * 0.95], '#2f64b0', 5); k.cyl(w * 1.06, 0.035, 0, 0.055, 0, '#4a342c', 'y', 18); k.rbox(0.05, 0.04, 0.02, 0, 0.055, w * 1.07, GOLD, 0.008); }
  if (T === 'uniform') { // school: white shirt, olive trousers, or the turquoise pinafore when the bottom is a skirt
    collar(WHITE); if (l.bottom === 'skirt') { cone(0.06, 0.26, w * 1.08, rad(0.26) + 0.012, leg); for (const e of [-1, 1]) { k.cap(0.03, [e * 0.09, 0.25, rad(0.25) * 0.88], [e * 0.1, 0.4, 0.07], leg, 6); k.cap(0.03, [e * 0.09, 0.25, -rad(0.25) * 0.88], [e * 0.1, 0.4, -0.07], leg, 6); } k.cyl(w * 1.1, 0.03, 0, 0.09, 0, tint(leg, '#1a2a40', 0.3), 'y', 18); }
    else { strip(0.04, 0.36, 0, 0.011, '#e6e0d2'); k.cyl(w * 1.06, 0.035, 0, 0.055, 0, '#3a3640', 'y', 18); } k.rbox(0.075, 0.03, 0.015, -0.09, 0.27, rad(0.27) * 0.93, '#2f64b0', 0.006, 1, 0, -0.45); }
  if (T === 'hoodie') { k.orb(0.19, 0.09, 0.13, 0, 0.38, -0.13, dk, 14); k.rbox(0.24, 0.12, 0.05, 0, 0.1, rad(0.1) * 0.95, dk, 0.03); for (const e of [-1, 1]) k.cap(0.009, [e * 0.04, 0.37, 0.15], [e * 0.045, 0.25, rad(0.25) + 0.01], WHITE, 5); }
  if (T === 'apron') { k.rbox(0.28, 0.42, 0.06, 0, 0.1, w * 0.92, acc === GOLD ? '#c8372d' : tint(acc, '#c8372d', c === DYE.tomato ? 0 : 0.75), 0.03, 1, -0.08); k.rbox(0.16, 0.08, 0.02, 0, 0.06, w * 0.92 + 0.035, WHITE, 0.01); for (const e of [-1, 1]) k.cap(0.012, [e * 0.1, 0.3, rad(0.3) * 0.85], [e * 0.08, 0.42, 0.02], WHITE, 5); }
  if (T === 'bajumelayu') { // stand collar with studs, samping woven with gold round the hips
    k.cyl(0.125, 0.07, 0, 0.415, 0, main, 'y', 16); strip(0.17, 0.4, 0, 0.018, dk); for (const y of [0.2, 0.26, 0.32, 0.385]) k.ball(0.014, 0, y, Math.max(rad(y), 0.13) + 0.014, GOLD, 1);
    const s = tint(c, '#241a3a', 0.55), r = coneR(-0.13, 0.13, w * 1.12, w * 1.1); cone(-0.13, 0.13, w * 1.12, w * 1.1, s); for (const y of [-0.11, 0.1]) k.ring(r(y), 0.011, 0, y, 0, GOLD, Math.PI / 2, 0, 20); for (let i = 0; i < 22; i++) on(-0.055 + (i % 2) * 0.09, i * 0.2856, 0.013, GOLD, r(0) + 0.002, 0.018); k.shell(w * 1.0, 0, 0.02, 0, leg, { from: 1.9, to: 3.1, ws: 14, hs: 3 }); }
  if (T === 'kurta') { const r = coneR(-0.14, 0.26, w * 1.22, w * 0.98); cone(-0.14, 0.26, w * 1.22, w * 0.98, main); k.cyl(0.125, 0.06, 0, 0.41, 0, acc, 'y', 16); strip(0.08, 0.38, 0, 0.026, acc); for (const y of [0.14, 0.22, 0.3]) on(y, 0, 0.012, GOLD, rad(y) + 0.028); k.ring(r(-0.12), 0.014, 0, -0.12, 0, acc, Math.PI / 2, 0, 20); }
  if (T === 'bajukurung') { // loose tunic to the knee over a long kain in the same cloth
    cone(-0.29, 0.02, 0.215, 0.2, tint(c, '#2a1530', 0.1)); const r = coneR(-0.13, 0.3, 0.262, 0.172); cone(-0.13, 0.3, 0.262, 0.172, main); k.ring(r(-0.11), 0.01, 0, -0.11, 0, lt, Math.PI / 2, 0, 22); strip(0.32, 0.39, 0, 0.01, dk); for (let i = 0; i < 15; i++) { const y = -0.05 + (i % 3) * 0.11; bloom(y, i * 0.419 + 0.2, i % 2 ? acc : lt, r(y), 0.024); } }
  if (T === 'kebaya') { // fitted lace-edged top with three kerosang, over a batik sarong
    const s = tint(acc, '#8f4a5a', 0.55), r = coneR(-0.29, 0.08, 0.2, w * 1.0); cone(-0.29, 0.08, 0.2, w * 1.0, s); for (let i = 0; i < 14; i++) { const y = -0.22 + (i % 3) * 0.08; bloom(y, i * 0.449, i % 2 ? WHITE : c, r(y), 0.018); }
    k.cyl(w * 1.2, 0.09, 0, 0.055, 0, main, 'y', 20, w * 1.02); for (let i = 0; i < 20; i++) on(0.012, i * 0.314, 0.02, WHITE, w * 1.19); for (const e of [-1, 1]) strip(0.03, 0.3, e * 0.09, 0.011, WHITE); for (const e of [-1, 1]) k.cap(0.012, [e * 0.02, 0.3, rad(0.3)], [e * 0.085, 0.42, 0.1], WHITE, 5); k.orb(0.06, 0.07, 0.03, 0, 0.385, 0.13, skin, 10);
    for (const y of [0.13, 0.2, 0.27]) k.ball(0.02, 0, y, rad(y) + 0.012, GOLD, 1); for (const e of [-1, 1]) { bloom(0.07, e * 0.62, lt, w * 1.14, 0.022); bloom(0.2, e * 0.75, lt, 0, 0.02); } }
  if (T === 'cheongsam') { const r = coneR(-0.26, 0.14, 0.2, w * 1.0); cone(-0.26, 0.14, 0.2, w * 1.0, main); k.cyl(0.125, 0.075, 0, 0.415, 0, main, 'y', 16); k.ring(0.126, 0.01, 0, 0.45, 0, GOLD, Math.PI / 2, 0, 16); k.cap(0.011, [0, 0.39, 0.15], [-0.15, 0.3, 0.1], GOLD, 5); k.ball(0.018, -0.03, 0.375, 0.16, GOLD, 1); k.ball(0.018, -0.11, 0.325, 0.14, GOLD, 1); k.ring(r(-0.245), 0.01, 0, -0.245, 0, GOLD, Math.PI / 2, 0, 20); for (let i = 0; i < 12; i++) { const y = -0.16 + (i % 4) * 0.1; bloom(y, i * 0.524 + 0.1, i % 2 ? '#ffd0d8' : lt, y < 0.12 ? r(y) : 0, 0.022); } }
  if (T === 'saree') { // pleats in front, pallu across the body and over the LEFT shoulder, falling down the back
    const r = coneR(-0.29, 0.1, 0.225, w * 1.03), z = GOLD; cone(-0.29, 0.1, 0.225, w * 1.03, c); k.ring(r(-0.265), 0.016, 0, -0.265, 0, z, Math.PI / 2, 0, 24); for (let i = 0; i < 6; i++) strip(-0.28, 0.08, -0.3 + i * 0.12, 0.013, i % 2 ? c : dk, r);
    const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = -1.15 + t * 1.9, y = 0.09 + t * 0.32; P.push([Math.sin(a) * (rad(y) + 0.012) * (t > 0.85 ? 0.9 : 1), y, Math.cos(a) * (rad(y) + 0.012) * (1 - t * t * 0.35)]); } for (let i = 0; i < 8; i++) { k.cap(0.055, P[i], P[i + 1], c, 7); k.cap(0.012, [P[i][0] * 1.13, P[i][1] - 0.05, P[i][2] * 1.13 + 0.01], [P[i + 1][0] * 1.13, P[i + 1][1] - 0.05, P[i + 1][2] * 1.13 + 0.01], z, 5); }
    k.orb(0.085, 0.06, 0.12, 0.14, 0.41, 0, c, 12); k.rbox(0.17, 0.52, 0.045, 0.1, 0.14, -w * 1.0, c, 0.02, 1, -0.04); k.rbox(0.18, 0.05, 0.05, 0.1, -0.1, -w * 1.0 + 0.008, z, 0.015); for (const e of [-1, 1]) k.rbox(0.014, 0.5, 0.05, 0.1 + e * 0.082, 0.14, -w * 1.0 - 0.002, z, 0.006, 1, -0.04); for (let i = 0; i < 9; i++) on(-0.17 + (i % 2) * 0.12, 0.6 + i * 0.55, 0.012, z, r(-0.1)); }
  if (l.hair === 'tudung') { k.cyl(0.275, 0.26, 0, 0.29, 0.01, W.scarf, 'y', 20, 0.16); k.ring(0.272, 0.008, 0, 0.17, 0.01, tint(W.scarf, WHITE, 0.5), Math.PI / 2, 0, 22); }
  const e = l.extra; k.own = k.parts.reduce((a, g) => a + g.attributes.position.count, 0); // things worn on the body
  if (e === 'lanyard') { for (const s of [-1, 1]) k.cap(0.011, [s * 0.1, 0.42, 0.09], [0, 0.2, rad(0.2) + 0.02], '#2f64b0', 5); k.rbox(0.09, 0.12, 0.018, 0, 0.14, rad(0.14) + 0.025, WHITE, 0.012); k.rbox(0.07, 0.03, 0.022, 0, 0.17, rad(0.14) + 0.026, '#2f64b0', 0.006); k.orb(0.018, 0.018, 0.012, 0, 0.13, rad(0.14) + 0.034, TONE.honey, 7); }
  if (e === 'backpack') { k.rbox(0.32, 0.38, 0.19, 0, 0.22, -0.28, '#3d7a4f', 0.08, 2); k.rbox(0.22, 0.15, 0.07, 0, 0.14, -0.39, '#2f6040', 0.03); for (const s of [-1, 1]) k.cap(0.02, [s * 0.12, 0.42, 0.04], [s * 0.15, 0.12, rad(0.12) * 0.72], '#2f6040', 6); }
  if (e === 'camera') { for (const s of [-1, 1]) k.cap(0.01, [s * 0.11, 0.42, 0.08], [s * 0.05, 0.22, rad(0.2) + 0.03], '#4a342c', 5); k.rbox(0.17, 0.11, 0.07, 0, 0.18, rad(0.18) + 0.045, '#3a3640', 0.02); k.cyl(0.042, 0.06, 0, 0.175, rad(0.18) + 0.1, '#c9ccd2', 'z', 14); }
  if (e === 'towel') { k.rbox(0.13, 0.27, 0.045, -0.14, 0.27, rad(0.27) * 0.78, WHITE, 0.018, 1, -0.12); k.rbox(0.13, 0.27, 0.045, -0.14, 0.27, -rad(0.27) * 0.78, WHITE, 0.018, 1, 0.12); k.orb(0.07, 0.04, 0.14, -0.14, 0.42, 0, WHITE, 10); for (const s of [-1, 1]) k.rbox(0.134, 0.022, 0.05, -0.14, 0.17, s * rad(0.27) * 0.87, '#d8402f', 0.006); } // the kopitiam uncle's towel
}
function avArm(W, s) { // hangs from the shoulder at the origin; s = -1 left of screen, +1 right
  const k = new Builder(), { l, main, skin, c } = W, T = l.top, long = ['batik', 'bajumelayu', 'bajukurung', 'kurta', 'kebaya', 'hoodie'].includes(T) || l.hair === 'tudung', none = T === 'singlet' || T === 'cheongsam', cloth = T === 'saree' ? tint(c, '#2a1530', 0.32) : main;
  const E = [s * 0.085, -0.17, 0.01], F = [s * 0.1, -0.33, 0.05]; k.cap(none ? 0.058 : 0.07, [0, 0, 0], E, none ? skin : cloth, 9, long ? 0.066 : none ? 0.055 : 0.068); k.cap(long ? 0.062 : 0.053, E, long ? [F[0], F[1] + 0.03, F[2]] : F, long ? cloth : skin, 9); k.ball(0.07, ...F, skin, 2);
  if (T === 'jersey' || T === 'polo') k.cyl(0.075, 0.03, s * 0.08, -0.155, 0.01, W.acc, 'y', 12); if (T === 'stripe') k.cyl(0.077, 0.03, s * 0.05, -0.09, 0.005, WHITE, 'y', 12); if (T === 'saree' || T === 'kebaya') for (const o of [0.045, 0.07]) k.ring(0.058, 0.01, F[0], F[1] + o, F[2] - 0.01, GOLD, Math.PI / 2, 0, 12); if (T === 'batik') for (let i = 0; i < 3; i++) k.ball(0.022, s * (0.09 + i * 0.022), -0.04 - i * 0.09, 0.05, i % 2 ? W.acc : tint(main, WHITE, 0.4), 1);
  const own = k.parts.reduce((a, g) => a + g.attributes.position.count, 0);
  if (l.extra === 'teh' && s < 0) { k.cap(0.007, F, [F[0], F[1] - 0.12, F[2] + 0.02], '#e8402c', 5); k.orb(0.062, 0.1, 0.05, F[0], F[1] - 0.18, F[2] + 0.02, '#c9793c', 12); k.cyl(0.03, 0.03, F[0], F[1] - 0.085, F[2] + 0.02, '#f6e3c4', 'y', 8); k.cap(0.009, [F[0], F[1] - 0.12, F[2] + 0.02], [F[0] - 0.045, F[1] + 0.0, F[2] + 0.075], '#ff7fa0', 5); } // teh bungkus on a string
  if (l.extra === 'pasar' && s < 0) { for (const q of [-1, 1]) k.cap(0.01, F, [F[0], F[1] - 0.09, F[2] + q * 0.06], '#d8402f', 5); k.rbox(0.1, 0.17, 0.2, F[0], F[1] - 0.16, F[2], '#e85a4a', 0.04, 2); k.cap(0.02, [F[0], F[1] - 0.1, F[2] + 0.04], [F[0] - 0.02, F[1] + 0.03, F[2] + 0.12], '#5fa84a', 6); k.cap(0.02, [F[0], F[1] - 0.1, F[2]], [F[0], F[1] + 0.0, F[2] - 0.09], '#8fc05a', 6); }
  const g = k.build(); g.userData.own = own; return g;
}
function avLeg(W, s) { // hangs from the hip at the origin, sole at y = -0.36
  const k = new Builder(), { l, leg, skin, long } = W, T = l.top, full = !long && (T === 'bajumelayu' || T === 'kurta' || T === 'uniform' && l.bottom !== 'shorts' || ['jeans', 'slacks', 'track'].includes(l.bottom)), r = T === 'kurta' ? 0.07 : 0.085;
  if (!long) k.cap(r, [0, 0, 0], [0, -0.14, 0], leg, 9, full ? 0.078 : 0.09); if (long && (l.bottom !== 'skirt' || DRESS[T])) { k.cap(0.074, [0, -0.02, 0], [0, -0.235, 0], leg, 9, 0.07); k.cap(0.052, [0, -0.24, 0], [0, -0.28, 0], skin, 7); } else k.cap(full ? 0.072 : 0.055, [0, -0.15, 0], [0, -0.28, 0], full ? leg : skin, 9); // under a long skirt: covered to the ankle, so nothing bare shows when the knee comes up
  if (l.bottom === 'track' && full) k.cap(0.012, [s * 0.082, 0, 0], [s * 0.07, -0.27, 0], WHITE, 5); if (l.bottom === 'jeans' && full) k.cyl(0.08, 0.04, 0, -0.27, 0, '#8fb0d4', 'y', 12);
  const bare = ['shorts', 'sarong'].includes(l.bottom) && !DRESS[T] && T !== 'uniform' || ['singlet', 'saree', 'kurta', 'bajumelayu'].includes(T);
  if (bare) { k.orb(0.062, 0.042, 0.11, 0, -0.312, 0.045, skin, 10); k.rbox(0.13, 0.03, 0.25, 0, -0.345, 0.045, T === 'saree' || T === 'kurta' || T === 'bajumelayu' ? '#6b4030' : '#3aa0e0', 0.014); for (const e of [-1, 1]) k.cap(0.012, [0, -0.275, 0.1], [e * 0.05, -0.32, 0.02], T === 'singlet' || l.bottom === 'shorts' ? WHITE : '#e0a85a', 5); }
  else { const sh = T === 'uniform' ? WHITE : l.bottom === 'track' || T === 'hoodie' || T === 'jersey' || T === 'tee' ? '#f3efe6' : T === 'kebaya' ? '#e87f98' : '#4a342c'; k.orb(0.076, 0.055, 0.125, 0, -0.312, 0.045, sh, 12); k.rbox(0.14, 0.028, 0.25, 0, -0.346, 0.045, sh === '#4a342c' ? '#2f2228' : '#c9ccd2', 0.013); if (T === 'kebaya') for (let i = 0; i < 4; i++) k.ball(0.014, -0.035 + i * 0.023, -0.268, 0.095, i % 2 ? GOLD : '#fff3dc', 0); }
  return k.build();
}
// The head and shoulders that show through a car window. Centred on the head, facing -z.
export function addDriver(b, look, { x = 0, y = 0, z = 0, r = 0.3 } = {}) {
  const W = wardrobe(look), k = new Builder(); avHead(k, W, r, true); k.cap(r * 0.62, [0, -r * 1.8, 0], [0, -r * 1.25, 0], W.main, 10); if (W.l.top === 'singlet') for (const e of [-1, 1]) k.orb(r * 0.24, r * 0.26, r * 0.3, e * r * 0.5, -r * 1.05, 0, W.skin, 7);
  return b.put(k, { x, y, z, ry: Math.PI });
}
// ---- people crossing the road. One skinned mesh each (rigid parts on bones) plus a blob shadow = 2 draw calls.
const STREET = [
  { base: 'round', skin: 'light', hair: 'perm', top: 'batik', color: 'pink', bottom: 'slacks', extra: 'pasar' },
  { base: 'slim', skin: 'honey', hair: 'greybald', top: 'singlet', color: 'blue', bottom: 'shorts', extra: 'towel' },
  { base: 'sturdy', skin: 'light', hair: 'strawhat', top: 'tee', color: 'sky', bottom: 'shorts', extra: 'camera' },
  { base: 'slim', skin: 'brown', hair: 'wavy', top: 'hoodie', color: 'yellow', bottom: 'jeans', extra: 'backpack' },
  { base: 'petite', skin: 'tan', hair: 'tudung', top: 'bajukurung', color: 'teal', bottom: 'skirt', extra: 'none' },
  { base: 'sturdy', skin: 'deep', hair: 'short', top: 'office', color: 'white', bottom: 'slacks', extra: 'lanyard' },
];
// A tour group: the guide with a flag on her backpack, so you see them from far, and the people following it.
const TOUR = [
  { base: 'petite', skin: 'honey', hair: 'ponytail', top: 'polo', color: 'tomato', bottom: 'slacks', extra: 'backpack' },
  { base: 'sturdy', skin: 'light', hair: 'strawhat', top: 'batik', color: 'teal', bottom: 'shorts', extra: 'camera' },
  { base: 'slim', skin: 'deep', hair: 'strawhat', top: 'tee', color: 'yellow', bottom: 'shorts', extra: 'backpack' },
  { base: 'round', skin: 'light', hair: 'short', top: 'singlet', color: 'pink', bottom: 'shorts', extra: 'backpack' },
];
export const WALKERS = STREET.length, TRAVELLERS = TOUR.length;
const tourFlag = (t) => { t.cap(0.022, [0.1, 0.3, -0.3], [0.1, 1.95, -0.34], '#f3efe6', 6); t.rbox(0.56, 0.34, 0.03, 0.4, 1.76, -0.34, '#ffc93c', 0.012); t.rbox(0.56, 0.11, 0.036, 0.4, 1.76, -0.34, '#e8392b', 0.01); };
const streetGeo = [];
// "Stop": palm and fingers spread in the plane across the arm, so the open hand faces whatever the arm points at
function palmGeo(skin) {
  const k = new Builder(), lit = tint(skin, WHITE, 0.3); k.rbox(0.25, 0.08, 0.23, 0, 0, 0.04, skin, 0.038, 2); k.orb(0.095, 0.02, 0.085, 0, -0.036, 0.04, lit, 10);
  for (let i = 0; i < 4; i++) { const q = (i - 1.5) * 0.066; k.cap(0.034, [q, 0, 0.13], [q * 1.45, 0, i === 0 || i === 3 ? 0.25 : 0.29], skin, 7); } k.cap(0.036, [-0.1, 0, 0.0], [-0.21, 0, 0.1], skin, 7); return k.build();
}
function starGeo() {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.05 : 0.115; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const k = new Builder(); for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.add(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), i % 2 ? WHITE : '#ffc93c', Math.sin(a) * 0.46, 0.5, Math.cos(a) * 0.46); } return k.build();
}
function crossGeo() { const k = new Builder(); for (const e of [-1, 1]) k.cap(0.026, [e * 0.045, 0.045, 0.375], [e * 0.2, 0.135, 0.325], INK, 6); return k.build(); } // knitted brows
// ---- one rig for everybody on foot: a skinned mesh with rigid parts, so a whole person is one draw call plus a shadow.
const HIP = 0.36, B = { root: 0, torso: 1, head: 2, armL: 3, armR: 4, legL: 5, legR: 6, palm: 7, stars: 8, cross: 9, eyes: 10 }, UP0 = [-1, 0, 1, 1, 1, 0, 0, 4, 2, 2, 2], TINY = 0.0001;
function rigGeo(W, { extra, hat, dress } = {}) {
  const sx = W.w * 0.93, lx = W.long ? 0.08 : 0.1, t = new Builder(), h = new Builder(); avTorso(t, W); dress?.(t); avHead(h, W, 0.36, false); hat?.(h);
  const at = [[0, 0, 0], [0, HIP, 0], [0, HIP + 0.76, 0], [-sx, HIP + 0.37, 0], [sx, HIP + 0.37, 0], [-lx, HIP, 0], [lx, HIP, 0], [sx + 0.1, HIP + 0.02, 0.05], [0, HIP + 0.76, 0], [0, HIP + 0.76, 0], [0, HIP + 0.753, 0.324]];
  const parts = [], add = (b, g) => { const n = g.attributes.position.count, ix = new Uint8Array(n * 4), w = new Uint8Array(n * 4); for (let j = 0; j < n; j++) { ix[j * 4] = b; w[j * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); parts.push(g.translate(...at[b === B.eyes ? B.head : b])); };
  add(B.torso, t.build()); for (const e of [false, true]) { const p = h.parts.filter((g) => (g.userData.bone === EYES) === e); if (p.length) add(e ? B.eyes : B.head, mergeGeometries(p)); }
  const held = avArm(W, -1), h0 = parts.reduce((a, g) => a + g.attributes.position.count, 0); add(B.armL, held); add(B.armR, avArm(W, 1)); add(B.legL, avLeg(W, -1)); add(B.legR, avLeg(W, 1)); if (extra) { add(B.palm, palmGeo(W.skin)); if (extra === 'all') { add(B.stars, starGeo()); add(B.cross, crossGeo()); } }
  return { geo: mergeGeometries(parts), at, long: W.long, held: W.l?.extra === 'backpack' ? [t.own, parts[0].attributes.position.count] : [h0 + held.userData.own, h0 + held.attributes.position.count] };
}
function rigUp({ geo, at, up: UP = UP0 }) { // -> { mesh, b: bones }
  const b = at.map(() => new THREE.Bone()), mesh = new THREE.SkinnedMesh(geo, paintMat); b.forEach((o, i) => { const q = at[i], r = UP[i] < 0 ? [0, 0, 0] : at[UP[i]]; o.position.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]); if (i) b[UP[i]].add(o); }); b[B.armR].rotation.order = 'YXZ';
  mesh.frustumCulled = false; mesh.add(b[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(b), new THREE.Matrix4()); return { mesh, b };
}
const blob = (r) => { const m = new THREE.Mesh(new Builder().shadow(0, 0.03, r).buildShadow(), shadowMat()); m.renderOrder = -1; m.frustumCulled = false; return m; };
const smooth = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, sat = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), swing = (t, w, k) => (t <= 0 ? 0 : Math.exp(-k * t) * Math.sin(w * t));
function calmly(b) { for (const o of b) { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } b[B.root].position.set(0, 0, 0); b[B.torso].position.set(0, HIP, 0); }
// eyes: 1 = as drawn, 0 = shut, more = wide open. A blink every few seconds, now and then a double one.
function blink(b, t, seed, wide = 1) { const c = (t + seed * 1.37) % 3.7, q = c < 0.13 ? Math.abs(c / 0.065 - 1) : seed % 2 && c > 0.24 && c < 0.37 ? Math.abs((c - 0.24) / 0.065 - 1) : 1; b[B.eyes].scale.set(1 + (wide - 1) * 0.12, Math.max(0.12, wide * q), 1); }
// How far one step carries, in body units: foot travel while it is planted. The caller turns distance into phase with it, so the planted foot stays put.
const STEP = (long) => 2 * HIP * (long ? 0.46 : 0.66);
const foot = (p) => { p = ((p % 6.28318) + 6.28318) % 6.28318; return p < Math.PI ? 1 - (2 * p) / Math.PI : 2 * smooth((p - Math.PI) / Math.PI) - 1; }, lift = (p) => Math.max(0, -Math.sin(p));
function gait(b, long, p, g, arms = 1) { // p = phase (pi per step), g = 0 standing .. 1 walking
  const S = long ? 0.46 : 0.66, q = p + Math.PI, l = Math.asin(S * foot(p)), r = Math.asin(S * foot(q)), plant = Math.sin(p) > 0 ? l : r, c = Math.sin(p); // c > 0: weight on the left foot
  b[B.legL].rotation.x = -l * g; b[B.legR].rotation.x = -r * g; b[B.legL].scale.y = 1 - 0.24 * lift(p) * g; b[B.legR].scale.y = 1 - 0.24 * lift(q) * g;
  b[B.root].position.y = -HIP * (1 - Math.cos(plant)) * 0.8 * g; b[B.torso].position.x = -c * 0.026 * g; b[B.torso].rotation.z = c * 0.055 * g; b[B.torso].rotation.x = 0.09 * g; b[B.torso].rotation.y += (l - r) * 0.13 * g; b[B.head].rotation.z = -c * 0.04 * g; b[B.head].rotation.y -= (l - r) * 0.1 * g; b[B.head].rotation.x = -0.05 * g;
  b[B.armL].rotation.x = (l * 0.95 - 0.12) * g * arms; b[B.armR].rotation.x = (r * 0.95 - 0.12) * g * arms; b[B.armL].rotation.z = -0.1 * g; b[B.armR].rotation.z = 0.1 * g * arms;
}
function stand(b, t, seed, k = 1) { // weight from one hip to the other, a breath, a look around
  const a = Math.sin(t * 0.85 + seed), h = Math.sin(t * 1.9 + seed), y = smooth(Math.sin(t * 0.6 + seed * 2) * 1.6 + 0.5) - smooth(Math.sin(t * 0.43 + seed) * 1.6 + 0.5); b[B.torso].position.x += a * 0.02 * k; b[B.torso].rotation.z += -a * 0.03 * k; b[B.torso].scale.y = 1 + h * 0.008 * k; b[B.legL].rotation.z += a * 0.05 * k; b[B.legR].rotation.z += a * 0.05 * k;
  b[B.head].rotation.y += y * 0.32 * k; b[B.head].rotation.z += a * 0.035 * k; b[B.armL].rotation.z += (-0.05 - h * 0.02) * k; b[B.armR].rotation.z += (0.05 + h * 0.02) * k; b[B.armL].rotation.x += a * 0.04 * k; b[B.armR].rotation.x -= a * 0.04 * k;
}
// One standalone person. Faces +z, feet on y = 0, 1.45 m tall. userData: idle(t), wave(t), cheer(t), walk(metres), look.
// Call wave(t) or cheer(t) on the frames you want it: arms go up with a little overshoot, and come down by themselves when you stop calling.
let kept = null; // the last person built: the one on the pavement and the one behind the wheel share their geometry
const personGeo = (W) => { const key = JSON.stringify(W.l); if (kept?.key !== key) kept = { key, ...joints(rigGeo(W), W, HIP) }; return kept; };
export function makeAvatar(look) {
  const W = wardrobe(typeof look === 'string' ? defaultLook(look) : look), g = new THREE.Group(), body = new THREE.Group(), info = personGeo(W), { mesh, b } = rigUp(info), home = b[18].position.clone(), seed = strHash(JSON.stringify(W.l)) & 7, s = new Float64Array(4); body.add(mesh); g.add(blob(0.46), body);
  let want = 0, hands = false, last = -1, clock = 0, hopT = 0;
  const rest = () => { hands = true; body.position.y = 0; body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1); calmly(b); b[18].position.copy(home); };
  const show = (t, w, c) => { // w = waving, c = cheering, both 0..1 and a touch over
    rest(); hands = false; const m = motion.calm ? 0.25 : 1, i = Math.max(0, 1 - Math.max(w, c)); stand(b, t, seed, 0.3 + 0.7 * i); blink(b, t, seed, 1 + 0.7 * sat(c));
    const f = Math.sin(t * 8.5) * m, u = (hopT * 1.75) % 1, air = u < 0.6 ? 4 * (u / 0.6) * (1 - u / 0.6) : 0, dip = u >= 0.6 ? Math.sin(((u - 0.6) / 0.4) * Math.PI) : 0;
    b[B.armR].rotation.z += (1.98 + f * 0.26) * w; b[B.armR].rotation.x -= 0.3 * w; b[B.torso].rotation.z += (0.05 + f * 0.012) * w; b[B.head].rotation.z -= 0.1 * w; b[B.head].rotation.y *= 1 - sat(w) * 0.8; b[B.armL].rotation.z -= 0.12 * w;
    if (c > 0.001) { b[B.armR].rotation.z += (2.12 + f * 0.16) * c; b[B.armL].rotation.z -= (2.12 - f * 0.16) * c; b[B.root].position.y += air * 0.24 * c * m - dip * 0.02 * c; b[B.torso].scale.y -= dip * 0.07 * c * m; for (const l of [B.legL, B.legR]) { b[l].scale.y = 1 - dip * 0.05 * c * m; b[l].rotation.x = air * 0.4 * c * m; } b[B.head].rotation.x = -0.12 * c; }
  };
  g.userData = { look: W.l, body, arms: [b[B.armL], b[B.armR]], legs: [b[B.legL], b[B.legR]], torso: b[B.torso], head: b[B.head], root: b[B.root], fore: [b[11], b[12]], shin: [b[13], b[14]], foot: [b[15], b[16]], lap: b[17], carry: b[18], held: info.held[1] > info.held[0], pack: W.l.extra === 'backpack', top: info.top, rest, free() { g.traverse((o) => o.geometry?.dispose()); mesh.skeleton.dispose(); }, step: STEP(W.long), blink: (t, wide) => blink(b, t, seed, wide),
    idle(t) { show(t, 0, 0); }, wave(t) { want = 1; hands = false; if (!road.on) show(t, 1, 0); }, cheer(t) { want = 2; hands = false; if (!road.on) { hopT = t; show(t, 0, 1); } },
    walk(d, k = 1) { rest(); gait(b, W.long, (d / STEP(W.long)) * Math.PI, k); } };
  const up = g.updateMatrixWorld; g.updateMatrixWorld = function (force) { // finishes the gesture after the caller stopped asking for it
    if (road.on && !hands && this.visible) { const dt = last < 0 ? 0 : Math.min(0.1, road.t - last); if (dt > 0) { clock += dt; hopT = want === 2 || s[2] > 0.05 ? hopT + dt : 0; const w = spring(s, 0, want === 1 ? 1 : 0, 13, 0.5, dt), c = spring(s, 2, want === 2 ? 1 : 0, 12, 0.55, dt); show(clock, Math.max(-0.05, w), Math.max(-0.05, c)); want = 0; } last = road.t; } else last = road.t;
    up.call(this, force);
  };
  return g;
}
const walkerGeo = (i) => (streetGeo[i] ||= rigGeo(wardrobe(STREET[i] || TOUR[i - WALKERS]), { extra: 'all', dress: i === WALKERS ? tourFlag : undefined }));
// Has the few members main.js uses on every vehicle (body, lights), so it lives in the same pool.
export class Walker extends THREE.Group {
  constructor(look = 0) {
    super(); const all = WALKERS + TRAVELLERS, i = ((look % all) + all) % all, info = walkerGeo(i), { mesh, b } = rigUp(info); this.long = info.long; this.b = b; this.seed = i; this.body = new THREE.Group(); this.body.scale.setScalar(1.22); this.mesh = mesh; this.body.add(mesh); this.add(this.body, blob(0.56)); this.s = new Float64Array(2); this.reset(); this.pose({});
  }
  reset() { this.g = -1; this.down = 0; this.was = 0; this.s.fill(0); }
  // dir -1 / 1 = the way they walk along x, walk = distance walked x 3.2, hand 0..1 = how far the stop hand is up, state 'wait' | 'go' | 'sit'. No dt = jump straight to the pose.
  pose({ dir = 1, walk = 0, hand = 0, state = 'go', face }, time = 0, dt) {
    const b = this.b, [root, torso, head, armL, armR, legL, legR, palm, stars, cross] = b, d = dir < 0 ? -1 : 1, snap = dt === undefined, still = motion.calm ? 0.3 : 1; calmly(b); stars.scale.setScalar(TINY); cross.scale.setScalar(TINY); palm.scale.setScalar(TINY);
    if (state === 'sit') { // a startled hop back, down on the backside, one bounce, then indignation
      this.down = snap || motion.calm ? 9 : this.down + dt; const t = this.down, f = sat((t - 0.14) / 0.3), k = f * f * (3 - 2 * f), hit = t - 0.42, bump = swing(hit, 20, 6), up = t < 0.36 ? 4 * (t / 0.36) * (1 - t / 0.36) : 0, fling = smooth(t / 0.1) * (1 - smooth((t - 0.5) / 0.35)), fist = smooth((t - 0.95) / 0.3), wob = Math.exp(-Math.max(0, hit) * 1.6) * (hit > 0 ? 1 : 0);
      root.position.y = up * 0.2 - 0.24 * f * f + Math.max(0, bump) * 0.1; root.rotation.y = d * (Math.PI / 2 - (Math.PI / 2 - 0.3) * smooth(t / 0.4)); torso.rotation.x = -0.42 * fling * f - 0.08 * k + bump * 0.18; torso.scale.y = 1 - Math.max(0, swing(hit, 24, 9)) * 0.14;
      legL.rotation.set(-1.45 * k - 0.35 * fling * f - bump * 0.3, 0.22 * k, 0); legR.rotation.set(-1.45 * k - 0.2 * fling * f - bump * 0.42, -0.22 * k, 0);
      armL.rotation.set(-0.3 * k * (1 - fling), 0, -0.75 * k * (1 - fling) - 2.3 * fling); armR.rotation.set(-2.1 * fist, 0, (0.35 * fist + Math.sin(time * 13) * 0.14 * fist * still) + 2.3 * fling + 0.6 * k * (1 - fist) * (1 - fling));
      head.rotation.set(0.05 + bump * 0.3 - 0.2 * fling, (-d * 0.3 + Math.sin(time * 5) * 0.16 * still) * fist, 0.06 + Math.sin(t * 9) * 0.1 * wob); const st = smooth((t - 0.5) / 0.25), cr = smooth((t - 0.9) / 0.15); stars.scale.setScalar(Math.max(TINY, st * (1 + swing(t - 0.6, 16, 7) * 0.3))); cross.scale.setScalar(Math.max(TINY, cr)); stars.rotation.y = time * 2.6 * still; stars.position.y = Math.sin(time * 4) * 0.03; blink(b, time, this.seed, 1 + 1.6 * fling); return;
    }
    this.down = 0; const go = state === 'go' && Math.abs(walk - this.was) > 1e-6, target = snap ? (state === 'go' ? 1 : 0) : go ? 1 : 0; this.was = walk; this.g = snap || this.g < 0 ? target : this.g + (target - this.g) * (1 - Math.exp(-dt * 11)); if (snap) { this.s[0] = smooth(hand); this.s[1] = 0; } else spring(this.s, 0, smooth(hand), 17, 0.48, dt);
    const k = Math.max(0, this.s[0]), kk = Math.min(1, k), g = this.g; root.rotation.y = face ?? d * Math.PI / 2;
    // body half turned, eyes straight on you
    gait(b, this.long, ((walk / 3.2) / (STEP(this.long) * 1.22 * this.scale.x)) * Math.PI, g, 1 - kk); if (g < 0.98) stand(b, time, this.seed, (1 - g) * (1 - kk * 0.8)); blink(b, time, this.seed, 1 + kk * 0.25);
    torso.rotation.y -= d * (Math.PI / 2 - 0.35) * k; head.rotation.x += 0.08 * k; head.rotation.y -= d * 0.35 * k; armL.rotation.x *= 1 - kk * 0.4;
    armR.rotation.x += -2.05 * k + Math.sin(time * 6) * 0.05 * kk * still; armR.rotation.y = -d * 0.35 * k; armR.rotation.z += 0.42 * k; armR.scale.y = 1 + 0.32 * kk;
    palm.position.set(0.1, -0.35 - 0.05 * k, 0.05); palm.scale.set(1.5, 1.2, 1.5).multiplyScalar(Math.max(TINY, k) * (1 + sat((-this.position.z - 10) / 28) * 0.9)); // a bigger hand far away, so the sign reads at 40 m
  }
  lights() {}
}
// Traffic officer in dark blue. Faces +z. Plain uniform, no crest. act(dt, t): walks the last steps, then one palm up. dt < 0 = back to the start.
export function makeOfficer() {
  const W = wardrobe({ base: 'sturdy', skin: 'tan', hair: 'short', top: 'tee', color: 'blue', bottom: 'slacks', extra: 'none' }), N = '#26386e', D = '#1b2850', R = 0.36; W.main = N; W.leg = D; W.acc = N;
  const info = rigGeo(W, { extra: 'palm',
    dress(t) { for (const y of [0.1, 0.19, 0.28]) t.ball(0.014, 0, y, W.w * (1.05 - Math.max(0, y - 0.12)) + 0.012, '#c9ccd2', 1); t.cyl(W.w * 1.08, 0.05, 0, 0.045, 0, '#17151a', 'y', 18); t.rbox(0.07, 0.055, 0.02, 0, 0.045, W.w * 1.1, '#c9ccd2', 0.01); for (const e of [-1, 1]) { t.rbox(0.09, 0.08, 0.02, e * 0.1, 0.25, W.w * 0.86, D, 0.01, 1, 0, e * 0.5); t.rbox(0.1, 0.03, 0.12, e * 0.17, 0.42, 0, D, 0.012, 1, 0, 0, e * -0.4); } },
    hat(h) { h.cyl(R * 1.04, R * 0.3, 0, R * 0.62, -R * 0.04, D, 'y', 22, R * 1.06); h.cyl(R * 1.08, R * 0.3, 0, R * 0.9, -R * 0.04, N, 'y', 22, R * 1.28); h.orb(R * 1.26, R * 0.12, R * 1.26, 0, R * 1.05, -R * 0.04, N, 20); h.ring(R * 1.06, R * 0.045, 0, R * 0.52, -R * 0.04, WHITE, Math.PI / 2, 0, 22); h.orb(R * 0.72, R * 0.06, R * 0.42, 0, R * 0.47, R * 0.98, '#17151a', 14, 0.3); } });
  const g = new THREE.Group(), { mesh, b } = rigUp(info), s = new Float64Array(2), WALK = 1.5, DUR = 1.0; g.add(mesh, blob(0.48)); let T = 0;
  g.act = (dt, t) => {
    if (dt < 0) { T = motion.calm ? 9 : 0; s.fill(0); if (motion.calm) s[0] = 1; dt = 0; } T += dt; const u = sat(T / DUR), e = u < 0.75 ? u / 0.875 : 1 - ((1 - u) * (1 - u)) / (2 * 0.25 * 0.875), k = spring(s, 0, T > DUR * 0.8 ? 1 : 0, 13, 0.5, dt), kk = sat(k); // steady pace, eases to a stop
    calmly(b); g.position.z = 1.2 - WALK * (1 - e); gait(b, false, ((WALK * e) / (STEP(false) * 1.22)) * Math.PI, 1 - smooth((T - DUR * 0.8) / 0.35), 1 - kk); stand(b, t, 3, 0.6 * kk); b[B.head].rotation.y *= 1 - kk; blink(b, t, 3);
    const a = b[B.armR]; a.rotation.x += -2.15 * k + Math.sin(t * 3.2) * 0.05 * kk; a.rotation.z += 0.42 * k; b[B.palm].position.set(0.1, -0.38, 0.05); b[B.palm].scale.setScalar(Math.max(TINY, 1.4 * k)); b[B.head].rotation.x += 0.06 * k;
  };
  g.act(0, 0); return g;
}
// Destination pin, about 2.2 m tall, tip at the origin. pin.userData.bob(time) floats and turns it.
export function makePin() {
  const g = new THREE.Group(), p = new THREE.Group(), b = new Builder(), prof = [[0, 0], [0.1, 0.16], [0.3, 0.62], [0.56, 1.05], [0.7, 1.45], [0.66, 1.82], [0.42, 2.1], [0, 2.2]].map(([x, y]) => new THREE.Vector2(x, y));
  b.add(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(16).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)), 20), '#e8402c'); for (const s of [-1, 1]) b.cyl(0.4, 0.16, 0, 1.5, s * 0.6, '#ffc93c', 'z', 18); b.shadow(0, 0, 0.8);
  const m = b.mesh(), shade = m.children[0]; m.remove(shade); p.add(m); g.add(shade, p); g.userData.bob = (t) => { const k = Math.sin(t * 2.6) * 0.5 + 0.5; p.position.y = 0.15 + k * 0.4; p.rotation.y = Math.sin(t * 1.3) * 0.5; shade.scale.set(1 - k * 0.25, 1, 1 - k * 0.25); };
  return g;
}
