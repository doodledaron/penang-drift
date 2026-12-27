// Fairness and difficulty checks. Bots only know what a player could see, and react late on purpose.
// `node test/sim.mjs` runs every part at once in separate processes; `node test/sim.mjs only MT` runs just those parts (JOBS=2 for two at a time); `node test/sim.mjs B 300 16` runs one job.
import { NOPORK, PLACES } from '../src/food.js';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Sim as Real, HABITS, LX, ENERGY, COIN, CHASE } from '../src/sim.js';
class Sim extends Real { constructor(o) { super({ mercy: true, ...o }); } } // most parts look at the traffic, not at the ending: the uncle lets go and corners take themselves. play() drives by the real rules
import { BASE, CARS, carOf } from '../src/cars.js';
import { AREAS, DESTS, HARD, PLATE, levelAt, makeTrip, setTrip, stageAt } from '../src/levels.js';
const DT = 1 / 60;
if (process.env.CH) Object.assign(CHASE, JSON.parse(process.env.CH)); // tuning: other chase times
const med = (a, q = 0.5) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * q)];
const rng = (n) => () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return (n >> 8) / 0x7fffff; };

// mode read:  perfect reader with a fixed delay (fairness proof)
//      human: looks at one pattern at a time (the next one once level with this one), varying reaction, sometimes misreads and has to correct (difficulty meter)
//      eat: true, false, or (stall, index) => boolean. coins: null, 'safe' (every coin on the safe way), 'brave' (risky ones too), 'human' (some of them, when it looks safe)
//      trust / naive / idle: believes blinkers / only looks at lanes / does nothing
const TOP = DESTS.length;
const trip = (level, seed) => makeTrip({ dest: DESTS[level - 1].id, seed, ease: +process.env.EASE || 0, avoid: process.env.AVOID ? process.env.AVOID.split(',') : [] }); // seed picks the detours
function play({ opt = {}, level = TOP, seed, delay = 0.3, secs = 400, mode = 'read', slip = 0.12, eat = true, coins = mode === 'human' ? 'human' : null, energy, boost, watch, onEvent, paced }) {
  const s = new Sim({ mercy: false, trip: opt.trip || trip(level, seed), seed, ...opt }); const pinState = () => { if (energy) s.energy = energy; if (boost) s.boosts[boost] = boost === 'shield' ? 1 : 2; }; pinState();
  const rnd = rng(seed * 7919 + 13), taste = rng(seed * 104729 + 7), likes = new Map();
  // coins: go for one if its lane is open, or if there is time to get out again before whoever is in it
  const coinAhead = () => { let c = null; if (coins) for (const k of s.items) { const d = k.S - s.S; if (k.got || d < 1.5 || d > 1.3 * s.v || (c && k.S >= c.S)) continue;
    if (coins === 'safe' && k.risk) continue; if (coins === 'human') { const id = `${k.p}/${k.risk ? 1 : 0}`; if (!likes.has(id)) likes.set(id, taste() < (k.risk ? 0.3 : 0.75)); if (!likes.get(id)) continue; } c = k; } return c; };
  const margin = mode === 'human' ? 0.35 + delay * 0.6 : 0.4;
  const beside = (l) => s.npcs.some((n) => !n.free && Math.abs(n.d) < n.hl + 2.6 && Math.abs(n.x - LX[l]) < 1.75) || s.npcs.some((n) => n.role === 'cross' && n.d > -2.6 && n.d < 0.6 * s.v && (n.x - s.x) * (n.x - LX[l]) < 0); // somebody on the line between two lanes: both are open, going from one to the other isn't
  const sawStop = new Map(), seen = new Map(), hist = []; let bumps = 0, hits = 0, nextAct = 0, look = null, first = null;
  while (s.time < secs && !s.over && !s.won) {
    pinState(); if (paced) paced(s); else s.step(DT);
    if (watch) watch(s);
    for (const e of s.events) { if (e.type === 'bump') { bumps++; first ??= e.habit; } if (e.type === 'hit') { hits++; first ??= e.habit; } onEvent?.(e, s); }
    s.events.length = 0;
    if (mode === 'idle' || s.parking || s.stopping) continue;
    if (s.powers.length) s.usePower(); // straight after the meal
    const tq = s.corner; if (tq && !tq.done) { tq.seen ??= s.time + (mode === 'human' ? delay * (0.8 - 0.6 * Math.log(1 - rnd() * 0.999)) : delay); if (s.time > tq.seen) { s.move(tq.dir); nextAct = s.time + 0.15; continue; } } // the arrow: everybody can see it, the slow ones late
    const q0 = s.nextStop(), eats = typeof eat === 'function' ? !q0 || eat(q0, s.trip.stops.indexOf(q0)) : eat, first0 = s.patterns.find((q) => !q.done && s.F < q.exit);
    if (q0 && !s.only && mode !== 'trust' && q0.S - s.S < s.quietLen(q0) && (!first0 || s.roadAt(first0.contact) > q0.S)) { // nothing but a food stall ahead
      if ((eats ? s.lane > 0 : s.lane === 0) && s.time > nextAct && s.time > (sawStop.get(q0) ?? (sawStop.set(q0, s.time + delay), 1e9))) { s.move(eats ? -1 : 1); nextAct = s.time + 0.15 + delay * 0.2; }
      continue;
    }
    for (const q of s.patterns) if (q.revealed && !seen.has(q.id) && (q.contact - s.F) / s.cN < 4) seen.set(q.id, s.time);
    const p = s.patterns.find((q) => !q.done && s.F < (mode === 'human' && q.type === 'block' ? q.contact + 1 : q.exit)); const Tp = p ? (p.contact - s.F) / s.cN : 9;
    const decide = () => { if (Tp > 4) return null;
    const mem = s.npcs.filter((n) => n.p === p.id && !n.free);
    let safe;
    if (mode === 'human') {
      if (look?.id !== p.id) look = { id: p.id, t: null };
      if (p.type === 'hog' && !p.revealed) { // needs the horn
        look.h ??= s.time + delay * (0.8 - 0.6 * Math.log(1 - rnd() * 0.999)); if (s.time > look.h && mem[0].T < 2.4) s.horn(); return null;
      }
      if (!p.revealed) return null;
      if (look.t === null) { look.t = s.time + delay * (0.8 - 0.6 * Math.log(1 - rnd() * 0.999)); look.wrong = rnd() < slip * (s.boosts.minds > 0 ? 0.3 : 1) ? Math.floor(rnd() * 3) : null; look.fix = look.t + delay * 2; }
      if (s.time < look.t) return null;
      if (s.boosts.horn > 0 && !['cross', 'fly'].includes(p.type) && !p.safe.includes(s.lane)) { s.horn(); return null; }
      if (p.type === 'cross' && seed % 2 && !look.b) { look.b = true; s.brake(); } // half of the players brake first
      safe = look.wrong !== null && s.time < look.fix ? [look.wrong] : p.safe;
    } else if (p.revealed && mode === 'read') {
      if (!seen.has(p.id) || s.time - seen.get(p.id) < delay) return null;
      safe = p.safe;
    } else {
      safe = [0, 1, 2].filter((l) => !mem.some((n) => Math.abs(n.x - LX[l]) < 1.7 || (mode === 'trust' && Math.abs(n.blink) === 1 && n.L + n.blink === l)));
      if (mode === 'trust') mem.forEach((n) => { if (Math.abs(n.blink) === 1 && !safe.length) safe = [n.L]; });
    }
    if (mode === 'naive' || mode === 'trust' || (mode === 'read' && !p.revealed)) {
      hist.push([s.time, p.id, safe]); while (hist.length > 1 && hist[1][0] <= s.time - delay) hist.shift();
      if (mode !== 'read') { if (hist[0][1] !== p.id) return null; safe = hist[0][2]; }
    }
    if (p.type === 'hog' && mode === 'read' && !p.revealed) { if (mem[0].T < 2.2) s.horn(); return null; }
    return safe; };
    const safe = decide(), c = coinAhead();
    if (c && (Tp > 4 || (safe?.includes(c.lane) && (Math.abs(c.lane - s.lane) < 2 || safe.includes(1) || Tp > margin * (s.boosts.turbo > 0 ? 1.6 : 1))) || Tp - (c.S - s.S) / s.v > margin + 0.15 * (Math.abs(c.lane - s.lane) - 1))) {
      const dir = Math.sign(c.lane - s.lane); if (dir && s.time >= nextAct && !beside(s.lane + dir)) { s.move(dir); nextAct = s.time + 0.12 + (mode === 'human' ? delay * 0.2 : 0); }
      continue;
    }
    if (!safe?.length || safe.includes(s.lane) || s.time < nextAct) continue;
    const goal = safe.reduce((a, b) => (Math.abs(b - s.lane) < Math.abs(a - s.lane) ? b : a));
    const dir = Math.sign(goal - s.lane);
    if (beside(s.lane + dir)) continue; // car right beside us
    s.move(dir); nextAct = s.time + 0.12 + (mode === 'human' ? delay * 0.2 : 0);
  }
  return { s, over: s.over, won: s.won, clean: !s.over && !hits && !bumps, time: s.time - s.stall, /* driving only, meals not counted */ bumps, hits, why: s.over?.habit ?? first };
}

