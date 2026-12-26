// Takes the picture of all 33 dishes for the food cards and writes them into src/foodart.js. Run it again after a dish in src/eatfood.js changes.
//   node tools/foods.mjs [--only ckt,laksa] [--dry] [--out folder]
// Same recipes as the eating scene, with finer shapes, glossy paint and studio light, on a see-through background.
import puppeteer from 'puppeteer-core';
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SIZE = 192, MAX = 9 * 1024;
const a = {}; process.argv.slice(2).forEach((v, i, l) => { if (v.startsWith('--')) a[v.slice(2)] = l[i + 1]?.startsWith('--') || l[i + 1] === undefined ? '1' : l[i + 1]; });

const PAGE = `
import * as T from 'three'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'; import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EATS } from './src/eatfood.js'; import { Builder } from './src/lib.js';
const { PI, max, min } = Math, mats = {}, mat = (c) => (mats[c] ||= new T.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .6, clearcoatRoughness: .25 }));
class Fine extends Builder { // the same calls, rounder shapes
  constructor() { super(); this.group = new T.Group(); }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (color === '#f0774a' && g.type === 'TorusGeometry') { // a prawn: striped, thinner towards the tail
      const { radius: R, tube: t, arc } = g.parameters, N = 9; for (let i = 0; i < N; i++) { const e = new T.TorusGeometry(R * 1.08, t * (1.28 - i * .055), 12, 6, arc / N * 1.04).rotateZ(arc / N * i); this.put1(e, i % 2 ? '#ffc09a' : '#ff5a24', x, y + .012, z, rx, ry, rz); } return this;
    }
    const p = g.parameters, was = () => { g.computeBoundingSphere(); return g.boundingSphere.radius; };
    if (p && g.type === 'TorusGeometry') { const n = new T.TorusGeometry(p.radius, p.tube, 12, p.arc > 6 ? 72 : 28, p.arc); n.computeBoundingSphere(); if (Math.abs(n.boundingSphere.radius - was()) < p.radius * .1) g = n; }
    if (p && g.type === 'ConeGeometry' && p.radialSegments > 4) g = new T.ConeGeometry(p.radius, p.height, 20);
    return this.put1(g, color, x, y, z, rx, ry, rz);
  }
  put1(g, color, x, y, z, rx, ry, rz) {
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z);
    const m = new T.Mesh(g, mat(color)); m.castShadow = m.receiveShadow = true; this.group.add(m); this.parts.push(g); return this;
  }
  cyl(r, h, x, y, z, c, axis = 'y', seg = 12, r2 = r) { return super.cyl(r, h, x, y, z, c, axis, seg <= 6 ? seg : 56, r2); }
  ball(r, x, y, z, c) { return this.add(new T.SphereGeometry(r, 22, 16), c, x, y, z); }
  orb(rx, ry, rz, x, y, z, c, seg, a, b, d) { return super.orb(rx, ry, rz, x, y, z, c, 32, a, b, d); }
  rbox(w, h, l, x, y, z, c, r = .12, s, rx, ry, rz) { return this.add(new RoundedBoxGeometry(w, h, l, 4, min(r * 1.3, min(w, h, l) * .49)), c, x, y, z, rx, ry, rz); }
  cap(r, A, B, c, seg, r2 = r) { const a = new T.Vector3(...A), b = new T.Vector3(...B), d = b.clone().sub(a), L = d.length(), g = new T.CapsuleGeometry(r, L, 6, 14), q = g.attributes.position; if (r2 !== r) for (let i = 0; i < q.count; i++) { const k = 1 + (r2 / r - 1) * min(1, max(0, q.getY(i) / L + .5)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); a.add(b).multiplyScalar(.5); return this.add(g, c, a.x, a.y, a.z); }
}
window.ids = Object.keys(EATS); let r;
window.take = (id, size, most) => {
  if (!r) { r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size * 4, size * 4); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .9; }
  const s = new T.Scene(); s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .6;
  const k = new Fine(), e = EATS[id]; e.dish(k);
  const top = { cup: .115, glass: .155, cone: .075 }[e.style]; // the cup, the glass and the ice cream are held in the scene, here they stand in place
  if (top) { const q = new Fine(); e.bit(q); q.group.position.y = top; if (e.style === 'cone') q.group.scale.setScalar(.9); k.group.add(q.group); }
  if (e.style === 'cone') k.group.rotation.z = -.28;
  s.add(k.group); k.group.updateMatrixWorld(true); const box = new T.Box3().setFromObject(k.group), mid = box.getCenter(new T.Vector3());
  const sun = new T.DirectionalLight('#fff0d8', 3.2); sun.position.set(mid.x - 1.2, box.max.y + 2.4, mid.z + 1.2); sun.target.position.copy(mid); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -.6, right: .6, top: .6, bottom: -.6 }); sun.shadow.radius = 4; sun.shadow.normalBias = .004; s.add(sun, sun.target);
  const back = new T.DirectionalLight('#8fb6ff', .7); back.position.set(2, 1, -1.5); s.add(back);
  // the camera leans down at the dish (less for tall ones) and moves in until it fills the picture
  const tall = (box.max.y - box.min.y) / max(box.max.x - box.min.x, .01), up = tall > .8 ? .42 : .78, dir = new T.Vector3(0, Math.sin(up), Math.cos(up)), c = new T.OrthographicCamera(-1, 1, 1, -1, .01, 20);
  c.position.copy(mid).addScaledVector(dir, 5); c.lookAt(mid); c.updateMatrixWorld(); const v = new T.Vector3(), b = [9, -9, 9, -9];
  k.group.traverse((o) => { const p = o.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(c.matrixWorldInverse); b[0] = min(b[0], v.x); b[1] = max(b[1], v.x); b[2] = min(b[2], v.y); b[3] = max(b[3], v.y); } });
  const w = max(b[1] - b[0], b[3] - b[2]) * .515, x = (b[0] + b[1]) / 2, y = (b[2] + b[3]) / 2; Object.assign(c, { left: x - w, right: x + w, top: y + w, bottom: y - w }); c.updateProjectionMatrix(); r.render(s, c);
  let from = r.domElement; for (let n = size * 2; n >= size; n /= 2) { const e = document.createElement('canvas'); e.width = e.height = n; const g = e.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, n, n); from = e; }
  let q = .9, u; do { u = from.toDataURL('image/webp', q); q -= .04; } while (u.length * .75 > most && q > .4); return u;
};`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'foods-'));
await build({ stdin: { contents: PAGE, resolveDir: ROOT }, bundle: true, outfile: path.join(tmp, 'p.js'), nodePaths: [path.join(ROOT, 'node_modules')], logLevel: 'error' });
fs.writeFileSync(path.join(tmp, 'i.html'), '<!doctype html><body><script src="p.js"></script>');
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), made = {};
try {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message)); await p.goto(pathToFileURL(path.join(tmp, 'i.html')).href); await p.waitForFunction('window.take');
  for (const id of await p.evaluate('ids')) if (!a.only || a.only.split(',').includes(id)) made[id] = await p.evaluate((i, s, m) => window.take(i, s, m), id, SIZE, MAX);
} finally { await b.close(); fs.rmSync(tmp, { recursive: true }); }
console.log(Object.keys(made).length, 'dishes, KB in all:', (Object.values(made).reduce((s, u) => s + u.length, 0) / 1024).toFixed(0));
if (a.out) { fs.mkdirSync(a.out, { recursive: true }); for (const id in made) fs.writeFileSync(path.join(a.out, id + '.webp'), Buffer.from(made[id].split(',')[1], 'base64')); }
if (!a.dry) {
  const F = path.join(ROOT, 'src/foodart.js'), old = a.only ? (await import(pathToFileURL(F))).PIC : {}, all = { ...old, ...made };
  fs.writeFileSync(F, `// Toy 3D pictures of the dishes, for the food cards. Made by tools/foods.mjs from src/eatfood.js, please don't edit them by hand.\nexport const PIC = {\n${Object.keys(all).map((id) => `  ${id}: '${all[id]}',`).join('\n')}\n};\nexport const dish = (id) => \`<img class="fpic" src="\${PIC[id] || PIC.kttng}" alt="" draggable="false">\`;\n`);
  console.log('src/foodart.js written');
}
