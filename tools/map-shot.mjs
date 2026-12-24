// Screenshots and checks for the map alone. node tools/map-shot.mjs OUTDIR [state,state]
import { build } from 'esbuild';
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const out = process.argv[2], states = (process.argv[3] || 'start,full').split(','); mkdirSync(out, { recursive: true });
const js = (await build({ entryPoints: ['tools/map-page.js'], bundle: true, minify: true, format: 'iife', write: false })).outputFiles[0].text;
const font = (w) => `@font-face{font-family:Nunito;font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/nunito/files/nunito-latin-${w}-normal.woff2`).toString('base64')})}`;
writeFileSync(`${out}/map.html`, `<!doctype html><meta name=viewport content="width=device-width"><style>${font(800)}${font(900)}${readFileSync('src/style.css', 'utf8')}${readFileSync('src/map.css', 'utf8')}#m{position:absolute;inset:0}</style><div id=m></div><script>${js}</script>`);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const url = pathToFileURL(`${out}/map.html`).href; let bad = 0; const fail = (...m) => { bad++; console.log('FAIL', ...m); };
await Promise.all(['360x640', '390x844', '844x390', '820x1180', '1440x900'].flatMap((z) => states.map(async (st) => {
  const [width, height] = z.split('x').map(Number), p = await b.newPage(); await p.setViewport({ width, height, deviceScaleFactor: width < 900 ? 2 : 1 });
  p.on('pageerror', (e) => fail(z, e.message)); p.on('request', (r) => { if (!/^(file|data):/.test(r.url())) fail('request', r.url()); });
  await p.goto(`${url}#${st}`); await p.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 300));
  const r = await p.evaluate(() => { const q = [...document.querySelectorAll('.pm-pin')].map((e) => ({ id: e.dataset.id, w: e.offsetWidth, h: e.offsetHeight, x: +e.style.transform.match(/[-\d.]+/g)[0], y: +e.style.transform.match(/[-\d.]+/g)[1] })), hit = []; q.forEach((a, i) => { if (a.w < 44 || a.h < 44) hit.push(a.id + ' small'); if (a.x < 0 || a.y < 0 || a.x + a.w > innerWidth || a.y + a.h > innerHeight) hit.push(a.id + ' off'); q.slice(i + 1).forEach((c) => { if (Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1) hit.push(`${a.id}/${c.id}`); }); }); return { n: q.length, hit, street: [...document.querySelectorAll('[data-hit]')].filter((e) => +e.dataset.hit >= 1).map((e) => e.textContent + e.dataset.hit) }; });
  if (r.n !== 16 || r.hit.length) fail(z, st, r.n, r.hit.join(' ')); if (r.street.length) console.log('street name partly covered', z, r.street.join(', '));
  if (st === "full") await p.evaluate(() => { window.map.update({ current: "ckt" }); return window.map.route("ckt"); });
  await p.screenshot({ path: `${out}/${st}-${z}.png` }); await p.close();
})));
// behaviour
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844 }); p.on('pageerror', (e) => fail('page', e.message)); await p.goto(`${url}#start`); await new Promise((r) => setTimeout(r, 300));
const ok = (n, v) => { if (!v) fail(n); }, sel = (id) => `[data-id=${id}]`, ev = (f, ...a) => p.evaluate(f, ...a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const middle = await ev(() => [...document.querySelectorAll('.pm-pin')].filter((e) => { const r = e.querySelector('.pm-disc').getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.pm-pin') !== e; }).map((e) => e.dataset.id)); ok(`covered pins ${middle}`, !middle.length);
await p.click(sel('cornwallis')); ok('pick', await ev(() => window.picked.join() === 'cornwallis'));
ok('route ends', await ev(() => Promise.race([window.last.then(() => true), new Promise((r) => setTimeout(() => r(false), 4000))])));
await p.click(sel('komtar')); ok('locked stays shut', await ev(() => window.picked.length === 1)); console.log('locked says:', await ev(() => document.querySelector('.pm-say').textContent)); await p.screenshot({ path: `${out}/locked.png` });
const seen = await ev(() => { const s = new Set(), k = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], first = document.querySelector('.pm-pin[tabindex="0"]'), q = [first]; while (q.length) { const e = q.pop(); if (s.has(e.dataset.id)) continue; s.add(e.dataset.id); for (const key of k) { e.focus(); e.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); q.push(document.activeElement); } } return s.size; }); ok(`keyboard reaches ${seen}`, seen === 16);
await p.focus(sel('clocktower')); await p.keyboard.press('Enter'); ok('enter picks', await ev(() => window.picked.at(-1) === 'clocktower' && window.picked.length === 2));
await wait(2300); await ev(() => window.map.update({ unlocked: window.ids.slice(0, 4), visited: window.ids.slice(0, 1) })); ok('unlock class', await ev(() => document.querySelector('[data-id=peranakan]').classList.contains('new'))); await wait(650); await p.screenshot({ path: `${out}/unlock.png` });
console.log('aria:', await ev(() => [...document.querySelectorAll('.pm-pin')].slice(0, 5).map((e) => e.getAttribute('aria-label')).join(' | ')));
for (const id of ['hill', 'ferringhi', 'komtar']) { await ev((i) => window.map.route(i), id); await p.screenshot({ path: `${out}/route-${id}.png` }); }
const t = await ev(() => { document.body.style.width = '700px'; const a = performance.now(); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(Math.round(performance.now() - a))))); }); console.log('relayout ms', t);
await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); ok('reduced', await ev(async () => { const a = performance.now(); await window.map.route('gurney'); return performance.now() - a < 50 && getComputedStyle(document.querySelector('.pm-pin.on .pm-disc')).animationName === 'none'; }));
await ev(() => window.map.destroy()); ok('destroy', await ev(() => !document.querySelector('.pmap')));
await b.close(); console.log(bad ? `${bad} problem(s)` : 'map ok'); process.exit(bad ? 1 : 0);
