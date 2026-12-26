import * as THREE from 'three';
import { Builder, bendy, canvasTex, hash, paintMat } from './lib.js';
import { addPerson } from './characters.js';
import { softTex } from './vehicles.js';
import { text } from './signs.js';
import { PROP, W } from './street.js';
// Food stops. For every trip.stops entry: an open shophouse stall on the left, a glowing bay in the left lane, a sign 200 m before.
// The car stops with its middle at S, x near -4.4, so nothing solid stands at x > -5.7 between S - 6 and S + 6.
const KIND = [['lok', /satay/i], ['curry', /rebus/i], ['wantan', /koaychap|duckrice|dimsum|boatnoodle/i], ['kandar', /chickenrice|nasilemak/i], ['tst', /samosa|kuih/i], ['apom', /serabai/i], ['laksa', /tomyam/i], ['koaykak', /koaykak/i], ['wantan', /kttng|th'?ng|soup/i], ['cendol', /durianice|ice/i], ['ckt', /oh ?chien/i], ['kandar', /lemuni/i], ['cendol', /c?h?endo?u?l/i], ['laksa', /laksa/i], ['ckt', /ckt|koay ?teow|kway|kuey/i], ['kandar', /kandar|biryani|briyani/i], ['hokkien', /hokkien|prawn|udang/i], ['curry', /curry|kari/i], ['wantan', /wan ?tan/i], ['lok', /lok/i], ['koaykak', /kak/i], ['apom', /apom|apam|manchang/i], ['rojak', /rojak|pasembur/i], ['tst', /tst|pneah|biscuit|pastry|biskut/i], ['kopi', /kopi|coffee|roti|toast/i]];
const kindOf = (s) => { const t = `${s.food} ${s.sign || ''}`; return (KIND.find(([, r]) => r.test(t)) || ['any'])[0]; };
const WALL = { cendol: ['#bfe0c4', '#2f8f4a'], laksa: ['#a9d3cd', '#1f7f74'], ckt: ['#f0b8a0', '#c9372c'], kandar: ['#d9e4b8', '#2b6d3f'], hokkien: ['#f2c68c', '#a8322e'], curry: ['#f6d98c', '#c4571f'], kopi: ['#e6d2b4', '#6b4a35'], tst: ['#f4dcc8', '#a8322e'], any: ['#f6d98c', '#c4303a'] };
const table = (b, x, z, soup, folk) => {
  b.cyl(0.62, 0.07, x, 0.92, z, '#f4efe6', 'y', 16); b.cyl(0.08, 0.72, x, 0.5, z, '#4a3a38'); b.cyl(0.3, 0.06, x, 0.2, z, '#4a3a38', 'y', 10);
  for (const [dx, dz, style, ry] of folk) { b.cyl(0.21, 0.42, x + dx, 0.39, z + dz, '#e23b2e', 'y', 10, 0.16); addPerson(b, { x: x + dx, y: 0.17, z: z + dz, ry, style, pose: 'sit', scale: 1.12 }); b.cyl(0.13, 0.08, x + dx * 0.4, 1.0, z + dz * 0.4, '#fff6e6', 'y', 10, 0.16); b.cyl(0.14, 0.02, x + dx * 0.4, 1.045, z + dz * 0.4, soup, 'y', 10); }
};
export class Stops {
  constructor(root, glowMat) {
    this.g = new THREE.Group(); root.add(this.g); this.list = []; this.slots = new Set(); this.sets = []; this.on = 0; this.want = 0; this.frames = 0;
    this.cv = canvasTex(1024, 1024, () => {}); this.signMat = bendy(new THREE.MeshBasicMaterial({ map: this.cv, side: THREE.DoubleSide }));
    const bay = canvasTex(192, 640, (g) => { // painted box with chevrons that point to the kerb
      g.clearRect(0, 0, 192, 640); g.fillStyle = 'rgba(255,190,70,.34)'; g.fillRect(0, 0, 192, 640); g.strokeStyle = '#ffe28a'; g.lineWidth = 16; g.setLineDash([62, 26]); g.strokeRect(12, 12, 168, 616); g.setLineDash([]);
      g.lineWidth = 18; g.lineJoin = 'round'; for (const y of [92, 548]) { g.beginPath(); g.moveTo(120, y - 38); g.lineTo(66, y); g.lineTo(120, y + 38); g.stroke(); } g.save(); g.translate(96, 320); g.scale(1, 1.9); text(g, 'TAPAU', 0, 0, 146, 66, '#fff3c4', 'center', 900); g.restore(); });
    this.bayMat = bendy(new THREE.MeshBasicMaterial({ map: bay, side: THREE.DoubleSide, transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    this.glowMat = glowMat; this.poolMat = bendy(new THREE.MeshBasicMaterial({ map: softTex, color: '#ffb347', side: THREE.DoubleSide, transparent: true, depthWrite: false, opacity: 0.25, blending: THREE.AdditiveBlending, fog: false }));
    this.steamMat = bendy(new THREE.MeshBasicMaterial({ map: softTex, color: '#fff8ea', transparent: true, depthWrite: false, opacity: 0.32 }));
  }
  taken(k) { return this.slots.has(k); }
  pole(k) { return this.list.some((s) => Math.abs(s.S - 200 - (k + 0.5) * W) < W); }
  place(stops) {
    for (const m of [...this.g.children]) { m.traverse((q) => q.geometry?.dispose()); this.g.remove(m); }
    this.list = (stops || []).slice(0, 5); this.slots.clear(); this.sets = []; this.frames = 0; if (!this.list.length) return;
    const g = this.cv.image.getContext('2d'); g.clearRect(0, 0, 1024, 1024);
    const P = [], U = [], add = (x, y, z, w, h, r) => { const [a, b, c, d] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2], [l, t, q, o] = [r[0] / 1024, 1 - r[1] / 1024, (r[0] + r[2]) / 1024, 1 - (r[1] + r[3]) / 1024]; P.push(a, c, z, b, c, z, b, d, z, a, c, z, b, d, z, a, d, z); U.push(l, o, q, o, q, t, l, o, q, t, l, t); };
    const flat = (out, x0, x1, z0, z1, y, seg) => { for (let i = 0; i < seg; i++) { const a = z0 + ((z1 - z0) * i) / seg, b = z0 + ((z1 - z0) * (i + 1)) / seg, u = 1 - i / seg, v = 1 - (i + 1) / seg; out.p.push(x0, y, b, x1, y, b, x1, y, a, x0, y, b, x1, y, a, x0, y, a); out.u.push(0, 1 - v, 1, 1 - v, 1, 1 - u, 0, 1 - v, 1, 1 - u, 0, 1 - u); } };
    const bay = { p: [], u: [] }, pool = { p: [], u: [] }, post = new Builder();
    this.list.forEach((s, i) => {
      const y = i * 200, name = String(s.sign || s.food).toUpperCase(), k = Math.floor(s.S / W), col = (WALL[kindOf(s)] || WALL.any)[1]; for (let q = k - 1; q <= k + 2; q++) this.slots.add(q);
      g.fillStyle = '#fff3c4'; g.fillRect(0, y, 500, 190); g.fillStyle = col; g.fillRect(10, y + 10, 480, 170); text(g, name, 250, y + (s.place ? 62 : 95), 450, 88, '#fff6d8', 'center', 900); if (s.place) text(g, s.place.split(',')[0], 250, y + 119, 450, 42, '#ffe25c', 'center', 800); if (s.where) text(g, s.where, 250, y + 157, 450, 34, '#ffffff', 'center', 700);
      g.fillStyle = '#ffffff'; g.fillRect(512, y, 500, 190); g.fillStyle = '#7a2233'; g.fillRect(520, y + 8, 484, 174); text(g, name, 762, y + 51, 450, 78, '#ffffff', 'center', 900); if (s.where) text(g, s.where, 762, y + 102, 450, 42, '#ffe9c4', 'center', 800); text(g, '← 200 m', 762, y + 150, 400, 56, '#ffcb1f', 'center', 900);
      add(-5.55, 6.35, -s.S - 7.2, 3.1, 1.18, [0, y, 500, 190]); add(-3.3, 7.6, -s.S + 200, 3.9, 1.48, [512, y, 500, 190]);
      post.cyl(0.13, 8.6, -5.35, 4.3, -s.S + 199.9, '#c8ced3', 'y', 8); post.box(4.0, 0.14, 0.14, -3.4, 8.45, -s.S + 199.85, '#c8ced3');
      flat(bay, -4.95, -2.5, -s.S + 5, -s.S - 5, 0.035, 4); flat(pool, -8, -0.6, -s.S + 9, -s.S - 9, 0.05, 6);
      this.sets.push([s, this.#stall(s, k)]);
    });
    this.cv.needsUpdate = true;
    const M = (p, u, mat, order) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const m = new THREE.Mesh(q, mat); m.frustumCulled = false; m.renderOrder = order; this.g.add(m); return m; };
    M(P, U, this.signMat, 0); this.extra = [M(bay.p, bay.u, this.bayMat, -1), M(pool.p, pool.u, this.poolMat, 1)]; const pm = new THREE.Mesh(post.build(), paintMat); pm.frustumCulled = false; this.g.add(pm); this.post = pm;
  }
  #stall(s, k) {
    const kind = kindOf(s), [wall, col] = WALL[kind] || WALL.any, b = new Builder(), z0 = s.S - (k - 1) * W, z1 = s.S - (k + 3) * W, L = z0 - z1, zc = (z0 + z1) / 2, soup = { cendol: '#cfe8b0', laksa: '#b8562c', ckt: '#8a5030', kandar: '#d98a2a', kopi: '#2b1710' }[kind] || '#d8482a';
    // open-front coffee shop: floor, back wall, upper storey on pillars, striped awning
    const n = Math.round(L / 3.2); for (let i = 0; i < n; i++) { const z = z1 + (i + 0.5) * (L / n); b.box(7.6, 0.2, L / n, -9.5, 0.09, z, i % 2 ? '#d8b79c' : '#cfa98c'); b.box(1.4, 0.16, L / n, -6.2, 3.42, z, i % 2 ? '#fff6e2' : col, 0, 0, 0.3); if (i % 2) b.box(0.5, 3.4, 0.5, -7.1, 1.8, z, '#fff6e6'); }
    b.box(0.3, 3.5, L, -12.6, 1.8, zc, '#f3e2c4'); b.box(5.8, 4.6, L, -9.9, 5.8, zc, wall); b.box(6.4, 0.3, L, -9.9, 8.2, zc, '#b5553a'); b.box(0.2, 0.3, L, -6.95, 3.75, zc, '#fff6e6'); b.box(5.8, 3.5, 0.2, -9.9, 1.8, z1 + 0.1, '#ecd6b0');
    for (let i = 0; i < 5; i++) { const z = zc + (i - 2) * 4.6; b.box(0.12, 2.1, 1.3, -6.95, 5.9, z, '#3f5c74'); for (const q of [-0.95, 0.95]) b.box(0.12, 2.1, 0.55, -6.9, 5.9, z + q, col); }
    for (let i = 0; i < 6; i++) { b.box(0.05, 0.8, 0.05, -8.4, 3.2, zc + (i - 2.5) * 3.8, '#3a2430'); b.orb(0.17, 0.2, 0.17, -8.4, 2.75, zc + (i - 2.5) * 3.8, '#ffe9a8', 8); }
    b.box(3.3, 0.14, 0.16, -5.6, 7.02, -7.3, '#fff6e2'); // sign bracket
    // the dish: its cart faces the driver, one size up so it reads on a phone
    const c = new Builder(), draw = PROP[kind] || (kind === 'kopi' ? null : PROP.hokkien);
    if (draw) draw(c, -1); else { c.box(1.7, 1.0, 0.8, 0, 0.5, 0, '#6b4a35'); c.box(1.85, 0.08, 0.95, 0, 1.02, 0, '#f4efe6'); for (const x of [-0.5, 0, 0.5]) { c.cyl(0.14, 0.42, x, 1.27, -0.1, '#c8ced3', 'y', 10); c.cap(0.03, [x + 0.12, 1.3, 0], [x + 0.3, 1.5, 0.1], '#c8ced3', 5); } for (let i = 0; i < 4; i++) c.cyl(0.07, 0.1, -0.6 + i * 0.4, 1.11, 0.32, '#fff6e6', 'y', 8, 0.09); addPerson(c, { x: 0, y: 0.1, z: -0.75, style: 'uncle', pose: 'cook', scale: 1.12 }); }
    const ck = new Builder(), box = (q) => (q.computeBoundingBox(), (q.boundingBox.min.z + q.boundingBox.max.z) / 2); // the stall person is a mesh of their own: the eating scene (eatscene.js) lets a moving one take over
    c.parts = c.parts.filter((q) => { const who = q.attributes.life && box(q) < -0.25; if (who) ck.parts.push(q); return !who; }); const at = { x: -6.75, y: 0.17, z: -5.2, scale: 1.28 }; b.put(c, at);
    table(b, -9.2, -9.4, soup, [[0.95, 0.1, 'student', -1.2], [-0.95, 0.2, 'auntie', 1.2]]); table(b, -8.3, 0.6, soup, [[-0.2, -1.0, 'boss', 0.3], [-1.0, 0.3, 'tourist', 1.3]]); table(b, -10.4, -4.2, soup, [[0.9, 0.3, 'uncle', -1.3], [-0.3, -1.0, 'makcik', 0.2]]);
    const g = new THREE.Group(); g.position.z = -s.S; const m = new THREE.Mesh(b.build(), paintMat); m.frustumCulled = false; g.add(m);
    const cook = new THREE.Mesh(new Builder().put(ck, at).build(), paintMat); cook.frustumCulled = false; g.add(cook); g.userData.cook = cook; g.userData.kind = kind;
    const plane = (list, mat, order) => { const p = [], u = []; for (const [x, y, z, r] of list) { p.push(x - r, y - r, z, x + r, y - r, z, x + r, y + r, z, x - r, y - r, z, x + r, y + r, z, x - r, y + r, z); u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const o = new THREE.Mesh(q, mat); o.frustumCulled = false; o.renderOrder = order; g.add(o); return o; };
    g.userData.glow = plane([[-7.2, 2.6, -5.6, 3.6], [-9, 2.4, -1, 3]], this.glowMat, 2); if (!['cendol', 'rojak', 'tst'].includes(kind)) g.userData.steam = plane([[-7.3, 1.9, -5.0, 0.45], [-7.0, 2.5, -5.0, 0.6], [-7.2, 3.2, -4.9, 0.75]], this.steamMat, 3);
    this.g.add(g); return g;
  }
  glow(on) { this.want = on ? 1 : 0; }
  update(S, time) {
    if (!this.list.length) return; const warm = this.frames++ < 3; let bay = warm;
    for (const [s, g] of this.sets) { const d = s.S - S; g.visible = warm || (d < 150 && d > -24); if (d < 150 && d > -16) bay = true; const p = g.userData.steam; if (p) { p.position.y = 0.12 * Math.sin(time * 1.7); p.position.x = 0.08 * Math.sin(time * 0.9 + s.S); } }
    this.on += (this.want - this.on) * 0.12; for (const m of this.extra) m.visible = bay; const w = 0.5 + 0.5 * Math.sin(time * (3 + this.on * 4));
    this.bayMat.opacity = 0.62 + 0.14 * w + 0.24 * this.on; this.poolMat.opacity = 0.16 + 0.08 * w + 0.36 * this.on; this.post.visible = warm || this.list.some((s) => s.S - 200 - S > -10 && s.S - 200 - S < 150);
  }
}
