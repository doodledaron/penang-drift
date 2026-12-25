// Everything that survives between trips: your name and look, places reached, licence (habits met), cars, best times.
// No DOM. Storage may be null, throw, or hold rubbish: the game still plays, it just forgets.
import { DESTS } from './levels.js';
import { HABITS } from './sim.js';
import { PLACES } from './food.js';

export const KEY = 'penang-drift-v1';
// need = arrivals. Looks only: every car has the player's hit size, so none of them makes a trip easier.
export const CARS = [{ id: 'player', need: 0 }, { id: 'tiny', need: 1 }, { id: 'sedan', need: 2 }, { id: 'mpv', need: 4 }, { id: 'taxi', need: 6 }, { id: 'vintage', need: 10 }];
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
const OPEN = 3; // places open at the start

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
  s.car = CARS.some((c) => c.id === o.car && c.need <= s.wins) ? o.car : 'player';
  return s;
}

export function createMeta(storage) {
  let raw = null;
  try { raw = JSON.parse(storage.getItem(KEY)); } catch { /* first visit, blocked or corrupt */ }
  const s = clean(raw);
  const save = () => { try { storage.setItem(KEY, JSON.stringify(s)); } catch { /* full or blocked: keep playing */ } };
  // every new place opens the next one in the table
  const unlocked = () => IDS.filter((d, i) => i < OPEN + s.visited.length || s.visited.includes(d));
  const cloneLook = () => (s.look ? { ...s.look } : null);
  let sim = null, result = null;

  return {
    view: () => ({
      name: s.name, visited: s.visited.slice(), wins: s.wins, trips: s.trips, seen: s.seen.slice(), tasted: s.tasted.slice(), places: s.places.slice(),
      cars: CARS.map((c) => ({ ...c, owned: c.need <= s.wins })), car: s.car, best: { ...s.best },
      look: cloneLook(), castId: s.castId, unlocked: unlocked(), level: (id) => IDS.indexOf(id) + 1, last: s.last,
    }),
    // hidden help for makeTrip: 1 after 3 failures in a row at this place, 2 after 6. Arriving resets it
    ease: (id) => Math.min(2, Math.floor((s.fails[id] || 0) / 3)),
    setName(v) { s.name = tidy(v); save(); return s.name; },
    setLook(v) { s.look = tidyLook(v); save(); return cloneLook(); },
    setCast(id) { s.castId = tidyId(id); save(); return s.castId; },
    // the first open place you haven't reached. All reached: the one after your last trip, round and round
    nextDest() { return unlocked().find((d) => !s.visited.includes(d)) || IDS[(IDS.indexOf(s.last) + 1) % IDS.length]; },
    select(id) { const c = CARS.find((k) => k.id === id); if (!c || c.need > s.wins) return false; s.car = id; save(); return true; },
    event(e) { if ((e.type === 'act' || e.type === 'read') && HABITS.includes(e.habit) && !s.seen.includes(e.habit)) { s.seen.push(e.habit); save(); } },
    finish(to) { // call once when the trip ends, won or not. A second call returns the same result
      if (to === sim && result) return result;
      sim = to;
      const dest = sim.trip.dest, won = !!sim.won, seconds = Math.round(sim.time * 10) / 10, before = s.wins;
      const newPlace = won && !s.visited.includes(dest), old = s.best[dest];
      const open = unlocked();
      s.trips++; s.last = dest;
      for (const f of sim.eaten || []) if (tidyId(f) && !s.tasted.includes(f) && s.tasted.length < 60) s.tasted.push(f);
      for (const q of sim.meals || []) if (q.id && !s.places.includes(q.id)) s.places.push(q.id);
      const real = won && !sim.startS; // a dev start part-way doesn't count
      if (real) { s.wins++; if (newPlace) s.visited.push(dest); if (!old || seconds < old) s.best[dest] = seconds; }
      if (won) delete s.fails[dest]; else if (sim.over) s.fails[dest] = Math.min(99, (s.fails[dest] || 0) + 1); // giving up from the pause menu doesn't count
      const cars = CARS.filter((c) => c.need > before && c.need <= s.wins).map((c) => c.id);
      const opened = unlocked().find((d) => !open.includes(d)) || null;
      const car = CARS.find((c) => c.need > s.wins), places = IDS.length - s.visited.length;
      const nextGoal = !won ? { kind: 'place', id: dest, left: Math.ceil(sim.trip.total - sim.S), unit: 'm' }
        : opened ? { kind: 'next', id: opened, left: places, unit: 'places' }
        : car && (!places || car.need - s.wins <= places) ? { kind: 'car', id: car.id, left: car.need - s.wins, unit: 'arrivals' }
        : places ? { kind: 'places', id: 'places', left: places, unit: 'places' } : { kind: 'time', id: dest, left: s.best[dest] ?? seconds, unit: 's' };
      result = { won, dest, seconds, energyLeft: Math.max(0, Math.round(sim.energy)), eaten: (sim.eaten || []).slice(), meals: (sim.meals || []).map(({ food, place, where }) => ({ food, place, where })), progress: won ? 1 : Math.min(0.99, sim.S / sim.trip.total), newPlace: real && newPlace, opened, newBest: real && !!old && seconds < old, unlocked: cars, nextGoal };
      save(); return result;
    },
  };
}
