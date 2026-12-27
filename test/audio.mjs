// node test/audio.mjs            fake AudioContext checks
// node test/audio.mjs --render   also renders every track and sound in Chrome: peak and loudness
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createAudio, compile, TRACKS, SOUNDS, ZONES, TIMES } from '../src/audio.js';

// ---- fake context: a clock, strict parameters, and a record of every node ----
function fakeCtx() {
  const c = { currentTime: 0, sampleRate: 8000, state: 'running', all: [], sources: [] };
  const num = (...v) => v.forEach((x) => assert.ok(Number.isFinite(x), `not a number: ${x}`));
  const param = (v) => ({ value: v,
    setValueAtTime(x, t) { num(x, t); assert.ok(t >= 0); }, linearRampToValueAtTime(x, t) { num(x, t); },
    exponentialRampToValueAtTime(x, t) { num(x, t); assert.ok(x > 0, 'exponential ramp to 0'); },
    setTargetAtTime(x, t, k) { num(x, t, k); assert.ok(k > 0); }, cancelScheduledValues(t) { num(t); } });
  const node = (kind, params = {}) => {
    const n = { kind, to: new Set(), connect(d) { assert.ok(d, `${kind} connected to nothing`); n.to.add(d); return d; }, disconnect(d) { if (d) { assert.ok(n.to.delete(d), 'not connected'); } else n.to.clear(); } };
    for (const k in params) n[k] = param(params[k]);
    c.all.push(n); return n;
  };
  const source = (kind, params) => {
    const n = node(kind, params); c.sources.push(n);
    n.start = (t = 0) => { num(t); assert.ok(t >= c.currentTime - 1e-9 || t === 0, 'start in the past'); n.t0 = t; };
    n.stop = (t) => { num(t); assert.ok(n.t0 !== undefined && t > n.t0, 'bad stop'); n.t1 = t; };
    n.setPeriodicWave = () => {}; return n;
  };
  return Object.assign(c, {
    destination: node('dest'), createGain: () => node('gain', { gain: 1 }), createBiquadFilter: () => node('biquad', { frequency: 350, Q: 1 }), createStereoPanner: () => node('pan', { pan: 0 }),
    createDelay: () => node('delay', { delayTime: 0 }), createDynamicsCompressor: () => node('comp', { threshold: 0, knee: 0, ratio: 1, attack: 0, release: 0 }),
    createOscillator: () => source('osc', { frequency: 440, detune: 0 }), createBufferSource: () => source('buf'),
    createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }), createPeriodicWave: () => ({}), createWaveShaper: () => node('shaper'),
    decodeAudioData: async (ab) => { if (ab.byteLength < 8) throw new Error('bad file'); const d = new Float32Array(8000 * 20).fill(ab.byteLength === 9 ? 0 : 0.1); return { duration: 20, sampleRate: 8000, length: d.length, getChannelData: () => d }; }, resume: async () => {}, suspend: async () => {},
    advance(dt) { c.currentTime += dt; for (const s of c.sources) if (s.t1 !== undefined && s.t1 <= c.currentTime && !s.done) { s.done = true; s.onended?.(); } c.sources = c.sources.filter((s) => !s.done); c.all = c.all.filter((n) => n.to.size); },
    links: () => c.all.reduce((a, n) => a + n.to.size, 0),
  });
}
const rig = () => { const c = fakeCtx(), a = createAudio({ ctx: c, manual: true }); a.unlock(); c.sources.find((s) => s.kind === 'buf').t1 = 0.001; c.advance(0.01); return { c, a, base: c.links() }; };

// 1. Everything is safe with no AudioContext and before unlock().
{ const a = createAudio(); const all = () => { for (const s of SOUNDS) a.play(s); a.music('menu'); a.ambience('weld'); a.setIntensity(0.5); a.engine(0.5, true); a.setMuted(true); a.music(null); a.ambience(null); a.engine(0, false); }; all(); a.unlock(); all(); assert.equal(a.muted, true); }

