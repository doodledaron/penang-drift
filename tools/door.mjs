// Film strips of getting into and out of the car. Many frames of the real game in one picture.
// node tools/door.mjs --scene intro|out|in|eat|drive --out x.png [--from 0 --to 4.5 --n 12] [--size 390x844] [--car ID] [--cast ID] [--time noon] [--crop x,y,w,h in 0..1] [--cell 260] [--cols 6]
//   --cam x,y,z,lx,ly,lz,fov   own camera, in metres from the car (default: the game's camera)     --calm 1   reduced motion     --food ID
import puppeteer from 'puppeteer-core';
import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { writeFileSync } from 'node:fs';
export const args = (l = process.argv.slice(2)) => { const a = {}; l.forEach((v, i) => { if (v.startsWith('--')) a[v.slice(2)] = l[i + 1]?.startsWith('--') || l[i + 1] === undefined ? '1' : l[i + 1]; }); return a; };
export async function open(a, fn) {
  const [w, h] = (a.size || '390x844').split('x').map(Number), b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, protocolTimeout: 120000, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'] }); let bad = 0;
  try {
    const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: +(a.dpr || 2), isMobile: w < 900, hasTouch: w < 900 }); if (a.calm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) { bad++; console.log(m.type(), m.text().slice(0, 500)); } }); p.on('pageerror', (e) => { bad++; console.log('pageerror', e.message, (e.stack || '').slice(0, 600)); });
    await p.goto(pathToFileURL(resolve(a.html || 'dist/index.html')).href + '#dev'); await p.waitForFunction('window.__pd', { timeout: 30000 }); await fn(p, b);
  } finally { await b.close(); } return bad;
}
// brings the game to just before the scene; returns nothing
export const setup = (p, a) => p.evaluate((a) => {
  const P = window.__pd; if (a.scene === 'intro') { P.shot({ screen: 'intro', play: 0.02, car: a.car, cast: a.cast, time: a.time || 'noon', dest: a.dest }); return; }
  P.shot({ s: a.s, play: 1, car: a.car || 'player', cast: a.cast, time: a.time || 'noon', dest: a.dest || 'mural', notraffic: a.traffic ? undefined : 1, seed: a.seed || 7 });
  if (a.scene === 'drive') return; const stop = P.trip.stops[0]; if (a.food) stop.food = a.food; P.sim.S = stop.S - 60; P.sim.energy = 100;
  for (let i = 0; i < 2000 && !(P.sim.stopping && P.meal && P.meal.t > -0.7); i++) { P.sim.energy = 90; if (!P.sim.stopping && P.sim.lane) P.sim.move(-1); P.step(1, 1 / 120); }
}, a);
if (process.argv[1].endsWith('door.mjs')) {
  const a = args(); const D = { intro: [0, 4.5], out: [-0.3, 1.3], in: [3.8, 5.8], eat: [-0.4, 6], drive: [0, 1] }[a.scene ||= 'intro'], from = +(a.from ?? D[0]), to = +(a.to ?? D[1]), n = +(a.n || 12);
  const bad = await open(a, async (p) => {
    await setup(p, a); const url = await p.evaluate((a, from, to, n) => {
      const P = window.__pd, gl = document.getElementById('c'), G = P.stage, now = () => (a.scene === 'intro' ? (P.state === 'intro' ? P.introT : 99) : a.scene === 'drive' ? (window.__d = (window.__d || 0) + 1 / 120) : P.meal ? P.meal.t : 99), [cx, cy, cw, ch] = (a.crop || '0,0,1,1').split(',').map(Number), cell = +(a.cell || 260), cols = +(a.cols || 6);
      const ch2 = Math.round((cell * gl.height * ch) / (gl.width * cw)), o = document.createElement('canvas'), rows = Math.ceil(n / cols); o.width = cell * Math.min(n, cols); o.height = ch2 * rows; const g = o.getContext('2d'); g.font = '700 15px sans-serif'; let guard = 0, t = now();
      for (let i = 0; i < n; i++) { const at = from + ((to - from) * i) / Math.max(1, n - 1); while (t < at - 0.002 && guard++ < 3000) { P.step(1, Math.min(1 / 60, Math.max(0.002, at - t))); t = now(); }
        if (a.cam) { const c = a.cam.split(',').map(Number), C = G.camera, k = G.mine[0].position; C.position.set(k.x + c[0], c[1], k.z + c[2]); C.up.set(0, 1, 0); C.lookAt(k.x + c[3], c[4], k.z + c[5]); C.fov = c[6]; C.updateProjectionMatrix(); C.updateMatrixWorld(); G.look.render(0, { night: G.street.night || 0, speed: 0 }); } else P.step(1, 0.0001);
        const x = (i % cols) * cell, y = Math.floor(i / cols) * ch2; g.drawImage(gl, gl.width * cx, gl.height * cy, gl.width * cw, gl.height * ch, x, y, cell - 2, ch2 - 2); g.fillStyle = '#000'; g.fillText(t.toFixed(2), x + 6, y + 18); g.fillStyle = '#fff'; g.fillText(t.toFixed(2), x + 5, y + 17); }
      return o.toDataURL('image/png');
    }, a, from, to, n); writeFileSync(a.out || 'tmp/door.png', Buffer.from(url.split(',')[1], 'base64'));
  }); console.log(a.out, bad ? bad + ' console problems' : 'clean'); process.exit(bad ? 1 : 0);
}
