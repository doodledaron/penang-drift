// Destinations are levels. This table is the only list of them.
// The LEVEL decides how hard the trip is. The STREET decides what kind of traffic is on the road.
// also = a close cousin of that idea (same trick, same way out), so it needs no lesson of its own.
// intro = the one new thing this level teaches: a habit id, or a vehicle kind (moto, trishaw = trishaws and bicycles).
import { aroundJunctions, placeJunctions } from './junctions.js';
import { FOODS, STOPS } from './food.js';

// The island in order: finish an area and the next one opens. Every trip starts at the place before it in the table (`from`), the first one on the bridge.
// Adding or moving a place: the order here is the level. Never change an id, saves use them.
const D = (id, zone, kind, intro = null, also = null) => ({ id, zone, kind, intro, also });
const ISLAND = {
  bayanlepas: [D('queensbay', 'bayan', 'view', 'nosig'), D('snaketemple', 'bayan', 'temple', 'fake', 'decor'), D('airport', 'bayan', 'view', 'fly'), D('sampoh', 'bayan', 'temple', 'straddle'), D('warmuseum', 'bayan', 'museum', 'moto')],
  georgetown: [D('chewjetty', 'weld', 'heritage', 'wrong'), D('clocktower', 'pantai', 'heritage', 'trishaw'), D('cornwallis', 'pantai', 'heritage', 'double'), D('peranakan', 'pantai', 'museum'),
    D('mural', 'armenian', 'heritage', 'cross'), D('khookongsi', 'armenian', 'temple', 'hog'), D('kapitan', 'chulia', 'heritage', 'snake'), D('chowrasta', 'penang', 'food'),
    D('chendul', 'penang', 'food', 'maybe'), D('komtar', 'penang', 'view', 'insta', 'follow'), D('bluemansion', 'chulia', 'museum'), D('ckt', 'chulia', 'food', 'gas')],
  airitam: [D('suffolk', 'airitam', 'heritage', 'door'), D('keklok', 'airitam', 'temple'), D('hill', 'hill', 'view', 'gostan'), D('botanic', 'hill', 'view', 'highbeam')],
  gurney: [D('gurney', 'gurney', 'food'), D('watchaya', 'gurney', 'temple'), D('burmese', 'gurney', 'temple'), D('tikus', 'gurney', 'food'), D('floatmosque', 'gurney', 'temple')],
  ferringhi: [D('ferringhi', 'ferringhi', 'view'), D('spicegarden', 'ferringhi', 'view'), D('tbahang', 'ferringhi', 'view'), D('entopia', 'ferringhi', 'view'), D('natpark', 'ferringhi', 'view')],
  balikpulau: [D('balikpulau', 'balik', 'heritage'), D('paddy', 'balik', 'view'), D('durianfarm', 'balik', 'food'), D('pasirpanjang', 'balik', 'view')],
};
const tierOf = (level) => (level < 7 ? 'easy' : level < 18 ? 'mid' : level < 27 ? 'hard' : 'siao');
export const DESTS = Object.entries(ISLAND).flatMap(([area, list]) => list.map((d) => ({ ...d, area }))).map((d, i, all) => ({ ...d, level: i + 1, tier: tierOf(i + 1), from: i ? all[i - 1].id : 'bridge' }));
export const AREAS = Object.entries(ISLAND).map(([id, list]) => ({ id, dests: list.map((d) => d.id) }));
const LEVELS = DESTS.length, levelOf = (what) => DESTS.findIndex((d) => d.intro === what) + 1;
const far = (level) => (level - 1) / (LEVELS - 1); // 0 on the first level, 1 on the last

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
  bayan: { never: ['trishaw'], likes: { nosig: 1.4, hog: 1.4, gas: 1.3, follow: 1.2 }, set: ['nosig', 'gate', 'hog', 'gate'], // factory buses, container lorries and a flood of kapcai at shift change
    mix: { sedan: 3, hatch: 2, mpv: 2, lorry: 4, bus: 3, van: 2, motos: 4, moto: 3 } },
  gurney: { never: ['trishaw'], likes: { highbeam: 1.4, follow: 1.3 }, set: ['nosig', 'follow', 'gate', 'wrong'],
    mix: { sedan: 3, mpv: 3, bus: 2, van: 2, motos: 2, moto: 2, bicycle: 2 } },
  airitam: { never: ['trishaw'], likes: { door: 1.5, hog: 1.3, gostan: 1.8 }, set: ['snake', 'gate', 'straddle', 'gate'],
    mix: { sedan: 2, hatch: 2, bus: 4, lorry: 3, van: 3, motos: 3, moto: 2, bicycle: 1 } },
  hill: { never: ['trishaw'], likes: { straddle: 1.6, gostan: 1.6, follow: 1.3 }, set: ['straddle', 'gate', 'follow', 'straddle'],
    mix: { sedan: 3, mpv: 3, hatch: 2, bus: 3, van: 3, moto: 3, motos: 1, bicycle: 3 } },
  ferringhi: { never: ['trishaw'], likes: { highbeam: 1.5, insta: 1.4, follow: 1.4 }, set: ['follow', 'gate', 'insta', 'gate'],
    mix: { sedan: 3, mpv: 3, bus: 4, van: 3, motos: 2, moto: 3, bicycle: 1, lorry: 1 } },
  balik: { never: ['trishaw'], likes: { gostan: 1.7, door: 1.4, double: 1.4, straddle: 1.4 }, set: ['gostan', 'gate', 'straddle', 'gate'],
    mix: { hatch: 3, sedan: 2, moto: 4, motos: 3, bicycle: 3, lorry: 3, van: 3, bus: 1 } },
};
// How often each habit shows up once you've unlocked it.
const WEIGHT = { nosig: 4, fake: 13, straddle: 3, wrong: 3, decor: 3, double: 3, gostan: 3, cross: 3.5, hog: 2, snake: 3, maybe: 3, insta: 4, gas: 1, door: 3, follow: 3, highbeam: 1.1 };
// First level each kind of vehicle appears in ordinary traffic. Vans, buses and lorries drive like cars, only bigger.
// Motorbikes and bicycles are on the road from the first trip; the level that teaches them just has more of them.
const FROM = { van: 1, bus: 2, lorry: 2, moto: 1, motos: 2, trishaw: levelOf('trishaw'), bicycle: 1 };