// 2. Scores: bars add up (compile throws otherwise), length, range, tempo.
let prev = 0;
for (const n of ['easy', 'mid', 'hard', 'siao']) { assert.ok(TRACKS[n].bpm > prev, `${n} is not faster`); prev = TRACKS[n].bpm; }
for (const n of ['menu', 'map', 'easy', 'mid', 'hard', 'siao', 'over']) {
  const s = compile(n); assert.ok(s.bars >= 16 && s.parts.length >= 2, `${n} too short`); assert.equal(s.steps, s.bars * 16);
  for (const x of s.notes) assert.ok(x.m >= 60 && x.m <= 88, `${n}: note ${x.m} out of range`);
  console.log(`${n.padEnd(5)} ${s.bpm} bpm, ${s.bars} bars, ${s.notes.length} notes, loops every ${(s.bars * 240 / s.bpm).toFixed(0)} s`);
}

// 3. Every track: two full loops, few voices, everything freed.
for (const n of Object.keys(TRACKS)) for (const inten of [0, 1]) {
  const { c, a, base } = rig(), s = compile(n), end = 2 * s.bars * 240 / s.bpm; a.setIntensity(inten); a.music(n); let max = 0;
  while (c.currentTime < end) { a._.pump(c.currentTime + 0.12); c.advance(0.025); max = Math.max(max, a._.liveAt(c.currentTime)); }
  assert.ok(max > 1 && max <= 14, `${n}: ${max} music voices`);
  a.music(null); c.advance(3);
  assert.equal(a._.voices.length, 0, `${n} leaks voices`); assert.equal(c.sources.length, 0, `${n}: a source never stops`); assert.equal(c.links(), base, `${n} leaves nodes connected`);
}

// 4. Every sound alone, with each option, and every street bed.
for (const n of SOUNDS) for (const o of [undefined, { pitch: 0.8, combo: 1, pan: -1, vol: 0.4 }, { pitch: 1.3, combo: 99, pan: 0.5 }]) {
  const { c, a, base } = rig(); a.play(n, o); assert.ok(c.sources.length > 0, `${n} is silent`); c.advance(4); assert.equal(a._.voices.length, 0, `${n} leaks`); assert.equal(c.links(), base, `${n} leaves nodes`);
}
for (const z of ZONES) {
  const { c, a, base } = rig(); a.ambience(z); let max = 0; for (let i = 0; i < 1600; i++) { a._.pump(c.currentTime + 0.12); c.advance(0.025); max = Math.max(max, a._.voices.length); }
  assert.ok(max > 0, `${z} has no street sounds`); a.ambience(null); c.advance(5); assert.equal(c.links(), base, `${z} leaves nodes`); assert.equal(c.sources.length, 0);
}

