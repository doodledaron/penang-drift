// Real Chrome screenshot of the game at an exact spot. Prints console errors, draw calls and triangles.
import puppeteer from 'puppeteer-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const a = {}; process.argv.slice(2).forEach((v, i, l) => { if (v.startsWith('--')) a[v.slice(2)] = l[i + 1]?.startsWith('--') || l[i + 1] === undefined ? '1' : l[i + 1]; });
if (a.help) { console.log(`node tools/shot.mjs --out x.png [--size 390x844] [--html dist/index.html]
 --s METRES     where on the road   --dest ID   --leg N
 --play SEC     let the auto-driver play this many seconds first (default 3)   --seed N   --only HABIT   --notraffic   --upto METRES  drive on to there
 --screen menu|cast|map|licence|garage|intro|pause|arrive|won|over   --cast ID   --car ID   --q 0|1|2 quality   --live SEC  run in real time and report fps`); process.exit(); }
const [w, h] = (a.size || '390x844').split('x').map(Number);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'] });
let bad = 0;
try {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: w < 900 ? 2 : 1, isMobile: w < 900, hasTouch: w < 900 });
  p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) { bad++; console.log(m.type(), m.text().slice(0, 600)); } }); p.on('pageerror', (e) => { bad++; console.log('pageerror', e.message, (e.stack || '').slice(0, 500)); });
  await p.evaluateOnNewDocument(() => { for (const k of ['error', 'unhandledrejection']) addEventListener(k, (e) => { window.__bad ||= String(e.message || e.reason?.message || k); }); }); await p.goto(pathToFileURL(resolve(a.html || 'dist/index.html')).href + '#dev'); await p.waitForFunction('window.__pd || window.__bad', { timeout: 20000 }); if (await p.evaluate(() => !window.__pd)) throw new Error('page failed to start: ' + await p.evaluate(() => window.__bad));
  const info = await p.evaluate((o) => window.__pd.shot(o), a); await new Promise((r) => setTimeout(r, a.screen === 'menu' ? 2200 : 350));
  if (a.live) console.log('live', JSON.stringify(await p.evaluate((s) => window.__pd.live(s), +a.live)));
  if (a.out) await p.screenshot({ path: a.out }); console.log(JSON.stringify(info), bad ? `${bad} console problem(s)` : 'console clean');
} finally { await b.close(); }
process.exit(bad ? 1 : 0);