const [part, a1, a2, a3] = process.argv.slice(2);
let bad = 0;
const said = new Set();
const need = (ok, msg) => { if (!ok) { bad++; if (!said.has(msg)) console.log('  FAIL', msg); said.add(msg); } };
const pct = (n, of) => `${Math.round((100 * n) / of)}%`;
const LV = DESTS.map((d) => d.level), AT = [4, 13, 24, TOP];
const PLAYERS = [['slow', 700, 0.2], ['casual', 600, 0.17], ['average', 500, 0.15], ['good', 350, 0.1], ['sharp', 250, 0.05], ['improving', 0, 0]]; // improving: 700 ms on level 1 to 350 ms on the last
const goal = (l) => 80 - (45 * (l - 1)) / (TOP - 1); // % of trips the average player should arrive: 80 on level 1, 35 on the last. It was 91 before the uncle could catch you and corners were yours to take
const who = (i, l) => { const [, ms, slip] = PLAYERS[i], k = (l - 1) / (TOP - 1); return ms ? [ms, slip] : [700 - 350 * k, 0.2 - 0.1 * k]; }; // reaction ms, misread rate
if (!part || part === 'only') {
  let jobs = [];
  for (let i = 0; i < 9; i++) jobs.push(['A', i]);
  for (const l of LV) jobs.push(['B', 300, l]);
  for (const l of LV.slice(0, 26)) jobs.push(['B', 400, l]);
  for (const l of [13, 24, TOP]) jobs.push(['K', l]);
  jobs.push(['G'], ['U'], ['S'], ['O'], ['Y'], ['Z']);
  const NL = [1, 2, 6, 13, 24, TOP]; for (const l of NL) for (const i of [2, 3]) jobs.push(['N', i, l]);
  for (const m of ['idle', 'trust']) for (const l of m === 'idle' ? [1, 2, 3, 17, TOP] : [1, 17, TOP]) jobs.push(['C', m, l]);
  PLAYERS.forEach((_, i) => { for (const l of LV) jobs.push(['P', i, l]); });
  jobs.push(['X'], ['R'], ['F', 'fps'], ['F', 'mess'], ['F', 'ease'], ['F', 'boost'], ['F', 'avoid']); jobs.push(['I'], ['T'], ['M'], ['E'], ['L'], ['H'], ['Q'], ['W']);
  const DRIVE = ['player', 'mpv', 'defender', 'racer'], DL = [17, 26, TOP]; for (const c of DRIVE) for (const l of DL) jobs.push(['D', c, l]);
  if (part === 'only') jobs = jobs.filter((j) => a1.includes(j[0]));
  const out = []; let k = 0;
  const lane = async () => { while (k < jobs.length) { const i = k++; await new Promise((done) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...jobs[i].map(String)]); let t = '';
    c.stdout.on('data', (d) => (t += d)); c.stderr.on('data', (d) => (t += d));
    c.on('close', (code) => { out[i] = t.trimEnd(); if (code) bad++; done(); }); }); } };
  await Promise.all(Array.from({ length: +process.env.JOBS || Math.max(1, availableParallelism() - 2) }, lane));
  console.log('A each habit alone (level 4/13/24/35). B whole trips, perfect reader with late reactions. C arrival by belief. I what each level teaches.\nT pacing. M motorbikes. E events, edge cases. L 30 min in one leg. P arrival rate per level, human-like. K low energy and each booster, perfect reader. G food stops. N never eats. U the five fakes. S how near you are when a fake or an unsignalled cut-in starts. H hunger. Q coins. W what each car does. Y the flying motor. Z the two-lane driver. D arrival by car.');
  const get = (k) => out.filter((_, i) => jobs[i][0] === k);
  console.log(out.filter((_, i) => !'PND'.includes(jobs[i][0])).join('\n'));
  const pr = get('P').map((x) => x.split(' ').map(Number)), p = pr.map((x) => x[0]), nn = get('N').map((x) => +x.split(' ')[0]), dd = get('D').map((x) => x.split(' ').map(Number));
  if (nn.length) { console.log('N never eats: ' + NL.map((l, i) => `level ${l} average ${Math.round(nn[i * 2] * 100)}% good ${Math.round(nn[i * 2 + 1] * 100)}%`).join(', ')); need(nn.every((x) => x === 0), 'somebody arrives without eating'); }
  if (dd.length) { DRIVE.forEach((c, i) => console.log('D', c.padEnd(9), DL.map((l, k) => `level ${l} ${Math.round(dd[i * 3 + k][0] * 100)}% ${dd[i * 3 + k][1]} coins`).join(', '))); DL.forEach((l, k) => [1, 2, 3].forEach((i) => need(dd[i * 3 + k][0] > dd[k][0] + 0.05, `level ${l}: ${DRIVE[i]} doesn't help`))); }
  if (p.length) {
    console.log('P level  ' + PLAYERS.map(([n, ms]) => `${n} ${ms || '700-350'}ms`.padEnd(15)).join(''));
    const at = (i, l) => p[i * TOP + l - 1];
    for (const l of LV) console.log('P', String(l).padStart(2), DESTS[l - 1].id.padEnd(12), ...PLAYERS.map((_, i) => `${Math.round(at(i, l) * 100)}%`.padEnd(14)));
    console.log('P coins, average player, by level. Arriving: ' + LV.map((l) => Math.round(pr[2 * TOP + l - 1][1])).join(' ') + '. Not arriving: ' + LV.map((l) => Math.round(pr[2 * TOP + l - 1][2])).join(' '));
    for (const l of [1, 2, 3]) need(at(0, l) >= 0.35, 'levels 1-3: slow should arrive at least every third try'); LV.forEach((l) => need(Math.abs(at(2, l) * 100 - goal(l)) <= 8, `level ${l}: average should arrive about ${Math.round(goal(l))}%`)); // one straight line for the 35 levels
    need(at(0, 13) >= 0.12, 'level 13: slow should get there in several tries'); need(at(3, TOP) >= 0.6, 'last level: a good human should be able to win');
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
  const [ms, slip] = who(+a1, +a2), n = +process.env.SEEDS || (part === 'N' ? 80 : { 2: 250, 4: 30, 5: 120 }[a1] || 60); if (process.env.HARD) HARD[a2 - 1] = +process.env.HARD; if (process.env.PLATE) PLATE[a2 - 1] = +process.env.PLATE; let won = 0; const why = {}, end = {}, paid = {}, purse = [[], []], road = [], ability = carOf(a3 || 'player').ability;
  for (let seed = 1; seed <= n; seed++) { const r = play({ seed, level: +a2, mode: 'human', delay: ms / 1000, slip, coins: process.env.NOCOINS ? null : 'human', opt: { ability }, eat: part === 'P', onEvent: (e) => { if (e.type === 'hit') why[e.habit] = (why[e.habit] || 0) + 1; if (e.type === 'bonus') paid[e.why] = (paid[e.why] || 0) + e.coins / n; } }); if (r.won) won++; purse[r.won ? 0 : 1].push(r.s.coins); if (r.won) road.push(r.s.picked); const k = r.won ? 'won' : r.over?.cause; end[k] = (end[k] || 0) + 1; }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  if (process.env.V) console.error(JSON.stringify(why), JSON.stringify(end), JSON.stringify(paid, (k, v) => (typeof v === 'number' ? +v.toFixed(1) : v)));
  console.log(won / n, avg(purse[0]).toFixed(1), avg(purse[1]).toFixed(1), avg(road).toFixed(1)); // arrival rate, coins when arriving, coins when not, of those from the road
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
  for (const level of [2, 17, TOP]) for (let seed = 1; seed <= 30; seed++) {
    const seen = new Set(), done = new Map(); const r = play({ seed, level, energy: 100, opt: { only: 'fake', pin: 1 }, secs: 60, watch: (s) => { for (const n of s.npcs) if (n.role === 'fake') {
      const lane = (n.t - n.L) * (n.x - (n.L - 1) * 3.2), k = (kinds[n.act] ??= { n: 0, start: [], metres: [], peak: 0, back: 0, nose: 0, brake: 0, blink: 0 });
      if (!seen.has(n.id)) { seen.add(n.id); k.n++; order.push(n.act); }
      const still = Math.abs(lane) < 1e-6 && !n.yaw && !n.brake; if (n.T > 1.25) need(still, `${n.act} gives himself away early`);
      if (!still && !done.has(n.id)) { done.set(n.id, 1); k.start.push(n.T); k.metres.push(n.d - n.hl - 1.75); }
      k.peak = Math.max(k.peak, lane + n.hw - 1.6); k.back = Math.min(k.back, lane); k.nose = Math.max(k.nose, Math.abs(n.yaw)); if (n.brake) k.brake = 1; if (n.blink) k.blink = 1;
      if (n.T <= 0.3) need(Math.abs(lane) < 0.01, `${n.act} is not back in his lane`);
    } } }); all++; if (r.clean) hold++;
  }
  for (const [a, k] of Object.entries(kinds)) console.log('U', a.padEnd(6), `${k.n} seen, starts ${Math.min(...k.start).toFixed(2)} to ${Math.max(...k.start).toFixed(2)} s ahead (${Math.min(...k.metres).toFixed(0)} to ${Math.max(...k.metres).toFixed(0)} m), tyres ${k.peak.toFixed(2)} m on the line, other way ${(-k.back).toFixed(2)} m, nose ${k.nose.toFixed(2)}, brake ${k.brake}, blinker ${k.blink}`);
  let twice = 0; order.forEach((a, i) => { if (i && a === order[i - 1]) twice++; }); console.log(`U drove through untouched ${hold}/${all}`);
  need(Object.keys(kinds).length === 5 && Object.values(kinds).every((k) => k.n > 20), 'not five fakes'); need(Object.values(kinds).every((k) => k.peak <= 0.121), 'a fake crosses the line'); need(hold === all, 'a fake cost a perfect reader something');
} else if (part === 'S') { // fakes and cut-ins without a signal: like everybody else until you are near, both from the same distance, and still time to react
  const WAS = { 1: [23.9, 25, 24.6], 10: [27.9, 29.3, 28.8], 20: [34.3, 34.1, 32.1], 35: [39, 38.6, 36.1] }; // metres to his bumper at the first visible move before 26 December 2026: nosig, insta, fake. The others now move like nosig
  const KINDS = ['nosig', 'insta', 'fake', 'proper', 'wrong'];
  for (const level of [1, 10, 20, TOP]) {
    const mid = {}, row = KINDS.map((only, i) => {
      const T = [], m = []; let clean = 0, n = 0;
      for (let seed = 1; seed <= 40; seed++) { const seen = new Set(); n++; if (play({ seed, level, delay: 0.5, energy: 100, opt: { only, pin: 1 }, secs: 40, watch: (s) => { for (const v of s.npcs) if ((v.role === 'fake' || v.role === 'cut') && v.role !== 'leave' && !seen.has(v.id)) {
        const quiet = v.x === LX[v.L] && !v.yaw && !v.roll && !v.brake; if (quiet) continue;
        need(v.T < 1.28, `${only} level ${level}: moves too early`); if (Math.abs(v.x - LX[v.L]) > 0.06 || Math.abs(v.yaw) > 0.025 || v.brake) { seen.add(v.id); T.push(v.T); m.push(v.d - v.hl - 1.75); } } } }).clean) clean++; }
      const [lo, c, hi] = [0.05, 0.5, 0.95].map((q) => med(T, q)), share = med(m) / WAS[level][i > 2 ? 0 : i]; mid[only] = [lo, c, hi];
      need(T.length > 400, `${only} level ${level}: only ${T.length} seen`); need(share > 0.54 && share < 0.67, `${only} level ${level}: starts at ${pct(share, 1)} of the old distance`); need(Math.min(...T) > 0.87, `${only} level ${level}: too late to react`); need(clean === n, `${only} level ${level}: a 500 ms reader gets hit (${n - clean} of ${n})`);
      return `${only} ${med(m).toFixed(1)} m (${med(m, 0.05).toFixed(1)} to ${med(m, 0.95).toFixed(1)}), ${c.toFixed(2)} s (${lo.toFixed(2)} to ${hi.toFixed(2)}), 500 ms reader ${clean}/${n}`; });
    for (const k of KINDS) need(mid[k].every((x, i) => Math.abs(x - mid.fake[i]) < 0.06), `level ${level}: ${k} starts at another distance than a fake`);
    console.log(`S level ${level}: ${row.join('; ')}`);
  }
  // Whole trips: does the blinker give the answer away? Everybody who starts to come over, at the moment you see him start: does he really come in?
  const see = { signal: [0, 0], 'no signal': [0, 0] }; for (const level of [10, 20, 30, TOP]) for (let seed = 1; seed <= 60; seed++) { const at = new Set(); play({ seed, level, energy: 100, watch: (s) => { for (const v of s.npcs) if ((v.role === 'cut' || v.role === 'fake') && !at.has(v.id) && v.T < 1.3 && (v.yaw || v.x !== LX[v.L])) { at.add(v.id); const q = see[v.blink ? 'signal' : 'no signal']; q[0]++; if (v.role === 'cut') q[1]++; } } }); }
  const [yes, no] = [see.signal, see['no signal']].map(([n, c]) => c / n); console.log(`S of those who start to come over, really coming in: with a signal ${pct(yes, 1)} of ${see.signal[0]}, without ${pct(no, 1)} of ${see['no signal'][0]}`); need(Math.min(see.signal[0], see['no signal'][0]) > 150 && Math.abs(yes - no) < 0.08, 'a signal, or no signal, gives the answer away');
} else if (part === 'H') { // hunger: how far a tank goes, and what eating is worth
  const n = 25, row = []; let off = 0, offSecs = [], first = 99, warn = 0;
  for (const level of LV) {
    const dry = [], left = [], one = [0, 0];
    for (let seed = 1; seed <= n; seed++) {
      const t = trip(level, seed), all = t.stops.length;
      need(all === (level < 3 ? 1 : 2), `level ${level}: ${all} stalls`);
      // never eats, never touched: runs dry before the destination, exactly where dryAt() said at the start
      let at0 = null, secs = null, t0 = 0, skipped = [], must = true;
      const a = play({ seed, level, eat: false, onEvent: (e) => { if (e.type === 'skipped') skipped.push(e.stop); }, watch: (s) => { at0 ??= s.dryAt(); if (secs === null && s.time > 5) { secs = s.tank(); t0 = s.time; } if (!s.mustEat && !s.over) must = false; } });
      need(!a.won && a.over?.cause === 'empty' && !a.bumps && !a.hits, `level ${level}: arrives without eating`); dry.push(a.s.S / t.total); off = Math.max(off, Math.abs(a.s.S - at0)); offSecs.push(Math.abs(a.time - t0 - secs)); need(must, 'mustEat is off while you cannot arrive');
      need(skipped.length === t.stops.filter((q) => q.S < a.s.S).length && new Set(skipped).size === skipped.length, 'skipped must come once per stall passed');
      // eats everything: arrives with something left, and is told so
      let miss = 0; const b = play({ seed, level, onEvent: (e) => { if (e.type === 'skipped') miss++; }, watch: (s) => { if (s.parking) need(!s.mustEat, 'mustEat while parking'); if (s.eaten.length === all && s.mustEat) warn++; } }); need(b.won && b.clean && !miss, `level ${level}: eating at every stall is not enough`); left.push(b.s.energy);
      const go = 100 - (100 * t.stops[0].S) / t.full - ENERGY.hit[level - 1]; first = Math.min(first, go); need(go >= 8, `level ${level}: one crash and the first stall is out of reach`);
      if (all === 2) { need(t.stops[1].S < t.full, `level ${level}: second stall out of reach on a full tank`); for (const k of [0, 1]) if (play({ seed, level, mode: 'human', delay: 0.5, slip: 0.15, eat: (q, i) => i !== k }).won) one[k]++; }
      const ds = new Sim({ trip: t, seed, startS: t.stops[0].S + 50 }); ds.step(DT); need(!ds.events.some((e) => e.type === 'skipped'), 'skipped on a trip that started after the stall');
    }
    need(Math.min(...dry) >= 0.74 && Math.max(...dry) <= 0.89, `level ${level}: tank empty at ${pct(med(dry), 1)}`); row.push([level, pct(med(dry), 1), Math.round(med(left)), level < 3 ? '-' : `${pct(one[0], n)}/${pct(one[1], n)}`]);
  }
  console.log('H tank empty at (% of the trip): ' + row.map((r) => r[1]).join(' ') + '\nH energy left after eating at every stall: ' + row.map((r) => r[2]).join(' ') + '\nH average player who skips the first / second stall arrives: ' + row.map((r) => r[3]).join(' '));
  console.log(`H dryAt() is off by ${off.toFixed(1)} m at most, tank() by ${med(offSecs).toFixed(1)} s (usual), ${Math.max(...offSecs).toFixed(1)} s (worst). Energy left at the first stall after one crash: ${first.toFixed(0)} or more`);
  need(off < 1.5 && Math.max(...offSecs) < 2.5, 'dryAt or tank wrong'); need(!warn, 'still hungry after eating everything');
} else if (part === 'Q') { // coins on the road
  const tale = { nosig: [0, 0], fake: [0, 0] }, trail = { nosig: [0, 0], fake: [0, 0] }; let safe = 0, gotSafe = 0, risky = 0, gotRisky = 0, dirty = 0, inside = 0, near = 0, most = 0, stall = 0, stalls = 0, late = 0, tight = 9; const why = {}, per = [], sig = (s) => s.items.map((c) => [c.id, c.S.toFixed(3), c.lane, c.kind].join()).join();
  for (const level of LV) { let laid = 0; const N = 7;
    for (let seed = 1; seed <= N; seed++) for (const coins of ['safe', 'brave']) {
      const all = new Map(), lead = new Map(); let taken = 0, value = 0, last = 0, rushed = 0; let was = 0;
      const r = play({ seed, level, coins, onEvent: (e, s) => { if (e.type === 'coin') { taken++; value += e.value; need(e.value === COIN[e.item.kind] * (was > 0 ? 2 : 1), 'coin value'); need(e.row === ++last, 'coin row'); } if (e.type === 'rush' && e.on) { rushed++; need(s.rush === COIN.rush, 'rush length'); } if (e.type === 'bonus') value += e.coins; },
        watch: (s) => { most = Math.max(most, s.items.length); last = s.coinRow - s.events.filter((e) => e.type === 'coin').length; if (last < 0) last = 0;
          for (const c of s.items) { if (!all.has(c.id)) { const q = tale[s.pat(c.p)?.type], n = q && s.npcs.find((v) => v.p === c.p && (v.role === 'cut' || v.role === 'fake')); if (n) { q[0]++; if (n.L === c.lane) q[1]++; } } all.set(c.id, c); need(c.x === LX[c.lane] && Math.abs(c.x) < 4, 'a coin moved sideways without a magnet'); const d = c.S - s.S; if (c.S > s.trip.total - 45) late++;
            if (Math.abs(d) < 1 && !c.seen) { c.seen = true; for (const v of s.npcs) if (!v.free && Math.abs(v.d - d) < v.hl + 0.4 && Math.abs(v.x - c.x) < v.hw + 0.3) { inside++; const k = `${v.role}/${c.risk ? 'risk' : 'safe'}`; why[k] = (why[k] || 0) + 1; } } } was = s.rush; } });
      need(value === r.s.coins, 'coins do not add up'); need(rushed === r.s.eaten.length, 'one rush per meal'); if (!r.clean) { dirty++; console.log(`  scratch: level ${level} seed ${seed} at ${r.s.S.toFixed(0)} m`); const k = `${coins} ${r.why}`; why[k] = (why[k] || 0) + 1; }
      for (const c of all.values()) if (coins === 'safe') { laid++; if (!c.risk) { safe++; if (c.got) gotSafe++; } } else if (c.risk) { risky++; if (c.got) gotRisky++; }
      if (coins === 'safe') for (const q of r.s.trip.stops) { stalls++; if ([...all.values()].filter((c) => c.fix && c.lane === 0 && c.S < q.S && q.S - c.S < 60 && c.got).length >= 4) stall++; }
    } per.push(Math.round(laid / N)); }
  console.log(`Q coins per trip by level: ${per.join(' ')}. Most at once ${most}\nQ perfect reader takes ${pct(gotSafe, safe)} of the safe ones and, when brave, ${pct(gotRisky, risky)} of the ${risky} risky ones; trips with a scratch ${dirty}. Inside somebody when you get there: ${inside} ${JSON.stringify(why)}. Trail into the stall ${stall}/${stalls}`);
  need(gotSafe / safe >= 0.85, 'safe coins out of reach'); need(gotRisky / risky >= 0.7, 'risky coins out of reach'); need(!dirty, 'going for coins costs a perfect reader a scratch'); need(!inside, 'a coin inside a vehicle or a person'); need(!late, 'coins in the last 45 m'); need(stall === stalls, 'no trail into a stall');
  // counted by trail, not by coin (coins of one trail share a lane), on many more trips: a few hundred coins are too few to tell 35% from 45%
  for (let seed = 1; seed <= 3000; seed++) { const s = new Sim({ trip: trip(1 + (seed % TOP), seed), seed }), r = rng(seed), met = new Set(); while (s.time < 100 && !s.over && !s.won) { s.energy = 100; /* no invul here: people make room for a protected driver, which calls the tricks off */ if (r() < 0.01) s.move(r() < 0.5 ? -1 : 1); s.step(DT); s.events.length = 0; for (const c of s.items) { if (!c.p || met.has(c.p)) continue; const q = trail[s.pat(c.p)?.type], n = q && s.npcs.find((v) => v.p === c.p && (v.role === 'cut' || v.role === 'fake')); if (n) { met.add(c.p); q[0]++; if (n.L === c.lane) q[1]++; } } } }
  const [real, fake] = [trail.nosig, trail.fake].map(([n, k]) => k / n); console.log(`Q coins in the lane of someone about to cut in ${pct(real, 1)}, of someone faking it ${pct(fake, 1)} (${trail.nosig[0]} and ${trail.fake[0]} trails)`); need(trail.fake[0] > 150, 'too few coins near fakes to tell'); const err = Math.sqrt(real * (1 - real) / trail.nosig[0] + fake * (1 - fake) / trail.fake[0]); need(Math.abs(real - fake) < Math.max(0.12, 2.5 * err), 'coins give a fake away'); // 3600 trips measured apart: 33% and 35%
  // same seed, same coins; and the traffic never knows about them
  const film = (seed, level, o = {}) => { const s = new Sim({ trip: trip(level, seed), seed }); if (o.none) { s.lay = s.stallTrail = s.homeRun = () => {}; } const r = rng(seed); let h = 0, c = '', k = 0; while (s.time < 150 && !s.over && !s.won) { s.energy = 90; if (r() < 0.02) s.move(r() < 0.5 ? -1 : 1); if (r() < 0.004) s.brake(); s.step(DT); s.events.length = 0; for (const n of s.npcs) h = (h * 31 + Math.round((n.x * 7 + n.d) * 100) + n.id) % 1e9; if (++k % 60 === 0) c += sig(s); } return [h, c]; };
  for (const level of [1, 11, 22, TOP]) for (let seed = 1; seed <= 8; seed++) { const a = film(seed, level), b = film(seed, level), c = film(seed, level, { none: true }); need(a[1] === b[1] && a[0] === b[0], 'same seed, other coins'); need(a[0] === c[0], 'coins change the traffic'); }
  // clumsy players: after crashes and hard braking nothing is left inside a car either
  let mess = 0, seenAll = 0; for (let seed = 1; seed <= 200; seed++) { const s = new Sim({ trip: trip(1 + (seed % TOP), seed), seed }), r = rng(seed); while (s.time < 150 && !s.over && !s.won) { s.energy = 90; if (r() < 0.03) s.move(r() < 0.5 ? -1 : 1); if (r() < 0.02) s.brake(); s.step(DT); s.events.length = 0; for (const c of s.items) { const d = c.S - s.S; if (Math.abs(d) < 1 && !c.seen && !c.got) { c.seen = true; seenAll++; if (s.npcs.some((v) => !v.free && !v.hit && Math.abs(v.d - d) < v.hl && Math.abs(v.x - c.x) < v.hw)) mess++; } } } }
  console.log(`Q clumsy driving: ${mess} of ${seenAll} coins end up inside somebody`); need(mess / seenAll < 0.01, 'coins inside cars after a crash');
  for (const o of [{ only: 'nosig' }, { pin: 1 }]) { const s = new Sim({ trip: trip(8, 3), seed: 3, ...o }); let any = 0; while (s.time < 60 && !s.over) { s.energy = 100; s.invul = 1; s.step(DT); any += s.items.length + s.coins + s.events.filter((e) => ['coin', 'bonus', 'rush'].includes(e.type)).length; s.events.length = 0; } need(!any && !s.mustEat, 'coins in practice'); }
} else if (part === 'W') { // what each car really does
  const make = (id, level = 12, seed = 3) => { const s = new Sim({ trip: trip(level, seed), seed, ability: carOf(id).ability }); return s; };
  const same = (a, b) => JSON.stringify([a.time, a.s.coins, a.s.energy, a.s.changes]) === JSON.stringify([b.time, b.s.coins, b.s.energy, b.s.changes]);
  for (let seed = 1; seed <= 5; seed++) need(same(play({ seed, level: 9, mode: 'human' }), play({ seed, level: 9, mode: 'human', opt: { ability: BASE } })) && same(play({ seed, level: 9, mode: 'human' }), play({ seed, level: 9, mode: 'human', opt: { ability: carOf('player').ability } })), 'the first car is not the ordinary car');
  for (const { id, ability: a } of CARS) {
    const s = make(id); need(s.startEnergy === 100 + a.hp && s.maxEnergy === 130 + a.hp && s.energy === s.startEnergy, `${id}: tank`);
    need(Math.abs(s.dryAt() / s.trip.full - 1 / a.hunger) < 0.001, `${id}: hunger`); for (const { level } of DESTS) for (let seed = 1; seed <= 6; seed++) { const m = make(id, level, seed); need(m.dryAt() < m.trip.total && m.mustEat, `${id}: level ${level} can be done without eating`); }; need((s.boosts.turbo > 0) === (a.start === 'turbo'), `${id}: start booster`); if (a.start) need(s.events.some((e) => e.type === 'boost' && e.on && e.id === a.start), 'start booster event');
    let e0 = s.energy; s.boosts.turbo = 0; s.hurt('crash', { p: -1 }, 'block'); need(Math.abs(e0 - s.energy - ENERGY.hit[11] * a.crash) < 1e-9, `${id}: crash`); const hit = s.events.find((e) => e.type === 'hit'); need(Math.abs(hit.lost - ENERGY.hit[11] * a.crash) < 1e-9, `${id}: crash event`);
    s.gostanT = s.invul = 0; e0 = s.energy; s.softHit({ p: -1 }, 'block'); const b = s.events.find((e) => e.type === 'bump'); need(Math.abs(e0 - s.energy - ENERGY.bump * a.scrape) < 1e-9 && Math.abs(b.lost - ENERGY.bump * a.scrape) < 1e-9, `${id}: scrape`);
    s.startBoost('calm'); need(Math.abs(s.boosts.calm - 16 * a.boost) < 1e-9, `${id}: boosters`); s.startBoost('shield'); need(s.boosts.shield === 1, 'shield is one hit');
    const m = make(id); let sum = 0; for (let i = 0; i < 97; i++) sum += m.earn(i % 7 ? 1 : 5); need(sum === m.coins && Math.abs(sum - Math.floor(m.ability.coin * (97 + 14 * 4) + 1e-6)) <= 0, `${id}: rounding loses coins`);
  }
  let slow = [1, 1]; for (const [i, id] of ['player', 'defender'].entries()) play({ seed: 4, level: 12, opt: { ability: carOf(id).ability }, watch: (s) => { if (s.rough && !s.low && !s.brakeT && s.gostanT <= 0 && !s.boosts.calm) slow[i] = Math.min(slow[i], s.v / s.cruise); } }); need(slow[0] < 0.75 && slow[1] > 0.95, `rough road: ${slow.map((x) => x.toFixed(2))}`);
  const take = ['player', 'vintage'].map((id) => { let got = 0, laid = 0, clean = 0; for (const level of [3, 8, 13]) for (let seed = 1; seed <= 15; seed++) { const ids = new Set(); const r = play({ seed, level, opt: { ability: carOf(id).ability }, onEvent: (e) => { if (e.type === 'coin') got++; }, watch: (s) => s.items.forEach((c) => ids.add(c.id)) }); laid += ids.size; if (r.clean) clean++; } need(clean === 45, `${id}: not clean`); return got / laid; });
  need(take[1] > take[0] + 0.15, 'the magnet does nothing');
  console.log(`W every ability does what cars.js says. Coins taken without trying: ordinary car ${pct(take[0], 1)}, magnet ${pct(take[1], 1)}`);
} else if (part === 'D') { // arrival rate of the average player in a better car
  let w = 0, c = 0; const n = 200; for (let seed = 1; seed <= n; seed++) { const r = play({ seed, level: +a2, mode: 'human', delay: 0.5, slip: 0.15, opt: { ability: carOf(a1).ability } }); if (r.won) w++; c += r.s.coins; } console.log(w / n, Math.round(c / n));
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
  need(n > 200 && lost < 0.07 && Math.min(...slow) > 0.38 && med(secs) < 2.5, 'bumpy road does more than slow you');
} else if (part === 'G') { // food stops
  const NO = NOPORK;
  for (const d of DESTS) for (let seed = 1; seed <= 200; seed++) {
    const a = trip(d.level, seed), b = makeTrip({ dest: d.id, seed, avoid: NO }); need(a.stops.length === b.stops.length && !b.stops.some((q) => NO.includes(q.food)) && b.legs.at(-1).zone === d.zone && b.total <= a.total * 1.2, `avoid list, level ${d.level}`);
    for (const t of [a, b]) t.stops.forEach((q, i) => need(t.total - q.S >= 250 && (!i || q.S - t.stops[i - 1].S >= 350), `stops too close, level ${d.level}`));
  }
  // stalls are on the way: none from the other end of the island, and every one of them is on some trip
  const seenAt = new Map(); for (const d of DESTS) for (let seed = 1; seed <= 400; seed++) for (const avoid of [[], NO]) for (const q of makeTrip({ dest: d.id, seed, avoid }).stops) { if (!seenAt.has(q.id)) seenAt.set(q.id, new Set()); seenAt.get(q.id).add(d.id); }
  const only = (re, ids) => { for (const q of PLACES) if (re.test(q.where)) for (const id of seenAt.get(q.id) || []) need(ids.includes(id), `${q.place} is not on the way to ${id}`); };
  only(/Teluk Kumbar/, ['airport', 'sampoh', 'warmuseum']); only(/up the hill/, ['hill']); only(/Gelugor/, ['queensbay']); only(/Lembah Permai|Jalan Fettes/, ['floatmosque']);
  const never = PLACES.filter((q) => !seenAt.has(q.id)); need(!never.length, 'stalls on no trip: ' + never.map((q) => q.place)); console.log(`G ${seenAt.size} of ${PLACES.length} famous stalls are on some trip, at least ${Math.min(...DESTS.map((d) => [...seenAt.values()].filter((s) => s.has(d.id)).length))} to choose from on every trip`);
  let n = 0, got = 0, crossed = 0, skipOk = 0, secs = []; const per = [];
  for (const d of DESTS) for (let seed = 1; seed <= 6; seed++) {
    const t = trip(d.level, seed); per[d.level - 1] = t.stops.length;
    for (const q of t.stops) { const l = t.legs.find((k) => q.S >= k.start && q.S < k.start + k.len); need(l.zone === q.zone && q.zone !== 'bridge' && q.S - l.start >= 150 && t.total - q.S >= 150, 'badly placed stop'); }
    let e0 = null, t0 = 0;
    const r = play({ seed, level: d.level, watch: (s) => { // energy only ever moves by the rules
      if (e0 !== null) { const de = s.energy - e0, up = s.events.filter((e) => e.type === 'eat').reduce((a, e) => a + e.stop.energy, 0), down = s.events.filter((e) => ['hit', 'bump'].includes(e.type)).reduce((a, e) => a + e.lost, 0); need(de <= up + 1e-6 && de >= Math.min(up, 130 - e0 > 0 ? up : 0) - down - 0.07 - (e0 + up > 130 ? up : 0) && s.energy <= 130 && s.energy >= 0, `energy jumped ${de.toFixed(2)}`); } e0 = s.energy;
      if (s.stopping) for (const v of s.npcs) if (v.role !== 'leave' && Math.abs(v.d) < v.hl + 1.75 && Math.abs(v.x - s.x) < v.hw + 0.8) need(false, `level ${d.level}: ${v.role} at the stall`); },
      onEvent: (e, s) => { if (e.type === 'stop') t0 = s.time; if (e.type === 'go') secs.push(s.time - t0); } });
    n += t.stops.length; got += r.s.eaten.length; need(r.clean && r.won, `level ${d.level} seed ${seed}: going for food cost a hit (${r.why})`);
    // from the far right lane, seeing it 300 ms late, there is still time to cross over
    const u = play({ seed, level: d.level, delay: 0.3, watch: (s) => { const q = s.nextStop(); if (q && !s.stopping && Math.abs(q.S - s.S - s.quietLen(q)) < 0.6 && !s.over) { s.lane = 2; s.x = 3.2; } } }); crossed += u.s.eaten.length;
    const v = play({ seed, level: d.level, eat: false }); if (!v.s.eaten.length && !v.hits && !v.bumps && v.over?.cause === 'empty') skipOk++; // driving past is easy, arriving hungry isn't possible
  }
  console.log(`G stops per trip by level ${per.join(' ')}. Eaten ${got}/${n}, from the far lane ${crossed}/${n}, skipped cleanly ${skipOk}/${6 * TOP} trips. A stop takes ${med(secs).toFixed(1)}s`);
  need(got === n && crossed === n, 'a stop could not be reached'); need(skipOk === 6 * TOP, 'could not drive past');
} else if (part === 'I') { // every level teaches its one new thing early, and shows nothing from later levels
  const WHAT = { trishaw: 'trishaw' }, row = [];
  for (const d of DESTS) {
    const when = [];
    for (let seed = 1; seed <= 12; seed++) {
      let first = null;
      play({ seed, level: d.level, onEvent: (e, s) => { if (e.type === 'intro' && first === null) { first = s.S / s.trip.total; need(e.what === d.intro, `level ${d.level} teaches ${e.what}`); }
        if (e.type === 'act') need(DESTS.findIndex((q) => q.intro === e.habit || q.also === e.habit) < d.level, `${e.habit} too early, level ${d.level}`); },
      watch: (s) => { for (const n of s.npcs) if (WHAT[n.model]) { const l = DESTS.find((q) => q.intro === WHAT[n.model]).level; need(d.level >= l, `${n.model} too early, level ${d.level}`); } else if (d.level === 1) need(!['bus', 'lorry'].includes(n.model), 'level 1 has no buses or lorries'); } });
      need((first !== null) === !!d.intro, `level ${d.level}: ${d.intro ? 'nothing taught' : 'a lesson out of nowhere'}`); when.push(first ?? 1);
    }
    if (!d.intro) continue;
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
  console.log(`T set pieces finished in their own leg ${setOk}/${sets}. Per trip, average player: ${(close / 12 / TOP).toFixed(1)} close calls`);
  need(!wrong.size, 'wrong on the bridge: ' + [...wrong]); need(secs[0] >= 50 && secs[0] <= 70 && secs[TOP - 1] >= 80 && secs[TOP - 1] <= 105 && LV.every((l) => [1, 2, 3].every((q) => trip(l, q).total === (16 + Math.round((15 * (l - 1)) / (TOP - 1))) * 96 && trip(l, q).total <= 3000)), 'trip length'); need(!late, 'traffic at the parking space'); need(!abreast, 'three vehicles across all three lanes'); need(lull <= 4.2 && med(lulls) <= 2.6, `empty road before the destination: usual ${med(lulls).toFixed(1)} s, longest ${lull.toFixed(1)} s`);
  console.log(`T empty road before the car pulls over: usual ${med(lulls).toFixed(1)} s, longest ${lull.toFixed(1)} s. Three abreast: ${abreast} frames`); need(setOk / sets > 0.9, 'set piece timing');
} else if (part === 'E') {
  for (let seed = 1; seed <= 300; seed++) { // clumsy lane-spam: awkward crashes anywhere, including right before arrival
    const r = rng(seed), s = new Sim({ trip: trip(1 + (seed % TOP), seed), seed, startS: seed % 3 ? trip(1 + (seed % TOP), seed).total - 600 : 0 }); let arrive = 0, over = 0, stop = 0;
    s.energy = seed % 2 ? 100 : 1e4; let prevHit = -9;
    while (s.time < 400 && stop < 60) {
      if (r() < 0.05) s.move(r() < 0.5 ? -1 : 1); if (r() < 0.01) s.brake(); if (r() < 0.02) s.horn(); s.step(DT);
      for (const e of s.events) {
        if (e.type === 'hit' || e.type === 'bump') { need(s.time - prevHit > 1.25, 'less than 1.3 s between two charges'); prevHit = s.time; }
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
  for (const d of DESTS) for (let seed = 0; seed < 50; seed++) { const t = makeTrip({ dest: d.id, seed }), z = t.legs.map((l) => l.zone); need(z[0] === (DESTS.find((q) => q.id === d.from)?.zone || 'bridge') && z.at(-1) === d.zone && t.from === d.from && t.area === d.area && z.slice(1).every((k) => k !== 'bridge') && z.length === (d.level < 3 ? 2 : d.level < 14 ? 3 : 4) && t.legs.every((l) => l.len % 96 === 0 && l.len > 0), 'bad trip'); setTrip(t); for (let S = 0; S <= t.total + 50; S += 50) { const a = levelAt(S); need(Object.keys(a.mix).length && Number.isFinite(a.speed + a.h + a.breath), 'bad level'); } }
  console.log('E 300 chaotic trips: every one ends exactly once, parked at the door or out of energy');
} else if (part === 'L') {
  let most = [0, 0, 0];
  const r = play({ seed: 1, energy: 100, opt: { pin: 3 }, secs: 1800, delay: 0.25, watch: (s) => { most = [Math.max(most[0], s.npcs.length), Math.max(most[1], s.items.length), Math.max(most[2], s.patterns.length)]; for (const n of s.npcs) if (!Number.isFinite(n.x + n.d + n.yaw + n.roll)) throw new Error('bad npc'); } });
  console.log(`L ${r.time.toFixed(0)}s: most npcs ${most[0]}, items ${most[1]}, patterns ${most[2]}`); need(r.clean && most[0] < 60 && most[1] < 20 && most[2] < 25, 'long run');
} else if (part === 'X') { // someone crossing, rows of parked cars, and what a collision costs
  const LVX = [10, 22, TOP], n = 40, row = [];
  const alone = (level, seed, act, opt = {}) => { // one habit on repeat for 40 s; act() is called every step with the person ahead
    const s = new Sim({ trip: trip(level, seed), seed, only: 'cross', pin: 1 + (seed % (trip(level, seed).legs.length - 1)) }), st = { read: 0, met: 0 }; s.lane = s.fromLane = seed % 3; s.x = LX[s.lane];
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
        if (!s.pat(v.p)?.corner) /* the row round a corner is there on every level */ cnt[v.role].add(v.p); const S = s.S + v.d, z = stageAt(S).stage.zone; if (v.d > 0 && v.d < 70 && z === 'bridge') need(false, v.role + ' on the bridge');
        if (v.role === 'cross') { if (!first.has(v.id)) first.set(v.id, s.time); if (v.d < 4 && v.d > 0 && first.get(v.id) > 0) { seen = Math.min(seen, s.time - first.get(v.id)); first.set(v.id, -1); } for (const q of s.trip.stops) near = Math.min(near, Math.abs(q.S - S)); }
        if (v.role === 'stroll') { const q = prev.get(v.id); if (q !== undefined && v.d > 0 && v.d < 60 && s.gostanT <= 0) { walk++; if (S - q < -0.02 || S - q > 0.045) slide++; }; if (v.d > 0 && v.d < 30) need(Math.abs(v.x - LX[v.L]) < 0.85, 'a tour group leaves its lane'); }
        else if (prev.has(v.id) && v.d > 0 && v.d < 60 && s.gostanT <= 0) { still++; if (Math.abs(S - prev.get(v.id)) > 0.02) drift++; } prev.set(v.id, S);
        for (const o of s.npcs) if (o !== v && o.toss === undefined && o.d > -3 && o.d < 90 && Math.abs(o.d - v.d) < o.hl + v.hl && Math.abs(o.x - v.x) < o.hw + v.hw) { through++; const k = `${v.role}/${o.role}`; by[k] = (by[k] || 0) + 1; }
      } } });
    for (const k in cnt) (per[k] ??= {})[DESTS[level - 1].tier] = ((per[k][DESTS[level - 1].tier] || 0) + cnt[k].size / 16 / DESTS.filter((q) => q.tier === DESTS[level - 1].tier).length);
  }
  console.log(`X in whole trips: a person is on show ${seen.toFixed(1)} s or more before you reach them, never closer than ${near.toFixed(0)} m to a stall. Moved while standing still ${drift}/${still} steps. Overlaps with traffic ${through} ${JSON.stringify(by)}`);
  console.log('X per trip:', Object.entries(per).map(([k, v]) => `${k} ` + Object.entries(v).map(([t, c]) => `${t} ${c.toFixed(1)}`).join(' ')).join(', '));
  need(seen >= 2.2 && near >= 60 && !two, 'crossing rules'); need(!per.double.easy && !per.cross.easy, 'too early'); need(through === 0, 'someone drives through a parked car or a person'); need(drift < still * 0.01, 'parked things move'); need(walk > 5000 && slide < walk * 0.001, 'a tour group slides instead of walking'); need(per.stroll.easy > 0.35 && per.stroll.siao < 3, 'tour groups: too few or too many');
  for (const level of [2, 17, TOP]) for (let seed = 1; seed <= 30; seed++) { // tour groups: seeing them 300 ms late is fine in any state, running into one ends the trip
    const run = (act, boost, energy = 100) => { const s = new Sim({ trip: trip(level, seed), seed, only: 'stroll', pin: 1 }); if (boost) s.boosts[boost] = 2; let met = 0, id = -1, t0 = 0, at = 0;
      while (s.time < 25 && !s.over) { s.energy = energy; if (boost) s.boosts[boost] = 2; const p = s.patterns.find((q) => !q.done); if (p && p.id !== id && (p.contact - s.F) / s.cN < 4) { id = p.id; t0 = s.time; met++; } if (act && p?.id === id && s.time - t0 > 0.3 && !p.safe.includes(s.lane) && s.time > at) { s.move(Math.sign(p.safe.reduce((a, b) => (Math.abs(b - s.lane) < Math.abs(a - s.lane) ? b : a)) - s.lane)); at = s.time + 0.2; } s.step(DT); s.events.length = 0; } return { s, met }; };
    for (const b of [null, 'turbo', 'calm']) { const r = run(true, b); need(!r.s.over && r.met > 4, `level ${level}: tour group not fair ${b || ''}`); } need(!run(true, null, 15).s.over, 'tour group not fair when tired');
    const r = run(false); need(level < 7 || !r.s.over || (r.s.over.cause === 'police' && r.s.over.habit === 'stroll'), 'tour group without police');
  }
  let min = 9, prac = 0; // a flashing Myvi and you, whatever you do; and no food stops in practice
  for (const what of ['highbeam', 'gas']) for (let seed = 1; seed <= 60; seed++) { const r = rng(seed), s = new Sim({ trip: trip(TOP - (seed % 4), seed), seed, only: what }); if (s.nextStop()) prac++;
    while (s.time < 40 && !s.over && !s.won) { s.energy = 100; if (seed % 3 && r() < 0.03) s.move(r() < 0.5 ? -1 : 1); if (seed % 3 === 2 && r() < 0.02) s.brake(); s.step(DT); if (s.stopping) prac++; for (const v of s.npcs) if (v.role === 'beam' && v.state === 'pass') min = Math.min(min, Math.max(Math.abs(v.x - s.x) - v.hw - 0.8, Math.abs(v.d) - v.hl - 1.75)); s.events.length = 0; } }
  console.log(`X a flashing car never gets closer than ${min.toFixed(2)} m while passing`); need(min > -0.01, 'high beam drives through you'); need(!prac, 'food stop in practice');
  { // nobody drives through anybody: the flashing car, the one who won't let you overtake, and you after a hit or on turbo
    const over = (n, o, m = 0) => Math.abs(o.d - n.d) < o.hl + n.hl - m && Math.abs(o.x - n.x) < o.hw + n.hw - m, me = { d: 0, hl: 1.75, hw: 0.8 }; let cars = 0, bad = 0, self = 0, trips = 0;
    for (let level = 15; level <= TOP; level++) for (let seed = 1; seed <= 10; seed++) { trips++; const s = new Sim({ trip: trip(level, seed), seed }), r = rng(seed * 31 + level), t = new Map(), u = new Map();
      while (s.time < 90 && !s.over && !s.won) { s.energy = 100; s.step(DT); s.events.length = 0; if (s.parking || s.stopping) continue; me.x = s.x;
        const p = s.patterns.find((q) => !q.done && s.F < q.exit); if (seed % 2 && p?.revealed && p.safe.length && !p.safe.includes(s.lane) && r() < 0.1) s.move(Math.sign(p.safe[0] - s.lane)); else if (r() < 0.004) s.move(r() < 0.5 ? -1 : 1);
        for (const n of s.npcs) { if (n.role === 'beam' || n.role === 'gas') { if (!t.has(n.id)) t.set(n.id, 0); if (n.d > -12 && s.npcs.some((o) => o !== n && o.role !== 'split' && o.role !== 'fly' && o.d > -12 && over(n, o))) t.set(n.id, t.get(n.id) + DT); }
          if (n.model !== 'person' && n.role !== 'split' && !(n.y > 1.2) && over(me, n, 0.3)) u.set(n.id, (u.get(n.id) || 0) + DT); } }
      cars += t.size; bad += [...t.values()].filter((v) => v > 0.08).length; self += [...u.values()].filter((v) => v > 0.12).length; }
    console.log(`X ${trips} trips: ${bad} of ${cars} flashing or overtaking cars drove through somebody, you drove through ${self}`); need(cars > 40 && bad === 0, 'a car from behind drives through somebody'); need(self === 0, 'you drive through somebody');
  }
  const cost = [1, 17, 18, TOP].map((level) => { const s = new Sim({ trip: trip(level, 1), seed: 1 }); let k = 0; while (!s.over) { s.hurt('crash', { p: -1 }, 'block'); if (!s.over) { k++; need(s.invul - s.gostanT >= 1.2, 'protection'); } } return k; });
  console.log('X collisions survived from full energy (easy, medium, hard, very hard):', cost.join(' ')); need(cost[0] === 4 && cost[1] === 4 && cost[2] === 3 && cost[3] === 3, 'collision cost');
} else if (part === 'Y') { // the flying motor: warned in time, one lane only, never in bad company, and touching him ends the trip
  const per = [], warn = [9], sides = {}, ks = [0, 0, 0], near = {}; let through = 0, blocked = 0, back = 0, pair = 0, all = 0, hitClean = 0, reads = 0, passes = 0; const by = {};
  const check = (level, seed, o = {}) => { // follows every one of them through a trip
    const born = new Map(), r = play({ seed, level, ...o, onEvent: (e, s) => { if (e.type === 'act' && e.habit === 'fly') { const n = e.n; all++; born.set(n.id, s.time); ks[n.k]++; if (n.back) back++; sides[`${n.from}${n.dir}`] = (sides[`${n.from}${n.dir}`] || 0) + 1; if (s.npcs.some((v) => v.p === n.p && v.role === 'block')) pair++;
        need(n.model === 'flymoto' && n.role === 'fly' && Math.abs(n.dir) === 1 && ['ahead', 'behind'].includes(n.from), 'fly: shape'); need(!s.stopping && !s.parking, 'fly: starts while you stop'); } if (e.type === 'read' && e.habit === 'fly') reads++; },
      watch: (s) => { for (const n of s.npcs) if (n.role === 'fly' && !n.off) {
        need(Math.abs(n.lean) <= 1 && Number.isFinite(n.x + n.d + n.yaw + n.roll), 'fly: lean');
        if (n.T > 0) for (const v of s.npcs) if (['cross'].includes(v.role) && v.d > 0) need(false, 'fly: together with somebody crossing');
        if (Math.abs(n.d) < n.hl + 1.75 && !s.stopping) { // level with you
          if (!n.seenBy) { n.seenBy = 1; passes++; warn.push(s.time - born.get(n.id)); const q = s.nextStop(); if (q) near.stop = Math.min(near.stop ?? 1e9, q.S - s.S); if (s.pin === null) near.end = Math.min(near.end ?? 1e9, s.trip.total - s.S); }
          for (const l of [0, 1, 2]) if (l !== n.k) need(Math.abs(n.x - LX[l]) > n.hw + 0.8, 'fly: touches a second lane');
          if (![0, 1, 2].some((l) => l !== n.k && !s.npcs.some((v) => v !== n && !v.free && v.d > -3 && v.d < 8 && Math.abs(v.x - LX[l]) < v.hw + 0.8))) blocked++;
        }
        for (const v of s.npcs) if (v !== n && v.d > -3 && v.d < 90 && n.d > -3 && n.d < 90 && Math.abs(v.d - n.d) < v.hl + n.hl && Math.abs(v.x - n.x) < v.hw + n.hw) { through++; const k = `${n.from} ${v.role}/${v.model}/${v.flav || ''}`; by[k] = (by[k] || 0) + 1; }
      } } }); return r; };
  for (const level of LV) { const was = all; for (let seed = 1; seed <= 12; seed++) { const r = check(level, seed, seed % 3 ? {} : { mode: 'human', delay: 0.5 }); if (seed % 3) need(r.clean && r.won, `fly: perfect reader hurt on level ${level} (${r.why})`); } per.push((all - was) / 12); }
  need(!per[0] && !per[1], 'fly: too early'); need(per.slice(2).every((x, i) => x > 0.2 || trip(i + 3, 1).junctions.filter((j) => !j.bend).length > 2) /* three or more junctions leave him little room, they are the trouble there */ && per.at(-1) > per[5], 'fly: too rare'); need(Math.max(...per) < 5, 'fly: too many');
  for (const level of [3, 17, TOP]) for (const o of [{ boost: 'turbo' }, { boost: 'calm' }, { boost: 'minds' }, { energy: 15 }, { delay: 0.8 }]) for (let seed = 1; seed <= 12; seed++) if (check(level, seed, { ...o, opt: { only: 'fly', pin: 1 }, secs: 40 }).over) hitClean++;
  need(!hitClean, 'fly: hits somebody who moves within 0.8 s, or on a booster');
  console.log(`Y a trip by level: ${per.map((x) => x.toFixed(1)).join(' ')}\nY ${all} seen (${JSON.stringify(sides)}), ${pair} with a car beside him, ${back} coming back, level with you in lane ${ks.join('/')}. Warning before he is beside you ${Math.min(...warn).toFixed(2)} s at least, usual ${med(warn).toFixed(1)} s. Never closer than ${near.stop?.toFixed(0)} m to a stall, ${near.end?.toFixed(0)} m to the end. No open lane: ${blocked}. Overlaps with traffic ${through} ${JSON.stringify(by)}`);
  need(Math.min(...warn) >= 2.2, 'fly: less than 2.2 s of warning'); need(!blocked, 'fly: no open lane'); need(!through, 'fly: rides through somebody'); need(reads > passes * 0.6, 'fly: reading him is not counted'); need(near.stop > 30 && near.end > 45, 'fly: at a stall or the parking space'); need(ks.every((k) => k > all * 0.13) && Object.keys(sides).length === 4 && back > 20 && pair > 50, 'fly: always the same');
  // braking hard or crashing just as he comes: the warning stays as long
  const w2 = []; for (let seed = 1; seed <= 200; seed++) { const s = new Sim({ trip: trip(3 + (seed % (TOP - 2)), seed), seed, only: 'fly', pin: 1 }), r = rng(seed), t = new Map(); while (s.time < 40) { s.over = null; s.energy = 100; if (r() < 0.03) s.brake(); if (r() < 0.03) s.move(r() < 0.5 ? -1 : 1); if (r() < 0.002 && s.invul <= 0) s.hurt('crash', { p: -1 }, 'block'); s.step(DT); for (const e of s.events) if (e.type === 'act') t.set(e.n.id, s.time); s.events.length = 0; for (const n of s.npcs) if (n.role === 'fly' && !n.w && Math.abs(n.d) < n.hl + 1.75) { n.w = 1; w2.push(s.time - t.get(n.id)); } } }
  need(Math.min(...w2) >= 2.4, 'fly: braking or a crash shortens the warning');
  // standing in his way: the end, whatever protects you
  const res = {}; for (const what of ['nothing', 'shield', 'turbo', 'full tank']) { let n = 0; for (let seed = 1; seed <= 30; seed++) { const s = new Sim({ trip: trip(3 + seed, seed), seed, only: 'fly', pin: 1 }); let ev = 0; while (s.time < 60 && !s.over) { s.energy = what === 'full tank' ? 130 : 60; if (s.boosts[what] !== undefined) s.boosts[what] = what === 'shield' ? 1 : 2; const f = s.npcs.find((v) => v.role === 'fly' && v.T > 0); if (f && f.T < 0.8 && s.lane !== f.k && s.time > ev) { s.move(Math.sign(f.k - s.lane)); ev = s.time + 0.1; } s.step(DT); } if (s.over?.cause === 'police' && s.over.habit === 'fly' && s.over.n.state === 'tumble' && s.over.n.role === 'fly' && s.energy > 50) n++; } res[what] = n; }
  console.log(`Y shortest warning with braking and crashes ${Math.min(...w2).toFixed(2)} s. Driving into him ends the trip: ${JSON.stringify(res)} of 30`); need(Object.values(res).every((n) => n === 30), 'fly: hitting him must end the trip');
} else if (part === 'Z') { // the two-lane driver: both of his lanes are shut, the third is free, and there is time to get there
  const sum = {}, how = { 'his left lane': [0], 'his right lane': [1], 'from lane to lane beside him': [0, 0.35], 'the third lane': [2], 'out of the near lane 0.35 s before': [1, 0.35, 'out'], 'out of the far lane 0.7 s before': [0, 0.7, 'out'] };
  let deep = 9, wild = 0, sway = 0;
  for (const level of LV) for (const [name, [start, when, out]] of Object.entries(how)) for (let seed = 1; seed <= 6; seed++) {
    const o = (sum[name] ??= { met: 0, full: 0, soft: 0, none: 0, bad: new Set() }), s = new Sim({ trip: trip(level, seed), seed, only: 'straddle', pin: 1 }); let id = 0, got = null, at = 0, gone = 0, turned = 0;
    while (s.time < 30 && !s.over) {
      s.energy = 100; s.boosts.shield = 0; s.uncleT = 0; const n = s.npcs.find((v) => v.role === 'straddle' && !v.free && v.d > -3);
      if (id && !got && n?.p !== id && s.npcs.some((v) => v.p === id && v.role === 'leave')) id = 0; // somebody was making room beside him, so he just drove on (test/crash.mjs checks those)
      if (n && n.p !== id) { if (id) { o.met++; o[got || 'none']++; if ((name.includes('third') || out ? got : got !== 'full')) o.bad.add(level); } id = n.p; got = null; turned = 0; }
      if (n) { const free = s.pat(n.p).safe[0], near = 1, farLane = 2 - free, lanes = free === 2 ? [0, 1] : [2, 1]; // lanes: far from the free one, next to it
        const base = start === 2 ? free : out ? (start ? near : farLane) : lanes.slice().sort()[start]; let want = base; if (when && n.T < when) turned = 1; if (turned) want = out ? free : lanes.find((l) => l !== base);
        if (s.lane !== want && s.time > at && (turned || start === 2 || n.T > 0.9)) { s.move(Math.sign(want - s.lane)); at = s.time + 0.12; }
        if (start === 2 && s.lane === free && n.T < 0.8) wild = Math.max(wild, (n.x - n.mid) * Math.sign(LX[free] - n.mid)); }
      if (s.gostanT <= 0) s.invul = 0; s.step(DT); for (const e of s.events) if ((e.type === 'hit' || e.type === 'bump') && e.n?.role && e.habit === 'straddle') { got = e.type === 'hit' ? 'full' : 'soft'; if (got === 'full') deep = Math.min(deep, e.n.hw + 0.8 - Math.abs(e.n.x - s.x)); } s.events.length = 0;
    }
  }
  for (const [k, o] of Object.entries(sum)) { const free = k.includes('third') || k.startsWith('out'); console.log('Z', k.padEnd(36), `${o.met} passes: full crash ${o.full}, scrape ${o.soft}, nothing ${o.none}`); need(o.met > 300 && o[free ? 'none' : 'full'] === o.met, `two-lane driver: ${k}, wrong on level ${[...o.bad]}`); }
  console.log(`Z the cars overlap by ${deep.toFixed(2)} m or more in every crash. Leaning towards somebody in the free lane: ${wild.toFixed(2)} m at most`); need(deep > 0.3, 'two-lane driver: a crash with hardly any contact'); need(wild < 0.3, 'two-lane driver: leans towards the free lane');
} else if (part === 'R') { // rhythm: gaps, set pieces, the end of the trip, food at the right time
  const gap = [], sets = [], hungry = [], tired = [], first = []; let none = 0;
  for (const level of LV) {
    let worst = 0, set = 0, at = [], low = 0, time = 0;
    for (let seed = 1; seed <= 10; seed++) {
      let busy = 0, mine = 0, ate = 0;
      const r = play({ seed, level, watch: (s) => { if (s.stopping) busy += DT; const on = s.patterns.some((p) => s.F >= p.contact - (p.still ? 3 * s.cN : p.road ? 2 * s.cN : 1) && s.F <= p.exit + 1) || s.npcs.some((n) => n.role === 'gas' || n.role === 'beam' || (n.role === 'fly' && !n.off && n.T > 0) || (s.boosts.turbo > 0 && n.role === 'leave' && n.d > 0 && n.d < 40)); if (on || s.trip.total - s.S < 100) busy = s.time; else if (s.time > 6) worst = Math.max(worst, s.time - busy); },
        onEvent: (e, s) => { if (e.type === 'set' && e.phase === 'end') mine++; } }); if (!mine) { none++; console.log(`  no set piece: level ${level} seed ${seed}`); } set += mine;
      play({ seed, level, mode: 'human', delay: 0.5, slip: 0.15, onEvent: (e) => { if (e.type === 'eat') at.push(e.energy - e.stop.energy); }, watch: (s) => { time++; if (s.low) low++; } });
    }
    gap.push(worst.toFixed(1)); sets.push((set / 10).toFixed(1)); hungry.push(Math.round(med(at))); tired.push(Math.round((100 * low) / time));
    if (level > 3) need(worst <= 6.5, `level ${level}: ${worst.toFixed(1)} s with nothing happening`);
  }
  console.log(`R longest quiet stretch, seconds: ${gap.join(' ')}\nR set pieces per trip: ${sets.join(' ')}\nR energy when the food arrives, average player: ${hungry.join(' ')}\nR % of the time tired, average player: ${tired.join(' ')}`); need(!none, `${none} trips without a set piece`);
} else if (part === 'F') {
  if (a1 === 'fps') { // the page never steps longer than 1/60 s; players act once per frame
    const rows = [['144 fps', (s) => s.step(1 / 144)], ['30 fps', (s) => { s.step(DT); if (!s.over && !s.won) s.step(DT); }], ['uneven', (s) => s.step(0.001 + ((s.time * 7919) % 1) * 0.0157)]].map(([k, paced]) => { let ok = 0, n = 0; for (const level of AT) for (let seed = 1; seed <= 12; seed++) { const r = play({ seed, level, paced }); n++; if (r.clean && r.won) ok++; } need(ok === n, `${k}: ${n - ok} trips not clean`); return `${k} ${ok}/${n}`; });
    const p = [(s) => s.step(1 / 144), null, (s) => { s.step(DT); if (!s.over && !s.won) s.step(DT); }].map((paced) => { let w = 0; for (let seed = 1; seed <= 150; seed++) if (play({ seed, level: 26, mode: 'human', delay: 0.4, slip: 0.12, paced }).won) w++; return w / 150; });
    console.log(`F untouched reader: ${rows.join(', ')}. 400 ms player on level 26 at 144 / 60 / 30 fps: ${p.map((x) => Math.round(x * 100) + '%').join(' ')}`); need(Math.max(...p) - Math.min(...p) < 0.13, 'frame rate changes the difficulty');
  } else if (a1 === 'mess') { // every button and booster at once, everywhere, with people crossing, food and parking in between
    let police = 0, ate = 0, won = 0, turboHit = 0, n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const level = 13 + (seed % 23), r = rng(seed * 31), s = new Sim({ trip: trip(level, seed), seed }); let ends = 0, prev = 1e9; n++;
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
    const row = [17, 26, TOP].map((level) => [0, 1, 2].map((ease) => { let w = 0; for (let seed = 1; seed <= 100; seed++) if (play({ seed, level, mode: 'human', delay: 0.45, slip: 0.13, opt: { trip: makeTrip({ dest: DESTS[level - 1].id, seed, ease }) } }).won) w++; return w; }));
    console.log('F hidden help 0/1/2, 450 ms player: ' + row.map((r, i) => `level ${[17, 26, TOP][i]} ${r.map((x) => Math.round(x) + '%').join(' ')}`).join(', ')); row.forEach((r) => need(r[2] >= r[0] - 6 && r[2] - r[0] < 40, 'help should be small and help'));
  } else if (a1 === 'boost') { // the same meal with each booster, or none: is it worth stopping for?
    const row = ['none', 'turbo', 'shield', 'calm', 'minds', 'horn'].filter((b) => !a2 || b === a2).map((boost) => { let w = 0; for (let seed = 1; seed <= 120; seed++) { const t = trip(26, seed); t.stops.forEach((q) => { q.energy = 55; q.boost = boost === 'none' ? null : boost; }); if (play({ seed, level: 26, mode: 'human', delay: 0.47, slip: 0.14, opt: { trip: t } }).won) w++; } return [boost, w / 1.2]; });
    console.log('F level 26, 470 ms player, same meal with each booster: ' + row.map(([k, v]) => `${k} ${Math.round(v)}%`).join(' '));
  } else { // people who don't eat some dishes get an equally hard trip
    const NO = NOPORK, row = [];
    for (const level of [8, 17, 26, TOP]) { const [ms, slip] = who(5, level), w = [[], NO].map((avoid) => { let k = 0; for (let seed = 1; seed <= 120; seed++) if (play({ seed, level, mode: 'human', delay: ms / 1000, slip, opt: { trip: makeTrip({ dest: DESTS[level - 1].id, seed, avoid }) } }).won) k++; return k / 1.2; }); row.push(`level ${level} ${w.map((x) => Math.round(x) + '%').join(' / ')}`); need(Math.abs(w[0] - w[1]) <= 12, `level ${level}: other dishes change the trip`); }
    let ok = 0; for (const level of LV) for (let seed = 1; seed <= 3; seed++) { const r = play({ seed, level, opt: { trip: makeTrip({ dest: DESTS[level - 1].id, seed, avoid: NO }) } }); if (r.clean && r.won && r.s.eaten.length === r.s.trip.stops.length) ok++; }
    console.log(`F any dish / some avoided, improving player: ${row.join(', ')}. Reader untouched and fed ${ok}/${3 * TOP}`); need(ok === 3 * TOP, 'avoid: reader');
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
    secs += play({ seed, level: 4 + (seed % 32), watch }).time;
    play({ seed, level: 4 + (seed % 32), watch, mode: 'human', delay: 0.4 });
    const s = new Sim({ trip: trip(4 + (seed % 32), seed), seed }), r = rng(seed); // pure lane-spam, invulnerable
    while (s.time < 120 && !s.parking && !s.over) { s.invul = 1; if (r() < 0.04) s.move(r() < 0.5 ? -1 : 1); s.step(DT); watch(s); s.events.length = 0; }
  }
  console.log(`M ${passes} overtakes (${lines} on the lane line): closest to player ${min.toFixed(2)} m, to traffic ${minCar.toFixed(2)} m. variants ${JSON.stringify(seen)}`);
  for (const k of Object.keys(mix).sort()) { const tot = Object.values(mix[k]).reduce((a, b) => a + b, 0); console.log('M mix', k.padEnd(11), Object.entries(mix[k]).sort((a, b) => b[1] - a[1]).map(([m, v]) => `${m} ${Math.round((100 * v) / tot)}%`).join(' ')); }
  need(min > 0, 'bike overlaps player'); need(lines > 10, 'no lane splitting'); need(minCar > -0.05, 'bike overlaps traffic'); need(Object.keys(perStage).length === 4 && Object.keys(seen).length === 5, 'bikes missing');
}
process.exit(bad ? 1 : 0);