// 5. Stress: every sound over changing tracks, engine and zones.
{
  const { c, a, base } = rig(); a.music('siao'); a.setIntensity(1); let max = 0;
  for (let i = 0; i < 4000; i++) {
    a._.pump(c.currentTime + 0.12); a.engine((i % 200) / 200, true);
    if (i % 12 === 0) a.play(SOUNDS[(i / 12) % SOUNDS.length], { combo: i % 9, pan: (i % 5) / 2 - 1 });
    if (i % 700 === 699) { a.music(['easy', 'mid', 'hard', 'siao', 'over', 'menu'][Math.floor(i / 700)]); a.ambience(ZONES[Math.floor(i / 700)]); }
    c.advance(0.025); max = Math.max(max, a._.liveAt(c.currentTime));
  }
  console.log(`stress peak: ${max} voices at once`); assert.ok(max <= 32, `stress: ${max} voices`);
  a.setMuted(true); a.engine(0, false); a.music(null); a.ambience(null); const k = c.sources.length; a.play('horn'); assert.equal(c.sources.length, k, 'plays while muted');
  c.advance(5); assert.equal(c.links(), base, 'stress leaves nodes'); assert.equal(c.sources.length, 0);
  // stall (tab switch): must carry on without a burst of notes
  a.setMuted(false); a.music('hard'); a._.pump(c.currentTime + 0.12); c.advance(60); const m = c.sources.length; a._.pump(c.currentTime + 0.12); assert.ok(c.sources.length - m < 20, 'burst after stall');
}
// 6. Every sound and tune the game asks for exists.
{ const { a } = rig(); for (const s of SOUNDS) assert.ok(a.has(s)); assert.equal(a.has('toString'), false); }
// 7. Siren: repeat calls start one siren, it stops clean, and a call before unlock is remembered.
{
  const { c, a, base } = rig(), osc = () => c.sources.length; for (let i = 0; i < 50; i++) { a.siren(true); c.advance(0.02); } assert.equal(osc(), 2, 'siren stacks');
  a.siren(false); a.siren(false); a.siren(true); a.siren(false); c.advance(2); assert.equal(osc(), 0, 'siren never stops'); assert.equal(c.links(), base, 'siren leaves nodes');
  const c2 = fakeCtx(), b = createAudio({ ctx: c2, manual: true }); b.siren(true); assert.equal(c2.sources.length, 0); b.unlock(); assert.equal(c2.sources.filter((s) => s.kind === 'osc').length, 2);
  createAudio().siren(true);
}
// 8. Traffic and world: fixed voices, everything freed when the calls stop, cheap per frame.
{
  const { c, a, base } = rig(), models = ['hatch', 'moto', 'bus', 'lorry', 'trishaw', 'van', 'bicycle', 'mystery'], cars = models.concat(models).map((model, id) => ({ id, model, d: 10 + id * 9, x: (id % 3 - 1) * 3.2, v: 6 + id }));
  let steady = 0, js = 0;
  for (let i = 0; i < 1800; i++) { // 30 s at 60 fps
    for (const n of cars) { n.d -= (22 - n.v) / 60; if (n.d < -30) { n.d += 170; n.id += 16; } }
    const t0 = performance.now(); a.traffic(cars, 3.2); if (i % 15 === 0) a.world({ time: TIMES[Math.floor(i / 450)], zone: ZONES[Math.floor(i / 225)], speed: 0.7, low: i > 900 }); a._.pump(c.currentTime + 0.12); js += performance.now() - t0;
    c.advance(1 / 60); if (i === 60) steady = c.sources.filter((s) => s.t1 === undefined).length; if (i > 60) assert.ok(c.sources.filter((s) => s.t1 === undefined).length <= steady + 2, 'traffic voices pile up');
  }
  console.log(`traffic + world script cost: ${(js / 1800).toFixed(3)} ms a frame (fake audio)`); assert.ok(js / 1800 < 0.5);
  a.traffic([], 0); a.traffic(null); a.world(); a.talk(); a.ambience(null);
  let left = 1e9; for (let i = 0; i < 400; i++) { a._.pump(c.currentTime + 0.12); c.advance(0.025); if (i >= 80) left = Math.min(left, c.links() - base); } // calls stop; a bird or a bell may still be fading, so take the quietest moment
  assert.ok(left < 10, `road leaves ${left} links`); assert.equal(c.sources.filter((s) => s.t1 === undefined).length <= 2, true, 'road keeps running after the calls stop');
  const x = createAudio(); x.world({ time: 'noon', zone: 'weld', speed: 1 }); x.traffic(cars); x.talk();
}
// 9. Coins: 200 in 5 s over the busiest tune, one voice each, never closer than 40 ms, pitch climbs then stays put and in key.
{
  const NEW = ['coin', 'coin_big', 'rush', 'rush_end', 'hungry', 'skipped', 'buy', 'broke', 'count'], cold = createAudio(); for (const n of NEW) { assert.ok(SOUNDS.includes(n), `${n} missing`); cold.play(n, { row: 3, step: 2 }); } cold.hungry(1); cold.rush(true); cold.hungry(0);
  const { c, a, base } = rig(); a.music('siao'); a.setIntensity(1); a.rush(true); let max = 0, played = 0, at = -1;
  for (let i = 0; i < 200; i++) {
    a._.pump(c.currentTime + 0.12); a.hungry(1); const k = c.sources.length; a.play('coin', { row: i + 1 }); const n = c.sources.length - k;
    assert.ok(n <= 1, `a coin uses ${n} voices`); if (n) { assert.ok(c.currentTime - at >= 0.04, 'coins too close'); at = c.currentTime; played++; }
    c.advance(0.025); max = Math.max(max, a._.liveAt(c.currentTime));
  }
  console.log(`200 coins in 5 s: ${played} heard, ${max} voices at once with music, rush and hunger`); assert.ok(played >= 60, 'coins get lost'); assert.ok(max <= 22, `coins: ${max} voices`);
  a.hungry(0); a.music(null); c.advance(3); assert.equal(c.links(), base, 'coins leave nodes');
  for (const n of [null, ...Object.keys(TRACKS)]) { // read the notes back from the fake oscillators
    const { c, a } = rig(), seen = []; a.music(n); c.advance(0.1); const mk = c.createOscillator; c.createOscillator = () => { const o = mk(), set = o.frequency.setValueAtTime; o.frequency.setValueAtTime = (x, t) => { set(x, t); seen.push(69 + 12 * Math.log2(x / 440)); }; return o; };
    const T = TRACKS[n] || {}, home = (T.key || 0) + (T.tr || 0), top = []; for (let row = 1; row <= 40; row++) { seen.length = 0; a.play('coin', { row }); c.advance(0.2); top.push(Math.round(seen[seen.length - 1])); assert.ok([0, 2, 4, 7, 9].includes((top[row - 1] - home + 120) % 12), `${n}: coin note off key`); }
    for (let i = 1; i < 12; i++) assert.ok(top[i] > top[i - 1], `${n}: row ${i + 1} does not climb`); assert.ok(Math.max(...top) <= 101 && Math.min(...top.slice(12)) >= top[8], `${n}: coin does not settle`);
  }
}
// 10. Hunger: one set of nodes however often it is called; stops on 0, on mute, on the menu tune and when the calls stop.
for (const [why, end] of [['0', (a) => a.hungry(0)], ['mute', (a) => a.setMuted(true)], ['menu', (a) => { a.music('menu'); a.music(null); }], ['silence', () => {}]]) {
  const { c, a, base } = rig(); let max = 0; a.music('easy');
  for (let i = 0; i < 600; i++) { a.hungry(0.3 + i / 1000); a._.pump(c.currentTime + 0.12); c.advance(1 / 60); max = Math.max(max, c.sources.filter((s) => s.t1 === undefined).length); }
  assert.ok(max <= 2, `hunger stacks: ${max}`); if (why !== 'menu') a.music(null); end(a); for (let i = 0; i < 80; i++) { a._.pump(c.currentTime + 0.12); c.advance(0.025); }
  assert.equal(c.sources.length, 0, `hunger never stops: ${why}`); assert.equal(c.links(), base, `hunger leaves nodes: ${why}`);
}
{ const { c, a, base } = rig(); for (let i = 0; i < 100; i++) { a.hungry(i % 2); a._.pump(c.currentTime + 0.12); c.advance(0.02); } a.hungry(NaN); c.advance(2); assert.equal(c.links(), base, 'flicker leaves nodes'); }
// 11. Rush: 4% faster while on, back after, freed, forgotten on the menu.
{
  const steps = (on) => { const { c, a, base } = rig(); a.rush(on); a.music('mid'); let n = 0, max = 0; const mk = c.createOscillator; c.createOscillator = () => { n++; return mk(); }; while (c.currentTime < 20) { a.rush(on); a._.pump(c.currentTime + 0.12); c.advance(0.025); max = Math.max(max, a._.liveAt(c.currentTime)); } a.music(null); c.advance(3); assert.equal(c.links(), base, 'rush leaves nodes'); assert.ok(max <= 16, `rush: ${max} voices`); return n; };
  assert.ok(steps(true) > steps(false) * 1.1, 'rush adds nothing');
}
// 12. Street life: every kind frees its nodes; at most two at once, never the same twice running, quiet gaps, nothing near a horn or while muted.
{
  const kinds = rig().a._.LIFE; assert.ok(kinds.length >= 14);
  for (const k of kinds) for (const T of [0, 0.7, NaN]) { const { c, a } = rig(); assert.ok(a.life(k, -1, T), `${k} is silent`); const n = c.links(); assert.ok(n > 0); c.advance(6); assert.equal(a._.voices.length, 0, `${k} leaks`); assert.ok(c.links() <= rig().base + 1, `${k} leaves nodes`); }
  const { c, a } = rig(), on = [], at = []; let was = '', horn = -9;
  for (let i = 0; i < 6000; i++) {
    const t = c.currentTime; if (i % 400 === 0) { a.play('horn'); horn = t; } const k = kinds[Math.floor(Math.random() * kinds.length)];
    if (k !== 'kopi' && a.life(k, 1, 0.5)) { assert.ok(t - horn >= 1, 'street life over a horn'); assert.notEqual(k, was, 'same sound twice running'); assert.ok(!at.length || t - at[at.length - 1] >= 1.5, 'no quiet gap'); was = k; at.push(t); on.push(t); }
    c.advance(1 / 60);
  }
  console.log(`street life: ${at.length} sounds in 100 s when something always wants to be heard`); assert.ok(at.length > 15 && at.length < 60);
  a.setMuted(true); assert.equal(a.life('dog', 1, 0.4), false, 'plays while muted'); assert.equal(createAudio().life('dog', 1, 0.4), false); a.setMuted(false); c.advance(9); assert.equal(a.life('constructor', 1, 0.4), false);
}
console.log('audio checks passed');

