// Pure game rules: no DOM, no Three.js. Same code runs in the browser and in test/sim.mjs.
//
// Everything in traffic lives in a "flow frame" that moves at FLOW x cruise speed. A vehicle's
// distance ahead is  d = fp + off - F,  where F is how much flow the player has eaten up.
// Behaviours key off tau (seconds until contact at the current speed), latched so it only falls.
// That keeps every tell the same number of seconds long at any speed, even when you brake.

import { BASE } from './cars.js';
import { DESTS, getTrip, levelAt, setTrip, stageAt } from './levels.js';

export const LANE = 3.2;
export const LX = [-LANE, 0, LANE];
export const FLOW = 0.45;
export const P = { hw: 0.8, hl: 1.75 };
export const DIM = {
  hatch: [0.85, 1.8], sedan: [0.88, 2.1], mpv: [0.9, 2.15], van: [0.92, 2.3],
  lorry: [1.08, 3.3], bus: [1.15, 4.6], trishaw: [0.62, 1.35], moto: [0.36, 0.95], bicycle: [0.34, 0.9],
  flymoto: [0.36, 1.1],
  person: [0.28, 0.25], // smaller than the body
};
const HORIZON = 125;
// On a trip energy is used up by the metre (trip.full = how far 100 takes you), so "when am I empty" is always an exact place. drain = per second, practice only.
// One collision costs one amount, by level: 4 collisions on easy and medium trips, 3 on hard. A light scrape costs `bump`, but the next collision while the uncle chases you counts in full.
export const ENERGY = { start: 100, max: 130, low: 30, bump: 8, drain: { easy: 0.35, mid: 0.5, hard: 0.42, siao: 0.4 }, hit: DESTS.map(({ level: L }) => +(L < 18 ? 21 + 0.24 * (L - 1) : 25 + 0.41 * (L - 17)).toFixed(1)) }; // hit: by level, no jumps, 21 to 32
const SAFE = 2.6; // seconds of protection after any collision, on top of the time spent reversing
const BOOST = { turbo: 8, shield: 1, calm: 16, minds: 26, horn: 18 }; // seconds; shield = one hit
const RATE = { low: 0.88, calm: 0.72, turbo: 1.35 }; // how fast the whole road plays. Slower = the same tells last longer
const ROUGH = 0.68; // a bumpy patch slows the whole road for a moment. Nothing else: no damage, no energy
export const EAT = 5.4; const BRAKE = 32; // seconds at the stall (the eating scene, eatscene.js) / metres to pull over in
// Coins. Values, and what a good moment pays. arrive = [fixed, per level]. Coins never touch this.rnd: the traffic is the same with or without them.
export const COIN = { coin: 1, big: 5, rush: 9, read: 1, close: 1, streak: 2, set: 3, eat: 3, arrive: [8, 1] };
const TRICK = ['nosig', 'insta', 'proper', 'wrong', 'follow', 'fake', 'decor', 'door', 'gostan', 'highbeam', 'cross', 'fly']; // coins stay out of these: a trail would tell you the answer
const TAKE = 1.4, FAR = 60; // how close (sideways) picks a coin up / coins further ahead than this still move along when a crash or braking shifts the traffic
const PARK = 45, CLEAR = 90; // metres before the destination: the car takes over / the last traffic is behind you
const PARK_X = 4.1; // half on the kerb line, like everybody else
const WALK = 1.15; // m/s, holiday pace
const STROLL = { armenian: 0.75, chulia: 0.6, gurney: 0.75, ferringhi: 0.8, hill: 0.6, balik: 0.6, bayan: 0.35, penang: 0.5, pantai: 0.45, weld: 0.35, airitam: 0.45 }; // chance that a plain slow car is a group of travellers instead. Nobody walks on the bridge
const KERB = 5.6; // where people wait to cross
const STAND = FLOW / (1 - FLOW); // extra closing speed of something that stands still, per metre of flow
const EDGE = 4.8; // overtaking bikes squeeze along here, clear of every lane
// The flying motor. He rides in along the edge of the road, then cuts across and is level with you in one lane only. Seconds of cutting, metres from the middle where he rides, how much faster than you (behind) or how fast towards you (ahead).
const FLY = { cut: 1.9, edge: 5.6, past: 12, oncoming: 6 };
const LEAN = { from: 1.1, by: 0.42 }; // the two-lane driver: seconds before he is beside you, metres he leans over your lane
// Fakes and cut-ins without a signal drive like anybody else until you are this close (seconds before you are level), then the move is quick. Both from the same range, so when he starts tells you nothing. first = extra on level 1, gone by level 4.
const START = { min: 0.96, max: 1.2, first: 0.06 }, NOSIG = { lead: 0.32, dur: 0.42 }, INSTA = { lead: 0.32, dur: 0.36 }; // lead = nose turns first, dur = how long he takes to cross
const RIDERS = ['rider', 'rider', 'rider', 'rider', 'delivery', 'delivery', 'delivery', 'family', 'family', 'uncle', 'uncle', 'gas'];

// In the order the levels teach them.
export const HABITS = ['nosig', 'fake', 'decor', 'straddle', 'wrong', 'double', 'cross', 'hog', 'snake', 'maybe', 'insta', 'follow', 'gas', 'door', 'gostan', 'highbeam', 'fly'];
// Five ways to fake you. u = 0..1 through the act. Each gives [how far to the line, how far the nose turns, brake lights].
// Whatever he does, he stops at the line (w = 1) and goes back. A real one keeps coming: that is the only tell they share.
const bump = (u, a, b) => (u > a && u < b ? Math.sin(((u - a) / (b - a)) * Math.PI) ** 2 : 0);
const hold = (u, a, b) => smooth(u / a) * (1 - smooth((u - b) / (1 - b)));
export const FAKES = {
  slide: (u) => [hold(u, 0.45, 0.7), 0, false],                                             // drifts over, sits on the line, drifts back
  jab: (u) => [bump(u, 0, 0.42) * 0.55 + bump(u, 0.42, 1), 0, false],                       // a small one, then a big one
  nose: (u) => [hold(u, 0.4, 0.6) * 0.5, hold(u, 0.3, 0.6), false],                         // turns in like a real one, then thinks again
  brake: (u) => [hold(u, 0.55, 0.75) * 0.85, hold(u, 0.5, 0.7) * 0.4, u < 0.75],            // brakes and signals as if he found his junction
  swing: (u) => [bump(u, 0.3, 1) - bump(u, 0, 0.42) * 0.4, bump(u, 0.3, 0.85) * 0.6, false], // swings out the other way first, like a lorry
};
const LOOKS = { bicycle: ['uncle', 'uncle', 'tourist', 'student'], trishaw: ['tourists', 'tourists', 'empty'] }; // variants drawn in vehicles.js

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const approach = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

export class Sim {
  // trip    from makeTrip(); becomes the active trip. Its destination's level sets the difficulty
  // startS  dev: start this many metres into the trip
  // only / pin   testing: one habit on repeat / stay in one leg forever
  // ability what the car can do, see cars.js
  constructor({ trip = null, seed = 1, startS = 0, only = null, pin = null, ability = BASE } = {}) {
    this.r = seed >>> 0 || 1; this.seed0 = this.r % 9973; this.fakeN = 0; this.strollN = 0; this.standing = 0; this.fd = (this.seed0 * 1640531527) >>> 0; this.flyDir = 0; this.flies = 0;
    this.t = 0; this.time = 0;
    this.trip = trip ? setTrip(trip) : getTrip();
    this.only = only; this.pin = pin;
    const can = this.ability = { ...BASE, ...ability }; this.slide = 0; this.paid = !only && pin === null; // practice has no coins and no hunger to speak of
    this.startEnergy = ENERGY.start + can.hp; this.maxEnergy = ENERGY.max + can.hp; this.burnRate = this.paid ? (this.startEnergy / this.trip.full) * can.hunger : 0;
    this.coins = 0; this.picked = 0; this.rush = 0; this.coinRow = 0; this.change = 0; this.cd = (this.seed0 * 2654435761) >>> 0; this.coinLane = 1; this.laid = new Set(); this.cid = 0;
    this.energy = this.startEnergy; this.low = false; this.boosts = { turbo: 0, shield: 0, calm: 0, minds: 0, horn: 0 };
    this.stopping = null; this.eatT = 0; this.eaten = []; this.meals = []; this.rough = null; this.memo = new Map();
    this.won = false; this.parking = false;
    this.F = 0; this.S = this.startS = pin === null ? startS : this.trip.legs[pin].start;
    this.stage = stageAt(this.S).index; this.passed = new Set((this.trip.stops || []).filter((q) => q.S <= this.S));
    this.lane = 1; this.fromLane = 1; this.x = 0; this.vx = 0; this.flinch = 0; this.flinchDir = 0;
    this.cruise = 0;
    this.brakeT = 0; this.brakeCd = 0; this.hornCd = 0; this.invul = 0; this.gostanT = 0;
    this.uncleT = 3.2; this.uncleArmed = false; // he is on screen at the start, but can't grab you yet
    this.npcs = []; this.items = []; this.patterns = []; this.events = [];
    this.nid = 1; this.pid = 1;
    this.age = {}; this.intros = 0; // director memory
    this.queue = []; this.waveLeft = 3; this.setDone = null; this.closed = false; this.setClean = false;
    this.count = 0; this.lastSafe = [0, 1, 2];
    this.exit = 0;
    this.dist = 0; this.reads = 0; this.combo = 1; this.bestCombo = 1; this.changes = 0;
    this.splitT = 4;
    this.streak = 0; this.closes = 0; this.sets = 0;
    this.over = null;
    this.refreshSpeed(0);
    this.v = Math.max(14, this.cruise * 0.7);
    this.exit = this.cN * 2.2;
    this.emit('stage', { index: this.stage });
    if (can.start in BOOST) this.startBoost(can.start);
  }

