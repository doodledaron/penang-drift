// Plays the real build with real input (touch swipes on phones and tablets, keys on desktop), in real time, all sizes at once.
// node tools/playtest.mjs [--html dist/index.html] [--secs 25] [--only phone]
import puppeteer from 'puppeteer-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
const a = {}; process.argv.slice(2).forEach((v, i, l) => { if (v.startsWith('--')) a[v.slice(2)] = l[i + 1]; });
const url = pathToFileURL(resolve(a.html || 'dist/index.html')).href + '#dev', secs = +(a.secs || 25), out = a.out || (process.env.TMPDIR || '/tmp') + '/playtest'; mkdirSync(out, { recursive: true });
const SIZES = { phone: [390, 844, 1], small: [360, 640, 1], land: [844, 390, 1], tablet: [820, 1180, 1], tabland: [1180, 820, 1], desktop: [1440, 900, 0] };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
async function run(name, [w, h, touch]) {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=user-gesture-required'] });
  const errs = [], ok = (c, m) => { if (!c) errs.push(m); };
  try {
    const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: touch ? 2 : 1, isMobile: !!touch, hasTouch: !!touch });
    p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) errs.push('console: ' + m.text().slice(0, 200)); }); p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    const t0 = Date.now(); await p.evaluateOnNewDocument(() => { for (const k of ['error', 'unhandledrejection']) addEventListener(k, (e) => { window.__bad ||= String(e.message || e.reason?.message || k); }); }); await p.goto(url); await p.waitForFunction('window.__pd || window.__bad', { timeout: 20000 }); if (await p.evaluate(() => !window.__pd)) throw new Error('page failed to start: ' + await p.evaluate(() => window.__bad)); const load = Date.now() - t0;
    const cdp = await p.createCDPSession(); const st = () => p.evaluate(() => ({ state: __pd.state, lane: __pd.sim?.lane, dist: Math.round(__pd.sim?.dist || 0), over: __pd.sim?.over && { cause: __pd.sim.over.cause, habit: __pd.sim.over.habit } }));
    const swipe = async (dx, dy) => { const x = w / 2, y = h * 0.6; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (const k of [0.4, 1]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * k, y: y + dy * k }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const go = { l: () => (touch ? swipe(-60, 0) : p.keyboard.press('ArrowLeft')), r: () => (touch ? swipe(60, 0) : p.keyboard.press('ArrowRight')), u: () => (touch ? swipe(0, -60) : p.keyboard.press('ArrowUp')), d: () => (touch ? swipe(0, 60) : p.keyboard.press('ArrowDown')) };
    const press = async (sel) => { const e = await p.$(sel); if (!e) { errs.push('missing ' + sel); return; } const r = await e.boundingBox(); if (!r || r.x < -1 || r.y < -1 || r.x + r.width > w + 1 || r.y + r.height > h + 1) errs.push(`${sel} is off screen ${JSON.stringify(r)}`); if (r && (r.height < 44 || r.width < 44)) errs.push(`${sel} is smaller than 44px`); touch ? await e.tap() : await e.click(); await wait(250); };
    const snap = async (k) => { if (a.shots) await p.screenshot({ path: `${out}/${name}-${k}.png` }); };
    await press('#menu [data-a=licence]'); await snap('licence'); await press('#sheet [data-a=close]');
    await press('#menu [data-a=garage]'); await snap('garage'); // look at every car, try one that costs too much, buy one, drive it
    for (let i = 0; i < 9; i++) await press('[data-a=carnext]'); await press('[data-a=carprev]'); await press('[data-a=buy]'); if (await p.evaluate(() => window.__pd.meta.view().car) !== 'player') errs.push('bought a car without coins');
    await p.evaluate(() => window.__pd.meta.finish({ coins: 200, picked: 200, time: 1, S: 1, trip: { dest: 'chewjetty', total: 100 }, seen: [], eaten: [], meals: [] })); for (let i = 0; i < 2; i++) await press('[data-a=carnext]'); await press('[data-a=buy]'); const v = await p.evaluate(() => { const k = window.__pd.meta.view(); return [k.car, k.coins].join(); }); if (v !== 'tiny,80') errs.push('buying went wrong: ' + v); await snap('bought'); await press('[data-a=garageback]'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction('window.__pd'); await wait(400);
    await press('#menu [data-a=play]'); ok((await st()).state === 'cast', 'first Start should ask who you are'); await press('#cast [data-a=castnext]');
    const tabs = await p.$$eval('#tabs button', (l) => l.map((x) => x.dataset.v)); ok(tabs.length > 5, 'too few character options');
    for (const k of tabs) for (const sel of [`#tabs [data-v="${k}"]`, '#opts button:last-child']) { await p.$eval(sel, (x) => x.scrollIntoView({ inline: 'center' })); await wait(40); const e = await p.$(sel), r = await e.boundingBox(); if (r.height < 44) errs.push(`${sel} is smaller than 44px`); touch ? await e.tap() : await e.click(); await wait(40); ok(await p.$eval(sel, (x) => x.getAttribute('aria-pressed') === 'true' || x.getAttribute('aria-selected') === 'true'), `${k}: choice did not stick`); }
    await p.click('#name'); await wait(120); await p.keyboard.type('Ah Test'); await snap('cast'); await press('#cast [data-a=castok]'); ok((await st()).state === 'map', 'character screen did not lead to the map'); ok(await p.evaluate(() => __pd.meta.view().name === 'Ah Test'), 'typed name was not kept: ' + await p.evaluate(() => __pd.meta.view().name));
    await wait(900); await snap('map'); await press('#map [data-a=surprise]'); await press('#map [data-a=go]'); ok((await st()).state === 'intro', 'Go did not start the opening scene'); await wait(900); await snap('intro'); await press('#skip'); await wait(200); ok((await st()).state === 'run', 'skip did not start the drive');
    await press('#sr'); ok(await p.evaluate(() => __pd.sig === 1), 'right signal button did nothing'); await press('#sl'); ok(await p.evaluate(() => __pd.sig === -1), 'left signal button did nothing');
    const l0 = (await st()).lane; await go.l(); await wait(60); ok((await st()).lane === l0 - 1, 'left input did not change lane'); await wait(250); await go.r(); await wait(60); ok((await st()).lane === l0, 'right input did not change lane'); await go.u(); await go.d(); ok(await p.evaluate(() => __pd.sim.brakeT > 0), 'down input did not brake');
    await press('#hud [data-a=pause]'); ok((await st()).state === 'pause', 'pause button failed'); const d1 = (await st()).dist; await wait(400); ok((await st()).dist === d1, 'world moved while paused'); await press('#sheet [data-a=resume]'); ok((await st()).state === 'run', 'resume failed');
    // drive by reading the sim's advice but pressing real buttons
    await p.evaluate(() => { __pd.fps.length = 0; __pd.want = null; const q = []; __pd.queue = q; const s = () => { const m = __pd.sim; if (!m || m.wrapped) return; m.wrapped = 1; }; setInterval(() => { s(); const m = __pd.sim; if (!m || m.over || __pd.state !== 'run') return; const mv = m.move, hn = m.horn; m.move = (d) => q.push(d < 0 ? 'l' : 'r'); m.horn = () => { if (m.hornCd <= 0) q.push('u'); }; try { __pd.drive(); } finally { delete m.move; delete m.horn; } }, 30); });
    const tEnd = Date.now() + secs * 1000; let shots = 0; while (Date.now() < tEnd) { const k = await p.evaluate(() => { const k = __pd.queue.shift(); __pd.queue.length = 0; return k; }); if (k) await go[k](); else await wait(16); const s = await st(); if (s.state === 'over' || s.state === 'dying') break; if (a.shots && Date.now() > tEnd - secs * 1000 + (shots + 1) * secs * 250) { shots++; await p.screenshot({ path: `${out}/${name}-run${shots}.png` }); } }
    const mid = await st(), f = await p.evaluate(() => { const f = __pd.fps.slice(3).sort((x, y) => x - y); return { avg: +(f.reduce((x, y) => x + y, 0) / f.length).toFixed(1), p95: +f[Math.floor(f.length * 0.95)].toFixed(1), worst: +f.at(-1).toFixed(0), over33: f.filter((v) => v > 34).length, n: f.length }; }), info = await p.evaluate(() => __pd.info());
    // stop steering: must lose three lives, show the panel and restart at once
    const lose = async () => { const tc = Date.now(); await p.evaluate(() => { if (__pd.sim && !__pd.sim.over) __pd.sim.energy = Math.min(__pd.sim.energy, 12); }); // tired already, so the next hit ends it
      while (!['over', 'arrived'].includes((await st()).state) && Date.now() - tc < 70000) { await p.evaluate(() => { __pd.queue.length = 0; }); await wait(100); } };
    const back = async () => { if (touch) await press('#sheet [data-a=again]'); else { await p.keyboard.press('Space'); await wait(250); } };
    await lose(); const end = await st(); ok(end.state === 'over' && !(await p.evaluate(() => __pd.sim.won)), 'driving without steering should fail'); await snap('fail'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page scrolls sideways');
    await back(); const again = await st(); ok(again.state === 'run' && again.dist < 40, 'restart failed');
    // now a real win: skip ahead, then let the last stretch play out
    await p.evaluate(() => { const s = __pd.sim; s.npcs.length = 0; s.patterns.length = 0; s.S = __pd.trip.total - 200; }); const tw = Date.now(); while ((await st()).state !== 'over' && Date.now() - tw < 25000) await wait(150);
    ok(await p.evaluate(() => __pd.sim?.won && __pd.meta.view().wins === 1 && __pd.meta.view().unlocked.length === 16), 'arriving did not count, or a place is closed'); await snap('win'); await press('#sheet [data-a=tomap]'); await wait(900); await snap('map2'); ok((await st()).state === 'map', 'next trip did not open the map'); await press('#map [data-a=mapback]'); ok((await st()).state === 'menu', 'back to menu failed');
    console.log(`${errs.length ? 'FAIL' : 'ok  '} ${name.padEnd(8)} ${w}x${h} load ${load}ms, drove ${mid.dist} m${mid.over ? ` (hit: ${mid.over.habit})` : ''}, failed by ${end.over?.cause}/${end.over?.habit}, frame avg ${f.avg} p95 ${f.p95} worst ${f.worst} ms, ${f.over33}/${f.n} over 34ms, ${info.calls} calls ${info.tris} tris`);
  } catch (e) { errs.push('script: ' + e.message.slice(0, 200)); console.log(`FAIL ${name}`); } finally { await b.close(); }
  for (const e of [...new Set(errs)].slice(0, 8)) console.log('     -', e); failed += errs.length;
}
const list = Object.entries(SIZES).filter(([k]) => !a.only || a.only.split(',').includes(k)); const perf = a.serial === '1';
if (perf) for (const [k, v] of list) await run(k, v); else for (let i = 0; i < list.length; i += 3) await Promise.all(list.slice(i, i + 3).map(([k, v]) => run(k, v)));
process.exit(failed ? 1 : 0);
