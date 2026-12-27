// What happens at a junction. Nobody else drives through it by chance: these few are put there on purpose, and one lane at least always stays open.
//   queue  cars for the other road wait at the line, signal on, in the lane that isn't yours     -> move over in time
//   nose   somebody creeps out of the side road past his line, into your outer lane or two lanes -> keep to the far side
//   join   somebody joins the circle without giving way, into the left lane                      -> leave the left lane
//   leave  somebody in an inner lane cuts across to his exit                                     -> take the lane he left
//   wide   a bus or lorry needs two lanes for the bend                                           -> keep to the lane he leaves
// Everybody here is tied to the road and to how far YOU are (sim.S), not to the clock, so the warning is the same whether you brake or not.
const LX = [-3.2, 0, 3.2], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const ME = 1.75, FLOW = 0.45;

const dice = (seed) => { let r = (seed ^ 0x3c6ef372) >>> 0; return () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// Which of them, for junction j on a trip of this level. A plain list, so the tests can read it. Own dice: the rest of the traffic never changes.
export function cast(j, level, seed, lane = null) { // lane: where you are when it is planned. On a crossing you drive straight over, somebody waits in exactly that one: every junction wants something from you
  const r = dice((seed + Math.round(j.S0) * 977) | 0), hard = level >= 5, very = level >= 14, L = [], open = j.mouths.filter((m) => !j.corners.length || j.ring || Math.abs(m.h) > 0.7), /* the road straight on is closed where you must turn */ left = open.filter((m) => m.side < 0), right = open.filter((m) => m.side > 0), pick = (l) => l[Math.floor(r() * l.length)];
  const outer = j.A < 0 ? 2 : 0; // the lane on the outside of the bend belongs to the other road
  if (j.type === 'bend') return L;
  if (j.type === 'hairpin') { L.push({ kind: 'wide', s: 8 + (j.arcs[1][0] * 0.55), lane: outer }); return L; }
  if (j.type === 'ring') {
    if (!left.length) L.push({ kind: 'queue', s: 2, lane: 2, n: hard ? 2 : 1 }); // first exit is yours: they go further round
    else {
      const m = left[left.length - 1], two = m.s > 30; if (two) /* a long way round: something at the line too, or it is empty for 5 s */ L.push({ kind: 'queue', s: 2, lane: 2, n: 1 });
      L.push(r() < 0.5 ? { kind: 'join', m, s: m.s } : { kind: 'leave', m, s: m.s, from: hard && !two ? 2 : 1 });
    }
    return L;
  }
  if (Math.abs(j.A) < 0.5) { // straight over
    const m = pick(j.mouths); if (!m) return L; L.push({ kind: 'nose', m, s: m.s, deep: hard && r() < 0.6 ? 2 : 1 });
    const near = m.side < 0 ? 0 : 2, q = lane ?? near; L.unshift({ kind: 'queue', s: 1, lane: q, n: 1 + Math.floor(r() * 2) }); if (q !== near) L[1].deep = 1;
    if (hard && r() < (very ? 0.6 : 0.35)) { L.unshift({ kind: 'queue', s: 1, lane: q === near ? 2 - near : near, n: 1 }); L[1].n = L[2].deep = 1; } return L; // two lanes wait: through the one that is left, never the one next to the side road
  }
  const m = (j.A < 0 ? right : left)[0]; L.push({ kind: 'queue', s: 1, lane: outer, n: 1 + Math.floor(r() * (level < 4 ? 1 : 2.5)) });
  if (m && level >= 6) L.push({ kind: 'nose', m, s: m.s + 3, deep: very && r() < 0.5 ? 2 : 1 });
  return L;
}
// The road position of a vehicle, and where it stands across the road, for "you are g metres before the spot"
function where(n, g, o) {
  const t = n.act; o.R = t.at; o.x = n.x0; o.yaw = 0; o.blink = 0; o.brake = false;
  if (t.kind === 'queue') { const q = g + t.back; if (q > t.far) o.R = t.at - (q - t.far) * FLOW; o.brake = q < t.far; o.blink = t.lane === 2 ? 1 : -1; return o; } // drives up, then stands
  if (t.kind === 'nose') { const a = smooth((t.far - g) / 26), creep = 0.16 * smooth((t.far + 30 - g) / 26), k = Math.max(a, creep) * (1 - smooth(t.off || 0)); o.x = mix(t.side * 9.4, t.side * t.stop, k); o.yaw = t.yaw; o.brake = a > 0.9 || (creep > 0.1 && a <= 0); return o; }
  if (t.kind === 'join') { const u = Math.max(0, t.far - g), k = smooth(u / 28), creep = 0.1 * smooth((t.far + 24 - g) / 20); o.R = t.at + (u < 24 ? (u * u) / 48 : u - 12) * 0.3; o.x = mix(-9.4, LX[0], Math.max(k, creep)); o.yaw = t.yaw * (1 - smooth(u / 34)); o.blink = 1; return o; }
  if (t.kind === 'leave') { const u = t.far - g, k = smooth((u / t.far) * 0.4), on = Math.max(0, -u); o.R = t.at - 12 * clamp(g / t.far, 0, 1) - on * FLOW; const from = LX[t.from], to = -10.5; o.x = u <= 0 ? from : mix(from, to, k); o.yaw = u <= 0 ? 0 : -0.75 * smooth(u / 16) ; o.blink = u > -14 ? -1 : 0; o.brake = u > -18 && u < 6; if (g < 0) o.R = t.at - g * 0.3; return o; }
  // wide: he keeps going, and swings over the line
  o.R = t.at - Math.max(0, g) * FLOW; o.x = mix(LX[t.lane], LX[t.lane] * 0.5, smooth((t.far - g) / 20)); o.yaw = (t.lane ? -1 : 1) * 0.16 * Math.sin(Math.PI * clamp((t.far - g) / 20, 0, 1)); o.blink = g < t.far + 16 && g > t.far - 20 ? (t.lane ? -1 : 1) : 0; return o;
}
const O = {};
export function driveTurn(sim, n) { // n.d, n.x and the rest come from how far you got
  const t = n.act, S = Math.max(t.seen ?? -1e9, sim.S), d0 = n.d; t.seen = S;
  // You stand still in front of them (after a crash, behind cars that pulled over): the queue drives off, the nose goes back in. Otherwise everybody waits for everybody
  if (sim.v < 3 && !sim.stopping && sim.gostanT <= 0 && n.d > -6 && n.d < 60) t.idle = (t.idle || 0) + (sim.dt || 0);
  if (t.idle > 1.2) { if (t.kind === 'nose') t.off = Math.min(1, (t.off || 0) + (sim.dt || 0) / 1.5); else if (Math.abs(n.x) < 4.6) { n.rel = -sim.v; sim.leave(n, true); return; } }
  where(n, t.at - S, O);
  for (const o of sim.npcs) if (o.role === 'leave' && !o.dead && o.model !== 'person' && Math.abs(o.x - O.x) < o.hw + n.hw + 0.1) { // somebody who pulled over is in his way
    const gap = Math.abs(o.d - (O.R - sim.S)) - o.hl - n.hl; if (gap > 1.5) continue;
    if (o.d > 60) o.dead = true; else if (Math.abs(n.x) < 4.6 && d0 < 900) { n.rel = -sim.v; sim.leave(n); return; } // he waits behind him like everybody
  }
  n.d = O.R - sim.S; n.rel = d0 < 900 && sim.dt ? (n.d - d0) / sim.dt : -sim.v; n.x = O.x; n.yaw = O.yaw; n.blink = O.blink; n.brake = O.brake;
  n.T = Math.max(0, (t.meet - S) / Math.max(8, sim.v || 20));
}
// Where on the road you reach him and where you are past him
function meets(n) { let a = null, b = null; for (let S = n.act.at - 90; S < n.act.at + 60; S += 0.25) { where(n, n.act.at - S, O); const d = O.R - S, in_ = Math.abs(d) < n.hl + ME; if (in_ && a === null) a = S; if (a !== null && !in_) { b = S; break; } } return [a ?? n.act.at, b ?? n.act.at + 8]; }
// Puts them on the road. Called by the director when the traffic before the junction is planned
export function planTurn(sim, j) {
  const v = sim.level(j.S0).speed * j.ease, cars = ['hatch', 'sedan', 'mpv', 'hatch'], r = dice((sim.trip.seed + Math.round(j.S0) * 31) | 0), any = (l) => l[Math.floor(r() * l.length)];
  const all = cast(j, sim.trip.level, sim.trip.seed, sim.lane); for (const c of all) {
    const p = { id: sim.pid++, type: 'turn', kind: c.kind, j, contact: 0, exit: 0, safe: [], revealed: c.kind === 'queue', touched: false, near: false, done: false, h: 0, stage: 0, tier: sim.trip.tier, set: null, still: false, road: true };
    const add = (model, act, x0, turned) => { const keep = p.exit, n = sim.npc(p, model, act.lane ?? 0, 0, { role: 'turn', act, x0, x: x0, tint: Math.floor(r() * 1000) }); p.exit = keep; if (turned) { const s = Math.abs(Math.sin(act.yaw)), k = Math.abs(Math.cos(act.yaw)), w = n.hw, l = n.hl; n.hw = w * k + l * s; n.hl = l * k + w * s; } const [a, b] = meets(n); act.meet = a; act.past = b; return n; };
    const at = j.S0 + c.s; let L = [];
    if (c.kind === 'queue') { let S = at; for (let i = 0; i < c.n; i++) { const m = any(cars); L.push(add(m, { kind: 'queue', at: S - 2.1, back: at - S, lane: c.lane, far: 3 * v }, LX[c.lane])); S -= 2 * L[i].hl + 1.4; } p.safe = [0, 1, 2].filter((l) => l !== c.lane && !all.some((o) => o !== c && o.kind === 'queue' && o.lane === l)); }
    else if (c.kind === 'nose') { const side = c.m.side; L.push(add(any(cars), { kind: 'nose', at, side, yaw: c.m.yaw, far: 2.4 * v + 5, stop: c.deep > 1 ? 2.5 : 5.0 }, side * 9.4, true)); p.safe = c.deep > 1 ? [side < 0 ? 2 : 0] : [1, side < 0 ? 2 : 0]; }
    else if (c.kind === 'join') { L.push(add(any(cars), { kind: 'join', at, yaw: clamp(c.m.yaw, 0.3, 1.2), far: 2.5 * v }, -9.4)); p.safe = [1, 2]; }
    else if (c.kind === 'leave') { L.push(add(any(cars), { kind: 'leave', at, from: c.from, far: 2.1 * v }, LX[c.from])); p.safe = c.from === 2 ? [2] : [1, 2]; }
    else { L.push(add(sim.level(j.S0).mix.bus ? any(['bus', 'lorry']) : 'lorry', { kind: 'wide', at, lane: c.lane, far: 2.5 * v }, LX[c.lane])); p.safe = [2 - c.lane]; }
    p.meet = Math.min(...L.map((n) => n.act.meet)); p.past = Math.max(...L.map((n) => n.act.past)); p.show = p.meet - 2.3 * v; sim.patterns.push(p);
  }
}
export function tie(sim) { // their place in the traffic's own count of metres, every step
  for (const p of sim.patterns) if (p.road) { p.contact = sim.F + (p.meet - sim.S) * (1 - FLOW); p.exit = sim.F + (p.past - sim.S) * (1 - FLOW); if (!p.revealed && sim.S > p.show) p.revealed = true; }
}
export const nextTurn = (sim) => (sim.paid ? sim.trip.junctions?.find((j) => j.b > sim.S) : undefined);
// No traffic patterns of the ordinary kind in here: from well before the line to past the last of ours
export const holds = (sim) => (sim.paid ? sim.trip.junctions || [] : []).filter((j) => !sim.turned.has(j) && j.b > sim.S);
