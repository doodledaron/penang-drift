import * as THREE from 'three';
import { roundWindows, winMat } from './daylight.js';
import { Builder, bendy, hash, paintMat } from './lib.js';
import { addPerson } from './characters.js';
import { vehicleGeo } from './vehicles.js';
import { AWAY, PLACE, SignGeo, buildSigns, litMat } from './signs.js';
import { farMat } from './bridge.js';
import { clockTower, jetty } from './street.js';
import { BUILD2 } from './places2.js';
import { BUILD3, GROUND } from './places3.js';
// The six destinations. Local origin = road centre at S = trip.total, forward is -z, the place is on the left (x < 0).
// The parking bay is x -7.6..-4.9, z +-7: the car stops with its middle near x = -6.1.
export const YELL = '#ffcb1f', CREAM = '#fff6e2', RED = '#d8342b';
export const floor = (b, c, d) => { for (let j = 0; j < 12; j++) b.box(34, 0.2, 4, -24.7, 0.07, 12 - j * 4, j % 2 ? c : d); for (let j = 0; j < 12; j++) if (Math.abs(12 - j * 4) > 7) b.box(3.0, 0.2, 4, -6.2, 0.06, 12 - j * 4, j % 2 ? c : d); };
// open forecourt on the way in: low planters and parked bikes in front, a far row of shophouses behind
// wild = no concrete planters (beach, fields, orchard): low bushes and grass instead
export const approach = (b, c, d, trees, open, wild) => {
  for (let j = 0; j < 8; j++) b.box(37, 0.2, 4.1, -23.3, 0.07, 16 + j * 4, j % 2 ? c : d);
  if (wild) for (let i = 0; i < 12; i++) { const z = 11 + i * 3, x = -9.6 - hash(i + 60) * 5; b.orb(0.7 + hash(i) * 0.4, 0.5, 0.6, x, 0.4, z, i % 3 ? '#4f9a55' : '#6fae5a', 8); if (i % 2) b.ball(0.14, x + 0.3, 0.9, z + 0.3, i % 4 > 1 ? '#f58fb0' : '#ffd25c', 1); }
  else for (let i = 0; i < 6; i++) { const z = 12 + i * 6; b.box(1.1, 0.5, 2.6, -9.4, 0.4, z, '#e6dccb'); for (const q of [-0.7, 0, 0.7]) b.ball(0.42, -9.4, 0.85, z + q, (i + q) % 2 ? '#4f9a55' : '#3b8350', 1); b.ball(0.13, -9.2, 1.25, z + 0.3, '#f58fb0', 1); }
  if (open) return; // sea or hills behind: nothing may stand in front of them
  for (let i = 0; i < 12; i++) { const z = 44 - i * 6.6, h = 7 + hash(i + 11) * 2.5, x = -29; if (trees) { b.cyl(0.35, 4, x + (i % 3) * 2, 2, z, '#6b4a35', 'y', 7, 0.2); b.ball(3, x + (i % 3) * 2, 6, z, i % 2 ? '#5f9d58' : '#3c8052', 2); continue; }
    b.box(7, h, 6.4, x, h / 2, z, ['#e8b7a0', '#8fc3b4', '#f1d38a', '#9db7dc', '#f6ead0', '#d98d79'][i % 6]); b.box(4.6, 0.3, 6.6, x + 1.8, h + 0.6, z, '#b5553a', 0, 0, -0.35); b.box(0.1, 1.9, 5.6, x + 3.52, 1.3, z, '#4a3440'); b.box(1.2, 0.14, 6, x + 4, 3, z, ['#d8342b', '#2f8f5a', '#ffc93c'][i % 3]); for (const q of [-1.8, 0, 1.8]) b.box(0.1, 1.9, 1, x + 3.52, h - 2, z + q, '#3f7f77'); }
};
export const palm = (b, x, z, s = 1) => { b.cyl(0.2 * s, 6.4 * s, x, 3.2 * s, z, '#8b6a4a', 'y', 7, 0.12 * s); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.box(0.36 * s, 0.07, 2.5 * s, x + Math.sin(a) * 1.05 * s, 6.2 * s, z + Math.cos(a) * 1.05 * s, i % 2 ? '#4f9a55' : '#3b8350', 0.42, a, 0); } };
export const crowd = (b, list) => list.forEach(([x, z, style, pose = 'wave', shirt], i) => addPerson(b, { x, y: 0.17, z, ry: 0.5 + (hash(i * 9 + 3) - 0.5) * 0.7, style, pose, shirt, scale: 1.15 }));
export const bicycle = (b, x, z, c) => { for (const q of [-0.55, 0.55]) b.ring(0.36, 0.035, x + q, 0.55, z, '#24262e', 0, 0, 18); for (const [A, B] of [[[-0.55, 0.55], [-0.1, 0.62]], [[-0.1, 0.62], [0.38, 1.0]], [[-0.22, 1.02], [0.38, 1.0]], [[-0.22, 1.02], [-0.55, 0.55]], [[-0.1, 0.62], [-0.22, 1.12]], [[0.36, 1.18], [0.55, 0.55]]]) b.cap(0.03, [x + A[0], A[1], z], [x + B[0], B[1], z], c, 5); b.box(0.3, 0.07, 0.16, x - 0.23, 1.15, z, '#5a2f1a'); b.box(0.06, 0.06, 0.5, x + 0.36, 1.2, z, '#8f979f'); };
export const stool = (b, x, z) => { b.cyl(0.21, 0.44, x, 0.39, z, '#e23b2e', 'y', 10, 0.15); };

