// Crash and driving test: nobody flies, nobody drives through anybody, nobody jumps about. Every pair of vehicles, every step.
//   node test/crash.mjs [levels e.g. 1,10,20] [trips per level] [--turbo]   (--turbo = the booster is on all the time)
import { Sim, DIM, P, LX } from '../src/sim.js';
import { DESTS, makeTrip, setTrip } from '../src/levels.js';
const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), LV = args[0] ? args[0].split(',').map(Number) : DESTS.map((d) => d.level), N = +(args[1] || 6), turbo = process.argv.includes('--turbo'), show = process.argv.includes('--show');
const DT = 1 / 60, SLACK = 0.12; // metres two vehicles may touch by
const T = { trips: 0, secs: 0, crashes: 0, bumps: 0, meals: 0, air: 0, me: 0, pair: 0, jump: 0, held: 0, longest: 0, won: 0, stuck: 0 }, who = {}, ex = [];
const body = (n) => n.model !== 'person' && !n.dead && n.d > -12 && n.d < 90;
for (const L of LV) for (let k = 0; k < N; k++) {
  const trip = makeTrip({ dest: DESTS.find((d) => d.level === L).id, seed: k + 1 }); setTrip(trip);
  const s = new Sim({ trip, seed: k * 7 + L, veteran: true, mercy: true }), rnd = (() => { let q = L * 97 + k * 13 + 1; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
  const was = new Map(), on = new Set(), air = new Set(); let next = 1, held = 0, stopped = 0; T.trips++;
  const note = (type, key, info) => { T[type]++; who[`${type} ${key}`] = (who[`${type} ${key}`] || 0) + 1; if (ex.length < 40) ex.push(`${type} L${L} trip ${k} t=${s.time.toFixed(1)} S=${s.S.toFixed(0)} ${key} ${info}`); };
  const emit = s.emit; s.emit = function (t, e) { if (t === 'hit') T.crashes++; if (t === 'bump') T.bumps++; if (t === 'eat') T.meals++; return emit.call(this, t, e); };
  for (let i = 0; i < 60 * 260 && !s.over && !s.won; i++) {
    s.energy = Math.max(s.energy, 60); if (turbo) s.boosts.turbo = 5; // this driver never faints: more crashes per trip
    // a clumsy driver: goes for the free lane, late, and picks a wrong one now and then
    if (s.time > next) {
      next = s.time + 0.35 + rnd() * 0.5; const stop = s.nextStop?.(), want = stop && stop.S - s.S < 150 ? 0 : null, p = s.patterns.find((q) => !q.done && q.contact > s.F);
      const block = (l) => s.npcs.some((n) => !n.free && Math.abs(n.x - LX[l]) < n.hw + P.hw && n.d > -4 && n.d < 9 + s.v * 0.8), go = want ?? (rnd() < 0.3 ? Math.floor(rnd() * 3) : !block(s.lane) ? s.lane : p?.safe.length ? p.safe[0] : s.lane);
      if (go !== s.lane) s.move(Math.sign(go - s.lane)); if (rnd() < 0.02) s.brake(); if (rnd() < 0.03) s.horn(); if (rnd() < 0.08) s.usePower(); // whenever, also in the middle of a mess
    }
    s.step(DT); T.secs += DT; if (s.over?.cause === 'police') break;
    for (const n of s.npcs) if (!body(n)) was.delete(n.id);
    const A = s.npcs.filter(body), seen = new Set();
    for (const n of A) {
      if ((n.y || 0) > 0.05) { if (!air.has(n.id)) { air.add(n.id); note('air', n.model, `d=${n.d.toFixed(1)}`); } }
      const w = was.get(n.id); if (w && n.role !== 'fly' && n.d < 45 && n.d > -12 && (Math.abs(n.d - w[0]) > 1.4 || Math.abs(n.x - w[1]) > (n.role === 'split' ? 1 : 0.42))) note('jump', n.role, `dd=${(n.d - w[0]).toFixed(2)} dx=${(n.x - w[1]).toFixed(2)} d=${n.d.toFixed(1)}`);
      was.set(n.id, [n.d, n.x]);
      const lx = n.hw + P.hw - Math.abs(n.x - s.x), ld = n.hl + P.hl - Math.abs(n.d); if (lx > SLACK * 2 && ld > 0.9 && (n.y || 0) < 1.2) { const key = 'me' + n.id; seen.add(key); if (!on.has(key)) note('me', n.role + ' ' + n.model, `in=${lx.toFixed(2)}/${ld.toFixed(2)} invul=${s.invul.toFixed(1)} d=${n.d.toFixed(1)} x=${s.x.toFixed(2)}>${LX[s.lane]} his=${n.x.toFixed(2)}>${(n.goal ?? 0).toFixed(1)} lat=${(n.lat ?? 0).toFixed(1)} w=${(n.w ?? 0).toFixed(0)} v=${s.v.toFixed(0)}`); }
    }
    for (let a = 0; a < A.length; a++) for (let b = a + 1; b < A.length; b++) { const n = A[a], o = A[b]; if (Math.abs(n.d - o.d) < n.hl + o.hl - 0.3 && Math.abs(n.x - o.x) < n.hw + o.hw - SLACK) { const key = n.id + '-' + o.id; seen.add(key); if (!on.has(key)) note('pair', [n.role, o.role].sort().join('+'), `d=${n.d.toFixed(1)}/${o.d.toFixed(1)} x=${n.x.toFixed(1)}/${o.x.toFixed(1)}`); } }
    on.clear(); for (const q of seen) on.add(q);
    if (s.held > 0) { T.held += DT; held += DT; T.longest = Math.max(T.longest, held); } else held = 0;
  }
  if (s.won) T.won++; else if (!s.over) T.stuck++;
}
console.log(`${T.trips} trips, ${(T.secs / 60).toFixed(0)} min, ${T.crashes} crashes, ${T.bumps} scrapes, ${T.meals} meals, ${T.won} arrived, ${T.stuck} stuck${turbo ? ', turbo all the way' : ''}`);
console.log(`in the air ${T.air} | through you ${T.me} | through each other ${T.pair} | sudden jumps ${T.jump} | waiting behind somebody ${T.held.toFixed(0)} s, longest ${T.longest.toFixed(1)} s`);
if (show) { console.log(Object.entries(who).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${v} ${k}`).join('\n')); console.log(ex.slice(0, 40).join('\n')); }
const bad = T.air + T.me + T.pair + T.jump + T.stuck; console.log(bad ? `FAILED: ${bad}` : 'ALL PASS'); process.exitCode = bad ? 1 : 0;
