// Everything that survives between trips: your name and look, places reached, licence (habits met), cars, best times.
// No DOM. Storage may be null, throw, or hold rubbish: the game still plays, it just forgets.
import { AREAS, DESTS } from './levels.js';
import { HABITS } from './sim.js';
import { PLACES } from './food.js';

import { CARS, carOf } from './cars.js';

export { CARS };
export const KEY = 'penang-drift-v1';
const IDS = DESTS.map((d) => d.id);
const int = (v) => (Number.isFinite(v) && v > 0 ? Math.min(1e6, Math.floor(v)) : 0);
const tidy = (v) => (typeof v === 'string' ? Array.from(v.replace(/[\u0000-\u001f<>&"]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 14).join('') : '');

// look = choices from the customise screen: short ids or numbers only
const LOOK_KEYS = ['base', 'skin', 'hair', 'top', 'color', 'bottom', 'extra'];
const tidyLook = (o) => {
  if (!o || typeof o !== 'object') return null;
  const r = {}; for (const k of LOOK_KEYS) { const v = o[k]; if (Number.isFinite(v) || (typeof v === 'string' && v.length <= 24)) r[k] = v; }
  return Object.keys(r).length ? r : null;
};
const tidyId = (v) => (typeof v === 'string' && /^[\w-]{1,24}$/.test(v) ? v : null);
const OPEN = 2; // places open in an area besides the ones you reached
export const ALL_OPEN = true; // development phase: every place can be played. Set to false to open them area by area again; saves keep what was really reached

function clean(raw) {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const list = (v) => (Array.isArray(v) ? v : []);
  const s = { name: tidy(o.name), look: tidyLook(o.look), castId: tidyId(o.castId), wins: int(o.wins), trips: int(o.trips), last: IDS.includes(o.last) ? o.last : null, best: {}, fails: {} };
  s.visited = IDS.filter((d) => list(o.visited).includes(d));
  s.tasted = [...new Set(list(o.tasted).filter(tidyId))].slice(0, 60);
  s.places = PLACES.map((q) => q.id).filter((id) => list(o.places).includes(id)); // famous stalls you ate at
  s.seen = HABITS.filter((h) => list(o.seen).includes(h));
  for (const d of IDS) { const t = o.best && typeof o.best === 'object' ? o.best[d] : 0; if (Number.isFinite(t) && t > 0) s.best[d] = t; const k = o.fails && typeof o.fails === 'object' ? Math.min(99, int(o.fails[d])) : 0; if (k) s.fails[d] = k; }
  s.wins = Math.max(s.wins, s.visited.length); s.trips = Math.max(s.trips, s.wins);
  s.coins = int(o.coins);
  // before coins, cars came with arrivals: whoever had one keeps it
  s.owned = CARS.filter((c) => !c.price || (Array.isArray(o.owned) && Number.isFinite(o.coins) ? o.owned.includes(c.id) : c.need !== null && c.need <= s.wins)).map((c) => c.id);
  s.car = s.owned.includes(o.car) ? o.car : 'player';
  return s;
}

export function createMeta(storage, { allOpen = false } = {}) {
  let raw = null;
  try { raw = JSON.parse(storage.getItem(KEY)); } catch { /* first visit, blocked or corrupt */ }
  const s = clean(raw);
  const save = () => { try { storage.setItem(KEY, JSON.stringify(s)); } catch { /* full or blocked: keep playing */ } };
  const been = (id) => s.visited.includes(id);
  // An area opens when every place in the one before is reached. One where you already reached a place (saves from before the areas) is open too
  const isOpen = (i) => allOpen || i === 0 || AREAS[i - 1].dests.every(been) || AREAS[i].dests.some(been);
  const areas = () => AREAS.map(({ id, dests }, i) => { const reached = dests.filter(been).length; return { id, open: isOpen(i), done: reached === dests.length, reached, total: dests.length }; });
  // in an open area: every place you reached, and the first two you haven't
  const unlocked = () => { const open = new Set(AREAS.flatMap(({ dests }, i) => (isOpen(i) ? [...dests.filter(been), ...dests.filter((d) => !been(d)).slice(0, allOpen ? undefined : OPEN)] : []))); return IDS.filter((d) => open.has(d)); };
  const cloneLook = () => (s.look ? { ...s.look } : null);
  let sim = null, result = null;

  return {
    view: () => ({
      name: s.name, visited: s.visited.slice(), wins: s.wins, trips: s.trips, seen: s.seen.slice(), tasted: s.tasted.slice(), places: s.places.slice(),
      coins: s.coins, cars: CARS.map((c) => ({ id: c.id, price: c.price, ability: { ...c.ability }, owned: s.owned.includes(c.id), afford: s.coins >= c.price })), car: s.car, ability: { ...carOf(s.car).ability }, best: { ...s.best },
      look: cloneLook(), castId: s.castId, unlocked: unlocked(), areas: areas(), level: (id) => IDS.indexOf(id) + 1, last: s.last,
    }),
    // hidden help for makeTrip: 1 after 3 failures in a row at this place, 2 after 6. Arriving resets it
    ease: (id) => Math.min(2, Math.floor((s.fails[id] || 0) / 3)),
    setName(v) { s.name = tidy(v); save(); return s.name; },
    setLook(v) { s.look = tidyLook(v); save(); return cloneLook(); },
    setCast(id) { s.castId = tidyId(id); save(); return s.castId; },
    // the first open place you haven't reached, in the area of your last trip if there is one left. All reached: the one after your last trip, round and round
    nextDest() { const left = unlocked().filter((d) => !been(d)), here = AREAS.find((a) => a.dests.includes(s.last)); return left.find((d) => here?.dests.includes(d)) || left[0] || IDS[(IDS.indexOf(s.last) + 1) % IDS.length]; },
    select(id) { if (!s.owned.includes(id)) return false; s.car = id; save(); return true; },
    buy(id) { // pays, and you drive it right away
      const c = CARS.find((k) => k.id === id), short = c ? Math.max(0, c.price - s.coins) : 0;
      if (!c || s.owned.includes(id) || short) return { ok: false, id, coins: s.coins, short };
      s.coins -= c.price; s.owned.push(id); s.car = id; save(); return { ok: true, id, coins: s.coins, short: 0 };
    },
    event(e) { if ((e.type === 'act' || e.type === 'read') && HABITS.includes(e.habit) && !s.seen.includes(e.habit)) { s.seen.push(e.habit); save(); } },
    finish(to) { // call once when the trip ends, won or not. A second call returns the same result
      if (to === sim && result) return result;
      sim = to;
      const dest = sim.trip.dest, won = !!sim.won, seconds = Math.round((sim.time - (sim.stall || 0)) * 10) / 10;
      const newPlace = won && !s.visited.includes(dest), old = s.best[dest];
      const open = unlocked(), before = areas();
      s.trips++; s.last = dest;
      for (const f of sim.eaten || []) if (tidyId(f) && !s.tasted.includes(f) && s.tasted.length < 60) s.tasted.push(f);
      for (const q of sim.meals || []) if (q.id && !s.places.includes(q.id)) s.places.push(q.id);
      const real = won && !sim.startS; // a dev start part-way doesn't count
      if (real) { s.wins++; if (newPlace) s.visited.push(dest); if (!old || seconds < old) s.best[dest] = seconds; }
      if (won) delete s.fails[dest]; else if (sim.over) s.fails[dest] = Math.min(99, (s.fails[dest] || 0) + 1); // giving up from the pause menu doesn't count
      // coins are yours whether you arrive or not
      const total = sim.startS || sim.only ? 0 : int(sim.coins), picked = Math.min(total, int(sim.picked)), had = s.coins; s.coins = int(s.coins + total);
      const can = CARS.filter((c) => !s.owned.includes(c.id) && c.price > had && c.price <= s.coins).map((c) => c.id); // just became affordable
      const opened = unlocked().find((d) => !open.includes(d)) || null;
      const after = areas(), areaOpened = after.find((a, i) => a.open && !before[i].open)?.id || null, areaDone = after.find((a, i) => a.done && !before[i].done)?.id || null; // areaDone also when every place is open anyway
      const car = CARS.find((c) => !s.owned.includes(c.id)), places = IDS.length - s.visited.length;
      const nextGoal = !won ? { kind: 'place', id: dest, left: Math.ceil(sim.trip.total - sim.S), unit: 'm' }
        : opened ? { kind: 'next', id: opened, left: places, unit: 'places' }
        : car ? { kind: 'car', id: car.id, left: Math.max(0, car.price - s.coins), unit: 'coins' }
        : places ? { kind: 'places', id: 'places', left: places, unit: 'places' } : { kind: 'time', id: dest, left: s.best[dest] ?? seconds, unit: 's' };
      result = { won, dest, seconds, energyLeft: Math.max(0, Math.round(sim.energy)), eaten: (sim.eaten || []).slice(), meals: (sim.meals || []).map(({ food, place, where }) => ({ food, place, where })), progress: won ? 1 : Math.min(0.99, sim.S / sim.trip.total), newPlace: real && newPlace, opened, areaOpened, areaDone, newBest: real && !!old && seconds < old, coins: { picked, bonus: total - picked, total, purse: s.coins }, nextCar: car ? { id: car.id, price: car.price, left: Math.max(0, car.price - s.coins) } : null, canBuy: can, unlocked: [], nextGoal };
      save(); return result;
    },
  };
}