  // ---- helpers
  rnd() { // mulberry32
    this.r = (this.r + 0x6d2b79f5) | 0;
    let t = Math.imul(this.r ^ (this.r >>> 15), 1 | this.r);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  level(S) {
    const k = Math.floor(S / 4); let a = this.memo.get(k); // called every step, so remember it per 4 m
    if (!a) { if (this.memo.size > 1500) this.memo.clear(); this.memo.set(k, a = this.levelNow(k * 4)); }
    return a;
  }
  levelNow(S) {
    if (this.pin === null) { const a = levelAt(S); a.key = a.index; return a; }
    const { start, len } = this.trip.legs[this.pin], c = Math.floor((S - start) / len);
    const a = levelAt(S - c * len); a.key = `${this.pin}/${c}`; return a;
  }
  refreshSpeed(dt) {
    const a = this.level(this.S);
    this.h = a.h; this.tier = a.tier;
    this.cruise = this.cruise ? approach(this.cruise, a.speed, dt * 2.5) : a.speed; // no jolt between stages
    this.cN = this.cruise * (1 - FLOW);
    if (a.index !== this.stage) { const same = this.trip.legs[this.stage]?.zone === a.stage.zone; this.stage = a.index; if (!same) this.emit('stage', { index: a.index }); } // still the same street: nothing to announce
  }

  // ---- input
  move(dir) {
    if (this.over || this.parking || this.stopping || this.gostanT > 0) return;
    const nl = this.lane + dir;
    if (nl < 0 || nl > 2) { this.flinch = 0.16; this.flinchDir = dir * 0.4; return; }
    const g = this.npcs.find((n) => n.role === 'gas' && n.lane === nl && n.state !== 'tail' && n.state !== 'drop' && n.d > -6.6 && n.d < 4.1);
    if (g) {
      if (g.state !== 'surge') { g.state = 'surge'; this.emit('act', { habit: 'gas', n: g }); }
      this.flinch = 0.24; this.flinchDir = dir * 0.75;
      return;
    }
    if (this.invul > 0) { // protected after a hit: still nobody drives through anybody
      const o = this.npcs.find((n) => this.solid(n) && Math.abs(n.d) < n.hl + P.hl && Math.abs(n.x - LX[nl]) < n.hw + P.hw - 0.1);
      if (o) { if (this.boosts.turbo > 0) this.giveWay(o); this.flinch = 0.24; this.flinchDir = dir * 0.5; return; } // on turbo he makes room, so the next try works
    }
    for (const n of this.npcs) if (n.role === 'leave' && n.toss === undefined && n.model !== 'person' && Math.abs(n.d) < n.hl + P.hl + 2 && Math.abs(n.x - LX[nl]) < n.hw + P.hw) this.giveWay(n); // somebody still driving off beside you
    // leaving it to the last moment is worth something
    const late = this.npcs.find((n) => !n.free && !n.close && Math.abs(n.x - this.x) < 1.2 && n.d > n.hl + P.hl && (n.d - n.hl - P.hl) / this.cN < 0.75);
    if (late) late.late = true;
    this.fromLane = this.lane; this.lane = nl; this.changes++;
    this.emit('move', { dir });
  }
  horn() {
    if (this.over || this.won || this.hornCd > 0) return;
    this.hornCd = 0.9;
    this.emit('horn', { super: this.boosts.horn > 0 });
    if (this.boosts.horn > 0) for (const p of this.patterns) if (p.type !== 'cross' && (p.type !== 'fly' || p.spawned)) { // super horn: whoever is in your lane, or might come into it, clears off
      const mem = this.npcs.filter((n) => n.p === p.id && !n.free), hit = mem.filter((n) => n.role !== 'block' || Math.abs(n.x - LX[this.lane]) < n.hw + P.hw);
      if (p.done || !hit.some((n) => n.T < 3.4 && n.d > n.hl + P.hl)) continue;
      for (const n of hit) this.giveWay(n);
      p.revealed = true; p.safe = p.safe.includes(this.lane) ? p.safe : [...p.safe, this.lane];
    }
    for (const n of this.npcs) {
      if (n.free || n.T > 3.4 || n.d < 0) continue;
      n.startle = 0.35;
      if (n.role === 'hog' && n.lane === this.lane && !this.npcs.some((o) => o.p === n.p && o.parted)) { // one of them tucks in beside his friend
        const p = this.pat(n.p); n.parted = true; n.partX = [-1.45, p.safe[0] === 0 ? 1.95 : -1.95, 1.45][n.lane];
        p.safe = [...p.safe, n.lane];
        this.emit('part', { n });
      }
      if (n.role === 'cross' && n.state === 'go') n.stare = 0.7; // people don't run from a horn. They stop and look at you
      if (n.role === 'maybe' && !n.commit) { n.commit = true; this.emit('part', { n }); }
    }
  }
  brake() {
    if (this.over || this.parking || this.stopping || this.brakeCd > 0) return;
    this.brakeT = 0.75 / (this.boosts.turbo > 0 ? 1 : this.boosts.calm > 0 ? RATE.calm : this.low ? RATE.low : 1); this.brakeCd = 2.6;
    this.emit('brake');
  }
  pat(id) { return this.patterns.find((p) => p.id === id); }

  // ---- director
  npc(p, model, lane, contact, extra = {}) {
    if ((model === 'trishaw' || model === 'bicycle') && stageAt(this.S + contact - this.F).stage.zone === 'bridge') model = model === 'bicycle' ? 'moto' : 'van'; // would be seen on the bridge
    const [hw, hl] = DIM[model];
    const n = {
      id: this.nid++, p: p.id, model, lane, L: lane, x: LX[lane], hw, hl,
      fp: contact + hl + P.hl, off: 0, d: 999, T: 99, role: 'block',
      blink: 0, brake: false, rev: false, yaw: 0, roll: 0, startle: 0, tint: Math.floor(this.rnd() * 1000),
      wasLong: false, hit: false, truth: 0, ...extra,
    };
    if (!n.variant && (model === 'moto' || LOOKS[model])) n.variant = this.pick(LOOKS[model] || RIDERS); // looks only
    this.npcs.push(n);
    p.exit = Math.max(p.exit, n.fp + hl + P.hl);
    return n;
  }
  weighted(w) {
    let sum = 0; for (const k in w) sum += w[k];
    let q = this.rnd() * sum, last = null;
    for (const k in w) { if (!w[k]) continue; last = k; q -= w[k]; if (q <= 0) break; }
    return last;
  }
  // ordinary slow traffic in one lane, each kind with its own manner (see driveFlavour)
  fill(p, lane, contact, force) {
    const kind = force || this.weighted(this.lv.mix);
    if (kind === 'motos') { for (const o of [-0.72, 0.72]) this.npc(p, 'moto', lane, contact + this.rnd() * 0.8).x += o; return; }
    const n = this.npc(p, kind, lane, contact), side = lane - 1;
    const free = side && this.lv.stage.zone !== 'bridge' && !this.npcs.some((o) => o.role === 'split' && o.s === side); // room at the kerb
    if (kind === 'bicycle') n.flav = 'wobble';
    else if (kind === 'trishaw') n.flav = 'crawl';
    else if (n.model === 'bus' && free && this.rnd() < 0.6) { n.flav = 'stop'; n.edge = side; n.x = LX[lane] + side * 0.75; }
    else if (n.model === 'van' && free && this.rnd() < 0.6) { n.flav = 'park'; n.edge = side; n.x = LX[lane] + side * 0.5; n.blink = 2; }
    // long vehicles hide someone in front of them. Same lane, so the way out doesn't change
    const small = ['moto', 'moto', 'bicycle'].filter((m) => this.lv.mix[m]);
    if ((n.model === 'bus' || n.model === 'lorry') && p.h > 0.6 && small.length && this.rnd() < 0.45) {
      const m = this.pick(small);
      this.npc(p, m, lane, contact + 2 * n.hl + 1.2).hidden = true;
    } else if (!this.only && (!n.flav || kind === 'bicycle') && !this.lone && this.rnd() < this.lv.lines) this.queueUp(p, n, lane, contact);
  }
  // Nobody drives alone here: one or two more ahead of him in the same lane. The way out doesn't change, the road is just fuller.
  queueUp(p, n, lane, contact) {
    const mix = this.lv.mix, kinds = n.flav ? ['bicycle'] : [...this.lv.cars, 'moto', 'moto', 'moto', 'van'].filter((m) => mix[m] || this.lv.cars.includes(m));
    let at = contact, last = n;
    for (let i = 0, k = this.rnd() < 0.55 ? 2 : 1; i < k; i++) {
      const m = this.pick(kinds); at += 2 * last.hl + (m === 'bicycle' ? 1.2 : 1.6);
      last = this.npc(p, m, lane, at); if (m === 'bicycle' && last.model === m) last.flav = 'wobble';
    }
  }
  driveFlavour(n) {
    // slower than the flow for the last stretch, but on time at the point of contact
    const slow = { crawl: 0.18, wobble: 0.1, park: 0.22 }[n.flav] || 0;
    if (slow) n.off = clamp((n.fp - this.F) * slow, 0, 5);
    if (n.flav === 'wobble') { const w = this.time * 2.1 + n.id; n.x = LX[n.L] + Math.sin(w) * 0.24; n.yaw = Math.cos(w) * 0.12; n.roll = -n.yaw * 0.6; }
    if (n.flav === 'stop') { // bus leaves the stop: blinker on, and he really is coming out
      const k = smooth((3.8 - n.T) / 1.6);
      n.blink = n.T < 4.6 && k < 1 ? -n.edge : 0; n.x = LX[n.L] + n.edge * 0.75 * (1 - k); n.yaw = -n.edge * 0.1 * Math.sin(Math.PI * k);
    }
  }

  // ---- motorbikes that overtake you. Scenery with manners: they can never hit you.
  // They filter along the lane line when traffic is plain, otherwise along the road edge.
  splitters(dt) {
    this.splitT -= dt;
    const st = this.nextStop();
    if (this.stopping || (st && st.S - this.S < 280)) return; // keep the kerb clear for whoever is hungry
    if (this.splitT > 0 || this.gostanT > 0 || !this.level(this.S).mix.moto) return;
    if (this.pin === null && this.trip.total - this.S < CLEAR + 150) return; // the kerb is yours for parking
    if (this.trip.intro === 'cross' && !this.intros) return; // the first person crossing needs a clear road
    this.splitT = 1; // try again soon if the road isn't right
    if (this.patterns.some((p) => !p.done && ['snake', 'hog', 'highbeam', 'cross', 'stroll', 'fly'].includes(p.type)) || this.npcs.some((n) => n.free)) return;
    const p = this.patterns.find((q) => !q.done); if (!p) return;
    const bridge = stageAt(this.S).stage.zone === 'bridge'; // left edge: the real motorcycle lane
    // between two lanes of plain traffic there is room for a bike; anything that swerves needs the line empty
    const open = !bridge && this.npcs.every((n) => n.d < -21 || n.d > 24 + 2.3 * this.cN || (n.role === 'block' && n.flav !== 'stop'));
    let s = bridge || this.rnd() < 0.65 ? -1 : 1; const exit = p.exit;
    const taken = (k) => this.npcs.some((n) => n.edge === k && n.d > -21);
    if (taken(s)) { if (bridge || taken(-s)) return; s = -s; }
    const n = this.npc(p, 'moto', s < 0 ? 0 : 2, 0, { role: 'split', free: true, s, line: open, fast: open, state: 'pass' });
    p.exit = exit; n.d = -17; n.T = 0; n.x = s * (open ? LANE / 2 : EDGE);
    this.splitT = 2.5 + this.rnd() * 3;
    this.emit('split', { n, side: s, line: open });
  }
  driveSplit(n, dt) {
    if (n.yields && n.d > 4.5 && !n.turn && !this.npcs.some((o) => o !== n && !o.free && Math.sign(o.x) === n.s && Math.abs(o.x) > 1.2 && Math.abs(o.d - n.d) < o.hl + n.hl + 6)) n.turn = true;
    if (n.turn) { n.d += (n.v ?? 10) * dt; n.x = approach(n.x, n.s * 7.6, dt * 8); n.yaw = approach(n.yaw, n.s * 0.5, dt * 4); n.dead = Math.abs(n.x) > 7.5; return; }
    const gap = n.hw + P.hw + 0.1, tx = LX[this.lane], want = n.s * EDGE, x0 = n.x;
    const beside = Math.abs(n.d) < n.hl + P.hl + 0.4;
    // he only filters past on your empty side: if you're in the lane beyond his line, or heading there, he hangs back
    const blocked = n.line && n.d < -(n.hl + P.hl) && (tx === n.s * LANE || Math.abs(this.x - n.x) < gap + 0.2);
    // someone is using the edge up ahead (or is still in the way): sit behind them
    const stuck = this.npcs.find((o) => o !== n && !o.free && o.d > n.d && o.d - n.d < o.hl + n.hl + 14 && Math.abs(o.x - n.x) < o.hw + n.hw + 0.05);
    const cruise = n.fast ? 14 : 10;
    n.v = approach(n.v ?? cruise, stuck ? -this.cN * (stuck.role === 'door' ? 1.5 : 1.25) : blocked ? 0 : cruise, dt * 90);
    n.d += n.v * dt; if (blocked) n.d = Math.min(n.d, -(n.hl + P.hl + 0.3));
    n.brake = blocked;
    // swing out to the edge once he's clear of you and before he meets the next lot
    if (n.line && n.d > 4.5 && this.npcs.some((o) => o.role !== 'block' && !o.free && o.d > n.d - 4 && o.d < n.d + 45)
      && !this.npcs.some((o) => o !== n && Math.sign(o.x) === n.s && Math.abs(o.x) > 1.9 && o.d > n.d - o.hl - 3 && o.d < n.d + o.hl + 22)) n.line = false;
    const to = n.line ? n.s * LANE / 2 : want;
    n.x = approach(n.x, to, dt * 5);
    if (beside && Math.abs(n.x - this.x) < gap) { // you moved across while he was alongside: he gets shoved out to the edge, never hit
      n.x = clamp(this.x + n.s * gap, -EDGE, EDGE); n.line = false;
    }
    for (let i = 0; i < 9; i++) { // squeezed against someone (cars queue, so there may be several): tuck in behind them instead of through them
      const o = this.npcs.find((k) => k !== n && !k.free && Math.abs(k.x - n.x) < k.hw + n.hw && Math.abs(k.d - n.d) < k.hl + n.hl);
      if (!o) break; n.d = o.d - o.hl - n.hl - 0.5; n.v = -this.cN * 1.25;
      if (Math.abs(n.d) < n.hl + P.hl + 0.1 && Math.abs(n.x - this.x) < n.hw + P.hw + 0.05) { n.d = -(n.hl + P.hl + 0.3); n.v = 0; } // no room beside you either: wait behind
    }
    n.yaw = approach(n.yaw, clamp((n.x - x0) / dt * 0.05, -0.4, 0.4), dt * 3); n.roll = -n.yaw;
    n.dead = n.d > HORIZON * 0.8 || n.d < -18.5 || (n.d > 60 && this.npcs.some((o) => o.role === 'cross' && Math.abs(o.d - n.d) < 9)); // turned off before someone waiting at the kerb
  }

  bigModel() { // for gates: something you can't miss
    const m = this.lv.mix, big = this.weighted({ bus: m.bus || 0, lorry: m.lorry || 0, van: m.van || 0 });
    return big || 'mpv';
  }

  // Waves: tension, relief, tension, relief ... then the leg's set piece, then relief into the next leg.
  nextSpec(lv) {
    if (this.only) return { type: this.only };
    // bikes and flashing Myvis still on the road would run into someone crossing
    const calm = !this.npcs.some((n) => n.free) && !['gas', 'highbeam', 'fly'].some((k) => this.count - (this.age[k] ?? -9) < (k === 'fly' ? 2 : 3));
    if (this.queue.length) {
      const q = this.queue.shift(); // a set that spills into the next street must still suit it
      return lv.never.includes(q.type) ? { ...q, type: 'gate' } : q;
    }
    if (this.count < 1) return { type: 'block', solo: true };
    // the new thing this level teaches: on its own, twice, as soon as the street allows it
    if (lv.intro && this.intros < 2 && !lv.never.includes(lv.intro) && (this.intros === 0 || this.count - this.introAt > 2) && (lv.intro !== 'cross' || calm)) {
      this.introAt = this.count; const k = this.intros++, kind = lv.intro === 'trishaw' && k ? 'bicycle' : lv.intro;
      return DIM[lv.intro] ? { type: 'block', solo: true, kind, intro: kind } : { type: lv.intro, solo: true, intro: lv.intro };
    }
    const set = lv.set;
    if (set && lv.t >= lv.setAt && this.setDone !== lv.key) {
      this.setDone = lv.key; this.waveLeft = lv.wave;
      const seq = set.seq;
      this.queue = seq.map((type, i) => ({ type, set: set.id, first: i === 0, last: i === seq.length - 1 }));
      this.queue.push({ type: 'block', solo: true, relief: true });
      return this.queue.shift();
    }
    if (this.waveLeft <= 0) { this.waveLeft = lv.wave; return { type: this.strolling(lv) ? 'stroll' : 'block', solo: true, relief: true }; }
    this.waveLeft--;
    if (this.flying(lv)) return { type: 'fly' };
    let type = this.draw(lv); if (type === 'cross' && !calm) type = 'block'; if ((type === 'block' || type === 'proper') && this.strolling(lv)) type = 'stroll'; return { type, solo: type === lv.also && this.age[type] === undefined }; // a cousin comes alone the first time
  }
  // A flying motor now? Own dice, so he never changes who else is on the road. Never close to somebody crossing or to somebody else coming from behind
  flyDice() { this.fd = (this.fd + 0x9e3779b9) | 0; let t = Math.imul(this.fd ^ (this.fd >>> 15), 0x85ebca6b); t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }
  flying(lv) {
    if (!lv.fly || this.count < 3 || (lv.intro === 'fly' && this.intros < 2) || (lv.intro === 'cross' && !this.intros)) return false;
    if (this.count - (this.age.fly ?? -9) < 5 || ['cross', 'gas', 'highbeam'].some((k) => this.count - (this.age[k] ?? -9) < (k === 'cross' ? 2 : 3))) return false;
    if (this.pin === null && this.roadAt(this.exit) > this.trip.total - CLEAR - 7 * lv.speed) return false; // the last stretch belongs to the traffic
    return this.flyDice() < lv.fly;
  }
  // He shows himself: from here on his line is fixed. He is level with you in lane k at T = 0, and never in the other lanes while he is beside you.
  sendFly(p) {
    const b = this.npcs.some((n) => n.p === p.id && n.role === 'block') ? p.b : null, dice = () => this.flyDice(), exit = p.exit, way = (k) => (k === 1 ? (dice() < 0.5 ? -1 : 1) : k - 1);
    let k, dir;
    if (p.back) { dir = -this.flyDir || 1; const can = [1, 1 + dir]; k = can.includes(this.lane) && dice() < 0.75 ? this.lane : can[Math.floor(dice() * 2)]; } // back the way he came
    else if (b !== null) { const can = [1, 2 - b]; k = can.includes(this.lane) && dice() < 0.75 ? this.lane : can[Math.floor(dice() * 2)]; dir = k === 1 ? (p.side > 0 ? Math.sign(b - 1) : -Math.sign(b - 1)) : k - 1; } // never through the car that comes with him
    else { k = dice() < 0.65 ? this.lane : [0, 1, 2, 2][Math.floor(dice() * 4)]; dir = way(k); }
    this.flyDir = dir; this.flies++;
    const T = (p.contact - this.F) / this.cN, n = this.npc(p, 'flymoto', k, 0, { role: 'fly', free: true, acted: true, state: 'come', from: p.side > 0 ? 'ahead' : 'behind', dir, k, lean: 0, c: p.side > 0 ? this.cruise + FLY.oncoming : -FLY.past, vx: (LX[k] * dir + FLY.edge) / FLY.cut, back: !!p.back });
    p.exit = exit; n.T = T; n.d = n.c * T; n.x = -dir * FLY.edge; n.yaw = p.side > 0 ? Math.PI : 0;
    n.path = { x0: n.x, d0: n.c * FLY.cut, x1: LX[k], d1: 0, x2: dir * FLY.edge, d2: -n.c * (FLY.edge - LX[k] * dir) / n.vx }; // his line in metres from you: where he starts to cut, where he is level with you, where he reaches the other side
    for (const o of this.npcs) if (o.role === 'split') o.yields = true; // an overtaking bike turns off before he comes
    p.spawned = true; p.revealed = true; p.safe = [0, 1, 2].filter((l) => l !== k && l !== b);
    this.emit('act', { habit: 'fly', n });
  }
  // He keeps his own time: braking doesn't slow him down, so the warning is as long as it looked.
  driveFly(n, dt) {
    if (n.state === 'tumble') return;
    n.T -= dt * (this.gostanT > 0 || this.parking || this.stopping ? 1 : clamp(this.k ?? 1, 0.4, 1.4));
    const T = n.T, x0 = n.x;
    if ((T > 0.25 || T < 0) && this.npcs.some((o) => o.role === 'leave' && o.d > 0 && Math.abs(o.d - n.d) < 45)) n.off = true; // people are driving off after a crash: he keeps to the edge
    if (n.off) { n.x = approach(n.x, Math.sign(n.x || n.dir) * FLY.edge, dt * 14); n.d = n.c * T; n.dead = Math.abs(n.d) > HORIZON || n.d < -16; n.lean = approach(n.lean, 0, dt * 4); return; }
    n.d = n.c * T;
    n.x = clamp(T > FLY.cut ? -n.dir * FLY.edge : LX[n.k] - n.dir * n.vx * T, -FLY.edge, FLY.edge);
    if (n.from === 'behind' && n.d > 5) { n.v = Math.min(45, (n.v || FLY.past) + 40 * dt); n.fast = (n.fast || 0) + (n.v - FLY.past) * dt; n.d += n.fast; n.x = approach(x0, n.dir * (FLY.edge + (n.d > 14 ? 1.8 : 0)), dt * 13); } // away along the edge before he meets the next lot
    const cutting = T <= FLY.cut && T > -1 && Math.abs(n.x) < FLY.edge - 0.01;
    n.lean = approach(n.lean, cutting || T < FLY.cut + 0.35 && T > 0 ? n.dir : 0, dt * 6); // leans in a moment before he cuts
    const turn = n.lean * (n.from === 'ahead' ? -0.55 : 0.35); n.yaw = (n.from === 'ahead' ? Math.PI : 0) + turn; n.roll = -n.lean * 0.35;
    n.dead = n.from === 'ahead' ? n.d < -18 : n.d > 80; // he turns off
  }
  // Holidaymakers walk where the shops and the sea are. Own dice, so they never change who else is on the road
  strolling(lv) {
    const q = STROLL[lv.stage.zone] || 0; if (!q || this.count - (this.age.stroll ?? -9) < 6 || this.count < 2) return false;
    const at = this.roadAt(this.exit); if (at > this.trip.total - CLEAR - 9 * lv.speed) return false; // the road stays empty for a moment after them, and that's no way to arrive
    if ((this.trip.stops || []).some((q) => q.S > at - 30 && q.S - at < 9 * lv.speed)) return false; // the road round a food stall is empty already
    const v = Math.sin((this.seed0 + ++this.strollN) * 311.7) * 43758.5453; return v - Math.floor(v) < q;
  }
  draw(lv) { // weighted by level and street, and whatever you just met is unlikely to come straight back
    const w = { ...lv.habits, block: lv.block, proper: lv.d > 0.1 ? 0.8 : 0 };
    for (const k in w) w[k] *= clamp((this.count - (this.age[k] ?? -9)) / 4, 0.1, 1);
    return this.weighted(w) || 'block';
  }

  nextStop() { return this.pin === null && !this.only ? this.trip.stops?.find((q) => q.S > this.S) : undefined; }
  // Empty road around a food stop: time to see the bay, cross two lanes and brake. [from, to] in trip metres.
  quiet(q) { return [q.S - 2 * this.level(q.S).speed - BRAKE, q.S + 8]; }
  quietLen(q) { return q.S - this.quiet(q)[0] - 4; }
  roadAt(f) { return this.S + (f - this.F) / (1 - FLOW); } // where on the trip you'll be when F reaches f

  plan() {
    // a pattern is planned ~230 m before you meet it, so use the stage it will be met in
    const near = this.S + Math.max(0, this.exit - this.F) / (1 - FLOW), l0 = this.level(near);
    const mark = [this.npcs.length];
    const lv = this.level(near + (l0.breath + 0.2) * l0.speed);
    const spec = this.nextSpec(lv), gate = spec.type === 'gate', late = spec.type === 'gostan' && this.pin === null && !this.only && this.roadAt(this.exit) > this.trip.total - CLEAR - 6.5 * lv.speed; // someone reversing needs a long empty road after him, and that's no way to arrive
    const type = gate || late ? 'block' : spec.type;
    this.age[type] = this.count++; this.lv = lv;
    const h = lv.h, c = lv.speed, cN = c * (1 - FLOW);
    let R = lv.breath + this.rnd() * 0.35; // breathing room after the last pattern
    if (spec.set && !spec.first) R = Math.max(0.66, lv.breath * 0.85 * (lv.stage.zone === 'bridge' ? 1.2 : 1));
    if (spec.relief) R += lv.tier === 'easy' ? 1.2 : 1.7;
    if (type === 'gostan') R += 1.95;               // he comes backwards, so he gets here early
    if (type === 'gas') R = 3.5;
    if (type === 'hog') R = Math.max(R, 1.5);
    if (type === 'fly') R = spec.back ? 3.6 : Math.max(R, this.lastType === 'fly' ? 4.4 : 2.7); // time to see him, one lane is always enough
    if (type === 'highbeam') R = 3.7;               // empty road, so you have somewhere to go
    if (this.lastType === 'gas' || this.lastType === 'highbeam') R += 0.8; // let him clear off first
    if (this.lastType === 'fly' && type !== 'fly') R = Math.max(R, 2.15); // his line stays clear of whoever comes next
    if (spec.fed) R = Math.min(R, 0.72);            // the stall was the rest
    if (spec.intro) R += 0.5;
    if (type === 'stroll') R += 0.4;
    if (type === 'double') R += 0.25;               // never on the end of the bridge
    if (type === 'cross') R = Math.max(R, 3.2);     // time to see them waiting
    if (spec.side) R = Math.max(R, 1.15);           // second row on the other side: weave
    const beside = spec.filler && this.lastType === 'double'; // in another lane than the parked row, so it can follow closely
    if (!spec.side && !beside && ['double', 'cross', 'stroll'].includes(this.lastType)) R = Math.max(R, (this.lastType === 'cross' ? 2.6 : 2.3) + (type === 'gostan' ? 1.95 : 0)); // traffic beyond has gone past them before you look
    const lastType = this.lastType, lastSafe = this.lastSafe; this.lastType = type; this.lone = !!spec.last1;
    const prevExit = this.exit;
    if (!spec.side && !beside && this.standing) R = Math.max(R, (this.standing - prevExit) / cN + 2.1); // also when something small slipped in next to a parked row
    const at = prevExit + R * cN;
    const p = { id: this.pid++, type, contact: at, exit: at, safe: [], revealed: true, touched: false, near: false, done: false, h, stage: lv.index, tier: lv.tier, set: spec.set || null, setFirst: !!spec.first, setLast: !!spec.last, relief: !!spec.relief, intro: spec.intro || null };
    this.patterns.push(p);
    // Sitting still in one lane is not a plan: the slow ones end up in front of you
    if (this.sitAt !== this.changes) { this.sitAt = this.changes; this.sit = 0; } else this.sit++;
    const sit = this.sit >= 2 && !this.only ? this.lane : null;
    const third = (a, b) => 3 - a - b; let follow = null;
    const car = () => this.pick(lv.cars);
    const cut = { tc: lerp(1.95, 1.45, h), dur: lerp(0.65, 0.5, h), lead: lerp(0.7, 0.55, h) };

    if (type === 'block') {
      const two = gate || (!spec.solo && this.count > 3 && this.rnd() < Math.min(0.8, h * 1.1));
      let a = beside ? this.pick(this.lastSafe) : sit ?? (this.count <= 2 ? 1 : Math.floor(this.rnd() * 3)), open = null;
      if (gate) { // the gap always moves over by one lane
        const l = this.pick(this.lastSafe);
        open = l === 1 ? this.pick([0, 2]) : 1; a = this.pick([0, 1, 2].filter((k) => k !== open));
      }
      gate ? this.npc(p, this.bigModel(), a, at) : this.fill(p, a, at, spec.kind);
      p.safe = [0, 1, 2].filter((l) => l !== a);
      if (two) { const b = gate ? 3 - a - open : this.pick(p.safe); gate ? this.npc(p, this.bigModel(), b, at + this.rnd() * 3) : this.fill(p, b, at + this.rnd() * 3); p.safe = p.safe.filter((l) => l !== b); }
    } else if (type === 'straddle') {
      let a = this.rnd() < 0.5 ? 0 : 1;
      if (spec.set && !spec.first) a = this.lastSafe.includes(0) ? 0 : 1; // zigzag: gap swaps sides
      if (sit === 0 || sit === 2) a = sit / 2;
      const n = this.npc(p, car(), a, at, { role: 'straddle' });
      n.mid = LX[a] + LANE / 2; n.x = n.mid;
      p.safe = [a === 0 ? 2 : 0];
    } else if (type === 'nosig' || type === 'insta' || type === 'proper') {
      const L = sit === null ? Math.floor(this.rnd() * 3) : sit === 1 ? this.pick([0, 2]) : 1;
      let b = null;
      if (!spec.solo && this.rnd() < Math.min(0.85, 0.1 + 0.9 * h)) b = L === 1 ? this.pick([0, 2]) : 2 - L;
      const o = type === 'proper' ? { tc: 2.1, dur: 0.8, lead: 0.6 } : { ...(type === 'insta' ? INSTA : NOSIG) };
      if (type !== 'proper') o.tc = this.startAt(spec) - o.lead;
      this.npc(p, car(), L, at, { role: 'cut', ...o, b, sig: type });
      if (b !== null) this.fill(p, b, at + 1 + this.rnd() * 2);
      p.safe = [L]; p.revealed = false;
    } else if (type === 'wrong') { // signals one way, goes the other. The nose tells the truth
      const k = this.rnd() < 0.5 ? -1 : 1;
      this.npc(p, car(), 1, at, { role: 'cut', ...cut, b: 1 + k, sig: 'wrong', blink: k });
      if (!spec.solo && this.rnd() < 0.6) this.fill(p, 1 + k, at + 1 + this.rnd() * 2);
      p.safe = [1]; p.revealed = false;
    } else if (type === 'decor') { // left the blinker on since Butterworth, never turns
      const L = sit === null ? Math.floor(this.rnd() * 3) : sit === 1 ? 1 : 2 - sit, t = L === 1 ? this.pick([0, 2]) : 1;
      this.npc(p, car(), L, at, { role: 'decor', blink: t - L });
      p.safe = [t];
      // first meeting: believing the blinker costs nothing, so the joke lands before the crash does
      if (spec.solo) p.safe.push(third(L, t)); else this.fill(p, third(L, t), at + this.rnd() * 2);
    } else if (type === 'follow') { // buy 1 free 1: one cuts in, then his friend right behind him
      const L = Math.floor(this.rnd() * 3);
      let b = null; if (!spec.solo && this.rnd() < 0.5) b = L === 1 ? this.pick([0, 2]) : 2 - L;
      const B = this.npc(p, car(), L, at, { role: 'cut', ...cut, b, sig: 'follow' }), gap = 2 * B.hl + 2.6;
      this.npc(p, car(), L, at + gap, { role: 'cut', ...cut, tc: cut.tc + 0.45 + gap / cN, b, sig: 'follow', friend: B.id });
      if (b !== null) this.fill(p, b, at + 1 + this.rnd() * 2);
      p.safe = [L]; p.revealed = false;
    } else if (type === 'door') { // double-parked, hazards on, then the door opens into the next lane
      const k = this.rnd() < 0.7 ? -1 : 1, n = this.npc(p, car(), 1 + k, at, { role: 'door', side: k, door: 0, step: 0, tc: lerp(2.3, 1.7, Math.min(1, h)) });
      n.edge = k; n.x = LX[1 + k] + k * 0.5; n.blink = 2;
      p.safe = [1 - k]; p.revealed = false;
    } else if (type === 'double') { // a row standing in the kerb lane, hazards on, "5 minutes only"
      const k = spec.side || (this.rnd() < 0.6 ? -1 : 1), N = spec.side || spec.solo ? 2 : 2 + Math.floor(this.rnd() * 2 + Math.min(1, h) * 0.99);
      let c0 = at, end = at;
      for (let i = 0; i < N; i++) {
        const n = this.npc(p, car(), 1 + k, c0, { role: 'double', still: true, blink: 2, edge: k, far: 2.2 * cN - 7 + (c0 - at) * STAND });
        n.x = LX[1 + k] + k * 0.2; end = c0 + 2 * (n.hl + P.hl) * (1 - FLOW);
        c0 += (2 * n.hl + 1.3) * (1 - FLOW);
      }
      p.exit = end; p.still = true; p.safe = [1, 1 - k];
      if (!spec.solo && !spec.side && this.rnd() < h * 0.6) { this.fill(p, 1, at + this.rnd() * 2); p.safe = [1 - k]; }
      if (!spec.solo && !spec.side && !this.only && !this.queue.length && this.rnd() < 0.25 + 0.35 * h) follow = { type: 'double', side: -k };
    } else if (type === 'stroll') { // a tour group in the middle of a lane, looking at everything except the road
      const L = sit ?? Math.floor(this.rnd() * 3), N = 3 + (h > 0.7 ? 1 : 0), s = this.rnd() < 0.5 ? -1 : 1;
      for (let i = 0; i < N; i++) { const n = this.npc(p, 'person', L, at + [0, 0.25, 0.6, 1.1][i], { role: 'stroll', still: true, group: true, state: 'go', face: Math.PI, dir: 1, hand: 0, walk: 0, mind: i, far: 2.6 * cN - 6 }); n.x = LX[L] + s * [0.05, -0.8, 0.82, -0.15][i]; }
      p.still = true; p.safe = [0, 1, 2].filter((l) => l !== L);
      if (!spec.solo && this.rnd() < h * 0.6) { const b = this.pick(p.safe); this.fill(p, b, at + this.rnd() * 2); p.safe = p.safe.filter((l) => l !== b); }
    } else if (type === 'cross') { // they turn up later, see step()
      p.still = true; p.exit = at + 2 * (DIM.person[1] + P.hl) * (1 - FLOW) + 0.5; p.safe = []; p.revealed = false;
    } else if (type === 'fly') { // he turns up later, see step(). Sometimes a car takes one lane as well, sometimes he comes back
      const [d0, d1, d2, d3] = [this.flyDice(), this.flyDice(), this.flyDice(), this.flyDice()];
      p.side = spec.back ? -this.flySide : spec.intro ? (this.intros === 1 ? 1 : -1) : d0 < 0.5 ? 1 : -1; this.flySide = p.side; p.back = !!spec.back; p.tell = lv.flyTell;
      p.b = d2 < 0.5 ? 0 : 2; if (!spec.back && !spec.solo && d1 < lv.flyPair) this.npc(p, car(), p.b, at); else p.b = null;
      p.exit = Math.max(p.exit, at + 0.35 * cN); p.safe = []; p.revealed = false;
      if (!spec.back && !spec.solo && !this.only && !this.queue.length && d3 < lv.flyBack) follow = { type: 'fly', back: true };
    } else if (type === 'highbeam') {
      p.exit = at + 2; p.safe = []; p.revealed = false;
    } else if (type === 'fake') {
      const L = sit === null ? Math.floor(this.rnd() * 3) : sit === 1 ? 1 : 2 - sit;
      const t = L === 1 ? this.pick([0, 2]) : 1;
      const rnd = () => this.fakeDice();
      if (!this.fakes?.length) { const last = this.fake; this.fakes = Object.keys(FAKES); for (let i = 4; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [this.fakes[i], this.fakes[j]] = [this.fakes[j], this.fakes[i]]; } if (this.fakes[4] === last) this.fakes.reverse(); } // all five before any comes again
      const act = this.fake = this.fakes.pop(), T0 = this.startAt(spec);
      this.npc(p, car(), L, at, { role: 'fake', t, act, T0, sig: act === 'brake' || (act === 'jab' && rnd() < 0.5), big: lerp(0.85, 1, rnd()) });
      this.fill(p, third(L, t), at + this.rnd() * 2);
      p.safe = [t];
    } else if (type === 'maybe') {
      const a = this.rnd() < 0.5 ? 0 : 1;
      const L = this.rnd() < 0.5 ? a : a + 1, t = L === a ? a + 1 : a;
      const n = this.npc(p, car(), L, at, { role: 'maybe', t });
      n.mid = LX[a] + LANE / 2; n.x = n.mid;
      p.safe = [a === 0 ? 2 : 0];
    } else if (type === 'gostan') {
      const L = Math.floor(this.rnd() * 3);
      this.npc(p, car(), L, at, { role: 'gostan', u: FLOW });
      p.contact = at - 1.1 * c;
      p.safe = [0, 1, 2].filter((l) => l !== L);
      if (h > 0.2 && this.rnd() < 0.7) { const b = this.pick(p.safe); this.npc(p, car(), b, at); p.safe = p.safe.filter((l) => l !== b); }
    } else if (type === 'snake') {
      const s = this.rnd() < 0.7 ? 1 : -1; // mostly far left to far right
      const N = 3 + Math.floor(this.rnd() * 2 + Math.min(1, h));
      for (let i = 0; i < N; i++) {
        const n = this.npc(p, 'moto', s > 0 ? 0 : 2, at + i * (3.1 + this.rnd() * 0.5), { role: 'snake', s, i });
        n.x = -s * 4.3; n.lane = s > 0 ? 2 : 0;
      }
      this.npc(p, car(), s > 0 ? 0 : 2, p.exit + 1);
      p.safe = [1];
    } else if (type === 'hog') {
      // two side by side, never three: there is always a lane past them, and it isn't the one you were just sent to
      const ends = [0, 2].filter((l) => !this.lastSafe.includes(l)), open = this.pick(ends.length ? ends : [0, 2]);
      for (let l = 0; l < 3; l++) if (l !== open) this.npc(p, 'moto', l, at + this.rnd() * 0.7, { role: 'hog', ph: this.rnd() * 6 });
      p.safe = [open];
    } else if (type === 'gas') {
      const opts = [0, 1, 2].filter((l) => !this.lastSafe.includes(l));
      const g = opts.length ? this.pick(opts) : Math.floor(this.rnd() * 3);
      for (let l = 0; l < 3; l++) if (l !== g) this.npc(p, this.pick(['lorry', 'van', 'bus', 'mpv']), l, at + this.rnd() * 1.5);
      p.safe = [g]; p.gas = g;
    }

    if (this.pin === null && !this.only && this.S + (p.exit - this.F) / (1 - FLOW) > this.trip.total - CLEAR + (spec.last1 ? 10 : 0)) { // too close to the destination: nobody else comes
      this.npcs.length = mark[0]; this.patterns.pop();
      const last = this.patterns[this.patterns.length - 1]; if (last?.set) last.setLast = true;
      if (!spec.last1) { this.count--; this.lastType = lastType; this.lastSafe = lastSafe; this.queue = [{ type: 'block', solo: true, last1: true, kind: 'hatch' }]; return; } // something small may still fit, so the road stays busy to the end
      this.closed = true; this.homeRun();
      return;
    }
    if (this.paid) for (const q of this.trip.stops || []) {
      const [a, b0] = this.quiet(q), b = b0 + (type === 'cross' ? 55 : type === 'highbeam' || type === 'gas' ? 3.6 * c : type === 'fly' ? 3.1 * c : 0); // nobody crosses near the stall, and nobody comes up behind you while you look for it
      if (this.roadAt(p.exit) < a - (type === 'cross' ? 3.6 * c : 0) || this.roadAt(p.contact) > b || (q.S < this.S && type !== 'cross')) continue;
      this.npcs.length = mark[0]; this.patterns.pop(); this.count--; this.lastType = lastType; this.lastSafe = lastSafe; // same pattern, after the food
      // The food is the breather. Something small goes first, before the stall if it fits, else right after
      if (!spec.filler) { if (!spec.relief) this.queue.unshift(spec); this.queue.unshift({ type: 'block', solo: true, filler: true }); return; }
      this.queue.unshift({ type: 'block', solo: true, fed: true });
      this.exit = this.F + (b0 - this.S) * (1 - FLOW); this.lastType = 'block'; this.lastSafe = [0, 1, 2];
      return;
    }
    if (follow) this.queue.unshift(follow);
    this.lay(p, prevExit, lastSafe);
    this.exit = p.exit; this.lastSafe = p.safe.length ? p.safe : [1]; if (p.still) this.standing = p.exit;
  }

  // ---- behaviours
  drive(n, dt) {
    if (n.startle > 0) n.startle -= dt;
    if (n.role === 'gas') return this.driveGas(n, dt);
    if (n.role === 'split') return this.driveSplit(n, dt);
    if (n.role === 'beam') return this.driveBeam(n, dt);
    if (n.role === 'fly') return this.driveFly(n, dt);
    if (n.role === 'leave' && n.model === 'person') { n.d -= this.v * dt; if (n.group) { n.state = Math.abs(n.x) < KERB ? 'go' : 'wait'; n.face = undefined; n.dir = Math.sign(n.x || 1); n.walk += dt * 7 * 3.2; } n.x = approach(n.x, Math.sign(n.x || 1) * KERB, dt * 7); n.dead = n.d < -16; return; }
    if (n.role === 'leave' && n.toss !== undefined) { // hops off the road, over everybody's roof
      const t = n.toss = Math.min(1, n.toss + dt / 0.7); n.x = lerp(n.x0, n.side * 9.4, t); n.y = (n.hl > 3 ? 4.6 : 3.6) * 4 * t * (1 - t); n.d -= this.slide * 0.3 * dt; n.roll = -n.side * 0.5 * Math.sin(Math.PI * t); n.yaw = n.side * 0.5 * t; n.dead = t >= 1; return;
    }
    if (n.role === 'leave') { this.around(n, dt); n.v = approach(n.v, n.back ? -14 : 20, dt * 25); n.d += n.v * dt; if (n.model !== 'person' && Math.abs(n.d) < n.hl + P.hl && Math.abs(n.x - this.x) < n.hw + P.hw) return this.giveWay(n); n.yaw = approach(n.yaw, 0, dt); n.roll = approach(n.roll, 0, dt); n.dead = n.d > HORIZON * 1.2 || n.d < -16; return; }
    if (n.role === 'gostan' && n.T <= 3.4) {
      if (!n.acted) { n.acted = true; n.blink = 2; this.emit('act', { habit: 'gostan', n }); }
      n.u = approach(n.u, -0.22, dt * 1.6 * this.k);
      n.brake = n.u > 0.02; n.rev = n.u <= 0.02;
      n.off += (n.u - FLOW) * this.cruise * dt * this.k;
    }
    if (n.still) { // parked or on foot: comes at you at full speed. Far away the row keeps pace, so nobody drives through it
      const left = n.fp - n.hl - P.hl - this.F; n.off = Math.min(left * STAND, n.far ?? 1e9);
      n.d = n.fp + n.off - this.F; n.T = Math.min(n.T, left / this.cN);
    } else {
      n.d = n.fp + n.off - this.F;
      n.T = Math.min(n.T, (n.d - n.hl - P.hl) / this.cN);
    }
    if (n.role === 'cross') return this.driveCross(n, dt);
    if (n.role === 'stroll') { // walking up the road with their backs to you. Tied to your progress, so they are exactly at the spot when you get there
      const left = Math.min(7, Math.max(0, (n.fp - n.hl - P.hl - this.F) / this.cN)); n.d -= WALK * left; n.walk = Math.max(n.walk, WALK * (7 - left) * 3.2); return;
    }
    const T = n.T;
    if (n.flav) this.driveFlavour(n);

    if (n.role === 'cut') {
      if (this.boosts.minds > 0 && !n.told && !n.early) { n.early = true; n.lead += 0.7; } // you can hear it coming
      const t0 = n.tc + n.lead;
      if (n.sig === 'proper' && T < 3.6 && n.t === undefined) this.decide(n);
      if (n.sig === 'proper' && n.t !== undefined) n.blink = T > n.tc - n.dur ? n.t - n.L : 0;
      if (T <= t0) {
        if (n.t === undefined) this.decide(n);
        if (!n.told) { n.told = true; if (!n.friend) this.pat(n.p).revealed = true; }
        const dir = Math.sign(LX[n.t] - LX[n.L]);
        const k = (n.tc - T) / n.dur; // <0 while telling, 0..1 while moving
        const lead = clamp((t0 - T) / (n.lead * 0.6), 0, 1);
        n.x = lerp(LX[n.L], LX[n.t], smooth(k)) + dir * 0.18 * lead * (1 - clamp(k, 0, 1));
        n.yaw = dir * 0.24 * lead * (1 - smooth((k - 0.55) / 0.45));
        n.roll = -dir * 0.07 * Math.sin(Math.PI * clamp(k, 0, 1));
        if (n.sig === 'insta') { n.brake = k < 0; n.blink = k >= 0 && k < 2 ? dir : 0; }
        if (k >= 0 && !n.acted) {
          n.acted = true; n.lane = n.t;
          this.emit('act', { habit: n.sig, n });
        }
      }
    } else if (n.role === 'fake') {
      const u = clamp((n.T0 - T) / (n.T0 - 0.3), 0, 1), dir = n.t - n.L, [w, nose, brake] = FAKES[n.act](u); // back in his lane just before you are level
      n.x = LX[n.L] + dir * (LANE / 2 - n.hw + 0.12) * n.big * w; // his tyres touch the line, never cross it
      n.yaw = dir * 0.24 * nose; n.roll = dir * 0.05 * w; n.brake = brake && u > 0;
      n.blink = n.sig && u > 0 && u < 0.8 ? dir : 0;
      if (u > 0.05 && !n.acted) { n.acted = true; this.emit('act', { habit: 'fake', n }); }
    } else if (n.role === 'door') {
      n.off = clamp((n.fp - this.F) * 0.22, 0, 5); // parked, so he comes at you faster than the traffic
      n.door = smooth((n.tc + 0.5 - T) / 0.5); n.step = smooth((n.tc - T) / 0.6); // door first, then the driver
      if (n.door > 0 && !n.acted) { n.acted = true; this.pat(n.p).revealed = true; this.emit('act', { habit: 'door', n }); }
    } else if (n.role === 'decor') {
      if (T < 2.4 && !n.acted) { n.acted = true; this.emit('act', { habit: 'decor', n }); }
    } else if (n.role === 'straddle') {
      // both lanes are his. Close by he stops swaying and leans over the lane you are in, so you see him close it. Going for the free lane? Then he leaves you alone
      const mine = !this.pat(n.p)?.safe.includes(this.lane), to = T < LEAN.from && T > -0.4 && mine ? Math.sign(LX[this.lane] - n.mid) * LEAN.by : 0, l0 = n.over || 0;
      n.over = approach(l0, to, dt * 3.2);
      n.x = n.mid + n.over + Math.sin(this.time * 1.7 + n.id) * 0.22 * smooth((T - 0.9) / 1.2);
      n.yaw = approach(n.yaw, clamp((n.over - l0) / dt * 0.06, -0.2, 0.2), dt * 2); n.roll = -n.yaw * 0.4;
      if (T < 3 && !n.acted) { n.acted = true; this.emit('act', { habit: 'straddle', n }); }
    } else if (n.role === 'maybe') {
      const w = Math.sin(this.time * 2.6 + n.id);
      const to = n.commit ? LX[n.L] : n.mid + w * 0.95;
      n.x = approach(n.x, to, dt * 5.5);
      n.yaw = n.commit ? 0 : Math.cos(this.time * 2.6 + n.id) * 0.16;
      n.blink = n.commit ? 0 : (Math.floor(this.time * 0.9 + n.id) % 2 ? 1 : -1);
      if (n.commit) this.pat(n.p).safe = [0, 1, 2].filter((l) => l !== n.L);
      if (T < 3 && !n.acted) { n.acted = true; this.emit('act', { habit: 'maybe', n }); }
    } else if (n.role === 'snake') {
      const k = smooth((3.3 - T) / 2.2);
      n.x = lerp(-n.s * 4.3, n.s * 3.7, k);
      n.yaw = n.s * 0.5 * Math.sin(Math.PI * k); n.roll = -n.yaw * 0.9;
      if (n.i === 0 && T < 3.1 && !n.acted) { n.acted = true; this.emit('act', { habit: 'snake', n }); }
    } else if (n.role === 'hog') {
      const to = n.parted ? n.partX : LX[n.L] + Math.sin(this.time * 1.1 + n.ph) * 0.3;
      n.yaw = approach(n.yaw, clamp((to - n.x) * 0.4, -0.4, 0.4), dt * 3); n.roll = -n.yaw;
      n.x = approach(n.x, to, dt * 6);
      if (n.L === 1 && T < 3.3 && !n.acted) { n.acted = true; this.emit('act', { habit: 'hog', n }); }
    }
  }

  // Someone waits at the kerb, then walks out in front of you with one palm up. Never looks, never hurries.
  // Unbraked, they are in your lane when you get there. Brake and they're past it. The other lanes are clear either way.
  driveCross(n, dt) {
    const p = this.pat(n.p); if (!p) return;
    const T = (p.contact - this.F) / this.cN, rate = this.boosts.turbo > 0 ? RATE.turbo : this.boosts.calm > 0 ? RATE.calm : this.low ? RATE.low : 1;
    const from = -n.dir * KERB, grace = this.invul > 0 && this.boosts.turbo <= 0;
    if (n.state === 'wait' && !n.acted && T < 3.6) {
      const way = (l) => Math.abs(LX[l] + n.dir * 0.55 - from); // meets you half a step past the middle of your lane
      const near = 1 - n.dir, order = [this.lane, 1, near], pace = { 0: 1.9, 1: 2.35, 2: 3.05 };
      const l = order.find((k) => way(k) / T <= 3.2) ?? near, d = way(l), early = this.brakeT > 0 && (d + 1) / T <= 3.1; // you slow down, so they go
      if (early || T <= d / pace[Math.abs(l - near)]) {
        n.w = Math.max(early ? (d + 1) / T : d / T, 1.6); n.state = 'go'; n.acted = true; n.lane = l; p.revealed = true; this.emit('act', { habit: 'cross', n });
      }
    }
    if (n.state === 'go') {
      if (grace && n.d > -2.5 && n.d < this.v * 0.6 && Math.abs(n.x - this.x) < 1.5) { n.x -= n.dir * 7 * dt; p.touched = true; } // you're still dizzy: they step back
      else if (n.stare > 0) n.stare -= dt * rate;
      else { n.x += n.dir * n.w * rate * dt; n.walk += n.w * rate * dt * 3.2; }
      n.hand = approach(n.hand, 1, dt * 3.5);
      n.t = clamp((n.x - from) / (2 * n.dir * KERB), 0, 1);
      const x = n.x + n.dir * n.w * Math.max(0, T - Math.max(0, n.stare));
      const y = x + n.dir * n.w * 4.2 / this.cruise; // where they are when your boot has gone past
      p.safe = [0, 1, 2].filter((k) => Math.min(Math.abs(LX[k] - x), Math.abs(LX[k] - y)) > 1.22);
      if (n.t >= 1) n.state = 'wait';
    } else n.hand = approach(n.hand, 0, dt * 3);
  }

  fakeDice() { const v = Math.sin((this.seed0 + ++this.fakeN) * 127.1) * 43758.5453; return v - Math.floor(v); } // own dice: which fake he picks, and when he starts, never changes the rest of the traffic
  startAt(spec) { return lerp(START.min, START.max, spec.intro ? 1 : this.fakeDice()) + START.first * clamp((4 - this.trip.level) / 3, 0, 1); }
  // he picks your lane if he can; the lane he leaves is always the way out
  decide(n) {
    const mate = n.sig === 'follow' && !n.friend && this.npcs.find((k) => k.friend === n.id); // the friend always goes where the first one went
    if (mate && mate.t !== undefined) { n.t = mate.t; n.truth = Math.sign(n.t - n.L); return; }
    let opts = [n.L - 1, n.L + 1].filter((l) => l >= 0 && l <= 2 && l !== n.b);
    n.t = opts.includes(this.lane) ? this.lane : this.pick(opts);
    const p = this.pat(n.p);
    p.safe = [0, 1, 2].filter((l) => l !== n.t && l !== n.b);
    n.truth = Math.sign(n.t - n.L);
  }

  // Flashing from behind. Wants the lane you're in; picks his lane for good when p.revealed turns true.
  driveBeam(n, dt) {
    const p = this.pat(n.p), T = p ? (p.contact - this.F) / this.cN : -1;
    n.beam = n.state === 'come' && Math.floor(this.time * 7) % 3 ? 1 : 0; n.T = 0;
    if (n.state === 'come') {
      if (T > n.lock) { n.lane = this.lane; n.x = approach(n.x, LX[n.lane], dt * 9); }
      else if (!p.revealed) { p.revealed = true; p.safe = [0, 1, 2].filter((l) => l !== n.lane); }
      else n.x = approach(n.x, LX[n.lane], dt * 9);
      n.d = Math.max(n.d, lerp(-n.hl - P.hl - 0.5, -26, clamp(T / 3.3, 0, 1)));
      if (T > 0) return;
      if (this.lane === n.lane && Math.abs(this.x - n.x) < n.hw + P.hw - 0.1) { // still there and not on your way out: he shoves you over and goes through
        const open = [0, 1, 2].filter((l) => Math.abs(l - n.lane) === 1 && this.laneFree(l));
        if (!open.length || n.wait > 0) { // nowhere to go: he sits on your bumper, flashing, until there is
          n.wait = (n.wait || 0) + dt; p.exit = Math.max(p.exit, this.F + 1);
          if (n.wait > 2.6) { n.state = 'quit'; p.exit = this.F; } else if (!open.length) n.gap0 = 0; else if ((n.gap0 = (n.gap0 || 0) + dt) > 0.7) n.wait = 0; // room again: a moment for you to use it
          return;
        }
        p.touched = true;
        this.softHit(n, 'highbeam'); if (this.over) return;
        if (this.gostanT <= 0) { this.fromLane = this.lane; this.lane = open.length > 1 && this.rnd() < 0.5 ? open[1] : open[0]; this.invul = SAFE; }
      }
      n.state = 'pass'; n.v = 4;
      return;
    }
    if (n.state === 'quit') { n.d -= 9 * dt; n.dead = n.d < -18; return; } // gives up and drops back
    const x0 = n.x, block = this.around(n, dt);
    const ahead = this.npcs.find((o) => o !== n && (!o.free || o.role === 'beam' || o.role === 'gas') && !o.still && o.d > n.d && o.d - n.d < o.hl + n.hl + 12 && Math.abs(o.x - n.x) < o.hw + n.hw);
    n.v = approach(n.v, ahead ? Math.min(0, ahead.rel ?? -this.slide) : 24, dt * (ahead ? 120 : 60)); n.brake = !!ahead;
    // sits behind traffic if he has to, but never drifts back into you
    if (ahead && Math.abs(this.x - n.x) < 2 && n.d < n.hl + P.hl + 3) n.x = approach(n.x, Math.sign(n.x - this.x || 1) * EDGE, dt * 12);
    if (block && block.d - n.d < block.hl + n.hl + 9 && Math.abs(block.x - n.x) < block.hw + n.hw + 0.05) { n.v = -this.v; n.d = Math.min(n.d, block.d - block.hl - n.hl - 0.3); n.brake = true; } // no room beside you: stops behind the parked row
    const d0 = n.d, wide = n.hw + P.hw + 0.06, long = n.hl + P.hl + 0.1; n.d += n.v * dt;
    if (Math.abs(n.d) < long && Math.abs(n.x - this.x) < wide) { // never through you: he waits a blink behind your bumper and swings round
      const to = Math.sign(n.x - LX[this.lane]) || (this.lane === 2 ? -1 : 1);
      if (d0 <= -long + 0.3) { n.d = -long; n.x += to * 16 * dt; } else n.x = clamp(this.x + (Math.sign(n.x - this.x) || to) * wide, -5.5, 5.5);
    }
    this.tuckIn(n, x0);
    n.dead = n.d > HORIZON || n.d < -18;
  }
  // Nobody drives through anybody: whoever comes from behind stays behind
  tuckIn(n, x0 = n.x) {
    const hit = (x, d) => this.npcs.find((o) => o !== n && o.toss === undefined && o.role !== 'split' && o.role !== 'fly' && o.model !== 'person' && (o.d > d || !o.free) && Math.abs(o.d - d) < o.hl + n.hl && Math.abs(o.x - x) < o.hw + n.hw);
    const mine = () => { if (Math.abs(n.d) < n.hl + P.hl + 0.1 && Math.abs(n.x - this.x) < n.hw + P.hw + 0.05) n.d = -(n.hl + P.hl + 0.3); }; // no room in front of you either: behind you
    if (x0 !== n.x && hit(n.x, n.d) && !hit(x0, n.d)) { n.x = x0; mine(); }
    for (let i = 0; i < 8; i++) {
      const o = hit(n.x, n.d); if (!o) return;
      n.d = o.d - o.hl - n.hl - 0.7; n.v = Math.min(n.v || 0, -this.slide); n.brake = true; mine();
    }
  }

  driveGas(n, dt) {
    const p = this.pat(n.p);
    const passed = !p || this.F > p.exit;
    const inMy = this.lane === n.lane;
    if (n.state === 'come') {
      n.d = approach(n.d, -1.7, dt * 15);
      if (inMy && n.d < -4.5) n.state = 'tail';
      else if (n.d >= -1.75) n.state = 'hold';
    } else if (n.state === 'hold') {
      n.hold = (n.hold || 0) + dt;
      n.d = -1.7 + Math.sin(n.hold * 5) * 0.25;
      if (passed) n.state = 'drop';
    } else if (n.state === 'surge' && passed && n.d > 4.1) { // his joke is over: from here he's just someone ahead who can't hit you
      n.role = 'beam'; n.state = 'pass';
    } else if (n.state === 'surge') {
      n.v = approach(n.v || 0, 17, dt * 60);
      const ahead = this.npcs.find((o) => o !== n && o.d > n.d && o.d - n.d < o.hl + n.hl + 5 && Math.abs(o.x - n.x) < 1.9);
      n.d += ahead ? Math.min(n.v, -(this.v - FLOW * this.cruise)) * dt : n.v * dt;
      n.brake = !!ahead;
    } else if (n.state === 'tail') {
      n.d = approach(n.d, inMy ? -5.6 : -9, dt * 10);
      if (passed) n.state = 'drop';
    } else n.d -= 16 * dt;
    n.T = 0; this.tuckIn(n);
    n.dead = n.state === 'drop' ? n.d < -16 : n.d > HORIZON;
  }

  // ---- main step
  step(dt) {
    if (this.over) return;
    this.time += dt; const S0 = this.S, F0 = this.F;
    if (this.gostanT <= 0) this.t += dt;
    this.refreshSpeed(dt);
    if (!this.won) this.live(dt);
    if (this.over) return;
    for (const k of ['brakeT', 'brakeCd', 'hornCd', 'invul', 'gostanT', 'uncleT', 'flinch']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    if (this.uncleT <= 0) this.uncleArmed = false;

    const toGo = this.trip.total - this.S;
    if (this.pin === null && !this.parking && toGo <= PARK && this.gostanT <= 0) { this.parking = true; this.brakeT = 0; this.uncleT = 0; this.parkV = this.v; if (this.rush > 0) this.endRush(); this.emit('parking'); }
    if (this.parking) { // the car pulls over by itself and stops at the door
      this.invul = 1; this.lane = 0;
      this.v = toGo > 0.05 && !this.won ? Math.max(1.5, this.parkV * Math.sqrt(clamp(toGo / PARK, 0, 1))) : 0;
      this.S = Math.min(this.trip.total, this.S + this.v * dt); this.F += Math.max(0, this.v - FLOW * this.cruise) * dt; this.dist += this.v * dt;
      if (!this.won && this.trip.total - this.S <= 0.05) { this.S = this.trip.total; this.v = 0; this.won = true; this.bonus('arrive', Math.round(COIN.arrive[0] + COIN.arrive[1] * this.trip.level)); this.emit('arrive', { dest: this.trip.dest, energy: this.energy }); }
    } else if (this.stopping) this.tapau(dt);
    else {
      this.k = this.boosts.turbo > 0 ? RATE.turbo : this.boosts.calm > 0 ? RATE.calm : this.low ? RATE.low : 1;
      const r = this.paid && this.trip.bumps?.find((b) => this.S >= b.S && this.S < b.S + b.len) || null;
      if (r !== this.rough) { this.rough = r; if (r) this.emit('rough', { kind: r.kind }); }
      if (r && !this.ability.rough) this.k *= ROUGH;
      const own = this.gostanT > 0 || this.brakeT > 0; // only you slow down; otherwise the whole road does
      const want = this.gostanT > 0 ? -12 : this.cruise * this.k * (this.brakeT > 0 ? 0.6 : 1);
      this.v = approach(this.v, want, dt * (this.gostanT > 0 ? 260 : this.brakeT > 0 ? 60 : 32));
      if (!own && this.v < 0) this.v = 0;
      if (!own) this.k = this.v / this.cruise;
      this.F += (this.v - FLOW * this.cruise * this.k) * dt;
      this.S = Math.max(0, this.S + this.v * dt);
      if (this.v > 0) { this.dist += this.v * dt; this.energy -= this.v * dt * this.burnRate; if (this.energy <= 0) return this.faint('empty', null, null); }
      if (this.pin === null && !this.only && toGo < CLEAR + 310) this.sendOff();
      this.nearStop();
    }

    // Things that stand still belong to the road, not to the flow. Only matters while you brake or gostan.
    const front = this.patterns.find((p) => !p.done), slip = this.F - F0 - (this.S - S0) * (1 - FLOW);
    if (front?.still && Math.abs(slip) > 1e-9) { front.contact += slip; front.exit += slip; for (const n of this.npcs) if (n.p === front.id && !n.free) n.fp += slip; }
    if (this.paid && Math.abs(slip) > 1e-9) this.shiftCoins(-slip / (1 - FLOW), front);

    const tx = this.parking || this.stopping ? -PARK_X : LX[this.lane] + (this.flinch > 0 ? this.flinchDir * Math.sin(Math.PI * Math.min(1, this.flinch / 0.24)) : 0);
    const dx = tx - this.x, x0 = this.x;
    this.x += Math.sign(dx) * Math.min(Math.abs(dx), this.parking || this.stopping ? 4.5 * dt : clamp(Math.abs(dx) * (this.low ? 11 : 15), 3, this.low ? 18 : 25) * dt);
    this.vx = (this.x - x0) / dt;

    while (!this.closed && this.exit < this.F + HORIZON) this.plan();
    if (this.paid) this.pickUp(dt);
    for (const p of this.patterns) {
      if (p.type === 'gas' && !p.spawned && (p.contact - this.F) / this.cN <= 3.35) {
        p.spawned = true;
        const n = this.npc(p, 'sedan', p.gas, 0, { role: 'gas', state: 'come', free: true });
        n.d = -15; n.T = 0; p.gasId = n.id;
      }
      if (p.type === 'highbeam' && !p.spawned && (p.contact - this.F) / this.cN <= 3.3) {
        p.spawned = true; const exit = p.exit;
        if (this.npcs.some((o) => o.role === 'beam' && o.d < 45)) { this.dismiss(p); continue; } // one at a time
        const n = this.npc(p, 'sedan', this.lane, 0, { role: 'beam', state: 'come', free: true, beam: 1, lock: lerp(2.4, 1.7, Math.min(1, p.h)) });
        p.exit = exit; n.d = -26; n.T = 0; n.x = LX[this.lane]; this.emit('act', { habit: 'highbeam', n });
      }
      if (p.type === 'fly' && !p.spawned && !p.done && this.gostanT <= 0) {
        const T = (p.contact - this.F) / this.cN, q = this.nextStop(), left = Math.min(q ? q.S - BRAKE - 12 : 1e9, this.trip.total - PARK) - this.S;
        if (T <= p.tell + (this.boosts.minds > 0 ? 0.7 : 0)) { if (T < p.tell - 0.25 || (this.pin === null && left < (T + 0.3) * this.cruise) || this.npcs.some((n) => (n.role === 'cross' && n.d > -5) || (n.role === 'leave' && n.d > 0))) this.dismiss(p); else this.sendFly(p); }
      }
      if (p.type === 'cross' && !p.spawned && !p.done && (p.contact - this.F) / this.cN <= 4.4 && !this.npcs.some((n) => n.role === 'cross' && n.d > 0)) {
        p.spawned = true; const exit = p.exit, s = this.rnd() < 0.6 ? -1 : 1;
        const n = this.npc(p, 'person', 1 + s, p.contact, { role: 'cross', state: 'wait', still: true, close: true, dir: -s, hand: 0, walk: 0, t: 0, stare: 0, w: 0, mind: Math.floor(this.rnd() * 12) });
        n.x = s * KERB; p.exit = exit;
      }
      if (!p.near && (p.contact - this.F) / this.cN < 4.3) {
        p.near = true; this.emit('near', { habit: p.type, p }); if (p.intro) this.emit('intro', { what: p.intro, p });
        if (p.setFirst) { this.setClean = true; this.emit('set', { phase: 'start', id: p.set, stage: p.stage }); }
      }
      if (!p.done && this.F > p.exit) {
        p.done = true;
        if (p.touched) this.setClean = false;
        else if (++this.streak % 10 === 0) { this.emit('streak', { n: this.streak }); this.bonus('streak', COIN.streak); }
        if (p.setLast) {
          const clean = this.setClean; if (clean) { this.sets++; this.bonus('set', COIN.set); }
          this.emit('set', { phase: 'end', id: p.set, stage: p.stage, clean });
        }
        if (!p.touched && p.type !== 'block' && p.type !== 'proper' && this.gostanT <= 0) {
          this.reads++; this.combo = Math.min(8, this.combo + 1); this.bestCombo = Math.max(this.bestCombo, this.combo);
          this.emit('read', { habit: p.type, combo: this.combo }); this.bonus('read', COIN.read);
        }
      }
    }

    this.slide = (this.F - F0) / dt; // how fast the traffic comes at you right now
    this.splitters(dt);
    if (this.invul > 0 && !this.parking && !this.stopping) this.clearWay();
    for (const n of this.npcs) { const d = n.d; this.drive(n, dt); n.rel = (n.d - d) / dt; this.collide(n); if (this.over) return; }
    this.npcs = this.npcs.filter((n) => (n.free ? !n.dead : n.d > (this.parking ? -9 : -18)));
    this.patterns = this.patterns.filter((p) => !p.done || this.F < p.exit + 30);
  }

  // Lost time (a crash, a lot of braking) can leave traffic too close to the destination. It drives off ahead.
  sendOff() {
    const now = this.S > this.trip.total - CLEAR + 20;
    for (const p of this.patterns) {
      if (p.done || (!now && this.S + (p.contact - this.F) / (1 - FLOW) < this.trip.total - CLEAR + 12)) continue;
      this.dismiss(p);
    }
    if (now) for (const n of this.npcs) if (n.role !== 'leave' && (n.role === 'gas' || n.role === 'beam' || !n.free)) this.leave(n);
  }
  dismiss(p) { // everyone in this pattern drives off
    p.done = true;
    if (p.setLast) this.emit('set', { phase: 'end', id: p.set, stage: p.stage, clean: this.setClean });
    for (const n of this.npcs) if (n.p === p.id) { if (n.role === 'fly') n.off = true; else if (!n.free) this.leave(n); }
  }
  around(n, dt) { // drive round whoever is standing in the road
    const o = this.npcs.find((k) => k.still && !k.free && k.d > n.d - k.hl - n.hl && k.d - n.d < 48 && Math.abs(k.x - n.x) < k.hw + n.hw + 0.25);
    if (o) n.x += (Math.abs(o.x) > 1.6 ? -Math.sign(o.x) : Math.sign(n.x - o.x || 1)) * 9 * dt;
    return o;
  }
  leave(n) {
    if (n.model === 'person') { n.free = true; n.role = 'leave'; n.state = 'wait'; n.hand = 0; return; }
    n.back = n.d < 1; n.v = n.back || n.T < 1.6 ? 0 : -this.cN; // close ones pull away at once, far ones have time
    if (n.edge) n.edge = 0;
    n.free = true; n.role = 'leave'; n.off = 0; n.flav = null; n.blink = 0; n.brake = n.rev = false;
  }
  // ---- coins
  dice() { this.cd = (this.cd + 0x9e3779b9) | 0; let t = Math.imul(this.cd ^ (this.cd >>> 16), 0x21f0aaad); t = Math.imul(t ^ (t >>> 15), 0x735a2d97); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; } // own dice
  earn(v) { this.change += v * this.ability.coin; const n = Math.floor(this.change + 1e-6); this.change -= n; this.coins += n; return n; } // the part of a coin left over waits for the next one
  bonus(why, v) { if (this.paid) this.emit('bonus', { why, coins: this.earn(v) }); }
  put(S, lane, p, kind = 'coin', more = {}) {
    if (S > this.trip.total - PARK - 2 || S < this.S) return;
    this.items.push({ id: ++this.cid, S, lane, x: LX[lane], kind, got: false, p, ...more });
  }
  // One trail per pattern at most. from / prevSafe: where the last pattern ended and which lanes were open there.
  // A trail runs through the open lane of ordinary traffic, starting in the lane you come from. Tricks only get coins before them, in a lane picked blind, so coins never tell you what he'll do.
  // risk = not on the safe way: grab it and get out. You always have half a second or more to do that.
  lay(p, from, prevSafe) {
    if (!this.paid) return;
    const near = (to, l) => to.reduce((a, b) => (Math.abs(b - l) < Math.abs(a - l) ? b : a)), stops = this.trip.stops || [];
    const B = this.roadAt(p.contact), C = this.roadAt(p.exit), c = this.level(B).speed, step = c * 0.19;
    let A = this.roadAt(from) + 3, a = prevSafe.length ? near(prevSafe, this.coinLane) : this.coinLane;
    const q = stops.find((k) => k.S > A - 60 && k.S < B); if (q) { A = Math.max(A, q.S + 10); a = 0; }
    const hot = stops.some((k) => B > k.S && A < k.S + COIN.rush * c), first = p.id === 1, go = this.dice(), way = this.dice(), brave = this.dice(), blind = Math.floor(this.dice() * 3);
    if (TRICK.includes(p.type)) {
      const room = { cross: 1.7, highbeam: 2.6, fly: 1.9 }[p.type] || 0.6, S0 = A + 0.6 * c, S1 = B - room * c;
      this.coinLane = p.safe.length ? near(p.safe, a) : a;
      if (S1 < S0 || go > (hot ? 0.4 : 0.48)) return;
      const risk = room === 0.6 && !p.safe.includes(blind), n = Math.min(4, 1 + Math.floor((S1 - S0) / step));
      if (n < 3 && brave < 0.33) this.put(S1, blind, p.id, 'big', { risk }); else for (let i = n - 1; i >= 0; i--) this.put(S1 - i * step, blind, p.id, 'coin', { risk });
      return;
    }
    const other = p.safe.filter((l) => Math.abs(l - a) === 1), s = other.length && way < 0.6 ? near(other, a) : near(p.safe, a); this.coinLane = s; // coins pull you across when there is a choice
    if (!first && go > (hot ? 0.43 : 0.32)) return;
    const cross = Math.abs(s - a) * 0.36 * c; let S = Math.max(B - 0.3 * c, A);
    for (let i = 0; i < 2; i++) { const at = A + i * step; if (at + Math.max(step, cross) <= B - 2) { this.put(at, a, p.id); S = Math.max(S, at + Math.max(step, cross)); } }
    for (let i = 0; i < 4 && S <= C + 2; i++, S += step) this.put(S, s, p.id);
    const wild = [0, 1, 2].filter((l) => !p.safe.includes(l) && Math.abs(l - s) === 1); // one big coin right behind somebody's bumper
    if (wild.length && !first && p.type !== 'stroll' && brave < 0.33 && B - 0.6 * c > A + Math.abs(wild[0] - a) * 0.3 * c) this.put(B - 0.6 * c, wild[0], p.id, 'big', { risk: true });
  }
  stallTrail(q) { // keep left for food: the coins show the way in
    const c = this.level(q.S).speed; for (let S = q.S - 20, i = 0; i < 5; i++, S -= c * 0.2) this.put(S, 0, 0, 'coin', { fix: true });
  }
  homeRun() { const T = this.trip.total; for (let S = T - CLEAR + 14; S <= T - PARK - 4; S += 8) this.put(S, 0, 0, 'coin', { fix: true }); } // the last ones, on the side you park
  // Braking or a crash changes where you meet the traffic. Coins too far away to look at move along with it; a near one that would end up inside somebody goes away.
  shiftCoins(by, front) {
    for (const c of this.items) if (!c.fix && c.S - this.S > FAR && !(front?.still && c.p === front.id)) c.S += by;
    this.items = this.items.filter((c) => c.S < this.S || (c.S <= this.trip.total - PARK - 2 && !this.patterns.some((p) => !p.done && p.safe.length && !p.safe.includes(c.lane) && c.S > this.roadAt(p.contact) - 3 && c.S < this.roadAt(p.exit) + 3)));
  }
  pickUp(dt) {
    for (const q of this.trip.stops || []) if (!this.laid.has(q) && q.S - this.S < 260) { this.laid.add(q); if (!this.passed.has(q)) this.stallTrail(q); }
    if (this.items.some((c) => c.got || c.S < this.S - 12)) this.items = this.items.filter((c) => !c.got && c.S >= this.S - 12);
    const pull = this.ability.magnet * LANE;
    for (const c of this.items) {
      const d = c.S - this.S; if (d > 18) continue;
      if (pull && d > -2 && Math.abs(LX[c.lane] - this.x) < pull + 1) c.x = approach(c.x, this.x, dt * 18);
      if (Math.abs(d) <= 2 && Math.abs(c.x - this.x) < TAKE) {
        c.got = true; this.coinRow++; const n = this.earn(COIN[c.kind] * (this.rush > 0 ? 2 : 1)); this.picked += n;
        this.emit('coin', { value: n, row: this.coinRow, item: c });
      } else if (d < -2 && !c.gone) { c.gone = true; if (!c.risk) this.coinRow = 0; } // leaving a risky one alone doesn't break the row
    }
  }
  // ---- energy, food, boosters
  live(dt) {
    if (!this.stopping && !this.parking) {
      if (!this.paid) this.energy -= ENERGY.drain[this.trip.tier] * dt;
      if (this.rush > 0 && (this.rush = Math.max(0, this.rush - dt)) === 0) this.endRush();
      for (const id of ['turbo', 'calm', 'minds', 'horn']) if (this.boosts[id] > 0) {
        this.boosts[id] = Math.max(0, this.boosts[id] - dt);
        if (id === 'turbo') this.invul = Math.max(this.invul, 1); // and a second of grace after it ends
        if (!this.boosts[id]) this.emit('boost', { id, on: false });
      }
      if (this.energy <= 0) return this.faint('empty', null, null);
    }
    const low = this.energy < ENERGY.low;
    if (low !== this.low) { this.low = low; this.emit('low', { on: low }); }
  }
  startBoost(id) { this.boosts[id] = BOOST[id] * (id === 'shield' ? 1 : this.ability.boost); this.emit('boost', { id, on: true }); }
  endRush() { this.rush = 0; this.emit('rush', { on: false }); }
  // Where on the trip your energy runs out if nothing hits you. The last 45 m are free (the car parks itself), so whoever gets that far arrives.
  dryAt() { const S = this.S + this.energy / (this.burnRate || ENERGY.drain[this.trip.tier] / this.cruise); return S > this.trip.total - PARK ? Math.max(S, this.trip.total + 0.01) : S; }
  get mustEat() { return this.paid && !this.parking && !this.won && this.dryAt() < this.trip.total; }
  // The same in seconds: the road ahead at the speed it will really have (boosters, tired, bumpy patches)
  tank() {
    const end = this.dryAt(), STEP = 8, bumps = this.paid && !this.ability.rough ? this.trip.bumps || [] : []; let t = 0;
    for (let S = this.S; S < end; S += STEP) {
      const d = Math.min(STEP, end - S), tired = this.energy - (S - this.S) * this.burnRate < ENERGY.low;
      const k = t < this.boosts.turbo ? RATE.turbo : t < this.boosts.calm ? RATE.calm : tired ? RATE.low : 1;
      t += d / (this.level(S).speed * k * (bumps.some((b) => S >= b.S && S < b.S + b.len) ? ROUGH : 1));
    }
    return t;
  }
  faint(cause, n, habit) { this.energy = 0; this.over = { cause, habit, n }; this.emit('over', this.over); }
  nearStop() {
    for (const o of this.paid ? this.trip.stops || [] : []) if (this.S > o.S && !this.passed.has(o)) { this.passed.add(o); this.emit('skipped', { stop: o }); }
    const q = this.nextStop(); if (!q || this.gostanT > 0) return;
    const left = q.S - this.S, [a, b] = this.quiet(q);
    if (left < 450) for (const p of this.patterns) { // a crash or braking can slide traffic into the quiet stretch: it drives off
      const at = this.roadAt(p.contact); if (p.done || at < a + 12 || at > b - 4) continue;
      this.dismiss(p);
    }
    if (left > BRAKE || left < 14 || this.lane !== 0) return;
    this.stopping = q; this.stopFrom = left; this.stopV = this.v; this.eatT = 0; this.brakeT = 0; this.uncleT = 0; this.uncleArmed = false;
    this.emit('stop', { stop: q });
  }
  tapau(dt) { // the road waits with you, so everything ahead is exactly where it was
    const q = this.stopping, left = q.S - this.S; this.invul = Math.max(this.invul, 0.6);
    if (left > 0.05) this.v = Math.max(1.5, this.stopV * Math.sqrt(clamp(left / this.stopFrom, 0, 1)));
    else {
      this.v = 0;
      if (this.eatT === 0) {
        const ate = this.energy; this.energy = Math.min(this.maxEnergy, ate + q.energy * this.startEnergy / ENERGY.start); this.passed.add(q); this.eaten.push(q.food); this.meals.push(q);
        this.emit('eat', { stop: q, food: q.food, boost: q.boost, energy: this.energy, gain: this.energy - ate });
        this.bonus('eat', COIN.eat); if (q.boost in BOOST) this.startBoost(q.boost);
      }
      this.eatT += dt;
      if (this.eatT >= EAT) { this.S = q.S + 0.01; this.stopping = null; this.lane = this.fromLane = 0; this.emit('go'); this.rush = COIN.rush; this.emit('rush', { on: true }); }
    }
    this.k = this.v / this.cruise; const go = Math.min(this.v * dt, Math.max(0, left));
    this.S += go; this.F += go * (1 - FLOW); this.dist += go;
  }
  solid(n) { return n.role !== 'split' && n.role !== 'fly' && n.role !== 'leave' && n.model !== 'person'; }
  laneFree(l) { return !this.npcs.some((n) => n.role !== 'split' && Math.abs(n.x - LX[l]) < n.hw + P.hw + 0.1 && n.d > -(n.hl + P.hl + 1) && n.d < n.hl + P.hl + 1.1 * this.cN); }
  giveWay(n) { // a toy car in your way jumps aside
    this.leave(n); if (n.model === 'person') return;
    n.toss = 0; n.x0 = n.x; n.y = 0; n.side = Math.abs(n.x) > 0.8 ? Math.sign(n.x) : n.id % 2 ? 1 : -1; this.emit('toss', { n });
  }
  // While you are protected (after a hit, or on turbo) cars in your way jump aside, so you never drive through one
  clearWay() {
    if (this.gostanT > 0) { for (const n of this.npcs) if (!n.free && this.solid(n) && n.d <= -1 && n.d > -(n.hl + P.hl + 3) && Math.abs(n.x - this.x) < n.hw + P.hw) this.giveWay(n); return; } // reversing: whoever is behind you backs off
    for (const n of this.npcs) if (!n.free && this.solid(n) && (n.d > -1 || (Math.abs(n.d) < n.hl + P.hl - 0.2 && Math.abs(n.x - this.x) < n.hw + P.hw - 0.2)) && (n.d - n.hl - P.hl) / this.cN < 0.9 && Math.min(Math.abs(n.x - this.x), Math.abs(n.x - LX[this.lane])) < n.hw + P.hw) this.giveWay(n);
  }
  after(n) { // the ones you hit drive off, so you never pay twice for the same crash
    const p = this.pat(n.p); if (p && !p.done) { this.dismiss(p); for (const o of this.npcs) if (o.p === p.id && o.role === 'leave' && !o.back) o.v = 12; }
    for (const o of this.npcs) if (o.model !== 'person' && o.role !== 'split' && o.role !== 'fly' && o.toss === undefined && Math.abs(o.d) < o.hl + P.hl + 3 && Math.min(Math.abs(o.x - this.x), Math.abs(o.x - LX[this.lane])) < o.hw + P.hw) this.giveWay(o);
  }
  hurt(cause, n, habit) { // cause: crash | uncle | bump
    this.combo = 1; this.streak = 0;
    if (this.boosts.shield) { this.boosts.shield = 0; this.invul = SAFE; this.emit('boost', { id: 'shield', on: false }); if (cause !== 'bump') { this.emit('hit', { energy: this.energy, lost: 0, shield: true, n, habit, cause }); this.after(n); } return true; }
    const lost = Math.min(this.energy, cause === 'bump' ? ENERGY.bump * this.ability.scrape : ENERGY.hit[this.trip.level - 1] * this.ability.crash); this.energy -= lost;
    if (this.energy <= 0) { this.faint(cause, n, habit); return true; }
    if (cause === 'bump') return false;
    this.uncleT = 0; this.uncleArmed = false; this.gostanT = 0.95; this.invul = 0.95 + SAFE; this.after(n); // double signal, gostan, carry on
    this.emit('hit', { energy: this.energy, lost, shield: false, n, habit, cause });
    return true;
  }

  collide(n) {
    if (n.role === 'split' || n.role === 'leave' || n.role === 'beam') return;
    if (n.role === 'fly') { // one touch and the trip is over, whatever your energy or booster. He tumbles off, stands up and scolds you
      if (n.off || n.hit || Math.abs(n.d) >= n.hl + P.hl || Math.abs(n.x - this.x) >= n.hw + P.hw) return;
      const p = this.pat(n.p); if (p) p.touched = true;
      if (this.parking || this.stopping || (this.invul > 0 && this.boosts.turbo <= 0)) { n.off = true; this.giveWay(n); return; } // protected: he jumps over you
      n.hit = true; n.state = 'tumble'; n.lean = 0; n.d = n.hl + P.hl + 0.7;
      this.over = { cause: 'police', habit: 'fly', n }; this.emit('over', this.over); return;
    }
    let ox = n.hw + P.hw - Math.abs(n.x - this.x);
    if (n.role === 'door' && n.step > 0.5 && ox <= 0 && (this.x - n.x) * n.side < 0) ox = Math.min(0.3, ox + 2.35); // the open door scrapes you: never worse than a bump
    const long = n.hl + P.hl - Math.abs(n.d) > 0;
    const side = n.wasLong; n.wasLong = long;
    if (long && !n.free) n.gap = Math.min(n.gap ?? 9, -ox);
    if (side && !long && !n.free && !n.hit && !n.close && n.d < 0 && this.gostanT <= 0 && this.invul <= 0 && (n.late || n.gap < 0.35)) {
      n.close = true; const p = this.pat(n.p);
      if (p && !p.touched && !p.close) { p.close = true; this.closes++; this.emit('close', { n, habit: p.type }); this.bonus('close', COIN.close); }
    }
    if (!long || ox <= 0 || n.hit) return;
    if (n.role === 'cross' || n.role === 'stroll') { // whatever your energy or booster: the trip ends here. Nobody is hurt, they hop back and sit down
      if (this.parking || this.stopping || (this.invul > 0 && this.boosts.turbo <= 0)) return;
      const p = this.pat(n.p); if (p) p.touched = true;
      if (n.role === 'stroll' && this.trip.tier === 'easy' && this.invul <= 0) { this.hurt('crash', n, 'stroll'); return; } // easy trips: they jump clear in time, you pay for a normal collision
      n.hit = true; n.state = 'sit'; n.hand = 0; n.d = Math.max(n.d, n.hl + P.hl + 0.7);
      this.over = { cause: 'police', habit: n.role, n }; this.emit('over', this.over); return;
    }
    if (this.invul > 0) { if (!n.free) this.invul = Math.max(this.invul, 0.12); return; } // protection never runs out while you're inside somebody
    if (n.role === 'gas' && n.state === 'tail') return;
    n.hit = true;
    const p = this.pat(n.p); if (p) p.touched = true;
    const habit = p ? p.type : 'block';
    const shut = n.role === 'straddle' && !side && p && !p.safe.includes(this.lane); // you tried to squeeze past the two-lane driver
    const soft = !shut && (side || n.model === 'moto' || n.model === 'bicycle' || ox < 0.4);
    if (!soft) { n.hit = false; return this.hurt('crash', n, habit); }
    if (side && Math.sign(n.x - this.x) === Math.sign(this.vx) && !(this.uncleT > 0 && this.uncleArmed)) this.lane = this.fromLane;
    this.softHit(n, habit);
  }
  softHit(n, habit) {
    if (this.uncleT > 0 && this.uncleArmed) return this.hurt('uncle', n, habit);
    if (this.hurt('bump', n, habit)) return;
    this.uncleT = 7.5; this.uncleArmed = true; this.invul = SAFE;
    this.emit('bump', { n, habit, energy: this.energy, lost: ENERGY.bump * this.ability.scrape });
  }
}
