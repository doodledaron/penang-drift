// Destinations are levels. This table is the only list of them.
// The LEVEL decides how hard the trip is. The STREET decides what kind of traffic is on the road.
// also = a close cousin of that idea (same trick, same way out), so it needs no lesson of its own.
// intro = the one new thing this level teaches: a habit id, or a vehicle kind (moto, trishaw = trishaws and bicycles).
import { FOODS, STOPS } from './food.js';

const D = (id, zone, tier, kind, intro, also = null) => ({ id, zone, tier, kind, intro, also });
export const DESTS = [
  D('chewjetty', 'weld', 'easy', 'heritage', 'nosig'), D('clocktower', 'pantai', 'easy', 'heritage', 'fake', 'decor'),
  D('cornwallis', 'pantai', 'easy', 'heritage', 'straddle'), D('peranakan', 'pantai', 'easy', 'museum', 'moto'),
  D('mural', 'armenian', 'mid', 'heritage', 'trishaw'), D('khookongsi', 'armenian', 'mid', 'temple', 'wrong'),
  D('kapitan', 'chulia', 'mid', 'heritage', 'double'), D('chowrasta', 'penang', 'mid', 'food', 'cross'),
  D('chendul', 'penang', 'hard', 'food', 'hog'), D('komtar', 'penang', 'hard', 'view', 'snake'),
  D('bluemansion', 'chulia', 'hard', 'museum', 'maybe'), D('ckt', 'chulia', 'hard', 'food', 'insta', 'follow'),
  D('gurney', 'gurney', 'siao', 'food', 'gas'), D('keklok', 'airitam', 'siao', 'temple', 'door'),
  D('hill', 'airitam', 'siao', 'view', 'gostan'), D('ferringhi', 'gurney', 'siao', 'view', 'highbeam'),
].map((d, i) => ({ ...d, level: i + 1 }));
const LEVELS = DESTS.length, levelOf = (what) => DESTS.findIndex((d) => d.intro === what) + 1;

// mix = what blocks a lane, by weight (moto = one bike, motos = two side by side). likes = habits this street is known for.
// set = its signature moment. never = makes no sense there.
const ZONES = {
  bridge: { never: ['double', 'cross', 'gostan', 'hog', 'snake', 'door', 'trishaw', 'bicycle'], likes: { gas: 1.3 }, set: ['gate', 'nosig', 'gate'],
    mix: { sedan: 4, hatch: 2, mpv: 2, lorry: 5, bus: 2, van: 2, motos: 3, moto: 2 } },
  armenian: { never: [], likes: { straddle: 1.6, door: 1.4 }, set: ['straddle', 'straddle', 'straddle'],
    mix: { hatch: 3, sedan: 2, trishaw: 6, bicycle: 6, moto: 3, motos: 1, van: 1 } },
  pantai: { never: [], likes: { straddle: 1.4, nosig: 1.3 }, set: ['straddle', 'nosig', 'gate', 'straddle'],
    mix: { sedan: 4, mpv: 2, hatch: 2, bicycle: 3, trishaw: 3, moto: 3, bus: 2, van: 2 } },
  weld: { never: [], likes: { snake: 1.5, hog: 1.7 }, set: ['snake', 'hog', 'snake'],
    mix: { sedan: 2, hatch: 2, motos: 4, bus: 3, lorry: 3, van: 2, moto: 1, bicycle: 1 } },
  penang: { never: [], likes: { insta: 1.4, maybe: 1.4, cross: 1.6, double: 1.3 }, set: ['fake', 'maybe', 'gate', 'nosig'],
    mix: { sedan: 2, mpv: 2, bus: 4, van: 3, motos: 3, trishaw: 2, bicycle: 1, lorry: 1, moto: 1 } },
  chulia: { never: [], likes: { fake: 1.4, decor: 1.3, double: 1.6 }, set: ['fake', 'decor', 'gate', 'fake'],
    mix: { sedan: 2, hatch: 2, van: 3, motos: 3, bus: 2, lorry: 2, trishaw: 3, bicycle: 3, moto: 1 } },
  gurney: { never: ['trishaw'], likes: { highbeam: 1.4, follow: 1.3 }, set: ['nosig', 'follow', 'gate', 'wrong'],
    mix: { sedan: 3, mpv: 3, bus: 2, van: 2, motos: 2, moto: 2, bicycle: 2 } },
  airitam: { never: ['trishaw'], likes: { door: 1.5, hog: 1.3, gostan: 1.8 }, set: ['snake', 'gate', 'straddle', 'gate'],
    mix: { sedan: 2, hatch: 2, bus: 4, lorry: 3, van: 3, motos: 3, moto: 2, bicycle: 1 } },
};
// How often each habit shows up once you've unlocked it.
const WEIGHT = { nosig: 4, fake: 3, straddle: 3, wrong: 3, decor: 3, double: 3, gostan: 3, cross: 3.5, hog: 2, snake: 3, maybe: 3, insta: 4, gas: 1, door: 3, follow: 3, highbeam: 1.1 };
// First level each kind of vehicle appears in ordinary traffic. Vans, buses and lorries drive like cars, only bigger.
// Motorbikes and bicycles are on the road from the first trip; the level that teaches them just has more of them.
const FROM = { van: 1, bus: 2, lorry: 2, moto: 1, motos: 2, trishaw: levelOf('trishaw'), bicycle: 1 };

