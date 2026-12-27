// The uncle: hit at the start, hit again while he chases, hit after he gave up, shield, food. node test/uncle.mjs
import assert from 'node:assert/strict';
import { CHASE, Sim } from '../src/sim.js';
import { DESTS, makeTrip } from '../src/levels.js';
const DT = 1 / 60; let n = 0, slow = 0;
// nobody else on the road, so that only the hits made here count
const game = (d, seed) => { const s = new Sim({ trip: makeTrip({ dest: d.id, seed }), seed }); s.go = (t) => { for (let i = 0; i < t / DT && !s.over; i++) { s.npcs = []; s.patterns = []; s.queue = []; s.step(DT); const q = s.corner; if (q && !q.done) s.move(q.dir); s.events.length = 0; } return s; }; return s; };
const car = (s) => { for (let i = 0; i < 900 && !s.npcs.some((v) => !v.free && v.model !== 'person'); i++) s.step(DT); const v = s.npcs.find((q) => !q.free && q.model !== 'person'); assert(v, 'no car to hit'); return v; };
const hit = (s, soft) => { const v = car(new Sim({ trip: s.trip, seed: s.trip.seed, mercy: true })); s.npcs = [v]; s.collided = s.hurt(soft ? 'bump' : 'crash', v, 'block'); if (soft && !s.over) { s.uncleT = s.chase = CHASE.bump; s.uncleArmed = true; } s.events.length = 0; };
for (const d of DESTS) for (const seed of [1, 2]) for (const soft of [false, true]) {
  const at = `${d.id}/${seed}${soft ? ' scrape' : ''}`; let s;
  for (const t of [0.5, 3, CHASE.start - 0.2]) { s = game(d, seed).go(t); hit(s, soft); assert.equal(s.over?.cause, 'uncle', `${at}: hit after ${t} s and he let go`); assert(s.over.start, `${at}: not told as a start`); }
  s = game(d, seed).go(CHASE.start + 0.3); hit(s, soft); assert(!s.over, `${at}: caught on the first hit after he gave up`);
  for (const t of [1.5, 3, 4.2]) { s = game(d, seed).go(CHASE.start + 0.3); hit(s, soft); s.go(t); hit(s, soft); assert.equal(s.over?.cause, 'uncle', `${at}: second hit after ${t} s and he let go`); assert(!s.over.start); }
  s = game(d, seed).go(CHASE.start + 0.3); hit(s, soft); s.go(CHASE.hit + 1.3); hit(s, soft); assert(!s.over, `${at}: caught long after he gave up`);
  s = game(d, seed).go(1); s.boosts.shield = 1; hit(s, soft); assert(!s.over && !s.boosts.shield, `${at}: the shield did not take it`); hit(s, soft); assert.equal(s.over?.cause, 'uncle', `${at}: one shield took two`);
  n++;
}
console.log(`ALL PASS ${n} trips: caught at the start and on the second hit, never after he gave up, a shield takes one`);
