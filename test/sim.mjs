// Fairness and difficulty checks. Bots only know what a player could see, and react late on purpose.
// `node test/sim.mjs` runs every part at once in separate processes; `node test/sim.mjs only MT` runs just those parts; `node test/sim.mjs B 300 16` runs one job.
import { NOPORK } from '../src/food.js';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Sim, HABITS, LX } from '../src/sim.js';
import { DESTS, HARD, levelAt, makeTrip, setTrip, stageAt } from '../src/levels.js';
const DT = 1 / 60;
const med = (a, q = 0.5) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * q)];
const rng = (n) => () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return (n >> 8) / 0x7fffff; };

// mode read:  perfect reader with a fixed delay (fairness proof)
//      human: looks at one pattern at a time (the next one once level with this one), varying reaction, sometimes misreads and has to correct (difficulty meter)
//      trust / naive / idle: believes blinkers / only looks at lanes / does nothing
const trip = (level, seed) => makeTrip({ dest: DESTS[level - 1].id, seed, ease: +process.env.EASE || 0, avoid: process.env.AVOID ? process.env.AVOID.split(',') : [] }); // seed picks the detours
function play({ opt = {}, level = 16, seed, delay = 0.3, secs = 400, mode = 'read', slip = 0.12, eat = true, energy, boost, watch, onEvent, paced }) {
  const s = new Sim({ trip: opt.trip || trip(level, seed), seed, ...opt }); const pinState = () => { if (energy) s.energy = energy; if (boost) s.boosts[boost] = boost === 'shield' ? 1 : 2; }; pinState();
  const rnd = rng(seed * 7919 + 13);
  const sawStop = new Map(), seen = new Map(), hist = []; let bumps = 0, hits = 0, nextAct = 0, look = null, first = null;
  while (s.time < secs && !s.over && !s.won) {
    pinState(); if (paced) paced(s); else s.step(DT);
    if (watch) watch(s);
    for (const e of s.events) { if (e.type === 'bump') { bumps++; first ??= e.habit; } if (e.type === 'hit') { hits++; first ??= e.habit; } onEvent?.(e, s); }
    s.events.length = 0;
    if (mode === 'idle' || s.parking || s.stopping) continue;
    const q0 = s.nextStop(), first0 = s.patterns.find((q) => !q.done && s.F < q.exit);
    if (q0 && !s.only && mode !== 'trust' && q0.S - s.S < s.quietLen(q0) && (!first0 || s.roadAt(first0.contact) > q0.S)) { // nothing but a food stall ahead
      if ((eat ? s.lane > 0 : s.lane === 0) && s.time > nextAct && s.time > (sawStop.get(q0) ?? (sawStop.set(q0, s.time + delay), 1e9))) { s.move(eat ? -1 : 1); nextAct = s.time + 0.15 + delay * 0.2; }
      continue;
    }
    for (const q of s.patterns) if (q.revealed && !seen.has(q.id) && (q.contact - s.F) / s.cN < 4) seen.set(q.id, s.time);
    const p = s.patterns.find((q) => !q.done && s.F < (mode === 'human' && q.type === 'block' ? q.contact + 1 : q.exit)); if (!p) continue;
    if ((p.contact - s.F) / s.cN > 4) continue;
    const mem = s.npcs.filter((n) => n.p === p.id && !n.free);
    let safe;
    if (mode === 'human') {
      if (look?.id !== p.id) look = { id: p.id, t: null };
      if (p.type === 'hog' && !p.revealed) { // needs the horn
        look.h ??= s.time + delay * (0.8 - 0.6 * Math.log(1 - rnd() * 0.999)); if (s.time > look.h && mem[0].T < 2.4) s.horn(); continue;
      }
      if (!p.revealed) continue;
      if (look.t === null) { look.t = s.time + delay * (0.8 - 0.6 * Math.log(1 - rnd() * 0.999)); look.wrong = rnd() < slip * (s.boosts.minds > 0 ? 0.3 : 1) ? Math.floor(rnd() * 3) : null; look.fix = look.t + delay * 2; }
      if (s.time < look.t) continue;
      if (s.boosts.horn > 0 && p.type !== 'cross' && !p.safe.includes(s.lane)) { s.horn(); continue; }
      if (p.type === 'cross' && seed % 2 && !look.b) { look.b = true; s.brake(); } // half of the players brake first
      safe = look.wrong !== null && s.time < look.fix ? [look.wrong] : p.safe;
    } else if (p.revealed && mode === 'read') {
      if (!seen.has(p.id) || s.time - seen.get(p.id) < delay) continue;
      safe = p.safe;
    } else {
      safe = [0, 1, 2].filter((l) => !mem.some((n) => Math.abs(n.x - LX[l]) < 1.7 || (mode === 'trust' && Math.abs(n.blink) === 1 && n.L + n.blink === l)));
      if (mode === 'trust') mem.forEach((n) => { if (Math.abs(n.blink) === 1 && !safe.length) safe = [n.L]; });
    }
    if (mode === 'naive' || mode === 'trust' || (mode === 'read' && !p.revealed)) {
      hist.push([s.time, p.id, safe]); while (hist.length > 1 && hist[1][0] <= s.time - delay) hist.shift();
      if (mode !== 'read') { if (hist[0][1] !== p.id) continue; safe = hist[0][2]; }
    }
    if (p.type === 'hog' && mode === 'read' && !p.revealed) { if (mem[0].T < 2.2) s.horn(); continue; }
    if (!safe.length || safe.includes(s.lane) || s.time < nextAct) continue;
    const goal = safe.reduce((a, b) => (Math.abs(b - s.lane) < Math.abs(a - s.lane) ? b : a));
    const dir = Math.sign(goal - s.lane);
    if (s.npcs.some((n) => !n.free && Math.abs(n.d) < n.hl + 2.6 && Math.abs(n.x - LX[s.lane + dir]) < 1.75)) continue; // car right beside us
    s.move(dir); nextAct = s.time + 0.12 + (mode === 'human' ? delay * 0.2 : 0);
  }
  return { s, over: s.over, won: s.won, clean: !s.over && !hits && !bumps, time: s.time, bumps, hits, why: s.over?.habit ?? first };
}