const mix = (a, b, t) => a + (b - a) * t;
// Speed climbs steadily from trip to trip, m/s. t = 0..1 through the trip
const speedAt = (level, t) => 25 + 13 * ((level - 1 + t) / LEVELS) ** 0.7;
// Tightness at the start of each level (gaps, warning time, double blocks), tuned from arrival rates in test/sim.mjs (part P)
export const HARD = [1.17, 1.06, 1.9, 1.28, 1.26, 1.24, 1.22, 1.4, 1.18, 1.16, 1.14, 1.12, 1.1, 1.1, 1.09, 1.08, 1.08, 0.98, 1.06, 0.92, 1.3, 0.94, 1.03, 1.08, 1.01, 1.06, 1.0, 0.99, 0.98, 0.97, 0.97, 0.86, 0.9, 0.89, 0.88];
const base = (level) => HARD[level - 1], rise = (level) => mix(0.03, 0.12, far(level));

const GAP = 150; // metres into a street before its food stall
// How long a trip is, in blocks of 96 m: 1536 m on the first level to 2976 m on the last. Never over 3000.
const blocks = (L) => 16 + Math.round(15 * far(L));
// How far a full tank (100) takes the ordinary car, as a share of the trip. Always short of the destination, so you have to eat.
const reach = (L) => (L < 3 ? 0.86 : mix(0.8, 0.76, far(L)));
// What a meal gives on top of the dish's own share, by level. Dishes differ by a few points only (40 to 48), so nobody gets a harder trip for what they don't eat. Levels 1 and 2 have one stall only: a big plate, close to a full tank.
export const PLATE = [64, 8, -18, -10, -13, -4, -9, -19, 24, -8, -21, -19, -3, 2, 22, 11, -3, 2, -13, -3, -17, 4, 43, 33, 8, 14, 1, 2, 11, 10, 10, 13, 16, 3, 16]; // tuned together with HARD
export const BUMP = { at: 38.4, len: 25 }; // where in a 96 m block (between the painted arrows) and how long
// The way there. Legs start in the street of `from` and end in the street of the destination. Inside George Town the streets in between change every trip.
const TOWN = ['weld', 'pantai', 'armenian', 'chulia', 'penang'], zoneOf = (id) => DESTS.find((d) => d.id === id)?.zone || 'bridge';
const VIA = { suffolk: [['penang']], botanic: [['airitam']], watchaya: [[], ['penang']], tikus: [[], ['penang']] }; // Burma Road runs from Penang Road out to Pulau Tikus; the hill station and the gardens are on two sides of the hill
const NEAR = { bayan: 'airitam', balik: 'airitam', hill: 'airitam', ferringhi: 'gurney' }; // whose food to serve while a street has no stalls of its own
// Stalls that are not on the way of every trip through their street list: only these trips pass them. last = only in the last leg.
const LOCAL = [
  { where: /Teluk Kumbar/, trips: ['airport', 'sampoh', 'warmuseum'] }, // far south-west, past the airport
  { where: /Gelugor/, trips: ['queensbay'] }, // beside the bridge, nowhere near Air Itam
  { where: /up the hill/, trips: ['hill'], last: true }, // only if you really go up, and then near the top
  { where: /Lembah Permai|Jalan Fettes/, trips: ['floatmosque'] }, // Tanjung Bungah, beyond Gurney and Pulau Tikus
];
const onWay = (q, dest, last) => LOCAL.every((r) => !r.where.test(q.where || '') || (r.trips.includes(dest) && (last || !r.last)));
function route(d, n, rnd) {
  const a = zoneOf(d.from), z = d.zone, pick = (l) => l.splice(Math.floor(rnd() * l.length), 1)[0], town = TOWN.filter((k) => k !== a && k !== z);
  const way = [a, ...(VIA[d.id] ? pick(VIA[d.id].slice()) : [])];
  if (TOWN.includes(a) && TOWN.includes(z)) while (way.length < n - 1) way.push(pick(town));
  while (way.length < n) way.push(z); // a long road is several legs in the same street, each with its own set piece
  return way;
}
// ease 0..2: a small hidden help after several failures in a row at the same place (meta.ease)
// avoid = food ids this person doesn't eat. They get another dish on the same street
export function makeTrip({ dest = DESTS[0].id, seed = 1, ease = 0, avoid = [] } = {}) {
  const d = DESTS.find((k) => k.id === dest) || DESTS[0], L = d.level;
  let r = (seed >>> 0) + 0x9e3779b9; // small hash so close seeds still give different detours
  const rnd = () => { r = Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((r ^ (r >>> 13)) >>> 0) / 4294967296; };
  const all = (z) => (d.id === 'queensbay' && z === 'bayan' ? [...(STOPS[z] || []), ...STOPS.airitam.filter((q) => /Gelugor/.test(q.where))] : STOPS[z] || []);
  const eats = (z, last) => all(z).filter((q) => FOODS[q.food] && !(avoid || []).includes(q.food) && onWay(q, d.id, last));
  const menu = (z, last) => { for (const k of [z, NEAR[z], 'penang', 'gurney']) { const m = eats(k, last); if (m.length) return m; } return STOPS.penang; }; // every trip needs a stall, whatever you don't eat
  const n = L < 3 ? 2 : L < 14 ? 3 : 4, zones = route(d, n, rnd);
  const N = blocks(L), early = d.intro && ZONES[zones[0]].never.includes(d.intro); // something new that can't happen on the first street? Then that one is short, so you meet it early
  const plan = [Math.max(3, Math.round(N * (early ? [0.3, 0.2, 0.15] : [0.31, 0.27, 0.2])[n - 2]))]; // the first street, then the others. The last one is the longest: food, a set piece and the way home
  const last = n === 2 ? N - plan[0] : Math.round(N * (n === 3 ? 0.42 : 0.33));
  for (let i = 1, rest = N - plan[0] - last; i < n - 1; i++) { const k = Math.ceil(rest / (n - 1 - i)); plan.push(k); rest -= k; }
  plan.push(last);
  let start = 0;
  const legs = zones.map((zone, i) => { const leg = { id: zone, zone, tier: d.tier, len: plan[i] * 96, start }; start += leg.len; return leg; });
  // Food: always one early in the second leg, so a crash before it never means you starve. From level 3 a second one, in the next leg or in the last.
  // Both can be reached on a full tank, so whoever drives past the first still has a chance.
  const full = Math.round(start * reach(L)), at2 = n === 4 && (rnd() < 0.5 || d.id === 'botanic') ? 2 : n - 1;
  const stops = [], had = new Set();
  for (const l of new Set([legs[1], legs[at2]])) {
    const list = menu(l.zone, l === legs[n - 1]), un = list.filter((q) => !had.has(q.food)), fresh = un.length ? un : list;
    const pick = rnd(), room = GAP + 0.08 * l.len * rnd(), into = Math.max(GAP, Math.min(room, full * 0.95 - l.start));
    const q = fresh[Math.floor(pick * fresh.length)], f = FOODS[q.food]; had.add(q.food);
    const guard = (m) => m.filter((o) => FOODS[o.food]?.boost === 'shield').length / (m.length || 1), more = avoid?.length ? Math.max(0, guard(all(l.zone).filter((o) => FOODS[o.food] && onWay(o, d.id, l === legs[n - 1]))) - guard(list)) : 0; // most shields come from pork dishes: who skips those gets a bigger plate instead, so the trip is as hard for everybody
    stops.push({ S: Math.round(l.start + into), zone: l.zone, food: q.food, id: q.id, place: q.place, sign: q.sign, where: q.where, fact: q.fact, award: q.award || null, energy: Math.round(26 + 0.4 * (f.energy || 40)) + PLATE[L - 1] + Math.round(20 * more), boost: f.boost || null });
  }
  // bumpy patches, one or two a street, never near a food stop, a junction or the way home. Own dice, so the traffic stays the same
  let b = (seed >>> 0) ^ 0x51ed270b; const dice = () => { b = Math.imul(b ^ (b >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((b ^ (b >>> 13)) >>> 0) / 4294967296; };
  const bumps = []; dice();
  for (const l of legs.slice(1)) {
    const free = []; for (let k = 1; k < l.len / 96; k++) { const S = l.start + k * 96 + BUMP.at; if (S + BUMP.len < start - 260 && !stops.some((q) => S > q.S - 150 && S < q.S + 30)) free.push(S); }
    for (let n = L < 8 ? 1 : 2; n && free.length; n--) { const S = free.splice(Math.floor(dice() * free.length), 1)[0]; bumps.push({ S, len: BUMP.len, kind: dice() < 0.5 ? 'hump' : 'hole' }); }
  }
  bumps.sort((p, q) => p.S - q.S);
  const trip = { stops, bumps, dest: d.id, from: d.from, area: d.area, level: L, tier: d.tier, intro: d.intro, also: d.also, ease: Math.max(0, Math.min(2, ease | 0)), seed, legs, total: start, full };
  trip.junctions = placeJunctions(trip); return trip; // the real junctions on the way: junctions.js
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
  const a = stageAt(S), z = ZONES[a.stage.zone] || ZONES.pantai, L = trip.level, old = 1 + 15 * far(L), d = Math.max(0, base(L) + rise(L) * a.progress - 0.055 * trip.ease);
  a.d = d; a.speed = speedAt(L, a.progress) * (1 - 0.025 * trip.ease); a.h = d * 1.2; a.breath = Math.max(d > 1.2 ? 0.6 : 0.7, mix(2.5, 0.8, d ** 0.62)) * (1 + 0.05 * trip.ease); a.wave = 3 + Math.round(d * 5);
  a.never = z.never; a.intro = trip.intro; a.also = trip.also; a.block = mix(6, 1.5, Math.min(1, d * 1.5));
  a.habits = {}; for (const q of DESTS) for (const h of [q.intro, q.also]) if (q.level <= L && WEIGHT[h] && !z.never.includes(h)) a.habits[h] = WEIGHT[h] * (z.likes[h] || 1) * (q.level < L ? 1 : ['gas', 'highbeam', 'cross', 'straddle'].includes(h) ? 1.3 : h === q.also ? 1.6 : 2.2);
  a.mix = {}; for (const m in z.mix) if (L >= (FROM[m] || 1) && !z.never.includes(m)) a.mix[m] = z.mix[m] * (m.startsWith(a.intro) || (a.intro === 'trishaw' && m === 'bicycle') ? 2 : 1);
  a.lines = L < 3 ? 0.8 : 0.95; // how often slow traffic comes in a line of two or three: a fuller road, same way out
  a.fly = L < 3 ? 0 : mix(0.12, 0.25, far(L)); a.flyTell = mix(3.9, 3.3, far(L)); a.flyPair = L < 9 ? 0 : mix(0.2, 0.7, far(L)); a.flyBack = L < 9 ? 0 : mix(0.15, 0.4, far(L)); // the flying motor: chance per free pattern (about ten a trip), seconds of warning, chance of a car beside him, chance that he comes back
  a.cars = L > 1 ? ['hatch', 'sedan', 'mpv', 'hatch', 'sedan', 'van'] : ['hatch', 'sedan', 'mpv'];
  // Set pieces only use what you've met. The last one, just before you park, grows with the level.
  const ok = (h) => (h === 'gate' ? L >= 4 : a.habits[h]);
  const last = a.index === trip.legs.length - 1, twist = a.habits[a.intro] && a.intro !== 'cross' ? a.intro : null;
  let seq = (trip.legs[a.index - 1]?.zone === a.stage.zone ? z.set.slice().reverse() : z.set).filter(ok); // the same street again: the other way round
  if (last) { // your newest drivers, one after another, with a gap to thread in between
    const past = DESTS.slice(0, L - 1).reverse().flatMap((q) => [q.intro, q.also]).filter((h) => a.habits[h] && !['gas', 'highbeam', 'double', 'cross'].includes(h)); // those need room
    seq = [twist, past[0], 'gate', past[1], past[2], 'gate', twist, past[3]].filter((h) => h && ok(h)).slice(0, 2 + Math.floor(old / 3));
    if (seq.length < 2) seq = ['nosig', 'nosig'];
  }
  a.set = seq.length > 1 && (last || L > 2) ? { id: last ? 'arrival' : a.stage.zone, seq } : null; a.setAt = 0.52;
  if (last) a.setAt = Math.max(0.05, Math.min(0.52, 1 - (100 + seq.length * (a.breath + 0.9) * a.speed) / a.stage.len)); // done before the last 100 m
  const stop = trip.stops.find((q) => q.S >= a.stage.start && q.S < a.stage.start + a.stage.len);
  if (stop) { a.setAt = Math.max(a.setAt, (stop.S - a.stage.start + (last ? 20 : GAP)) / a.stage.len); if (a.setAt > 0.75 && !last) a.set = null; }
  if (a.set && trip.junctions?.length) aroundJunctions(a, trip, stop, last);
  return a;
}
