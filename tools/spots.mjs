// Takes the picture of every destination from the game itself and writes it into src/spots.js. Run it again after a landmark changes.
//   node build.mjs && node tools/spots.mjs [--only chewjetty,komtar] [--dry] [--out folder]
// --dry leaves src/spots.js alone, --out also saves the pictures and a contact sheet page. The `about` lines in src/spots.js are never changed.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DESTS } from '../src/levels.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), FILE = path.join(ROOT, 'src/spots.js');
const a = {}; process.argv.slice(2).forEach((v, i, l) => { if (v.startsWith('--')) a[v.slice(2)] = l[i + 1]?.startsWith('--') || l[i + 1] === undefined ? '1' : l[i + 1]; });
const W = 480, H = 270, MAX = 10.4 * 1024; // bytes per picture. Inside the game they take a third more

// Where the camera stands and what it looks at, in metres from the parking spot: x < 0 is the side of the place, z < 0 is further ahead.
// fov = lens, small = closer. time = morning, noon, evening or night. back = how far before the place the street is built up (only for a view from far away).
// empty = without the people waving at the kerb, where they would be cut off by the edge.
const V = (at, fov, time = 'noon', o = {}) => ({ at: [at[0], at[1], at[2] ?? -18], fov, time, cam: [-6, 4, 6], back: 0, ...o }), empty = true;
const VIEW = {
  queensbay: V([-15.8, 5], 36), snaketemple: V([-14.5, 5], 35), airport: V([-17.7, 6.4], 39, 'morning'), sampoh: V([-15.4, 5.1], 34), warmuseum: V([-15, 6.3], 40),
  chewjetty: V([-11, 4.1, -14], 46, 'evening', { cam: [-8, 2.6, -0.5] }), clocktower: V([-13.5, 9.2], 51, 'morning', { empty }), cornwallis: V([-15, 9], 44, 'noon', { empty }), peranakan: V([-14.7, 7.2], 36, 'noon', { empty }), mural: V([-14, 4.9], 34, 'morning'),
  khookongsi: V([-14.5, 6.7], 38, 'noon', { empty }), kapitan: V([-15.4, 8.7], 43, 'morning', { empty }), chowrasta: V([-15, 6.8], 39), chendul: V([-14.9, 6.3], 40), komtar: V([-14, 50, -36], 51, 'evening', { cam: [1, 9, 72], back: 76 }), bluemansion: V([-14.5, 5.4], 36, 'noon'), ckt: V([-11.4, 2.6, -13], 33, 'night', { cam: [-7.6, 2.9, 2] }),
  suffolk: V([-14.5, 6.1], 39, 'morning'), keklok: V([-14, 8.3], 41, 'evening', { empty }), hill: V([-15.4, 7.4], 40, 'noon', { empty }), botanic: V([-14.5, 5], 35),
  gurney: V([-15, 5.2], 37, 'evening'), watchaya: V([-14, 5.2], 36), burmese: V([-13.6, 6.8], 38, 'noon', { empty }), tikus: V([-15.4, 5.5], 38, 'noon'), floatmosque: V([-15, 6.6], 38, 'evening', { empty }),
  ferringhi: V([-15.4, 6], 41, 'evening'), spicegarden: V([-15, 5], 36), tbahang: V([-15.5, 4.6], 34, 'morning'), entopia: V([-17.2, 5.4], 38), natpark: V([-15.4, 5], 36),
  balikpulau: V([-14.6, 5.2], 36, 'noon'), paddy: V([-13.8, 4.6], 34, 'noon'), durianfarm: V([-14, 5.9], 38), pasirpanjang: V([-15.6, 5], 37, 'evening'),
};