const BUILD = {
  // open square with trees and people, used until a destination has its own set piece
  soon(b) {
    floor(b, '#c9bba6', '#beb09b'); for (const [x, z, s] of [[-13, -17, 1.1], [-19, -14, 1], [-16.5, -22, 1.25], [-9.2, -19, 0.95]]) palm(b, x, z, s);
    for (let i = 0; i < 9; i++) b.ball(0.42, -8.9 - i * 1.2, 0.5, -12.2, i % 2 ? '#e85a8a' : '#4f9a55', 1);
    crowd(b, [[-8.4, -7.8, 'auntie'], [-9.6, -8.6, 'student'], [-8.4, -9.8, 'boss'], [-10.9, -8.8, 'makcik'], [-12.3, -8.6, 'uncle']]);
  },
  // Weld Quay clan jetty: red gate, timber walkway, stilt houses, lanterns, sampans
  chewjetty(b) {
    for (let i = 0; i < 26; i++) b.box(26, 0.16, 1.5, -20.6, 0.08, 14 - i * 1.6, i % 2 ? '#a37a52' : '#946b45');
    for (let j = 0; j < 12; j++) if (Math.abs(12 - j * 4) > 7) b.box(3.0, 0.2, 4, -6.2, 0.06, 12 - j * 4, '#a37a52');
    const k = new Builder(); jetty(k); b.put(k, { x: 0, z: -22 });
    const gx = -10.4, gz = -12; for (const q of [-2.3, 2.3]) { b.cyl(0.3, 6, gx + q, 3, gz, RED, 'y', 12); b.cyl(0.42, 0.5, gx + q, 0.4, gz, '#e9e0cf', 'y', 12); b.ball(0.42, gx + q * 1.32, 3.9, gz + 0.4, '#e8372c', 2); b.cyl(0.2, 0.1, gx + q * 1.32, 4.32, gz + 0.4, YELL, 'y', 10); }
    b.box(6.4, 0.5, 0.6, gx, 5.7, gz, RED); b.box(6.4, 0.12, 0.7, gx, 6.02, gz, YELL); for (const [w, y] of [[7.4, 6.35], [5.4, 7.0]]) { b.box(w, 0.28, 2.0, gx, y, gz, '#1f8a72'); for (const q of [-1, 1]) b.box(0.9, 0.24, 2.0, gx + q * w * 0.53, y + 0.2, gz, '#1f8a72', 0, 0, q * 0.5); } b.ball(0.3, gx, 7.5, gz, YELL, 2);
    for (const [x, z, c] of [[-13.5, 5.5, '#7fb7a3'], [-15.2, -4, '#e9b872']]) { b.box(4.6, 3, 5, x, 1.7, z, c); b.box(5.2, 0.18, 3.1, x, 3.8, z - 1.3, '#8d6a5a', 0.42); b.box(5.2, 0.18, 3.1, x, 3.8, z + 1.3, '#a57c66', -0.42); b.box(0.9, 1.9, 0.08, x + 0.9, 1.2, z + 2.53, '#6b2f2a'); b.box(1.2, 1, 0.08, x - 1, 1.9, z + 2.53, '#33405a'); }
    crowd(b, [[-8.4, -7.8, 'uncle'], [-9.7, -8.6, 'nenek'], [-8.3, -10.2, 'student'], [-11.4, -8.4, 'auntie'], [-12.6, -9.8, 'tourist', 'stand']]);
  },
  clocktower(b) {
    floor(b, '#cdbfae', '#c2b3a1'); b.cyl(6.4, 0.3, -14, 0.25, -17, '#6fae5a', 'y', 24); b.cyl(6.6, 0.24, -14, 0.2, -17, '#f4ead2', 'y', 24);
    const k = new Builder(); clockTower(k); b.put(k, { x: -13.4, y: 0.3, z: -17, scale: 1.12 }); for (const [x, z] of [[-8.6, -20], [-20, -13], [-19.5, -21]]) palm(b, x, z, 1.05);
    for (let i = 0; i < 9; i++) b.ball(0.42, -8.9 - i * 1.2, 0.5, -11.2 - Math.abs(4 - i) * 0.12, i % 2 ? '#e85a8a' : '#4f9a55', 1);
    crowd(b, [[-8.4, -7.8, 'auntie'], [-9.6, -8.6, 'student'], [-8.4, -9.8, 'boss'], [-10.9, -8.8, 'makcik'], [-12.3, -8.6, 'tourist']]);
  },
  // the painting itself is a separate mesh; here: wall, gable roof, a real bicycle leaning on the paint, people posing
  mural(b) {
    floor(b, '#cda58d', '#c29a82'); b.box(12.4, 9.2, 6, -13.6, 4.7, -17.3, '#ecd9ba'); b.box(13, 0.3, 4.2, -13.6, 10.1, -15.8, '#b5553a', 0.4); b.box(13, 0.3, 4.2, -13.6, 10.1, -19, '#9c4530', -0.4); b.box(12.8, 0.35, 0.3, -13.6, 0.4, -14.2, '#8a4a35');
    bicycle(b, -11.2, -13.85, '#1f7f74'); for (const x of [-7.9, -19.2]) { b.cyl(0.3, 0.5, x, 0.4, -13.6, '#b5553a', 'y', 10, 0.38); b.ball(0.5, x, 1.0, -13.6, '#4f9a55', 1); b.ball(0.13, x + 0.3, 1.3, -13.3, '#f58fb0', 1); }
    crowd(b, [[-13.4, -12.6, 'tourist'], [-14.6, -12.8, 'student'], [-8.4, -7.8, 'auntie'], [-9.6, -8.6, 'uncle'], [-8.5, -10.0, 'student']]); addPerson(b, { x: -12.6, y: 0.17, z: -9.2, ry: Math.PI - 0.2, style: 'tourist', scale: 1.15 }); b.box(0.24, 0.16, 0.12, -12.5, 0.95, -9.6, '#24262e');
  },
  // cream three-storey market with arched bays; pickled-fruit jars and a vegetable stall outside
  chowrasta(b) {
    floor(b, '#b9b2ab', '#aea69f'); const x0 = -15.2, z0 = -14.6, w = 15.4; b.box(w, 11, 9, x0, 5.6, z0 - 4.5, '#f3dfae'); b.box(w + 0.6, 0.5, 0.7, x0, 11.2, z0, CREAM); b.box(w + 0.4, 0.3, 0.6, x0, 4.1, z0 + 0.1, CREAM); b.box(w + 0.2, 0.25, 0.5, x0, 7.6, z0 + 0.1, CREAM); b.box(5.4, 1.9, 0.6, x0, 12.1, z0, '#f3dfae'); b.box(5.8, 0.3, 0.8, x0, 13.1, z0, CREAM);
    for (let i = 0; i < 5; i++) { const x = x0 - 6 + i * 3; b.box(2.2, 2.9, 0.12, x, 1.7, z0 + 0.05, '#4a3440'); b.box(2.5, 0.16, 1.5, x, 3.45, z0 + 0.8, i % 2 ? RED : '#2f8f5a', 0.25); for (const y of [5.9, 9.3]) { b.box(1.5, 1.5, 0.12, x, y, z0 + 0.05, '#3f7f77'); b.cyl(0.75, 0.12, x, y + 0.75, z0 + 0.05, '#3f7f77', 'z', 18); b.box(0.09, 2.1, 0.16, x, y + 0.2, z0 + 0.06, CREAM); b.box(1.9, 0.14, 0.3, x, y - 0.82, z0 + 0.1, CREAM); } b.box(0.5, 11, 0.3, x + 1.5, 5.6, z0 + 0.06, CREAM); }
    b.box(5, 0.9, 1.1, -11.6, 0.6, -11.6, '#8a5a33'); for (let i = 0; i < 14; i++) { const x = -13.7 + (i % 7) * 0.7, y = 1.3 + (i > 6 ? 0.34 : 0), z = -11.4 - (i > 6 ? 0.4 : 0); b.cyl(0.25, 0.5, x, y, z, ['#d98a2a', '#8a9a3a', '#c43d3d', '#e9c23a'][i % 4], 'y', 12); b.cyl(0.26, 0.09, x, y + 0.29, z, RED, 'y', 12); }
    b.box(2.6, 0.7, 1.2, -17.4, 0.5, -11.4, '#4a6f8a'); for (let i = 0; i < 12; i++) b.ball(0.2, -18.4 + (i % 6) * 0.4, 1.0, -11.7 + (i > 5 ? 0.45 : 0), ['#4f9a55', '#e0533d', '#f0a13a'][i % 3], 1);
    crowd(b, [[-8.4, -7.8, 'makcik'], [-9.7, -8.6, 'auntie'], [-8.4, -9.9, 'uncle'], [-11, -9, 'nenek'], [-12.6, -9.2, 'boss']]);
  },
  // podium, geodesic dome and the many-sided tower going up out of the picture (tower is a far-fog mesh of its own)
  komtar(b) {
    floor(b, '#bcb7b8', '#b1abad'); b.box(26, 7, 16, -21, 3.7, -27, '#d9d4cf'); for (let i = 0; i < 3; i++) b.box(26.2, 0.8, 0.3, -21, 1.9 + i * 2.1, -18.9, '#4d6a86'); b.box(27, 0.5, 17, -21, 7.4, -27, '#f1ede6'); for (let i = 0; i < 6; i++) b.box(0.5, 7, 0.5, -9 - i * 4.6, 3.6, -18.6, '#f1ede6');
    b.add(new THREE.IcosahedronGeometry(4.1, 2), '#c9dce4', -12.4, 7.6, -23); b.cyl(4.3, 0.5, -12.4, 7.7, -23, '#f1ede6', 'y', 24);
    b.box(6, 0.3, 3, -10.6, 3.5, -17.4, '#c4342b'); for (const x of [-13.2, -8]) b.cyl(0.14, 3.4, x, 1.8, -16.2, '#f1ede6', 'y', 8); for (const x of [-8.3, -17.5]) palm(b, x, -14, 0.9);
    crowd(b, [[-8.4, -7.8, 'student'], [-9.7, -8.6, 'boss'], [-8.4, -9.9, 'makcik'], [-11, -9, 'student'], [-12.5, -9.4, 'auntie']]);
  },
  // the supper stall: huge wok with flame, striped canopy, red stools, everybody already eating
  ckt(b) {
    floor(b, '#8f7f88', '#85757f'); const x = -10.2, z = -13;
    b.box(5.4, 1.3, 1.7, x, 0.82, z, RED); b.box(5.7, 0.14, 1.95, x, 1.52, z, '#d5dade'); for (const q of [-2.9, 2.9]) for (const d of [-1.6, 1.2]) b.cyl(0.07, 4.5, x + q, 2.4, z + d, '#c8ced3', 'y', 8); for (let i = 0; i < 9; i++) b.box(0.7, 0.14, 3.9, x - 2.8 + i * 0.7, 4.75, z + 0.1, i % 2 ? CREAM : RED, 0.12);
    b.cyl(0.55, 0.42, x + 0.5, 1.8, z + 0.1, '#2b2830', 'y', 20, 1.0); b.cyl(0.86, 0.06, x + 0.5, 2.0, z + 0.1, '#7a4426', 'y', 20); for (let i = 0; i < 16; i++) b.box(0.42, 0.06, 0.12, x + 0.5 + Math.cos(i * 2.4) * 0.17 * Math.sqrt(i), 2.07, z + 0.1 + Math.sin(i * 2.4) * 0.17 * Math.sqrt(i), i % 2 ? '#d9b48a' : '#a8703a', 0, i, 0);
    for (let i = 0; i < 6; i++) { b.orb(0.13, 0.08, 0.1, x + 0.5 + Math.cos(i * 1.1) * 0.5, 2.12, z + 0.1 + Math.sin(i * 1.1) * 0.5, i % 2 ? '#ff8a5a' : '#7fbf5a', 7); b.cyl(0.13, 0.5 + (i % 3) * 0.2, x + 0.5 + Math.cos(i * 1.05) * 0.75, 1.75, z + 0.25 + Math.sin(i * 1.05) * 0.6, i % 2 ? '#ff9a2a' : '#ffd25c', 'y', 7, 0.01); }
    for (let i = 0; i < 9; i++) b.orb(0.1, 0.13, 0.1, x - 2.3 + (i % 3) * 0.24, 1.72, z - 0.3 + Math.floor(i / 3) * 0.26, '#cfe3e0', 7); b.box(0.8, 0.4, 0.6, x - 1.2, 1.78, z + 0.2, '#8fd07a'); addPerson(b, { x: x + 0.4, y: 0.75, z: z - 1.25, ry: 0.1, style: 'uncle', pose: 'cook', scale: 1.75 });
    for (const [tx, tz] of [[-13.6, -8.6], [-15.8, -11.4], [-9.8, -9.2]]) { b.cyl(0.62, 0.07, tx, 0.95, tz, RED, 'y', 18); b.cyl(0.08, 0.8, tx, 0.55, tz, '#4a3a38'); b.cyl(0.24, 0.04, tx - 0.2, 1.0, tz + 0.1, '#6fae4a', 'y', 12); b.orb(0.18, 0.08, 0.18, tx - 0.2, 1.04, tz + 0.1, '#a8703a', 8); b.box(0.22, 0.12, 0.14, tx + 0.3, 1.04, tz - 0.1, '#3aa05a'); [['student', 0.95, 0], ['auntie', -0.95, 0]].forEach(([st, dx]) => { stool(b, tx + dx, tz); addPerson(b, { x: tx + dx, y: 0.17, z: tz, ry: dx > 0 ? -1.0 : 1.0, style: st, pose: 'sit' }); }); }
    crowd(b, [[-8.3, -7.6, 'uncle'], [-8.2, -9.6, 'tourist']]);
  },
};
function tower(b) { // KOMTAR shaft: 12 sides, vertical fins, floor bands, crown
  const x = -21, z = -36, r = 9.5, H = 104; b.add(new THREE.CylinderGeometry(r, r, H, 12, 26), '#e6e1da', x, H / 2, z); for (let i = 0; i < 26; i++) b.add(new THREE.CylinderGeometry(r + 0.1, r + 0.1, 1.9, 12, 1, true), '#5d7391', x, 6 + i * 3.7, z);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; for (let j = 0; j < 8; j++) b.box(0.45, H / 8, 0.45, x + Math.sin(a) * (r + 0.05), (j + 0.5) * H / 8, z + Math.cos(a) * (r + 0.05), '#f4efe8', 0, a, 0); }
  b.cyl(r + 1.2, 3.6, x, H + 1, z, '#d9d3ca', 'y', 12); b.cyl(r - 1.5, 4, x, H + 4.6, z, '#c9c3bb', 'y', 12); b.cyl(0.4, 12, x, H + 12, z, '#e23b2e', 'y', 6, 0.1);
}
export const HELP = { floor, approach, palm, crowd, bicycle, stool, YELL, CREAM, RED };
export class Goal {
  constructor(root, murals, glowMat) { this.g = new THREE.Group(); root.add(this.g); this.murals = murals; this.glowMat = glowMat; this.cache = {}; this.id = null; this.on = false; this.frames = 0; }
  place(id, total, busy = () => false) { // busy(m): a junction lies there, so no board that far from the end
    this.g.clear(); this.id = PLACE[id] ? id : null; this.frames = 0; if (!this.id) return; this.total = total; this.g.position.z = -total;
    const [set, away] = (this.cache[id] ||= this.#build(id)); this.set = set; this.away = away; for (const q of away.children) q.userData.off = busy(q.userData.m); this.g.add(set, away);
  }
  #build(id) {
    const set = new THREE.Group(), M = (g, m, p = set) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; p.add(x); return x; };
    const b = new Builder(); const own = BUILD[id] || BUILD2[id] || BUILD3[id], gr = GROUND[id]; (own || BUILD.soon)(b, HELP); if (gr) approach(b, ...gr); else if (id !== 'chewjetty') approach(b, id === 'clocktower' ? '#7fae63' : '#c2b3a5', id === 'clocktower' ? '#78a65f' : '#b8a99c', id === 'clocktower', ['ferringhi', 'gurney', 'hill', 'keklok'].includes(id));
    b.box(2.75, 0.03, 14, -6.24, -0.005, 0, '#5b5763'); for (const z of [-6.9, 6.9]) b.box(2.7, 0.02, 0.14, -6.24, 0.02, z, '#fbf6e6'); b.box(0.14, 0.02, 14, -4.95, 0.02, 0, '#fbf6e6'); b.box(0.2, 0.24, 14, -7.65, 0.1, 0, '#fff3dc'); // bay
    for (const x of [-9.1, -5.0]) b.cyl(0.09, 5.4, x, 2.7, -10.6, '#f1ede6', 'y', 8); b.box(4.3, 0.2, 0.26, -7.05, 5.35, -10.6, '#f1ede6'); // name board frame
    for (let i = 0; i < 9; i++) b.add(new THREE.ConeGeometry(0.2, 0.42, 3), ['#e23b2e', '#ffc93c', '#2f8f5a', '#2f6fb5'][i % 4], -9.0 + i * 0.49, 5.68, -10.5, Math.PI); // bunting
    M(b.build(), paintMat);
    const k = new SignGeo(); k.panel('d_' + id, -7.05, 4.5, -10.4, 4.0); k.panel('park', -5.5, 2.5, -7.6, 1.1).bar(0.1, 2.6, 0.1, -5.5, 1.3, -7.7, 1);
    if (id === 'chowrasta') k.panel('pasar', -15.2, 8.35 - 4.25 + 0.65, -14.2, 7.4); if (id === 'ckt') k.panel('b_ckt', -10.2, 3.85, -11.55, 4.2);
    buildSigns(); M(k.build(), litMat);
    if (id === 'mural') { const q = new THREE.PlaneGeometry(10.8, 8.1, 1, 1); q.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); const m = M(q, this.murals[2 % this.murals.length]); m.position.set(-13.4, 4.75, -14.25); }
    if (id === 'komtar') { const t = new Builder(); tower(t); M(t.build(), farMat(120, 300, { emissive: 0x2a2624 })); M(roundWindows(-21, -36, 9.72), winMat).renderOrder = 1; }
    const glow = new SignGeo(); for (const [x, y, z, r] of [[-7.7, 4.5, -10.9, 3.4], [-10.2, 2.4, -14.4, 4.2]]) glow.quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z], [0, 0, 1, 1], 1, 1); M(glow.build(), this.glowMat).renderOrder = 2;
    // countdown gantries: place name and distance, only the next one is drawn
    const away = new THREE.Group(); for (const m of AWAY) { const c = new SignGeo(); for (const x of [-5.75, 5.75]) c.bar(0.28, 9.4, 0.28, x, 4.7, m, 1); for (const y of [7.1, 9.0]) c.bar(11.6, 0.18, 0.18, 0, y, m, 1); c.panel('d_' + id, -1.75, 8.1, m + 0.24, 6.6); c.panel('m' + m, 3.5, 8.1, m + 0.24, 3.55); M(c.build(), buildSigns(), away).userData.m = m; }
    return [set, away];
  }
  update(S) { if (!this.id) return; const d = this.total - S; this.on = d < (this.id === 'komtar' ? 230 : 150) && d > -60; this.set.visible = this.on || this.frames++ < 3; for (const q of this.away.children) q.visible = !q.userData.off && d - q.userData.m < 150 && d - q.userData.m > -20; }
}
