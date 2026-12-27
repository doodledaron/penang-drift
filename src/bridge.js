import * as THREE from 'three';
import { makeWater } from './effects.js';
import { Builder, bendy, canvasTex, hash, paintMat, wear } from './lib.js';
import { SignGeo, buildSigns } from './signs.js';
// Penang Bridge, built once at load and only moved after that. Real figures are in docs/geography.md; lengths here are squeezed.
// It starts on the mainland (toll plaza, welcome gantry) and lands on the island. The leg length comes from the trip.
let LEN = 960, SHORE, P1, P2; // first and second pylon pair
const BACK = 32, RAMP = 72, SEA_Y = -9, TOP = 47, TOLL = 40;
const plan = (len) => { LEN = len; SHORE = len - 72; P1 = Math.min(236, SHORE * 0.42); P2 = Math.min(P1 + 210, SHORE - 60); };
const CON = '#d9d0c2', CON2 = '#b9afa3', CABLE = '#fff4dd';
const chain = (m, key, f) => { const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); f(s); }; m.customProgramCacheKey = () => key; return m; };
// Landmarks have to be seen long before the normal street fog ends.
export const farFog = (m, a, b) => chain(m, `far${a}-${b}`, (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.88 * smoothstep(${a.toFixed(1)}, ${b.toFixed(1)}, vFogDepth));`);
});
export const farMat = (a, b, o) => farFog(bendy(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o })), a, b);
const seg = (b, x0, y0, z0, x1, y1, z1, r, c) => { // straight round bar between two points
  const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), g = new THREE.CylinderGeometry(r, r, d.length(), 5, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return b.add(g, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
const tree = (b, x, y, z, s, k) => { b.cyl(0.22 * s, 3 * s, x, y + 1.5 * s, z, '#6b4a35', 'y', 6, 0.14 * s); for (const [a, h, c, r] of [[0, 4, 0, 1.6], [0.9, 3.3, 0.6, 1.1], [-0.8, 3.5, -0.5, 1.2]]) b.ball(r * s, x + a * s, y + h * s, z + c * s, (k + (h > 3.8 ? 1 : 0)) % 2 ? '#5f9d58' : '#3c8052', 1); };
const palm = (b, x, y, z, s) => { b.cyl(0.2 * s, 6.4 * s, x, y + 3.2 * s, z, '#8b6a4a', 'y', 6, 0.12 * s); for (let i = 0; i < 7; i++) { const a = i * 0.9; b.box(0.36 * s, 0.07, 2.5 * s, x + Math.sin(a) * 1.05 * s, y + 6.2 * s, z + Math.cos(a) * 1.05 * s, i % 2 ? '#4f9a55' : '#3b8350', 0.42, a, 0); } };

function deck() {
  const b = new Builder(), L = 8;
  for (let z = -BACK; z < LEN; z += L) for (const s of [-1, 1]) {
    const m = -z - L / 2, land = z < RAMP || z >= SHORE;
    b.box(1.3, 0.2, L, s * 5.45, 0.0, m, land ? '#8d8791' : '#a59da0'); // hard shoulder
    if (land) { b.box(0.07, 0.34, L, s * 5.95, 0.72, m, '#dfe4e8'); for (const q of [-2, 2]) b.box(0.12, 0.75, 0.12, s * 6.05, 0.42, m + q, '#8f979f'); } // steel guardrail on the ramps
    else {
      b.box(0.36, 0.55, L, s * 6.1, 0.35, m, CON); b.box(0.12, 0.09, L, s * 6.1, 1.12, m, '#eef1f2'); b.box(0.07, 0.06, L, s * 6.1, 0.85, m, '#dfe4e8'); b.box(1.5, 1.6, L, s * 6.9, -0.9, m, CON2);
      for (const q of [-3, -1, 1, 3]) b.box(0.06, 0.5, 0.06, s * 6.1, 0.86, m + q, '#dfe4e8');
    }
  }
  for (const s of [-1, 1]) for (const z of [RAMP, SHORE]) for (let i = 0; i < 4; i++) b.box(0.44, 0.17, 0.5, s * 6.1, 0.2 + i * 0.16, -z + (z === RAMP ? 0.2 : -0.2), i % 2 ? '#24262e' : '#ffcb1f'); // striped parapet ends
  for (let z = RAMP; z <= SHORE; z += 32) b.box(9.7, 0.02, 0.34, 0, 0.012, -z, '#3b3742').box(9.7, 0.024, 0.09, 0, 0.013, -z, '#c9ced2'); // expansion joints
  for (let z = 16; z < LEN; z += 32) for (const s of [-1, 1]) { const x = s * 6.15; b.cyl(0.1, 7.6, x, 4.6, -z, '#c9ced4', 'y', 6, 0.07); seg(b, x, 8.3, -z, x - s * 1.9, 8.9, -z, 0.055, '#c9ced4'); b.box(0.75, 0.12, 0.34, x - s * 2.1, 8.92, -z, '#fff0c4'); }
  // land at both ends, with a stone sea wall towards the water
  for (const s of [-1, 1]) {
    for (let z = -BACK; z < RAMP; z += 8) b.box(150, 11, 8, s * 81.2, -5.42, -z - 4, z % 16 ? '#7fae63' : '#78a65f');
    for (let z = SHORE; z < LEN; z += 8) b.box(150, 11, 8, s * 81.2, -5.42, -z - 4, z % 16 ? '#6f9f5a' : '#78a65f');
    b.box(150, 10, 1.2, s * 81.2, -5.6, -SHORE + 0.6, '#a08d80');
    for (let i = 0; i < 26; i++) { const q = hash(i * 7 + (s > 0 ? 100 : 0)), z = 18 - i * 3.3, x = s * ((Math.abs(z + TOLL) < 14 ? 21 : 8.8) + q * 18); i % 3 === 1 ? palm(b, x, 0, z, 1 + q * 0.3) : tree(b, x, 0, z, 0.85 + q * 0.5, i); }
    for (let i = 0; i < 24; i++) { const q = hash(i * 11 + (s > 0 ? 300 : 0)), x = s * (8.6 + q * 24), z = -SHORE - 4 - i * 2.8; i % 4 === 1 ? palm(b, x, 0, z, 1 + q * 0.3) : tree(b, x, 0, z, 0.9 + q * 0.6, i); }
  }
  // toll plaza: one wide canopy, side lanes with booths and raised booms. Nothing stands on the three driving lanes.
  b.box(38, 0.5, 9, 0, 8.4, -TOLL, '#f4f1ea'); b.box(38.4, 0.7, 0.3, 0, 8.4, -TOLL + 4.6, '#0b7a4b'); b.box(38.4, 0.16, 0.34, 0, 7.95, -TOLL + 4.62, '#ffcb1f');
  for (const s of [-1, 1]) {
    b.box(13, 0.06, 40, s * 12.9, 0.05, -TOLL, '#77717c'); for (const x of [6.9, 11.2, 15.5]) { b.box(1.3, 0.35, 11, s * x, 0.2, -TOLL, '#c9c3ba'); b.box(1.32, 0.36, 0.5, s * x, 0.21, -TOLL + 5.3, '#ffcb1f'); b.box(1.15, 2.4, 2.4, s * x, 1.5, -TOLL + 0.6, '#f4f1ea'); b.box(1.2, 1.0, 2.0, s * x, 1.95, -TOLL + 0.65, '#3d6f8f'); b.box(1.4, 0.2, 2.7, s * x, 2.8, -TOLL + 0.6, '#0b7a4b'); b.box(0.45, 8, 0.45, s * x, 4.2, -TOLL - 2.4, '#d9d3c8'); b.box(0.2, 1.1, 0.3, s * x, 0.9, -TOLL + 3.2, '#e23b2e'); }
    for (const x of [6.4, 10.5]) for (let i = 0; i < 6; i++) b.box(0.1, 0.62, 0.1, s * x, 1.3 + i * 0.62, -TOLL + 3.1, i % 2 ? '#fffaf0' : '#e23b2e');
    b.cyl(0.42, 0.9, s * 6.6, 0.5, -TOLL + 7.6, '#ffcb1f', 'y', 12);
  }
  return b.build();
}
function span() { // two pairs of free-standing pylons (the real ones are not tied together above the deck) and harp stays
  const b = new Builder();
  for (const c of [P1, P2]) {
    for (const s of [-1, 1]) {
      const x = s * 7.9; for (let i = 0; i < 8; i++) { const h = (TOP - SEA_Y) / 8, w = 2.5 - i * 0.12, d = 3.7 - i * 0.2; b.box(w, h, d, x, SEA_Y + h * (i + 0.5), -c, i % 2 ? CON : '#e2d9cb'); }
      b.box(1.9, 0.7, 2.6, x, TOP + 0.3, -c, CON2); b.ball(0.42, x, TOP + 1.1, -c, '#ff4a35', 1);
      b.box(6, 3, 9, x, SEA_Y + 1.2, -c, CON2);
      for (const dir of [-1, 1]) for (let i = 0; i < 11; i++) { // harp: nearly parallel stays
        const y = TOP - 2 - i * 3.5, reach = (P2 - P1) / 2 * (0.94 - i * 0.082); let px = s * 7.1, py = y, pz = -c;
        for (let q = 1; q <= 4; q++) { const t = q / 4, nx = s * (7.1 - 0.45 * t), ny = y + (0.3 - y) * t, nz = -c + dir * reach * t; seg(b, px, py, pz, nx, ny, nz, 0.085, CABLE); px = nx; py = ny; pz = nz; }
      }
    }
    b.box(15, 2.2, 3.4, 0, -2.6, -c, CON2); // cross-beam under the deck
  }
  return b.build();
}
const ship = (b, x, z, s, c, boxes) => { const y = SEA_Y; b.box(9 * s, 3 * s, 34 * s, x, y + 1.2 * s, z, c); b.box(9.1 * s, 0.7 * s, 34.1 * s, x, y + 0.2 * s, z, '#a13c34'); b.box(8 * s, 7 * s, 5 * s, x, y + 6 * s, z + 13 * s, '#f6efe0'); b.box(8.2 * s, 1 * s, 0.2, x, y + 8.2 * s, z + 15.6 * s, '#3c4f66'); b.box(2 * s, 3 * s, 2 * s, x, y + 10.6 * s, z + 13 * s, '#e0533d'); if (boxes) for (let i = 0; i < 18; i++) b.box(2.5 * s, 2.3 * s, 6 * s, x + ((i % 3) - 1) * 2.7 * s, y + (3.9 + (i > 11 ? 2.4 : 0)) * s, z + (7 - (Math.floor(i / 3) % 4) * 6.4) * s, ['#e0533d', '#2f6c9e', '#ffc23d', '#3d7a4f', '#d98d79'][Math.floor(hash(i + x) * 5)]); };
export function ferry(b, x, z, y = SEA_Y, old = false) { // today's white passenger ferry, or (old) the retired yellow double-decker everybody misses
  const A = old ? '#ffc23d' : '#f4f6f7', B = old ? '#d8452f' : '#2f6fb5';
  b.box(26, 2.4, 9, x, y + 1, z, A); b.box(24, 2.2, 8, x, y + 3.6, z, '#fff3dc'); b.box(24.4, 0.4, 8.6, x, y + 5, z, B); b.box(18, 2, 6.6, x, y + 6.2, z, '#fff3dc'); b.box(20, 0.35, 7.6, x, y + 7.4, z, A);
  for (let i = -4; i <= 4; i++) { b.box(1.6, 1.1, 0.1, x + i * 2.5, y + 3.7, z + 4.06, '#33506e'); b.box(1.2, 0.9, 0.1, x + i * 1.9, y + 6.3, z + 3.36, '#33506e'); } b.cyl(0.9, 2.6, x, y + 8.8, z, B, 'y', 8);
}
const isle = (b, x, z, w, h, d, c) => { const g = new THREE.SphereGeometry(1, 14, 7, 0, 6.3, 0, 1.57); g.scale(w, h, d); b.add(g, c, x, SEA_Y - 0.4, z); };
function crane(b, x, z, s) { const y = SEA_Y, c = '#d8573f'; for (const a of [-4, 4]) for (const q of [-3, 3]) b.box(0.8 * s, 20 * s, 0.8 * s, x + a * s, y + 10 * s, z + q * s, c); b.box(30 * s, 1.2 * s, 1.6 * s, x - 6 * s, y + 20 * s, z, c); b.box(0.8 * s, 9 * s, 0.8 * s, x + 2 * s, y + 24 * s, z, c); seg(b, x + 2 * s, y + 28 * s, z, x - 19 * s, y + 20.6 * s, z, 0.3 * s, c); b.box(9.4 * s, 1 * s, 1 * s, x, y + 11 * s, z, c); }
function scenery() {
  const b = new Builder(), F = (LEN - 100) / 860, zz = (z) => -90 + (z + 90) * F; // spread along the actual bridge length
  // Left as you head for the island is south: Jerejak. Right is the harbour side, with ferries and port cranes.
  isle(b, -112, zz(-560), 46, 24, 70, '#5d8b66'); isle(b, -96, zz(-500), 26, 14, 34, '#6a9a6e'); isle(b, -128, zz(-640), 34, 18, 46, '#527f60');
  for (let i = 0; i < 9; i++) b.ball(3 + hash(i) * 2.5, -72 - hash(i + 9) * 30, SEA_Y + 1.5, zz(-470 - i * 17), '#4b7d57', 1);
  for (let i = 0; i < 4; i++) crane(b, 100 + i * 9, -170 - i * 30, 0.95); b.box(80, 3.4, 130, 138, SEA_Y + 1, -215, '#9a9196');
  ship(b, 70, zz(-330), 0.85, '#2f5d7e', true); ship(b, -64, zz(-250), 0.7, '#3a3f4d', true); ship(b, 98, zz(-610), 0.95, '#8a3d32', true); ship(b, -66, zz(-800), 0.55, '#2d6f6a', false);
  ferry(b, 44, zz(-215)); ferry(b, 52, zz(-520), SEA_Y, true); ferry(b, -44, zz(-390));
  for (let i = 0; i < 12; i++) { const x = (hash(i + 70) < 0.5 ? -1 : 1) * (17 + hash(i + 71) * 26), z = zz(-110 - i * 60); b.box(1.6, 0.7, 5, x, SEA_Y + 0.3, z, ['#2c6bb0', '#1fa187', '#e0533d'][i % 3]); b.box(1.2, 1, 1.4, x, SEA_Y + 1.1, z + 0.8, '#fff3dc'); }
  for (let i = 0; i < 7; i++) { // slim transmission monopoles with a betel-nut-palm crown run beside the bridge
    const x = 33, z = zz(-120 - i * 118), h = 34; b.cyl(1.0, h - SEA_Y, x, (h + SEA_Y) / 2, z, '#e6e2dc', 'y', 8, 0.45); b.cyl(3, 2, x, SEA_Y + 0.6, z, CON2, 'y', 8);
    for (const y of [h - 9, h - 5, h - 1]) seg(b, x - 3.4, y + 0.9, z, x + 3.4, y + 0.9, z, 0.2, '#e6e2dc'); for (let k = 0; k < 6; k++) seg(b, x, h - 0.5, z, x + Math.sin(k * 1.05) * 2.6, h + 3.4, z + Math.cos(k * 1.05) * 2.6, 0.17, '#a9c98f');
  }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, q = hash(i * 3 + 5), h = 16 + q * 34, x = s * (30 + i * 4.6), z = -LEN + 14 + hash(i) * 40; b.box(8 + q * 5, h, 8, x, h / 2, z, ['#e6d8c8', '#cfd6d8', '#e9c9ae', '#d8c2c9'][i % 4]); for (let y = 4; y < h - 2; y += 4) b.box(7 + q * 5, 1.2, 0.2, x, y, z + 4.1, '#8c8fa6'); } // Gelugor flats on the island shore
  return b.build();
}
function plaques() {
  const k = new SignGeo(); k.panel('toll', 0, 9.6, -TOLL + 4.8, 13); for (const [n, x] of [['tTag', -3.2], ['tKad', 0], ['tTag', 3.2], ['tKad', -8.9], ['tTag', 8.9]]) k.panel(n, x, 7.35, -TOLL + 4.7, 2.1);
  k.gantry('gWelcome', -RAMP - 40, 9.8); k.gantry('gIsland', -SHORE + 24);
  for (const [n, w, y, s, z] of [['sp50', 1.5, 3.2, -1, 12], ['sp80', 1.5, 3.2, -1, RAMP + 12], ['moto', 1.4, 3.2, -1, RAMP + 84], ['jHorn', 2.3, 3.2, 1, RAMP + 70], ['awas', 1.5, 3.1, -1, P1 + 50], ['jSlip', 1.6, 3.2, -1, P2 + 40], ['sp50', 1.5, 3.2, -1, LEN - 30],
    // no food signs on the bridge
    ...[['jWind', -1, 0.12], ['jSelfie', -1, 0.5]].map(([n, s, q]) => [n, 2.6, 3.3, s, RAMP + 100 + (SHORE - RAMP - 130) * q])]) { k.bar(0.11, y, 0.11, s * 6.1, y / 2, -z, 1); k.panel(n, s * 6.25, y, -z + 0.12, w); }
  return k.build();
}
function lampGlow() { const k = new SignGeo(); for (let z = 16; z < LEN; z += 32) for (const s of [-1, 1]) { const x = s * 4.05, r = 1.15; k.quad([x - r, 8.7 - r, -z + 0.3], [x + r, 8.7 - r, -z + 0.3], [x + r, 8.7 + r, -z + 0.3], [x - r, 8.7 + r, -z + 0.3], [0, 0, 1, 1], 1, 1); } return k.build(); }

export class Bridge {
  constructor(root, glowMat) {
    this.g = new THREE.Group(); root.add(this.g); this.at = -1; this.len = 0; this.from = null; this.glowMat = glowMat;
    const road = canvasTex(512, 1024, (g) => {
      g.fillStyle = '#7c848e'; g.fillRect(0, 0, 512, 1024); for (const y of [0, 512]) { g.fillStyle = 'rgba(40,46,60,.55)'; g.fillRect(0, y, 512, 5); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, y + 5, 512, 2); } for (let i = 0; i < 3600; i++) { g.fillStyle = hash(i) < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(20,10,30,.08)'; g.fillRect(hash(i + 9e3) * 512, hash(i + 2e4) * 1024, 3, 3); }
      g.fillStyle = 'rgba(30,24,40,.13)'; for (const x of [50, 118, 220, 288, 392, 460]) g.fillRect(x - 14, 0, 30, 1024);
      g.fillStyle = '#fffaf0'; for (const x of [171, 341]) for (const y of [60, 572]) g.fillRect(x - 5, y, 10, 240); for (const x of [10, 494]) g.fillRect(x, 0, 9, 1024);
      g.fillStyle = '#ffe08a'; for (const x of [171, 341]) for (const y of [430, 942]) g.fillRect(x - 5, y, 10, 14);
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(100,94,104,.5)'; g.fillRect([171, 341, 14, 498][i % 4] + (hash(i + 31) - 0.5) * 12, hash(i + 77) * 1024, 1 + hash(i + 5) * 2, 1 + hash(i + 6) * 4); }
      wear(g, 512, 1024, { stones: 11000, stains: 14, seed: 12, wrap: true }); });
    this.road = road; road.wrapS = road.wrapT = THREE.RepeatWrapping; this.roadMat = bendy(new THREE.MeshLambertMaterial({ map: road })); this.spanMat = farMat(130, 330, { emissive: 0x5c4c42 }); this.sceneMat = farMat(110, 380);
    this.sea = makeWater({ sunA: -0.05, sunW: 1.1, scale: 2, mirror: 0.16, fog: [70, 420] }); this.seaMat = this.sea.material;
  }
  // call when a trip is set: where the bridge leg starts and how long it is (at < 0 = this trip has no bridge)
  place(at, len) {
    this.at = at; this.frames = 0; if (len === this.len || at < 0) return; this.len = len; plan(len); for (const m of [...this.g.children]) { m.geometry.dispose(); this.g.remove(m); }
    const add = (geo, mat, order = 0) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; this.g.add(m); return m; };
    const rl = len + BACK; this.road.repeat.set(1, rl / 19.2); const rg = new THREE.PlaneGeometry(9.7, rl, 1, Math.ceil(rl / 2.4)); rg.rotateX(-Math.PI / 2); add(rg, this.roadMat).position.set(0, 0, BACK - rl / 2);
    const sl = len + 60, sg = new THREE.PlaneGeometry(420, sl, 1, Math.ceil(sl / 5)); sg.rotateX(-Math.PI / 2); add(sg, this.seaMat).position.set(0, SEA_Y, -RAMP - sl / 2);
    add(deck(), paintMat); add(span(), this.spanMat); add(scenery(), this.sceneMat); add(plaques(), buildSigns()); add(lampGlow(), this.glowMat, 2);
  }
  // Returns the part of the road strip [from, to], in metres ahead of the player, that belongs to the bridge.
  update(S, time) {
    const { at, len } = this; if (at < 0) { this.g.visible = false; return [1e6, 1e6]; }
    this.g.position.z = -at; this.g.visible = (S > at - 200 && S < at + len + 40) || this.frames++ < 3; // drawn for the first frames so the GPU upload happens early
    return [at === 0 ? -1e4 : at - S, at + len - S];
  }
}