const mix = (a, b, t) => a + (b - a) * t;
// Speed climbs steadily from trip to trip, m/s. t = 0..1 through the trip
const speedAt = (level, t) => 25 + 13 * ((level - 1 + t) / LEVELS) ** 0.7;
// Tightness at the start of each level (gaps, warning time, double blocks), tuned from arrival rates in test/sim.mjs (part P)
export const HARD = [1.17, 1.06, 1.88, 1.93, 1.66, 1.12, 1.5, 1.12, 1.0, 1.12, 1.08, 1.0, 1.3, 0.87, 0.95, 1.5];
const base = (level) => HARD[level - 1], rise = (level) => mix(0.03, 0.12, (level - 1) / (LEVELS - 1));

const GAP = 150; // metres into a street before its food stall
// How long a trip is: one block of 96 m more per level, 1536 m to 2976 m. Never over 3000.
const blocks = (L) => 15 + L;
// How far a full tank (100) takes the ordinary car, as a share of the trip. Always short of the destination, so you have to eat.
const reach = (L) => (L < 3 ? 0.86 : mix(0.8, 0.76, (L - 3) / (LEVELS - 3)));
// What a meal gives on top of the dish's own share, by level. Dishes differ by a few points only (40 to 48), so nobody gets a harder trip for what they don't eat. Levels 1 and 2 have one stall only: a big plate, close to a full tank.
export const PLATE = [60, 60, 50, 50, 40, 25, 20, 15, 15, 15, 15, 15, 13, 20, 14, 5];
export const BUMP = { at: 38.4, len: 25 }; // where in a 96 m block (between the painted arrows) and how long
// ease 0..2: a small hidden help after several failures in a row at the same place (meta.ease)
// avoid = food ids this person doesn't eat. They get another dish on the same street, or a detour through a street that has one
export function makeTrip({ dest = DESTS[0].id, seed = 1, ease = 0, avoid = [] } = {}) {
  const d = DESTS.find((k) => k.id === dest) || DESTS[0], L = d.level;
  let r = (seed >>> 0) + 0x9e3779b9; // small hash so close seeds still give different detours
  const rnd = () => { r = Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((r ^ (r >>> 13)) >>> 0) / 4294967296; };
  const menu = (z) => (z !== 'bridge' && STOPS[z] || []).filter((q) => FOODS[q.food] && !(avoid || []).includes(q.food)), dry = (z) => STOPS[z]?.length && !menu(z).length;
  const town = ['weld', 'pantai', 'armenian', 'chulia', 'penang'].filter((z) => z !== d.zone && !dry(z)), n = Math.min(4, (L < 3 ? 2 : L < 7 ? 3 : 4) + (dry(d.zone) ? 1 : 0));
  const zones = ['bridge']; while (zones.length < n - 1) zones.push(town.splice(Math.floor(rnd() * town.length), 1)[0]);
  zones.push(d.zone);
  const N = blocks(L), early = ZONES.bridge.never.includes(d.intro); // something new that can't happen on a bridge? Then the bridge is short, so you meet it early
  const plan = [Math.max(3, Math.round(N * (early ? [0.3, 0.2, 0.15] : [0.31, 0.27, 0.2])[n - 2]))]; // the bridge, then the streets. The last one is the longest: food, a set piece and the way home
  const last = n === 2 ? N - plan[0] : Math.round(N * (n === 3 ? 0.42 : 0.33));
  for (let i = 1, rest = N - plan[0] - last; i < n - 1; i++) { const k = Math.ceil(rest / (n - 1 - i)); plan.push(k); rest -= k; }
  plan.push(last);
  let start = 0;
  const legs = zones.map((zone, i) => { const leg = { id: zone, zone, tier: d.tier, len: plan[i] * 96, start }; start += leg.len; return leg; });
  // Food: always one on the first street, so a crash on the bridge never means you starve. From level 3 a second one, on the next street or on the last.
  // Both can be reached on a full tank, so whoever drives past the first still has a chance.
  const full = Math.round(start * reach(L)), at2 = n === 4 && (dry(d.zone) || rnd() < 0.5) ? 2 : n - 1;
  const stops = [], had = new Set();
  for (const l of new Set([legs[1], legs[at2]])) {
    const all = menu(l.zone), un = all.filter((q) => !had.has(q.food)), fresh = un.length ? un : all;
    const pick = rnd(), room = GAP + 0.08 * l.len * rnd(), into = Math.max(GAP, Math.min(room, full * 0.95 - l.start));
    if (!fresh.length) continue;
    const q = fresh[Math.floor(pick * fresh.length)], f = FOODS[q.food]; had.add(q.food);
    stops.push({ S: Math.round(l.start + into), zone: l.zone, food: q.food, id: q.id, place: q.place, sign: q.sign, where: q.where, fact: q.fact, award: q.award || null, energy: Math.round(26 + 0.4 * (f.energy || 40)) + PLATE[L - 1], boost: f.boost || null });
  }
  // bumpy patches, one or two a street, never near a food stop, a junction or the way home. Own dice, so the traffic stays the same
  let b = (seed >>> 0) ^ 0x51ed270b; const dice = () => { b = Math.imul(b ^ (b >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((b ^ (b >>> 13)) >>> 0) / 4294967296; };
  const bumps = []; dice();
  for (const l of legs.slice(1)) {
    const free = []; for (let k = 1; k < l.len / 96; k++) { const S = l.start + k * 96 + BUMP.at; if (S + BUMP.len < start - 260 && !stops.some((q) => S > q.S - 150 && S < q.S + 30)) free.push(S); }
    for (let n = L < 6 ? 1 : 2; n && free.length; n--) { const S = free.splice(Math.floor(dice() * free.length), 1)[0]; bumps.push({ S, len: BUMP.len, kind: dice() < 0.5 ? 'hump' : 'hole' }); }
  }
  bumps.sort((p, q) => p.S - q.S);
  return { stops, bumps, dest: d.id, level: L, tier: d.tier, intro: d.intro, also: d.also, ease: Math.max(0, Math.min(2, ease | 0)), seed, legs, total: start, full };
}

let trip = makeTrip();
export let STAGES = trip.legs; // legs of the active trip (live binding)
export function setTrip(t) { trip = t; STAGES = t.legs; return t; }
export const getTrip = () => trip;
export const stageStart = (i) => (i >= trip.legs.length ? trip.total : trip.legs[Math.max(0, i)].start);
// S = metres from the start of the trip. Past the destination it stays on the last leg.
export function stageAt(S) {
  const L = trip.legs; let k = 0;
  while (k < L.length - 1 && S >= L[k + 1].start) k++;
  const stage = L[k], into = S - stage.start;
  return { index: k, stage, next: L[Math.min(L.length - 1, k + 1)], into, left: stage.len - into, t: Math.max(0, Math.min(1, into / stage.len)),
    total: trip.total, toGo: Math.max(0, trip.total - S), progress: Math.max(0, Math.min(1, S / trip.total)), tier: stage.tier };
}

// Everything the director needs at S: d (0..1 difficulty), speed m/s, h tightness (shorter tells, more double blocks),
// breath = seconds of empty road between patterns, wave = patterns before a relief stretch.
export function levelAt(S) {
  const a = stageAt(S), z = ZONES[a.stage.zone] || ZONES.pantai, L = trip.level, d = Math.max(0, base(L) + rise(L) * a.progress - 0.07 * trip.ease);
  a.d = d; a.speed = speedAt(L, a.progress) * (1 - 0.03 * trip.ease); a.h = d * 1.2; a.breath = Math.max(d > 1.2 ? 0.6 : 0.7, mix(2.5, 0.8, d ** 0.62)) * (1 + 0.06 * trip.ease); a.wave = 3 + Math.round(d * 5);
  a.never = z.never; a.intro = trip.intro; a.also = trip.also; a.block = mix(6, 1.5, Math.min(1, d * 1.5));
  a.habits = {}; for (const q of DESTS) for (const h of [q.intro, q.also]) if (q.level <= L && WEIGHT[h] && !z.never.includes(h)) a.habits[h] = WEIGHT[h] * (z.likes[h] || 1) * (q.level < L ? 1 : ['gas', 'highbeam', 'cross', 'straddle'].includes(h) ? 1.3 : h === q.also ? 1.6 : 2.2);
  a.mix = {}; for (const m in z.mix) if (L >= (FROM[m] || 1) && !z.never.includes(m)) a.mix[m] = z.mix[m] * (m.startsWith(a.intro) || (a.intro === 'trishaw' && m === 'bicycle') ? 2 : 1);
  a.lines = L < 3 ? 0.8 : L < 7 || L > 12 ? 0.9 : 0.74; // how often slow traffic comes in a line of two or three: a fuller road, same way out
  a.cars = L > 1 ? ['hatch', 'sedan', 'mpv', 'hatch', 'sedan', 'van'] : ['hatch', 'sedan', 'mpv'];
  // Set pieces only use what you've met. The last one, just before you park, grows with the level.
  const ok = (h) => (h === 'gate' ? L >= 4 : a.habits[h]);
  const last = a.index === trip.legs.length - 1, twist = a.habits[a.intro] && a.intro !== 'cross' ? a.intro : null;
  let seq = z.set.filter(ok);
  if (last) { // your newest drivers, one after another, with a gap to thread in between
    const past = DESTS.slice(0, L - 1).reverse().flatMap((q) => [q.intro, q.also]).filter((h) => a.habits[h] && !['gas', 'highbeam', 'double', 'cross'].includes(h)); // those need room
    seq = [twist, past[0], 'gate', past[1], past[2], 'gate', twist, past[3]].filter((h) => h && ok(h)).slice(0, 2 + Math.floor(L / 3));
    if (seq.length < 2) seq = ['nosig', 'nosig'];
  }
  a.set = seq.length > 1 && (last || L > 2) ? { id: last ? 'arrival' : a.stage.zone, seq } : null; a.setAt = 0.52;
  if (last) a.setAt = Math.max(0.05, Math.min(0.52, 1 - (100 + seq.length * (a.breath + 0.9) * a.speed) / a.stage.len)); // done before the last 100 m
  const stop = trip.stops.find((q) => q.S >= a.stage.start && q.S < a.stage.start + a.stage.len);
  if (stop) { a.setAt = Math.max(a.setAt, (stop.S - a.stage.start + (last ? 20 : GAP)) / a.stage.len); if (a.setAt > 0.75 && !last) a.set = null; }
  return a;
}
