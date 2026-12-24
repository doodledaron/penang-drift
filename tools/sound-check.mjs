// Listens to what the running game really sends to the speakers, screen by screen. node tools/sound-check.mjs [html]
import puppeteer from 'puppeteer-core'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path'; import { writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--mute-audio'] });
try {
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.evaluateOnNewDocument(() => { const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { if (d === this.context.destination && this.context instanceof AudioContext) { const n = (window.__an ||= this.context.createAnalyser()); n.fftSize = 32768; c.call(this, n); window.__ctx = this.context; } return c.call(this, d, ...a); }; });
  await p.goto(pathToFileURL(resolve(process.argv[2] || 'dist/index.html')).href + '#dev'); await p.waitForFunction('window.__pd'); await wait(500);
  const rms = async (l) => { let m = 0, t = 0; for (let i = 0; i < 4; i++) { await wait(500); const v = await p.evaluate(() => { if (!window.__an) return 0; const f = new Float32Array(32768); __an.getFloatTimeDomainData(f); return Math.sqrt(f.reduce((s, x) => s + x * x, 0) / f.length); }); m = Math.max(m, v); t += v; } console.log(l.padEnd(26), 'level', (t / 4).toFixed(3), m > 0.01 ? 'PLAYING' : 'SILENT', await p.evaluate(() => window.__ctx?.state)); };
  await rms('before first tap'); await p.touchscreen.tap(195, 300); await rms('menu after a tap');
  await p.tap('#mute'); await wait(300); await rms('muted'); await p.tap('#mute'); await rms('unmuted');
  await p.tap('[data-a=play],[data-a=cast],#go').catch(() => {}); await rms('character screen');
  await p.evaluate(() => window.__pd.music?.('map')); console.log('errors', errs);
} finally { await b.close(); }