const [part, a1, a2, a3] = process.argv.slice(2);
let bad = 0;
const said = new Set();
const need = (ok, msg) => { if (!ok) { bad++; if (!said.has(msg)) console.log('  FAIL', msg); said.add(msg); } };
const pct = (n, of) => `${Math.round((100 * n) / of)}%`;
const LV = DESTS.map((d) => d.level), AT = [4, 8, 12, 16];
const PLAYERS = [['slow', 700, 0.2], ['casual', 600, 0.17], ['average', 500, 0.15], ['good', 350, 0.1], ['sharp', 250, 0.05], ['improving', 0, 0]]; // improving: 700 ms on level 1 to 350 ms on level 16
const who = (i, l) => { const [, ms, slip] = PLAYERS[i], k = (l - 1) / 15; return ms ? [ms, slip] : [700 - 350 * k, 0.2 - 0.1 * k]; }; // reaction ms, misread rate
if (!part || part === 'only') {
  let jobs = [];
  for (let i = 0; i < 9; i++) jobs.push(['A', i]);
  for (const l of LV) jobs.push(['B', 300, l]);
  for (const l of LV.slice(0, 12)) jobs.push(['B', 400, l]);
  for (const l of [6, 11, 16]) jobs.push(['K', l]);
  jobs.push(['G'], ['U'], ['O']);
  for (const l of [1, 8, 12, 16]) for (const i of [2, 3]) jobs.push(['N', i, l]);
  for (const m of ['idle', 'trust']) for (const l of m === 'idle' ? [1, 2, 3, 8, 16] : [1, 8, 16]) jobs.push(['C', m, l]);
  PLAYERS.forEach((_, i) => { for (const l of LV) jobs.push(['P', i, l]); });
  jobs.push(['X'], ['R'], ['F', 'fps'], ['F', 'mess'], ['F', 'ease'], ['F', 'boost'], ['F', 'avoid']); jobs.push(['I'], ['T'], ['M'], ['E'], ['L']);
  if (part === 'only') jobs = jobs.filter((j) => a1.includes(j[0]));
  const out = []; let k = 0;
  const lane = async () => { while (k < jobs.length) { const i = k++; await new Promise((done) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...jobs[i].map(String)]); let t = '';
    c.stdout.on('data', (d) => (t += d)); c.stderr.on('data', (d) => (t += d));
    c.on('close', (code) => { out[i] = t.trimEnd(); if (code) bad++; done(); }); }); } };
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, lane));
  console.log('A each habit alone (level 4/8/12/16). B whole trips, perfect reader with late reactions. C arrival by belief. I what each level teaches.\nT pacing. M motorbikes. E events, edge cases. L 30 min in one leg. P arrival rate per level, human-like. K low energy and each booster, perfect reader. G food stops. N never eats. U the five fakes.');
  const get = (k) => out.filter((_, i) => jobs[i][0] === k);
  console.log(out.filter((_, i) => !'PN'.includes(jobs[i][0])).join('\n'));
  const p = get('P').map(Number), nn = get('N').map(Number);
  if (nn.length) { console.log('N never eats: ' + [1, 8, 12, 16].map((l, i) => `level ${l} average ${Math.round(nn[i * 2] * 100)}% good ${Math.round(nn[i * 2 + 1] * 100)}%`).join(', '));
    if (p.length) { need(nn[2] < p[32 + 7] - 0.1, 'level 8: skipping food should hurt'); need(nn[7] < p[48 + 15] - 0.15, 'level 16: skipping food should hurt'); } }
  if (p.length) {
    console.log('P level  ' + PLAYERS.map(([n, ms]) => `${n} ${ms || '700-350'}ms`.padEnd(15)).join(''));
    const at = (i, l) => p[i * 16 + l - 1];
    for (const l of LV) console.log('P', String(l).padStart(2), DESTS[l - 1].id.padEnd(12), ...PLAYERS.map((_, i) => `${Math.round(at(i, l) * 100)}%`.padEnd(14)));
    for (const l of [1, 2, 3]) need(at(0, l) >= 0.5, 'levels 1-3: slow should arrive every second try'); [87, 91, 96, 98, 92, 84, 79, 73, 72, 69, 58, 54, 54, 46, 39, 34].forEach((t, i) => need(Math.abs(at(2, i + 1) * 100 - t) <= 8, `level ${i + 1}: average should arrive about ${t}%`)); // measured on 500 trips a level
    need(at(0, 7) >= 0.12, 'level 7: slow should get there in several tries'); need(at(3, 16) >= 0.6, 'level 16: a good human should be able to win');
    PLAYERS.forEach(([n], i) => LV.slice(1).forEach((l) => { need(at(i, l) <= at(i, l - 1) + (n === 'average' ? 0.12 : 0.35), `${n}: level ${l} easier than ${l - 1}`); need(at(i, l) >= at(i, l - 1) - (n === 'average' ? 0.15 : 0.4), `${n}: spike at level ${l}`); }));
  }
  console.log(bad ? `FAILED: ${bad} part(s)` : 'ALL PASS');
} else if (part === 'A') {
  [...HABITS, 'proper', 'block'].filter((_, i) => i % 9 === +a1).forEach((h) => {
    const row = [];
    for (const level of AT) {
      let fail = 0; for (let seed = 1; seed <= 40; seed++) if (!play({ seed, level, energy: 100, opt: { only: h, pin: 1 + (seed % (trip(level, seed).legs.length - 1)) }, secs: 60 }).clean) fail++;
      row.push(`${fail}/40`); bad += fail;
    }
    console.log('A', h.padEnd(9), 'fails', row.join('  '));
  });
} else if (part === 'B') {
  const why = {}, t = []; let ok = 0;
  for (let seed = 1; seed <= 40; seed++) { const r = play({ seed, level: +a2, delay: a1 / 1000 }); t.push(r.time); if (r.clean && r.won) ok++; else why[r.why] = (why[r.why] || 0) + 1; }
  console.log(`B ${a1}ms level ${a2}: ${ok}/40 arrive untouched, ${med(t).toFixed(0)}s`, JSON.stringify(why)); bad += 40 - ok;
} else if (part === 'C') {
  let w = 0; const t = []; for (let seed = 1; seed <= 60; seed++) { const r = play({ seed, level: +a2, mode: a1 }); t.push(r.s.S / r.s.trip.total); if (r.won) w++; }
  if (a1 === 'idle') need(w <= (+a2 === 1 ? 2 : 0), `never steering arrives at level ${a2}`);
  console.log(`C ${a1.padEnd(5)} level ${a2}: arrives ${Math.round(w / 0.6)}%, gets ${Math.round(med(t) * 100)}% of the way`);
} else if (part === 'P' || part === 'N') {
  const [ms, slip] = who(+a1, +a2), n = +process.env.SEEDS || (part === 'N' ? 80 : { 2: 250, 4: 30, 5: 120 }[a1] || 60); if (process.env.HARD) HARD[a2 - 1] = +process.env.HARD; let won = 0; const why = {};
  for (let seed = 1; seed <= n; seed++) { const r = play({ seed, level: +a2, mode: 'human', delay: ms / 1000, slip, eat: part === 'P', onEvent: (e) => { if (e.type === 'hit') why[e.habit] = (why[e.habit] || 0) + 1; } }); if (r.won) won++; }
  if (process.env.V) console.error(JSON.stringify(why));
  console.log(won / n);
} else if (part === 'K') { // perfect reader, 300 ms, never touched: stuck on low energy, or with a booster that never runs out
  const row = [], n = 25;
  for (const o of [{ energy: 15 }, { boost: 'calm' }, { boost: 'horn' }, { energy: 15, boost: 'calm' }]) { let ok = 0; const why = {}; for (let seed = 1; seed <= n; seed++) { const r = play({ seed, level: +a1, ...o }); if (r.won && r.clean) ok++; else why[r.why] = (why[r.why] || 0) + 1; } row.push(`${Object.values(o).join('+')} ${ok}/${n}${ok < n ? JSON.stringify(why) : ''}`); bad += n - ok; }
  // turbo comes and goes: hits while it lasts, or before you've had a second to look, would be unfair
  let turbo = 0, ok = 0;
  for (let seed = 1; seed <= n; seed++) { let end = -9, on = false; const r = play({ seed, level: +a1, watch: (s) => { if (Math.floor(s.time) % 12 === 5 && !s.boosts.turbo && !s.parking && !s.stopping && s.time - end > 5) { s.boosts.turbo = 4; on = true; } if (on && !s.boosts.turbo) { on = false; end = s.time; } }, onEvent: (e, s) => { if (['hit', 'bump', 'over'].includes(e.type) && (s.boosts.turbo > 0 || s.time - end < 1)) turbo++; } }); if (r.won && r.clean) ok++; }
  row.push(`turbo ${ok}/${n}`); bad += turbo + n - ok;
  console.log(`K level ${a1} untouched:`, row.join(', '));
} else if (part === 'U') { // fakes: quiet until you are close, never over the line, all five really different, and holding your lane is always right
  const kinds = {}, order = []; let real = 9, hold = 0, all = 0;
  for (const level of [2, 8, 16]) for (let seed = 1; seed <= 30; seed++) {
    const seen = new Set(), done = new Map(); const r = play({ seed, level, energy: 100, opt: { only: 'fake', pin: 1 }, secs: 60, watch: (s) => { for (const n of s.npcs) if (n.role === 'fake') {
      const lane = (n.t - n.L) * (n.x - (n.L - 1) * 3.2), k = (kinds[n.act] ??= { n: 0, start: [], metres: [], peak: 0, back: 0, nose: 0, brake: 0, blink: 0 });
      if (!seen.has(n.id)) { seen.add(n.id); k.n++; order.push(n.act); }
      const still = Math.abs(lane) < 1e-6 && !n.yaw && !n.blink && !n.brake; if (n.T > 2.11) need(still, `${n.act} gives himself away early`);
      if (!still && !done.has(n.id)) { done.set(n.id, 1); k.start.push(n.T); k.metres.push(n.d - n.hl - 1.75); }
      k.peak = Math.max(k.peak, lane + n.hw - 1.6); k.back = Math.min(k.back, lane); k.nose = Math.max(k.nose, Math.abs(n.yaw)); if (n.brake) k.brake = 1; if (n.blink) k.blink = 1;
      if (n.T <= 0.3) need(Math.abs(lane) < 0.01, `${n.act} is not back in his lane`);
    } } }); all++; if (r.clean) hold++;
  }
  for (const [a, k] of Object.entries(kinds)) console.log('U', a.padEnd(6), `${k.n} seen, starts ${Math.min(...k.start).toFixed(2)} to ${Math.max(...k.start).toFixed(2)} s ahead (${Math.min(...k.metres).toFixed(0)} to ${Math.max(...k.metres).toFixed(0)} m), tyres ${k.peak.toFixed(2)} m on the line, other way ${(-k.back).toFixed(2)} m, nose ${k.nose.toFixed(2)}, brake ${k.brake}, blinker ${k.blink}`);
  let twice = 0; order.forEach((a, i) => { if (i && a === order[i - 1]) twice++; }); console.log(`U drove through untouched ${hold}/${all}`);
  need(Object.keys(kinds).length === 5 && Object.values(kinds).every((k) => k.n > 20), 'not five fakes'); need(Object.values(kinds).every((k) => k.peak <= 0.121), 'a fake crosses the line'); need(hold === all, 'a fake cost a perfect reader something');
} else if (part === 'O') { // bumpy patches: they slow the car a bit and do nothing else
  let n = 0, secs = [], slow = [], lost = 0; const per = [];
  for (const d of DESTS) for (let seed = 1; seed <= 60; seed++) {
    const t = trip(d.level, seed); (per[d.level - 1] ??= []).push(t.bumps.length); need(t.bumps.length > 0, `level ${d.level} seed ${seed}: no bumpy road`);
    for (const b of t.bumps) need(t.total - b.S > 230 && !t.stops.some((q) => b.S > q.S - 150 && b.S < q.S + 30) && b.S >= t.legs[1].start, `badly placed patch, level ${d.level}`);
    if (seed > 6) continue;
    let e0 = null, in0 = null;
    const r = play({ seed, level: d.level, watch: (s) => {
      if (s.rough && !in0) { in0 = s.time; n++; } if (!s.rough && in0) { secs.push(s.time - in0); in0 = null; }
      if (s.rough) { slow.push(s.v / s.cruise); if (e0 !== null && !s.events.some((e) => ['hit', 'bump', 'eat'].includes(e.type))) lost = Math.max(lost, e0 - s.energy); } e0 = s.energy; } });
    need(r.clean && r.won, `level ${d.level} seed ${seed}: hurt on a trip with bumpy road (${r.why})`);
  }
  console.log(`O ${n} bumpy patches driven, ${per.map((a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)).join(' ')} a trip by level. Each lasts ${med(secs).toFixed(1)}s, braking included, speed down to ${Math.round(Math.min(...slow) * 100)}%, most energy lost in a step ${lost.toFixed(3)}`);
  need(n > 200 && lost < 0.02 && Math.min(...slow) > 0.38 && med(secs) < 2.5, 'bumpy road does more than slow you');
} else if (part === 'G') { // food stops
  const NO = NOPORK;
  for (const d of DESTS) for (let seed = 1; seed <= 200; seed++) {
    const a = trip(d.level, seed), b = makeTrip({ dest: d.id, seed, avoid: NO }); need(a.stops.length === b.stops.length && !b.stops.some((q) => NO.includes(q.food)) && b.legs.at(-1).zone === d.zone && b.total <= a.total * 1.2, `avoid list, level ${d.level}`);
    for (const t of [a, b]) t.stops.forEach((q, i) => need(t.total - q.S >= 250 && (!i || q.S - t.stops[i - 1].S >= 350), `stops too close, level ${d.level}`));
  }
  let n = 0, got = 0, crossed = 0, skipOk = 0, secs = []; const per = [];
  for (const d of DESTS) for (let seed = 1; seed <= 12; seed++) {
    const t = trip(d.level, seed); per[d.level - 1] = t.stops.length;
    for (const q of t.stops) { const l = t.legs.find((k) => q.S >= k.start && q.S < k.start + k.len); need(l.zone === q.zone && q.zone !== 'bridge' && q.S - l.start >= 150 && t.total - q.S >= 150, 'badly placed stop'); }
    let e0 = null, t0 = 0;
    const r = play({ seed, level: d.level, watch: (s) => { // energy only ever moves by the rules
      if (e0 !== null) { const de = s.energy - e0, up = s.events.filter((e) => e.type === 'eat').reduce((a, e) => a + e.stop.energy, 0), down = s.events.filter((e) => ['hit', 'bump'].includes(e.type)).reduce((a, e) => a + e.lost, 0); need(de <= up + 1e-6 && de >= Math.min(up, 130 - e0 > 0 ? up : 0) - down - 0.0101 - (e0 + up > 130 ? up : 0) && s.energy <= 130 && s.energy >= 0, `energy jumped ${de.toFixed(2)}`); } e0 = s.energy;
      if (s.stopping) for (const v of s.npcs) if (v.role !== 'leave' && Math.abs(v.d) < v.hl + 1.75 && Math.abs(v.x - s.x) < v.hw + 0.8) need(false, `level ${d.level}: ${v.role} at the stall`); },
      onEvent: (e, s) => { if (e.type === 'stop') t0 = s.time; if (e.type === 'go') secs.push(s.time - t0); } });
    n += t.stops.length; got += r.s.eaten.length; need(r.clean && r.won, `level ${d.level} seed ${seed}: going for food cost a hit (${r.why})`);
    // from the far right lane, seeing it 300 ms late, there is still time to cross over
    const u = play({ seed, level: d.level, delay: 0.3, watch: (s) => { const q = s.nextStop(); if (q && !s.stopping && Math.abs(q.S - s.S - s.quietLen(q)) < 0.6 && !s.over) { s.lane = 2; s.x = 3.2; } } }); crossed += u.s.eaten.length;
    const v = play({ seed, level: d.level, eat: false }); if (!v.s.eaten.length && v.clean && v.won) skipOk++;
  }
  console.log(`G stops per trip by level ${per.join(' ')}. Eaten ${got}/${n}, from the far lane ${crossed}/${n}, skipped cleanly ${skipOk}/192 trips. A stop takes ${med(secs).toFixed(1)}s`);
  need(got === n && crossed === n, 'a stop could not be reached'); need(skipOk === 192, 'could not drive past');
} else if (part === 'I') { // every level teaches its one new thing early, and shows nothing from later levels
  const WHAT = { trishaw: 'trishaw' }, row = [];
  for (const d of DESTS) {
    const when = [];
    for (let seed = 1; seed <= 20; seed++) {
      let first = null;
      play({ seed, level: d.level, onEvent: (e, s) => { if (e.type === 'intro' && first === null) { first = s.S / s.trip.total; need(e.what === d.intro, `level ${d.level} teaches ${e.what}`); }
        if (e.type === 'act') need(DESTS.findIndex((q) => q.intro === e.habit || q.also === e.habit) < d.level, `${e.habit} too early, level ${d.level}`); },
      watch: (s) => { for (const n of s.npcs) if (WHAT[n.model]) { const l = DESTS.find((q) => q.intro === WHAT[n.model]).level; need(d.level >= l, `${n.model} too early, level ${d.level}`); } else if (d.level === 1) need(!['bus', 'lorry'].includes(n.model), 'level 1 has no buses or lorries'); } });
      need(first !== null, `level ${d.level}: nothing taught`); when.push(first ?? 1);
    }
    need(med(when) < 0.34, `level ${d.level}: ${d.intro} comes late`); row.push(`${d.level} ${d.intro} ${Math.round(med(when) * 100)}%`);
  }
  console.log('I first met at (% of the trip):', row.join(', '));
} else if (part === 'T') {
  const wrong = new Set(), secs = [], pats = [], dense = []; let sets = 0, setOk = 0, close = 0, late = 0, abreast = 0, lull = 0; const lulls = [];
  for (const level of LV) {
    const t = [], cnt = [];
    for (let seed = 1; seed <= 12; seed++) {
      const ids = new Set(), ps = new Set();
      let busyAt = 0, parkAt = 0;
      const r = play({ seed, level, watch: (s) => {
        // never a vehicle in each of the three lanes at once, level with each other
        const v = s.npcs.filter((n) => !n.free && n.d > 2 && n.d < 70), mid = v.filter((n) => Math.abs(n.x) < 0.6);
        if (mid.some((m) => [-1, 1].every((q) => v.some((n) => Math.abs(n.d - m.d) < 5 && Math.abs(n.x - q * LX[2]) < 0.6)))) abreast++;
        if (s.parking) parkAt ||= s.time; else if (s.npcs.some((n) => (!n.free || n.role === 'gas' || n.role === 'beam') && n.d > -3 && n.d < 4)) busyAt = s.time;
        for (const p of s.patterns) ps.add(p.id); for (const v of s.npcs) if (!ids.has(v.id)) { ids.add(v.id); const q = stageAt(s.S + v.d); if (['trishaw', 'bicycle'].includes(v.model) && q.stage.zone === 'bridge' && q.left > 30) wrong.add(v.model); } if (s.S > s.trip.total - 45) for (const v of s.npcs) if (!v.free && v.d > 0) late++; },
        onEvent: (e, s) => { if (e.type === 'set' && e.phase === 'end') { sets++; if (stageAt(s.S).index === e.stage) setOk++; }
          if (e.type === 'act' && ['gostan', 'hog', 'snake', 'door', 'cross'].includes(e.habit) && stageAt(s.S).stage.zone === 'bridge' && stageAt(s.S).left > 150) wrong.add(e.habit); } });
      if (r.won) { lulls.push(parkAt - busyAt); lull = Math.max(lull, parkAt - busyAt); }
      t.push(r.time); cnt.push(ids.size);
      const u = play({ seed, level, mode: 'human', delay: 0.5, }); close += u.s.closes;
    }
    secs.push(Math.round(med(t))); dense.push(Math.round((60 * med(cnt)) / med(t)));
  }
  console.log(`T trip seconds by level: ${secs.join(' ')}\nT vehicles met per minute: ${dense.join(' ')}`);
  console.log(`T set pieces finished in their own leg ${setOk}/${sets}. Per trip, average player: ${(close / 192).toFixed(1)} close calls`);
  need(!wrong.size, 'wrong on the bridge: ' + [...wrong]); need(secs[0] >= 50 && secs[0] <= 70 && secs[15] >= 115 && secs[15] <= 145, 'trip length'); need(!late, 'traffic at the parking space'); need(!abreast, 'three vehicles across all three lanes'); need(lull <= 4 && med(lulls) <= 2.6, `empty road before the destination: usual ${med(lulls).toFixed(1)} s, longest ${lull.toFixed(1)} s`);
  console.log(`T empty road before the car pulls over: usual ${med(lulls).toFixed(1)} s, longest ${lull.toFixed(1)} s. Three abreast: ${abreast} frames`); need(setOk / sets > 0.9, 'set piece timing');
} else if (part === 'E') {
  for (let seed = 1; seed <= 300; seed++) { // clumsy lane-spam: awkward crashes anywhere, including right before arrival
    const r = rng(seed), s = new Sim({ trip: trip(1 + (seed % 16), seed), seed, startS: seed % 3 ? trip(1 + (seed % 16), seed).total - 600 : 0 }); let arrive = 0, over = 0, stop = 0;
    s.energy = seed % 2 ? 100 : 1e4; let prevHit = -9;
    while (s.time < 400 && stop < 60) {
      if (r() < 0.05) s.move(r() < 0.5 ? -1 : 1); if (r() < 0.01) s.brake(); if (r() < 0.02) s.horn(); s.step(DT);
      for (const e of s.events) {
        if (e.type === 'hit' || e.type === 'bump') { need(s.time - prevHit > 2.5, 'less than 2.5 s between two charges'); prevHit = s.time; }
        if (e.type === 'arrive') arrive++; if (e.type === 'over') over++;
      }
      s.events.length = 0; if (s.over || s.won) stop++;
      if (s.parking && !s.won) for (const n of s.npcs) if (Math.abs(n.d) < n.hl + 1.75 && Math.abs(n.x - s.x) < n.hw + 0.8) need(false, `seed ${seed}: ${n.role} in the parking space`);
      for (const k of ['S', 'F', 'x', 'v']) if (!Number.isFinite(s[k])) throw new Error('bad ' + k);
    }
    need(arrive + over === 1 && s.won === !!arrive && !!s.over === !!over, `seed ${seed}: trip must end once (arrive ${arrive}, over ${over})`);
    if (s.won) need(s.v === 0 && s.S === s.trip.total && Math.abs(s.x + 4.1) < 0.1, `seed ${seed}: not parked, x ${s.x.toFixed(2)}`); else need(s.over && (s.energy === 0 || s.over.cause === 'police'), 'over with energy left');
  }
  const a = JSON.stringify(play({ seed: 5, mode: 'human' }).time); need(a === JSON.stringify(play({ seed: 5, mode: 'human' }).time), 'not deterministic');
  for (const d of DESTS) for (let seed = 0; seed < 50; seed++) { const t = makeTrip({ dest: d.id, seed }), z = t.legs.map((l) => l.zone); need(z[0] === 'bridge' && z.at(-1) === d.zone && new Set(z).size === z.length && t.legs.every((l) => l.len % 96 === 0 && l.len > 0), 'bad trip'); setTrip(t); for (let S = 0; S <= t.total + 50; S += 50) { const a = levelAt(S); need(Object.keys(a.mix).length && Number.isFinite(a.speed + a.h + a.breath), 'bad level'); } }
  console.log('E 300 chaotic trips: every one ends exactly once, parked at the door or out of energy');
} else if (part === 'L') {
  let most = [0, 0, 0];
  const r = play({ seed: 1, energy: 100, opt: { pin: 3 }, secs: 1800, delay: 0.25, watch: (s) => { most = [Math.max(most[0], s.npcs.length), Math.max(most[1], s.items.length), Math.max(most[2], s.patterns.length)]; for (const n of s.npcs) if (!Number.isFinite(n.x + n.d + n.yaw + n.roll)) throw new Error('bad npc'); } });
  console.log(`L ${r.time.toFixed(0)}s: most npcs ${most[0]}, items ${most[1]}, patterns ${most[2]}`); need(r.clean && most[0] < 60 && most[1] < 20 && most[2] < 25, 'long run');
} else if (part === 'X') { // someone crossing, rows of parked cars, and what a collision costs
  const LVX = [8, 12, 16], n = 40, row = [];
  const alone = (level, seed, act, opt = {}) => { // one habit on repeat for 40 s; act() is called every step with the person ahead
    const s = new Sim({ trip: trip(level, seed), seed, only: 'cross', pin: 1 + (seed % 3) }), st = { read: 0, met: 0 }; s.lane = s.fromLane = seed % 3; s.x = LX[s.lane];
    while (s.time < 40 && !s.over) { s.energy = opt.energy || 100; if (opt.boost) s.boosts[opt.boost] = 2; s.step(DT); for (const e of s.events) { if (e.type === 'read') st.read++; if (e.type === 'act') st.met++; if (e.type === 'hit' || e.type === 'bump') need(false, 'cross: ordinary hit'); } s.events.length = 0;
      const w = s.npcs.find((v) => v.model === 'person' && v.d > 0 && v.role === 'cross'); if (w) { if (w.state === 'go') w.since ??= s.time; act(s, w); } }
    return { s, ...st };
  };
  for (const level of LVX) {
    const res = { brake: 0, 'brake early': 0, 'horn then lane': 0, nothing: 0, shield: 0, turbo: 0 }; let met = 0;
    for (let seed = 1; seed <= n; seed++) {
      const late = (s, w) => w.since !== undefined && s.time - w.since > 0.3;
      let a = alone(level, seed, (s, w) => { if (late(s, w)) s.brake(); }); if (!s0(a)) res.brake++; met += a.met;
      a = alone(level, seed, (s, w) => { if (late(s, w)) s.brake(); }, { energy: 15 }); need(!a.s.over, `level ${level}: braking not enough when tired`);
      for (const boost of ['calm', 'turbo']) { a = alone(level, seed, (s, w) => { if (late(s, w)) s.brake(); }, { boost }); need(!a.s.over, `level ${level}: braking not enough with ${boost}`); }
      const go = (s, w) => { const p = s.pat(w.p); if (late(s, w) && p && p.safe.length && !p.safe.includes(s.lane) && s.lane === s.fromLaneSeen) s.move(Math.sign(p.safe.reduce((x, y) => (Math.abs(y - s.lane) < Math.abs(x - s.lane) ? y : x)) - s.lane)); s.fromLaneSeen = s.lane; };
      a = alone(level, seed, (s, w) => { if (w.T < 3) s.brake(); if (w.since && s.time - w.since > 0.3) go(s, w); }); if (!s0(a)) res['brake early']++;
      a = alone(level, seed, (s, w) => { if (w.since && !w.honk) { w.honk = 1; s.horn(); } go(s, w); }); if (!s0(a)) res['horn then lane']++;
      a = alone(level, seed, () => {}); if (s0(a)) res.nothing++; need(a.s.over?.cause === 'police' && a.s.over.n.state === 'sit' && a.s.energy > 90, 'police');
      a = alone(level, seed, () => {}, { boost: 'shield' }); if (s0(a)) res.shield++; a = alone(level, seed, () => {}, { boost: 'turbo' }); if (s0(a)) res.turbo++;
    }
    for (const k of ['brake', 'brake early', 'horn then lane', 'nothing', 'shield', 'turbo']) need(res[k] === n, `level ${level}: ${k} ${res[k]}/${n}`);
    row.push(`level ${level} ${JSON.stringify(res)}`);
  }
  function s0(a) { return !!a.s.over; }
  console.log(`X of ${n}. brake / brake early / horn then lane = nobody hit; nothing / shield / turbo = police:\n  ` + row.join('\n  '));
  let walk = 0, slide = 0, seen = 9, near = 999, through = 0, two = 0, still = 0, drift = 0; const per = {}, by = {};
  for (const level of LV) for (let seed = 1; seed <= 16; seed++) {
    const first = new Map(), prev = new Map(), cnt = { double: new Set(), cross: new Set(), stroll: new Set() };
    const w = play({ seed, level, mode: seed % 2 ? 'read' : 'human', delay: 0.3, watch: (s) => {
      const ppl = s.npcs.filter((v) => v.role === 'cross' && v.d > 0); if (ppl.length > 1) two++;
      for (const v of s.npcs) if (v.still && !v.free) {
        cnt[v.role].add(v.p); const S = s.S + v.d, z = stageAt(S).stage.zone; if (v.d > 0 && v.d < 70 && z === 'bridge') need(false, v.role + ' on the bridge');
        if (v.role === 'cross') { if (!first.has(v.id)) first.set(v.id, s.time); if (v.d < 4 && v.d > 0 && first.get(v.id) > 0) { seen = Math.min(seen, s.time - first.get(v.id)); first.set(v.id, -1); } for (const q of s.trip.stops) near = Math.min(near, Math.abs(q.S - S)); }
        if (v.role === 'stroll') { const q = prev.get(v.id); if (q !== undefined && v.d > 0 && v.d < 60 && s.gostanT <= 0) { walk++; if (S - q < -0.02 || S - q > 0.045) slide++; }; if (v.d > 0 && v.d < 30) need(Math.abs(v.x - LX[v.L]) < 0.85, 'a tour group leaves its lane'); }
        else if (prev.has(v.id) && v.d > 0 && v.d < 60 && s.gostanT <= 0) { still++; if (Math.abs(S - prev.get(v.id)) > 0.02) drift++; } prev.set(v.id, S);
        for (const o of s.npcs) if (o !== v && o.d > -3 && o.d < 90 && Math.abs(o.d - v.d) < o.hl + v.hl && Math.abs(o.x - v.x) < o.hw + v.hw) { through++; const k = `${v.role}/${o.role}`; by[k] = (by[k] || 0) + 1; }
      } } });
    for (const k in cnt) (per[k] ??= {})[DESTS[level - 1].tier] = ((per[k][DESTS[level - 1].tier] || 0) + cnt[k].size / 64);
  }
  console.log(`X in whole trips: a person is on show ${seen.toFixed(1)} s or more before you reach them, never closer than ${near.toFixed(0)} m to a stall. Moved while standing still ${drift}/${still} steps. Overlaps with traffic ${through} ${JSON.stringify(by)}`);
  console.log('X per trip:', Object.entries(per).map(([k, v]) => `${k} ` + Object.entries(v).map(([t, c]) => `${t} ${c.toFixed(1)}`).join(' ')).join(', '));
  need(seen >= 2.2 && near >= 60 && !two, 'crossing rules'); need(!per.double.easy && !per.cross.easy, 'too early'); need(through === 0, 'someone drives through a parked car or a person'); need(drift < still * 0.01, 'parked things move'); need(walk > 5000 && slide < walk * 0.001, 'a tour group slides instead of walking'); need(per.stroll.easy > 0.4 && per.stroll.siao < 3, 'tour groups: too few or too many');
  for (const level of [2, 8, 16]) for (let seed = 1; seed <= 30; seed++) { // tour groups: seeing them 300 ms late is fine in any state, running into one ends the trip
    const run = (act, boost, energy = 100) => { const s = new Sim({ trip: trip(level, seed), seed, only: 'stroll', pin: 1 }); if (boost) s.boosts[boost] = 2; let met = 0, id = -1, t0 = 0, at = 0;
      while (s.time < 25 && !s.over) { s.energy = energy; if (boost) s.boosts[boost] = 2; const p = s.patterns.find((q) => !q.done); if (p && p.id !== id && (p.contact - s.F) / s.cN < 4) { id = p.id; t0 = s.time; met++; } if (act && p?.id === id && s.time - t0 > 0.3 && !p.safe.includes(s.lane) && s.time > at) { s.move(Math.sign(p.safe.reduce((a, b) => (Math.abs(b - s.lane) < Math.abs(a - s.lane) ? b : a)) - s.lane)); at = s.time + 0.2; } s.step(DT); s.events.length = 0; } return { s, met }; };
    for (const b of [null, 'turbo', 'calm']) { const r = run(true, b); need(!r.s.over && r.met > 4, `level ${level}: tour group not fair ${b || ''}`); } need(!run(true, null, 15).s.over, 'tour group not fair when tired');
    const r = run(false); need(level < 5 || !r.s.over || (r.s.over.cause === 'police' && r.s.over.habit === 'stroll'), 'tour group without police');
  }
  let min = 9, prac = 0; // a flashing Myvi and you, whatever you do; and no food stops in practice
  for (const what of ['highbeam', 'gas']) for (let seed = 1; seed <= 60; seed++) { const r = rng(seed), s = new Sim({ trip: trip(13 + (seed % 4), seed), seed, only: what }); if (s.nextStop()) prac++;
    while (s.time < 40 && !s.over && !s.won) { s.energy = 100; if (seed % 3 && r() < 0.03) s.move(r() < 0.5 ? -1 : 1); if (seed % 3 === 2 && r() < 0.02) s.brake(); s.step(DT); if (s.stopping) prac++; for (const v of s.npcs) if (v.role === 'beam' && v.state === 'pass') min = Math.min(min, Math.max(Math.abs(v.x - s.x) - v.hw - 0.8, Math.abs(v.d) - v.hl - 1.75)); s.events.length = 0; } }
  console.log(`X a flashing car never gets closer than ${min.toFixed(2)} m while passing`); need(min > -0.01, 'high beam drives through you'); need(!prac, 'food stop in practice');
  const cost = [1, 5, 9, 13].map((level) => { const s = new Sim({ trip: trip(level, 1), seed: 1 }); let k = 0; while (!s.over) { s.hurt('crash', { p: -1 }, 'block'); if (!s.over) { k++; need(s.invul - s.gostanT >= 2.5, 'protection'); } } return k; });
  console.log('X collisions survived from full energy (easy, medium, hard, very hard):', cost.join(' ')); need(cost[0] === 4 && cost[1] === 4 && cost[2] === 3 && cost[3] === 3, 'collision cost');
} else if (part === 'R') { // rhythm: gaps, set pieces, the end of the trip, food at the right time
  const gap = [], sets = [], hungry = [], tired = [], first = []; let none = 0;
  for (const level of LV) {
    let worst = 0, set = 0, at = [], low = 0, time = 0;
    for (let seed = 1; seed <= 20; seed++) {
      let busy = 0, mine = 0, ate = 0;
      const r = play({ seed, level, watch: (s) => { if (s.stopping) busy += DT; const on = s.patterns.some((p) => s.F >= p.contact - (p.still ? 3 * s.cN : 1) && s.F <= p.exit + 1) || s.npcs.some((n) => n.role === 'gas' || n.role === 'beam'); if (on || s.trip.total - s.S < 100) busy = s.time; else if (s.time > 6) worst = Math.max(worst, s.time - busy); },
        onEvent: (e, s) => { if (e.type === 'set' && e.phase === 'end') mine++; } }); if (!mine) none++; set += mine;
      play({ seed, level, mode: 'human', delay: 0.5, slip: 0.15, onEvent: (e) => { if (e.type === 'eat') at.push(e.energy - e.stop.energy); }, watch: (s) => { time++; if (s.low) low++; } });
    }
    gap.push(worst.toFixed(1)); sets.push((set / 20).toFixed(1)); hungry.push(Math.round(med(at))); tired.push(Math.round((100 * low) / time));
    if (level > 3) need(worst <= 6, `level ${level}: ${worst.toFixed(1)} s with nothing happening`);
  }
  console.log(`R longest quiet stretch, seconds: ${gap.join(' ')}\nR set pieces per trip: ${sets.join(' ')}\nR energy when the food arrives, average player: ${hungry.join(' ')}\nR % of the time tired, average player: ${tired.join(' ')}`); need(!none, `${none} trips without a set piece`);
} else if (part === 'F') {
  if (a1 === 'fps') { // the page never steps longer than 1/60 s; players act once per frame
    const rows = [['144 fps', (s) => s.step(1 / 144)], ['30 fps', (s) => { s.step(DT); if (!s.over && !s.won) s.step(DT); }], ['uneven', (s) => s.step(0.001 + ((s.time * 7919) % 1) * 0.0157)]].map(([k, paced]) => { let ok = 0, n = 0; for (const level of [4, 8, 12, 16]) for (let seed = 1; seed <= 12; seed++) { const r = play({ seed, level, paced }); n++; if (r.clean && r.won) ok++; } need(ok === n, `${k}: ${n - ok} trips not clean`); return `${k} ${ok}/${n}`; });
    const p = [(s) => s.step(1 / 144), null, (s) => { s.step(DT); if (!s.over && !s.won) s.step(DT); }].map((paced) => { let w = 0; for (let seed = 1; seed <= 150; seed++) if (play({ seed, level: 12, mode: 'human', delay: 0.4, slip: 0.12, paced }).won) w++; return w / 150; });
    console.log(`F untouched reader: ${rows.join(', ')}. 400 ms player on level 12 at 144 / 60 / 30 fps: ${p.map((x) => Math.round(x * 100) + '%').join(' ')}`); need(Math.max(...p) - Math.min(...p) < 0.13, 'frame rate changes the difficulty');
  } else if (a1 === 'mess') { // every button and booster at once, everywhere, with people crossing, food and parking in between
    let police = 0, ate = 0, won = 0, turboHit = 0, n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const level = 6 + (seed % 11), r = rng(seed * 31), s = new Sim({ trip: trip(level, seed), seed }); let ends = 0, prev = 1e9; n++;
      while (s.time < 300 && !s.over && !s.won) {
        if (r() < 0.03) s.move(r() < 0.6 ? -1 : 1); if (r() < 0.03) s.brake(); if (r() < 0.04) s.horn(); if (r() < 0.004) s.boosts[['turbo', 'calm', 'minds', 'horn', 'shield'][Math.floor(r() * 5)]] = 3; if (r() < 0.002) s.energy = 12; if (r() < 0.003) s.energy = 130;
        const turbo = s.boosts.turbo > 0; s.step(DT);
        for (const e of s.events) { if (e.type === 'over') { ends++; if (e.cause === 'police') { police++; if (turbo) turboHit++; need(!s.stopping && !s.parking && s.gostanT <= 0, 'police while stopped'); } } if (e.type === 'eat') ate++; } s.events.length = 0;
        for (const k of ['S', 'F', 'x', 'v', 'energy']) if (!Number.isFinite(s[k])) throw new Error('bad ' + k); need(s.energy >= 0 && s.energy <= 130 && s.lane >= 0 && s.lane <= 2, 'out of range');
        if (s.stopping || s.parking) for (const v of s.npcs) if (v.role !== 'leave' && v.role !== 'split' && Math.abs(v.d) < v.hl + 1.75 && Math.abs(v.x - s.x) < v.hw + 0.8) need(false, `${v.role} on top of a stopped car`);
      }
      if (s.won) won++; need(ends + (s.won ? 1 : 0) === 1, `seed ${seed}: did not end once`);
    }
    console.log(`F everything at once: ${n} trips, each ends once. ${won} arrive, ${police} police (${turboHit} on turbo), ${ate} meals`); need(police > 0 && ate > 50, 'too tame');
  } else if (a1 === 'ease') {
    const row = [8, 12, 16].map((level) => [0, 1, 2].map((ease) => { let w = 0; for (let seed = 1; seed <= 100; seed++) if (play({ seed, level, mode: 'human', delay: 0.45, slip: 0.13, opt: { trip: makeTrip({ dest: DESTS[level - 1].id, seed, ease }) } }).won) w++; return w; }));
    console.log('F hidden help 0/1/2, 450 ms player: ' + row.map((r, i) => `level ${[8, 12, 16][i]} ${r.map((x) => Math.round(x) + '%').join(' ')}`).join(', ')); row.forEach((r) => need(r[2] >= r[0] - 6 && r[2] - r[0] < 40, 'help should be small and help'));
  } else if (a1 === 'boost') { // the same meal with each booster, or none: is it worth stopping for?
    const row = ['none', 'turbo', 'shield', 'calm', 'minds', 'horn'].filter((b) => !a2 || b === a2).map((boost) => { let w = 0; for (let seed = 1; seed <= 120; seed++) { const t = trip(12, seed); t.stops.forEach((q) => { q.energy = 40; q.boost = boost === 'none' ? null : boost; }); if (play({ seed, level: 12, mode: 'human', delay: 0.47, slip: 0.14, opt: { trip: t } }).won) w++; } return [boost, w / 1.2]; });
    console.log('F level 12, 470 ms player, same meal with each booster: ' + row.map(([k, v]) => `${k} ${Math.round(v)}%`).join(' '));
  } else { // people who don't eat some dishes get an equally hard trip
    const NO = NOPORK, row = [];
    for (const level of [7, 10, 13, 16]) { const [ms, slip] = who(5, level), w = [[], NO].map((avoid) => { let k = 0; for (let seed = 1; seed <= 120; seed++) if (play({ seed, level, mode: 'human', delay: ms / 1000, slip, opt: { trip: makeTrip({ dest: DESTS[level - 1].id, seed, avoid }) } }).won) k++; return k / 1.2; }); row.push(`level ${level} ${w.map((x) => Math.round(x) + '%').join(' / ')}`); need(Math.abs(w[0] - w[1]) <= 12, `level ${level}: other dishes change the trip`); }
    let ok = 0; for (const level of LV) for (let seed = 1; seed <= 5; seed++) { const r = play({ seed, level, opt: { trip: makeTrip({ dest: DESTS[level - 1].id, seed, avoid: NO }) } }); if (r.clean && r.won && r.s.eaten.length === r.s.trip.stops.length) ok++; }
    console.log(`F any dish / some avoided, improving player: ${row.join(', ')}. Reader untouched and fed ${ok}/80`); need(ok === 80, 'avoid: reader');
  }
} else if (part === 'M') { // overtaking bikes must never overlap you, however you move; first runs must meet a motor early
  let min = 9, minCar = 9, passes = 0, lines = 0, secs = 0, bikes = 0; const perStage = {}, seen = {}, mix = {};
  const box = (n, x, d, hw, hl) => Math.max(Math.abs(n.x - x) - n.hw - hw, Math.abs(n.d - d) - n.hl - hl);
  const watch = (s) => { for (const n of s.npcs) {
    if (!n.mx) { n.mx = 1; const st = stageAt(s.S + Math.max(0, n.fp - s.F) / 0.55), key = st.stage.id; (mix[key] ??= {})[n.model] = (mix[key][n.model] || 0) + 1; }
    if (n.model === 'moto' && !n.cnt) { n.cnt = 1; bikes++; (perStage[stageAt(s.S).index] ??= [0])[0]++; seen[n.variant] = (seen[n.variant] || 0) + 1; }
    if (n.role !== 'split') continue;
    if (s.gostanT <= 0) min = Math.min(min, box(n, s.x, 0, 0.8, 1.75));
    for (const o of s.npcs) if (o !== n && !o.free && o.d < 60) { const g = box(n, o.x, o.d, o.hw, o.hl); if (process.env.V && g < -0.05) console.log(g.toFixed(2), n.line, n.d.toFixed(1), n.x.toFixed(2), 'player', s.x.toFixed(2), o.role, o.flav, o.model, o.x.toFixed(2)); minCar = Math.min(minCar, g); }
    if (n.d > 0 && !n.cnt2) { n.cnt2 = 1; passes++; if (n.line) lines++; }
  } };
  for (let seed = 1; seed <= 40; seed++) {
    secs += play({ seed, level: 4 + (seed % 13), watch }).time;
    play({ seed, level: 4 + (seed % 13), watch, mode: 'human', delay: 0.4 });
    const s = new Sim({ trip: trip(4 + (seed % 13), seed), seed }), r = rng(seed); // pure lane-spam, invulnerable
    while (s.time < 120 && !s.parking && !s.over) { s.invul = 1; if (r() < 0.04) s.move(r() < 0.5 ? -1 : 1); s.step(DT); watch(s); s.events.length = 0; }
  }
  console.log(`M ${passes} overtakes (${lines} on the lane line): closest to player ${min.toFixed(2)} m, to traffic ${minCar.toFixed(2)} m. variants ${JSON.stringify(seen)}`);
  for (const k of Object.keys(mix).sort()) { const tot = Object.values(mix[k]).reduce((a, b) => a + b, 0); console.log('M mix', k.padEnd(11), Object.entries(mix[k]).sort((a, b) => b[1] - a[1]).map(([m, v]) => `${m} ${Math.round((100 * v) / tot)}%`).join(' ')); }
  need(min > 0, 'bike overlaps player'); need(lines > 10, 'no lane splitting'); need(minCar > -0.05, 'bike overlaps traffic'); need(Object.keys(perStage).length === 4 && Object.keys(seen).length === 5, 'bikes missing');
}
process.exit(bad ? 1 : 0);