// ---- real render in Chrome ----
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (process.argv.includes('--render') && !existsSync(CHROME)) console.log('render skipped: no Chrome');
else if (process.argv.includes('--render')) {
  const { default: pp } = await import('puppeteer-core');
  const br = await pp.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run'] });
  try {
    const p = await br.newPage(); await p.goto(new URL('../docs/audio.md', import.meta.url).href); // a file page counts as secure, so worklets can load
    const src = ['voice', 'audio'].map((f) => readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').replace(/^export /gm, '').replace(/^import .*$/gm, '')).join('\n');
    await p.addScriptTag({ content: `(()=>{${src}\n;globalThis.A={createAudio,TRACKS,SOUNDS,ZONES,TIMES};})()` });
    const out = await p.evaluate(async () => {
      const { createAudio, TRACKS, SOUNDS, ZONES, TIMES } = globalThis.A, sr = 44100;
      // Loudest 100 ms in a band around f, in dB: is a coin louder than the music at its own pitch?
      const band = (x, f) => { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / 6, a0 = 1 + al, c = Math.cos(w); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, s = 0, best = 0; for (let i = 0; i < x.length; i++) { const y = (al * x[i] - al * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; s += y * y; if (i % 4410 === 4409) { best = Math.max(best, s / 4410); s = 0; } } return 10 * Math.log10(best || 1e-12); };
      const wave = async (secs, fn) => { const ctx = new OfflineAudioContext(2, sr * secs, sr), a = createAudio({ ctx, manual: true }); a.unlock(); await fn(a, ctx); return (await ctx.startRendering()).getChannelData(0); };
      const pitch = (x) => { let n = 0, a = -1, b = 0; for (let i = Math.floor(sr * 0.555); i < sr * 0.61; i++) if (x[i] <= 0 && x[i + 1] > 0) { const z = i - x[i] / (x[i + 1] - x[i]); if (a < 0) a = z; else n++; b = z; } return n ? Math.round(n * sr / (b - a)) : 0; };
      const later = (fn) => (a, ctx) => { ctx.suspend(0.5).then(() => { fn(a); ctx.resume(); }); }; // Chrome's compressor needs a moment to settle: at t = 0 short sounds read far too quiet
      const go = async (secs, fn, opt = {}) => {
        const ctx = new OfflineAudioContext(2, sr * secs, sr), a = createAudio({ ctx, manual: true, ...opt }); a.unlock(); await fn(a, ctx);
        const b = await ctx.startRendering(), e = []; let pk = 0, nan = false; const L = b.getChannelData(0), R = b.getChannelData(1);
        for (let i = 0; i + 4410 <= L.length; i += 4410) { let s = 0; for (let j = i; j < i + 4410; j++) { const x = Math.max(Math.abs(L[j]), Math.abs(R[j])); if (x !== x) nan = true; s += (L[j] ** 2 + R[j] ** 2) / 2; if (x > pk) pk = x; } e.push(s / 4410); }
        const loud = e.filter((x) => x > 1e-5), db = (x) => +(10 * Math.log10(x || 1e-9)).toFixed(1);
        return { peak: +pk.toFixed(3), rms: db(loud.reduce((x, y) => x + y, 0) / (loud.length || 1)), top: db(Math.max(...e)), nan };
      };
      const jobs = [], r = {}, add = (k, ...args) => { r[k] = null; jobs.push(go(...args).then((x) => { r[k] = x; })); };
      for (const n of Object.keys(TRACKS)) for (const i of [0.4, 1]) add(`${n} @${i}`, 30, (a) => { a.setIntensity(i); a.music(n); a._.pump(30); });
      for (const n of SOUNDS) add('fx ' + n, 2.5, later((a) => a.play(n)));
      add('fx siren', 5, (a) => a.siren(true)); add('siren+music', 5, (a) => { a.music('siao'); a._.pump(5); a.siren(true); a.play('wasted'); });
      for (const z of TIMES) add('sky ' + z, 6, (a) => a.world({ time: z }));
      // a real drive: 20 s of traffic passing, everything on, a crash and a horn; also the CPU estimate
      const drive = () => async (a, ctx) => {
        const cars = ['hatch', 'moto', 'bus', 'lorry', 'trishaw', 'van', 'moto', 'sedan'].map((model, id) => ({ id, model, d: 8 + id * 14, x: (id % 3 - 1) * 3.2, v: 8 + id }));
        a.setIntensity(0.8); a.music('hard');
        const tick = (i) => { for (const n of cars) { n.d -= (24 - n.v) / 20; if (n.d < -25) { n.d += 120; n.id += 8; } } a.traffic(cars, 0); a.world({ time: 'night', zone: 'chulia', speed: 0.8, low: i > 200 }); a.engine(0.6 + 0.3 * Math.sin(i / 20), true); a._.pump(i / 20 + 0.12); const e = { 60: 'horn', 120: 'oi', 180: 'crash_side', 240: 'superhorn', 300: 'crash_full', 340: 'cheer' }[i]; if (e) a.play(e); if (i % 50 === 0) a.talk(); };
        tick(0); for (let i = 1; i < 400; i++) ctx.suspend(i / 20).then(() => { tick(i); ctx.resume(); });
      };
      const street = (w) => async (a, ctx) => { const cars = ['hatch', 'bus', 'moto', 'lorry'].map((model, id) => ({ id, model, d: 25 + id * 25, x: 3.2 - (id % 2) * 6.4, v: 8 })), tick = (i) => { if (w) a.world({ time: 'morning', speed: 0.7 }); else { for (const n of cars) n.d -= 0.8; a.traffic(cars, 0); } a._.pump(0); }; tick(0); for (let i = 1; i < 160; i++) ctx.suspend(i / 20).then(() => { tick(i); ctx.resume(); }); };
      add('traffic alone', 8, street(false)); add('wind and tyres alone', 8, street(true));
      add('drive', 20, drive());
      add('fx engine', 2, (a) => a.engine(0.7, true));
      for (const z of ZONES) add('bed ' + z, 4, (a) => a.ambience(z));
      add('WORST siao+all', 4, (a) => { a.setIntensity(1); a.music('siao'); a._.pump(4); a.engine(1, true); a.ambience('bridge'); for (const n of ['superhorn', 'crash', 'horn', 'caught', 'coin', 'stage', 'bump', 'newbest']) a.play(n); });
      const every = (n, dt, fn) => async (a, ctx) => { fn(a, 0); for (let i = 1; i < n; i++) ctx.suspend(i * dt).then(() => { fn(a, i); ctx.resume(); }); };
      add('fx horn (other car)', 2.5, later((a) => a.play('horn', { pitch: 0.9 })));
      add('coins: 200 in 5 s', 5, every(200, 0.025, (a, i) => a.play('coin', { row: i + 1 })));
      add('coins: normal trail', 5, every(25, 0.2, (a, i) => a.play('coin', { row: i + 1 })));
      add('coins+siao+rush+hungry', 5, every(200, 0.025, (a, i) => { if (!i) { a.setIntensity(1); a.rush(true); a.music('siao'); } a._.pump(i * 0.025 + 0.12); a.hungry(1); a.play('coin', { row: i + 1 }); if (i === 80) a.play('horn'); }));
      for (const l of [0.2, 0.6, 1]) add('hunger ' + l, 6, every(240, 0.025, (a, i) => { a.hungry(l); a._.pump(i * 0.025 + 0.12); }));
      for (const on of [false, true]) add('mid rush ' + on, 20, (a) => { a.setIntensity(0.8); a.rush(on); a.music('mid'); a._.pump(20); });
      await Promise.all(jobs);
      r.coins = {}; const rows = [1, 4, 8, 12, 13, 40];
      for (const row of rows) { const x = await wave(0.9, later((a) => a.play('coin', { row }))); r.coins[row] = { hz: pitch(x) }; for (const n of ['easy', 'mid', 'hard', 'siao']) { // coin and music rendered apart, compared at the coin's own pitch in that key
        const mus = await wave(6, (a) => { a.setIntensity(0.8); a.music(n); a._.pump(6); }), c = await wave(0.9, later((a) => { a.music(n); a.play('coin', { row }); })), f = pitch(c); r.coins[row][n] = +(band(c, f) - band(mus, f)).toFixed(1); } }
      const t0 = performance.now(); await go(20, drive()); r.cpu = (performance.now() - t0) / 200; return r;
    });
    const cpu = out.cpu, coins = out.coins; delete out.cpu; delete out.coins; console.log('coin pitch by row, and dB above the loudest moment of each tune at that pitch'); console.table(coins); console.table(out); console.log(`busiest drive: about ${cpu.toFixed(1)}% of one core on this machine`);
    const m = Object.entries(out).filter(([k]) => k.endsWith('@0.4')).map(([, v]) => v.rms), spread = Math.max(...m) - Math.min(...m);
    console.log('loudness spread between tracks:', spread.toFixed(1), 'dB');
    for (const [k, v] of Object.entries(out)) { assert.ok(!v.nan, k); assert.ok(v.peak < 1, `${k} clips: ${v.peak}`); assert.ok(v.peak > (/^(bed|sky)/.test(k) ? 0.0005 : 0.01), `${k} is silent`); }
    for (const k of ['fx coin', 'fx coin_big', 'coins: 200 in 5 s', 'coins: normal trail', 'fx count']) assert.ok(out[k].top < out['fx horn'].top - 3, `${k} is not 3 dB under the horn: ${out[k].top} against ${out['fx horn'].top}`);
    for (const [k, v] of Object.entries(out)) assert.ok(v.peak <= 0.951, `${k} passes the limiter: ${v.peak}`);
    assert.ok(coins[1].hz < coins[12].hz && coins[40].hz <= coins[12].hz && coins[12].hz < 2700, 'coin pitch');
    for (const [k, v] of Object.entries(coins)) for (const n of ['easy', 'mid', 'hard', 'siao']) assert.ok(v[n] > 0, `coin row ${k} is buried in ${n}: ${v[n]} dB`);
    assert.ok(spread < 2, 'tracks differ by 2 dB or more');
  } finally { await br.close(); }
  console.log('render checks passed');
}