const { SPOTS } = await import(pathToFileURL(FILE)).catch(() => ({ SPOTS: {} }));
const ids = DESTS.map((d) => d.id), want = a.only ? a.only.split(',') : ids;
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const made = {};
try {
  const p = await b.newPage(); await p.setViewport({ width: W * 2, height: H * 2, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(pathToFileURL(path.join(ROOT, 'dist/index.html')).href + '#dev'); await p.waitForFunction('window.__pd', { timeout: 30000 });
  for (const id of want) {
    made[id] = await p.evaluate((dest, v, w, h, max) => {
      const pd = window.__pd; pd.setQuality(1); pd.stage.setTime(v.time); pd.shot({ dest, s: 60, play: 0, notraffic: 1 }); // builds the trip
      const { scene, camera, street, look, bend, mine } = pd.stage, total = pd.trip.total, hidden = [], hide = (o) => { if (o?.visible) { o.visible = false; hidden.push(o); } };
      const own = new Set([street.root, street.sky, street.kom, street.sunset, street.glow, street.hill, street.blocks, street.hemi, street.sun, camera]);
      pd.stage.setRoad(total, [], [[-100, total + 500]]); // dead straight for the picture
      for (let i = 0; i < 6; i++) street.update(total - v.back, 2 + i / 60);
      mine.forEach(hide); scene.children.forEach((o) => { if (!own.has(o) && !o.isLight) hide(o); });
      hide(street.goal.set.parent.children[1]); // the distance signs over the road
      // the name board and the P sign stand right in front of the place: take their triangles out for this picture
      const boxes = [[-9.4, -4.8, -10.95, -10.2], [-6.2, -4.85, -7.85, -7.45], ...(v.empty ? [[-13.4, -7.4, -10.7, -7]] : [])], cut = [];
      street.goal.set.traverse((o) => { const g = o.geometry, P = g?.attributes.position; if (!P) return; const ix = g.index, n = (ix || P).count, X = (i) => (ix ? ix.getX(i) : i), keep = []; for (let i = 0; i < n; i += 3) { const t = [X(i), X(i + 1), X(i + 2)]; if (!boxes.some((q) => t.every((k) => P.getX(k) > q[0] && P.getX(k) < q[1] && P.getZ(k) > q[2] && P.getZ(k) < q[3] && P.getY(k) > -0.2))) keep.push(...t); } if (keep.length < n) { cut.push([g, ix]); g.setIndex(keep); } });
      const old = [bend.value.x, bend.value.y, camera.near, camera.fov]; bend.value.set(0, 0);
      const w0 = (q) => [q[0], q[1], q[2] - v.back]; camera.position.set(...w0(v.cam)); camera.up.set(0, 1, 0); camera.lookAt(...w0(v.at)); camera.near = 0.5; camera.fov = v.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      scene.updateMatrixWorld(true); look.render(1 / 60, { night: street.night });
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const mid = document.createElement('canvas'); mid.width = w * 2; mid.height = h * 2; const m = mid.getContext('2d'); m.imageSmoothingQuality = 'high'; m.drawImage(document.getElementById('c'), 0, 0, w * 2, h * 2); g.drawImage(mid, 0, 0, w, h);
      cut.forEach(([g, ix]) => g.setIndex(ix)); hidden.forEach((o) => { o.visible = true; }); bend.value.set(old[0], old[1]); camera.near = old[2]; camera.fov = old[3]; camera.updateProjectionMatrix();
      let q = 0.86, url; do { url = c.toDataURL('image/webp', q); q -= 0.04; } while (url.length * 0.75 > max && q > 0.3); return url;
    }, id, VIEW[id], W, H, MAX);
  }
} finally { await b.close(); }
const size = (u) => Math.round((u.length - 23) * 0.75);
console.log(want.map((id) => `${id} ${(size(made[id]) / 1024).toFixed(1)}`).join(', '), '| KB in all:', (Object.values(made).reduce((s, u) => s + size(u), 0) / 1024).toFixed(0));
if (a.out) { fs.mkdirSync(a.out, { recursive: true }); for (const id of want) fs.writeFileSync(path.join(a.out, id + '.webp'), Buffer.from(made[id].split(',')[1], 'base64')); }
if (!a.dry) {
  const str = (t) => JSON.stringify(t ?? '');
  fs.writeFileSync(FILE, `// A picture and one line about every destination. Pictures are made by tools/spots.mjs, please don't edit them by hand.\n// about = one true line about the real place, sources in docs/spots.md. Yours to change.\nexport const SPOTS = {\n${ids.map((id) => `  ${id}: {\n    about: ${str(SPOTS[id]?.about)},\n    img: '${made[id] || SPOTS[id]?.img || ''}',\n  },`).join('\n')}\n};\n`);
  console.log('src/spots.js written');
}
