import * as THREE from 'three';
import { Builder, bendy, canvasTex, hash, paintMat } from './lib.js';
import { text } from './signs.js';
// Bumpy patches: bonggol (painted humps) or dug-up tar with potholes, and a yellow sign before them. Looks only: sim.js does the slowing.
const STEP = 4.2; // metres from bump to bump, same as JOLT in main.js
export class Bumps {
  constructor(root) {
    this.g = new THREE.Group(); root.add(this.g); this.sets = []; this.frames = 0;
    const map = canvasTex(1024, 512, (g) => {
      g.clearRect(0, 0, 1024, 512); let k = 1; const r = () => hash(k++);
      const blob = (x, y, a, b, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 14; i++) { const t = (i / 14) * 6.283, q = 0.82 + 0.3 * r(); g.lineTo(x + Math.cos(t) * a * q, y + Math.sin(t) * b * q); } g.fill(); };
      for (let i = 0; i < 9; i++) { const x = 40 + r() * 340, y = 40 + r() * 380; g.fillStyle = i % 2 ? 'rgba(38,35,44,.6)' : 'rgba(126,120,128,.5)'; g.fillRect(x, y, 60 + r() * 90, 40 + r() * 70); } // old repairs
      for (const [x, y] of [[90, 95], [260, 70], [415, 130], [170, 235], [345, 265], [80, 370], [255, 410], [430, 400]]) { blob(x, y, 48, 30, '#8f8a90'); blob(x, y + 3, 40, 24, '#4a454f'); blob(x + 3, y + 6, 27, 15, '#27232b'); }
      g.fillStyle = '#4b4853'; g.fillRect(512, 0, 512, 128); g.fillStyle = '#ffcb1f'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(530 + i * 84, 112); g.lineTo(572 + i * 84, 16); g.lineTo(604 + i * 84, 16); g.lineTo(562 + i * 84, 112); g.fill(); } // a painted hump
      g.save(); g.translate(768, 330); g.rotate(Math.PI / 4); g.fillStyle = '#1d1a20'; g.fillRect(-118, -118, 236, 236); g.fillStyle = '#ffcb1f'; g.fillRect(-106, -106, 212, 212); g.restore(); // warning diamond
      g.fillStyle = '#1d1a20'; g.beginPath(); g.moveTo(672, 340); g.quadraticCurveTo(720, 262, 768, 334); g.quadraticCurveTo(816, 262, 864, 340); g.fill(); text(g, 'BONGGOL', 768, 374, 150, 40, '#1d1a20', 'center', 900);
    });
    this.road = bendy(new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.sign = bendy(new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.5 }));
  }
  place(bumps) {
    for (const m of [...this.g.children]) { m.traverse((q) => q.geometry?.dispose()); this.g.remove(m); } this.sets = []; this.frames = 0;
    for (const b of bumps || []) {
      const q = { p: [], u: [], n: [] }, s = { p: [], u: [] }, X = 4.7;
      const quad = (o, a, c, d, e, [u, v, w, h]) => { o.p.push(...a, ...c, ...d, ...a, ...d, ...e); const l = u / 1024, r = (u + w) / 1024, t = 1 - v / 512, k = 1 - (v + h) / 512; o.u.push(l, k, r, k, r, t, l, k, r, t, l, t); o.n?.push(...Array(6).fill([0, 1, 0]).flat()); };
      const strip = (z0, z1, y0, y1, r) => quad(q, [-X, y0, -z0], [X, y0, -z0], [X, y1, -z1], [-X, y1, -z1], r);
      if (b.kind === 'hump') for (let z = STEP / 2; z < b.len; z += STEP) for (const [i, y0, y1] of [[0, 0.03, 0.09], [1, 0.09, 0.03]]) strip(z - 0.7 + i * 0.7, z + i * 0.7, y0, y1, [514, i ? 2 : 64, 508, 62]);
      else for (let i = 0; i < 12; i++) strip((b.len * i) / 12, (b.len * (i + 1)) / 12, 0.03, 0.03, [0, i % 6 === 5 ? 0 : 427 - (i % 6) * 85, 512, 85]);
      const Z = -50; // the sign stands before it: +z is towards the driver
      quad(s, [-6.95, 2.0, -Z], [-5.05, 2.0, -Z], [-5.05, 3.9, -Z], [-6.95, 3.9, -Z], [596, 158, 344, 344]);
      const g = new THREE.Group(); g.position.z = -b.S; const add = (o, mat, order) => { const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); k.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); if (o.n) k.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); const m = new THREE.Mesh(k, mat); m.frustumCulled = false; m.renderOrder = order; g.add(m); };
      add(q, this.road, -1); add(s, this.sign, 0); const post = new Builder(); post.cyl(0.05, 2.4, -6, 1.2, -Z - 0.06, '#c8ced3', 'y', 6); const pm = new THREE.Mesh(post.build(), paintMat); pm.frustumCulled = false; g.add(pm);
      this.g.add(g); this.sets.push([b, g]);
    }
  }
  update(S) { const warm = this.frames++ < 3; for (const [b, g] of this.sets) { const d = b.S - S; g.visible = warm || (d < 160 && d > -40); } }
}
