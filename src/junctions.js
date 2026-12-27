// The real junctions of Penang, which trip passes which, and the shape each one gets in the game. No Three.js here: the game rules and the tests use it too.
// Type, order, direction and what stands in the middle are from the map (Map data © OpenStreetMap contributors). Sizes are made for driving, not measured.
const D = Math.PI / 180;
// type: T Y cross five ring hairpin bend. mid: what stands on the island. lights: real traffic lights. size: metres from the middle to the middle of the road round it. roads: names on the board
export const JUNCTIONS = {
  // town
  'macallum': { type: 'cross', lights: 1, roads: ['Lebuhraya Tun Dr Lim Chong Eu', 'Gat Lebuh Macallum'] },
  'prangin': { type: 'T', lights: 1, roads: ['Pengkalan Weld', 'Gat Jalan Prangin'] },
  'weldchulia': { type: 'T', lights: 0, roads: ['Pengkalan Weld', 'Gat Lebuh Chulia'] },
  'welddowning': { type: 'Y', lights: 1, roads: ['Pengkalan Weld', 'Lebuh Downing'] },
  'downingbeach': { type: 'T', lights: 0, roads: ['Lebuh Downing', 'Lebuh Pantai'] },
  'clocktower': { type: 'Y', legs: 4, lights: 0, beside: 'clock', roads: ['Lebuh Light', 'Lebuh Pantai'] }, // no circle any more: the tower stands beside it
  'lightpadang': { type: 'T', lights: 0, roads: ['Lebuh Light', 'Jalan Padang Kota Lama'] },
  'esplanade': { type: 'T', lights: 0, roads: ['Jalan Padang Kota Lama', 'Jln Tun Syed Sheh Barakbah'] },
  'beachchurch': { type: 'cross', lights: 0, roads: ['Lebuh Pantai', 'Lebuh Gereja'] },
  'penangchulia': { type: 'T', lights: 0, roads: ['Lebuh Penang', 'Lebuh Chulia'] },
  'beachchulia': { type: 'cross', lights: 1, roads: ['Lebuh Pantai', 'Lebuh Chulia'] },
  'victoriachulia': { type: 'cross', lights: 0, roads: ['Gat Lebuh Chulia', 'Lebuh Victoria'] },
  'beacharmenian': { type: 'cross', lights: 0, roads: ['Lebuh Pantai', 'Lebuh Armenian'] },
  'acheh_cannon': { type: 'T', lights: 0, roads: ['Lebuh Cannon', 'Lebuh Acheh'] },
  'beachacheh': { type: 'cross', lights: 0, roads: ['Lebuh Pantai', 'Lebuh Acheh'] },
  'pittchulia': { type: 'cross', lights: 1, roads: ['Jln Masjid Kapitan Keling', 'Lebuh Chulia'] },
  'chuliapenang': { type: 'five', lights: 1, roads: ['Jalan Penang', 'Lebuh Chulia', 'Lebuh Leith'] },
  'chuliacintra': { type: 'T', lights: 0, roads: ['Lebuh Chulia', 'Lebuh Cintra'] },
  'campbellhutton': { type: 'cross', lights: 1, roads: ['Jalan Penang', 'Lebuh Campbell', 'Jalan Hutton'] },
  'chowrasta_back': { type: 'T', lights: 0, roads: ['Jalan Chowrasta', 'Jalan Kuala Kangsar'] },
  'tamil_penang': { type: 'T', lights: 0, roads: ['Lebuh Tamil', 'Jalan Penang'] },
  'kengkwee': { type: 'T', lights: 0, roads: ['Jalan Penang', 'Lebuh Keng Kwee'] },
  'kkangsar_drlim': { type: 'T', lights: 0, roads: ['Jalan Kuala Kangsar', 'Jln Dr Lim Chwee Leong'] },
  'ria_drlim': { type: 'T', lights: 0, roads: ['Jln Dr Lim Chwee Leong', 'Jalan Ria'] },
  'magazine': { type: 'five', lights: 1, roads: ['Jalan Magazine', 'Jalan Penang', 'Jalan Macalister'] }, // the old six-road circus, now with lights
  'penangburma': { type: 'cross', lights: 1, roads: ['Jalan Penang', 'Jalan Burma'] },
  'burmatransfer': { type: 'T', lights: 1, roads: ['Jalan Burma', 'Jalan Transfer'] },
  'kebungottlieb': { type: 'T', lights: 1, roads: ['Jalan Kebun Bunga', 'Jalan Gottlieb'] },
  'erskine': { type: 'cross', lights: 1, roads: ['Jalan Gottlieb', 'Jalan Burma'] },
  'baganjermal': { type: 'cross', lights: 1, roads: ['Jalan Bagan Jermal', 'Jalan Kelawai'] },
  'gurney_circle': { type: 'ring', legs: 3, lights: 0, size: 25, mid: 'waves', show: 1, roads: ['Persiaran Gurney'] }, // the classic circle on Gurney Drive, before the new bridge
  'pemenang': { type: 'T', lights: 0, roads: ['Persiaran Gurney', 'Jalan Pemenang'] },
  'birchgurney': { type: 'T', lights: 0, roads: ['Persiaran Gurney', 'Jalan Birch'] },
  'kelawailorong': { type: 'cross', lights: 1, roads: ['Jalan Kelawai', 'Lorong Burma'] },
  'burmajones': { type: 'T', lights: 0, roads: ['Jalan Burma', 'Jalan Jones'] },
  'burmalorong': { type: 'T', lights: 1, roads: ['Jalan Burma', 'Lorong Burma'] },
  'burmacodrington': { type: 'Y', lights: 0, roads: ['Jalan Burma', 'Lebuhraya Codrington'] },
  'yeohcantonment': { type: 'T', lights: 0, roads: ['Jalan Yeoh Guan Seok', 'Jalan Cantonment'] },
  'cantburma': { type: 'cross', lights: 1, roads: ['Jalan Burma', 'Jalan Cantonment'] }, // Pulau Tikus
  'cantkelawai': { type: 'cross', lights: 1, roads: ['Jalan Cantonment', 'Jalan Kelawai'] },
  'fettes': { type: 'cross', lights: 1, roads: ['Jalan Tanjung Tokong', 'Jalan Fettes'] },
  // the rest of the island
  'bridge-exit': { type: 'bend', roads: [] },
  'jerejak-exit': { type: 'bend', roads: [] },
  'queensbay-north': { type: 'ring', legs: 4, lights: 0, size: 19, mid: 'palms', roads: ['Jalan Aziz Ibrahim', 'Persiaran Bayan Indah'] },
  'sungai-dua-lights': { type: 'cross', lights: 1, roads: ['Jalan Aziz Ibrahim', 'Jln Sultan Azlan Shah'] },
  'bayan-baru': { type: 'ring', legs: 4, lights: 1, size: 27, mid: 'grass', over: 1, roads: ['Jln Sultan Azlan Shah', 'Jalan Tun Dr Awang'] }, // the biggest on the island, with a highway over it
  'jalan-tengah': { type: 'T', lights: 1, roads: ['Jln Sultan Azlan Shah', 'Jalan Tengah'] },
  'sungai-tiram': { type: 'cross', lights: 1, roads: ['Jalan Bayan Lepas', 'Jalan Sungai Tiram 1'] },
  'airport-interchange': { type: 'bend', roads: [] },
  'permatang': { type: 'T', lights: 1, roads: ['Jalan Bayan Lepas', 'Jalan Teluk Kumbar'] },
  'batu-maung': { type: 'ring', legs: 5, lights: 0, size: 21, mid: 'grass', over: 1, roads: ['Jalan Batu Maung', 'Cangkat Batu Maung'] },
  'museum-turn': { type: 'T', lights: 0, roads: ['Jalan Muzium Perang'] },
  'museum-hairpin': { type: 'hairpin', roads: ['Jalan Muzium Perang'] },
  'burma-anson': { type: 'cross', lights: 1, roads: ['Jalan Burma', 'Jalan Anson'] },
  'anson-macalister': { type: 'cross', lights: 1, roads: ['Jalan Anson', 'Jalan Macalister'] },
  'perak-keramat': { type: 'cross', lights: 1, roads: ['Jalan Perak', 'Jalan Dato Keramat'] },
  'green-lane-flyover': { type: 'cross', lights: 1, over: 1, roads: ['Jalan Masjid Negeri', 'Jalan Ayer Itam'] },
  'air-itam-roundabout': { type: 'ring', legs: 4, lights: 0, size: 15, mid: 'pinang', roads: ['Jalan Ayer Itam', 'Jln Stesen Bukit Bendera'] },
  'air-itam-market-fork': { type: 'Y', lights: 0, roads: ['Jalan Paya Terubong', 'Jalan Balik Pulau'] },
  'jalan-pasar': { type: 'T', lights: 0, roads: ['Jalan Paya Terubong', 'Jalan Pasar'] },
  'gottlieb-waterfall': { type: 'T', lights: 1, roads: ['Jalan Gottlieb', 'Jalan Kebun Bunga'] },
  'ferringhi-hairpin': { type: 'hairpin', roads: ['Jalan Batu Ferringhi'] },
  'ferringhi-s-bend': { type: 'hairpin', then: -81, roads: ['Jalan Batu Ferringhi'] },
  'sungai-emas': { type: 'T', lights: 1, roads: ['Jalan Batu Ferringhi', 'Jalan Sungai Emas'] },
  'spice-bend-1': { type: 'hairpin', roads: ['Jalan Teluk Bahang'] },
  'spice-bend-2': { type: 'hairpin', roads: ['Jalan Teluk Bahang'] },
  'spice-hairpin': { type: 'hairpin', roads: ['Jalan Teluk Bahang'] },
  'teluk-bahang': { type: 'ring', legs: 4, lights: 0, size: 14, mid: 'pitcher', roads: ['Jalan Teluk Bahang', 'Jalan Hassan Abas'] },
  'entopia-roundabout': { type: 'ring', legs: 3, lights: 0, size: 14, mid: 'grass', roads: ['Jalan Teluk Bahang'] },
  'art-garden-roundabout': { type: 'ring', legs: 4, lights: 0, size: 13, mid: 'grass', roads: ['Jalan Teluk Bahang'] },
  'titi-kerawang-hairpin': { type: 'hairpin', roads: ['Jalan Teluk Bahang'] },
  'jalan-bharu-fork': { type: 'Y', lights: 0, roads: ['Jalan Sungai Rusa', 'Jalan Bharu'] },
  'jalan-bharu-cross': { type: 'cross', lights: 0, roads: ['Jalan Bharu', 'Jln Kuala Jalan Baru'] },
  'balik-pulau-roundabout': { type: 'ring', legs: 3, lights: 0, size: 12, mid: 'fountain', roads: ['Jalan Balik Pulau', 'Jalan Sungai Pinang'] }, // tiny, with the old fountain
  'genting': { type: 'T', lights: 1, roads: ['Jalan Balik Pulau', 'Jalan Genting'] },
  'bukit-penara-hairpin': { type: 'hairpin', roads: [] },
  'pulau-betong-hairpin': { type: 'hairpin', roads: [] },
};
// [junction, turn in degrees (left is negative), where on the trip 0..1, legs you don't take (optional: degrees seen from the way you come in)]
export const ON_WAY = {
  queensbay: [['bridge-exit', -63, 0.55], ['jerejak-exit', -85, 0.89], ['queensbay-north', 84, 0.93]],
  snaketemple: [['queensbay-north', -105, 0.08], ['sungai-dua-lights', -92, 0.28], ['bayan-baru', -8, 0.54], ['jalan-tengah', -3, 0.89]],
  airport: [['sungai-tiram', -2, 0.62], ['airport-interchange', -75, 0.88]],
  sampoh: [['airport-interchange', -83, 0.12], ['permatang', -87, 0.25], ['batu-maung', 47, 0.96]],
  warmuseum: [['batu-maung', -115, 0.31], ['museum-turn', -67, 0.41], ['museum-hairpin', 205, 0.89]],
  chewjetty: [['batu-maung', 0, 0.07], ['macallum', 0, 0.94], ['prangin', 5, 0.96, [-90]]],
  clocktower: [['weldchulia', 0, 0.16], ['welddowning', -65, 0.74], ['downingbeach', 90, 0.9]],
  cornwallis: [['clocktower', -90, 0.11], ['lightpadang', 90, 0.51], ['esplanade', 90, 0.75]],
  peranakan: [['clocktower', -70, 0.32], ['welddowning', 90, 0.56], ['downingbeach', -85, 0.7], ['beachchurch', 78, 0.87]],
  mural: [['penangchulia', -78, 0.44], ['beachchulia', 5, 0.51], ['victoriachulia', 88, 0.66]],
  khookongsi: [['beacharmenian', 90, 0.03], ['beachchulia', -90, 0.25], ['pittchulia', -90, 0.64]],
  kapitan: [['acheh_cannon', -82, 0.09], ['beachacheh', -90, 0.28], ['beachchulia', -90, 0.62], ['pittchulia', -90, 0.92]],
  chowrasta: [['pittchulia', -82, 0.07], ['chuliapenang', -60, 0.76], ['campbellhutton', 0, 0.92]],
  chendul: [['chowrasta_back', 88, 0.27], ['tamil_penang', -88, 0.69], ['kengkwee', -88, 0.94]],
  komtar: [['kkangsar_drlim', -84, 0.38], ['ria_drlim', 78, 0.52]],
  bluemansion: [['magazine', 84, 0.09], ['penangburma', -90, 0.29], ['burmatransfer', 87, 0.36], ['chuliapenang', -90, 0.81]],
  ckt: [['chuliapenang', -90, 0.49], ['chuliacintra', 0, 0.78]],
  suffolk: [['penangburma', 80, 0.17], ['burma-anson', -89, 0.34], ['anson-macalister', 2, 0.46], ['perak-keramat', 100, 0.65]],
  keklok: [['green-lane-flyover', 88, 0.14], ['air-itam-roundabout', -58, 0.68], ['air-itam-market-fork', -51, 0.81], ['jalan-pasar', 86, 0.86]],
  hill: [['air-itam-market-fork', 16, 0.17], ['air-itam-roundabout', -135, 0.54]],
  botanic: [['air-itam-roundabout', 6, 0.1], ['green-lane-flyover', -87, 0.43], ['gottlieb-waterfall', 3, 0.82]],
  gurney: [['kebungottlieb', -90, 0.27], ['erskine', 0, 0.47], ['baganjermal', 23, 0.75], ['gurney_circle', 82, 0.79, [-35]]],
  watchaya: [['pemenang', 0, 0.17], ['birchgurney', 80, 0.56, [0]], ['kelawailorong', -84, 0.94]],
  burmese: [['burmalorong', -84, 0.16], ['burmajones', -90, 0.37], ['kelawailorong', -84, 0.85]],
  tikus: [['burmalorong', -84, 0.09], ['burmacodrington', 68, 0.2], ['yeohcantonment', 83, 0.66]],
  floatmosque: [['cantburma', 0, 0.1], ['cantkelawai', -80, 0.12], ['baganjermal', -15, 0.24], ['fettes', 0, 0.41]],
  ferringhi: [['ferringhi-hairpin', 155, 0.52], ['ferringhi-s-bend', 111, 0.62], ['sungai-emas', 20, 0.87]],
  spicegarden: [['spice-bend-1', -106, 0.64], ['spice-bend-2', 93, 0.86], ['spice-hairpin', -150, 0.95]],
  tbahang: [['teluk-bahang', 16, 0.9]],
  entopia: [['teluk-bahang', 80, 0.17], ['entopia-roundabout', 0, 0.98, [-90]]],
  natpark: [['teluk-bahang', -80, 0.53]],
  balikpulau: [['teluk-bahang', 80, 0.05], ['art-garden-roundabout', -80, 0.44], ['titi-kerawang-hairpin', 231, 0.62], ['balik-pulau-roundabout', 0, 0.99]],
  paddy: [['jalan-bharu-fork', -64, 0.34], ['jalan-bharu-cross', 93, 0.57]],
  durianfarm: [['jalan-bharu-cross', -93, 0.28], ['jalan-bharu-fork', 64, 0.44], ['balik-pulau-roundabout', -41, 0.66], ['bukit-penara-hairpin', -184, 0.91]],
  pasirpanjang: [['balik-pulau-roundabout', -29, 0.3], ['genting', 87, 0.5], ['pulau-betong-hairpin', 134, 0.91]],
};

export const HALF = 4.85, SIDE_HALF = 4.3; // half the width of our road, and of a side road
const SEA = new Set(['weld', 'gurney', 'ferringhi']); // the water is on your left there, so the town's side roads come from the right
// The roads you don't take, if the list above doesn't say. Real count, evenly spread
function others(j, A, zone) {
  const n = j.legs || { T: 3, Y: 3, cross: 4, five: 5 }[j.type] || 2, far = (l) => l.filter((h) => Math.abs(h - A) > 40);
  if (n === 5) { const s = A < 0 ? 1 : -1, l = far([-95, -40, 20, 80, 110].map((h) => (A < 0 ? h : -h))); return l.sort((p, q) => s * (q - p)).filter((h, i, a) => !i || Math.abs(h - a[i - 1]) > 44).slice(0, 3); }
  if (n === 4) { let l = [-90, 0, 90].sort((p, q) => Math.abs(p - A) - Math.abs(q - A)).slice(1); if (j.type === 'Y') l = l.map((h) => (h ? h : A < 0 ? 15 : -15)); return l; }
  if (Math.abs(A) < 40) return [j.type === 'Y' ? (A > 0 ? -50 : 50) : SEA.has(zone) ? 90 : j.type === 'ring' ? -90 : A < 0 || !A ? 90 : -90];
  return [j.type === 'Y' ? (A < 0 ? 35 : -35) : j.type === 'ring' ? 0 : -Math.sign(A) * 90];
}
// Walk along arcs [[length, turn in radians], ...] from (0,0) looking along -z
export function walk(arcs, s, o = {}) {
  let x = 0, z = 0, h = 0, at = 0; if (s <= 0) { o.x = 0; o.z = -s; o.h = 0; return o; }
  for (const [len, a] of arcs) { const d = Math.min(len, s - at), t = len ? (a * d) / len : 0, c = Math.abs(t) < 1e-6 ? d : (2 * d * Math.sin(t / 2)) / t; x += c * Math.sin(h + t / 2); z -= c * Math.cos(h + t / 2); h += t; at += d; if (at >= s) break; }
  const rest = s - at; if (rest > 0) { x += rest * Math.sin(h); z -= rest * Math.cos(h); } o.x = x; o.z = z; o.h = h; return o;
}
// The game shape: arcs along the way, the middle (c), the other legs, the ring. Local metres: the junction starts at (0,0), you come in looking along -z
export function shape(id, turn, zone = '', legs = null) {
  const j = JUNCTIONS[id], A0 = turn, A = Math.max(-165, Math.min(165, A0)) * D, a = Math.abs(A), out = { id, ...j, turn: A0, A, zone, arcs: [], legs: [], ring: null, mouths: [] };
  if (j.type === 'bend') { const R = a > 1.2 ? 62 : 105; out.arcs = [[R * a, A]]; out.ease = 0.92; out.bend = true; }
  else if (j.type === 'hairpin') { const R = a > 2.2 ? 19 : 23, B = (j.then || 0) * D; out.arcs = [[8, 0], [R * a, A], ...(B ? [[16, 0], [24 * Math.abs(B), B]] : []), [8, 0]]; out.ease = a > 2.2 ? 0.56 : 0.62; }
  else {
    out.legs = (legs || others(j, A0, zone)).map((h) => ({ h: h * D }));
    if (j.type === 'ring') {
      const Rr = j.size, Re = Rr > 20 ? 24 : 20, b = Math.max(45 * D, (0.3 - A) / 2), th = A + 2 * b; // left in, right round the island, left out
      out.arcs = [[8, 0], [Re * b, -b], [Rr * th, th], [Re * b, -b], [8, 0]]; const p = walk(out.arcs, 8 + Re * b); out.c = { x: p.x + Rr * Math.cos(p.h), z: p.z + Rr * Math.sin(p.h) }; out.ring = { r: Rr, from: 8 + Re * b, len: Rr * th, b, th }; out.ease = Rr > 20 ? 0.66 : 0.6;
    } else { // two straight roads and a curve that cuts the corner
      const R = a < 0.5 ? 60 : a < 1.25 ? 27 : a > 1.7 ? 18 : 22, T = R * Math.tan(a / 2), pre = Math.max(6, 18 - T); out.arcs = [[pre, 0], [R * a, A], [pre, 0]]; out.c = { x: 0, z: -(pre + T) }; out.ease = a < 0.5 ? 0.8 : 0.64;
    }
  }
  out.len = out.arcs.reduce((s, q) => s + q[0], 0); const end = walk(out.arcs, out.len); out.end = end; if (!out.c) { const m = walk(out.arcs, out.len / 2); out.c = { x: m.x, z: m.z }; }
  // where each side road meets our way: s along it, which side, and how somebody coming out of it points (yaw against our direction)
  for (const l of out.legs) { let best = null; for (let r = out.ring ? out.ring.r + 4 : 6; r < 60; r += 0.5) { const q = near(out, out.c.x + r * Math.sin(l.h), out.c.z - r * Math.cos(l.h)); if (Math.abs(q.x) >= 9 && q.s > 2 && q.s < out.len - 2) { best = { h: l.h, s: q.s, side: Math.sign(q.x), yaw: wrap(l.h + Math.PI - q.h) }; break; } } if (best) out.mouths.push(best); }
  out.mouths.sort((p, q) => p.s - q.s); out.corners = cornersOf(out);
  return out;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Where YOU have to steer: s = the last moment, dir = -1 left, 1 right. Straight over and the long bends of a main road need nothing.
// A circle asks twice (in, and out again) unless the way round is too short to notice. Miss one and you drive straight on, into wallOf().
export const MUST = 0.5; // radians
function cornersOf(j) {
  if (j.bend) return []; const at = (i) => j.arcs.slice(0, i).reduce((s, q) => s + q[0], 0) + 2, one = (i) => ({ s: at(i), dir: Math.sign(j.arcs[i][1]) });
  if (j.type === 'hairpin') return j.arcs.map((q, i) => (Math.abs(q[1]) > MUST ? one(i) : null)).filter(Boolean);
  if (j.ring) return at(3) - at(1) >= 30 ? [one(1), one(3)] : [one(1)];
  return Math.abs(j.A) < MUST ? [] : [one(1)];
}
// The barrier straight ahead of a corner: d metres after the last moment, w to each side, the first place that is clear of the road you should have taken
const walls = new Map();
export function wallOf(j, c) {
  const key = `${j.id}/${j.turn}/${c.s}`; if (walls.has(key)) return walls.get(key); const p = walk(j.arcs, c.s, {}), S = Math.sin(p.h), C = Math.cos(p.h); let best = null;
  for (const w of j.ring ? [4.2, 3.2, 2.2] : [4.4]) { let hit = null; for (let d = 7; d < 46; d += 0.5) if ([-w, 0, w].every((o) => near(j, p.x + d * S + o * C, p.z - d * C + o * S, -60, j.len + 60, 2).d > HALF + 0.4)) { hit = { d, w, x: p.x + d * S, z: p.z - d * C, h: p.h, dir: c.dir }; break; } if (hit && (!best || hit.d < best.d - 6)) best = hit; if (best?.d < 27) break; }
  best ||= { d: 22, w: 2.2, x: p.x + 22 * S, z: p.z - 22 * C, h: p.h, dir: c.dir }; walls.set(key, best); return best;
}
// nearest point of our way: s along it, x to the side of it (right is positive)
const _w = {};
export function near(q, x, z, from = -90, to = q.len + 90, step = 1) {
  let d = 1e9, s = 0; for (let t = from; t <= to; t += step) { walk(q.arcs, t, _w); const e = (_w.x - x) ** 2 + (_w.z - z) ** 2; if (e < d) { d = e; s = t; } }
  if (step > 0.3) return near(q, x, z, Math.max(from, s - step), Math.min(to, s + step), step / 5);
  walk(q.arcs, s, _w); return { s, h: _w.h, x: (x - _w.x) * Math.cos(_w.h) + (z - _w.z) * Math.sin(_w.h), d: Math.sqrt(d) };
}
export const APART = 140; // straight road between two of them, metres. A plain bend needs less
// Puts the junctions of a trip on its road: as close to their real place as food stops, bumps, area borders and the arrival allow. Uses no dice of the traffic, so nothing else changes.
export function placeJunctions(trip) { // room for a last bit of traffic after them if the trip allows it
  const n = (ON_WAY[trip.dest] || []).length; let out = []; for (const tail of [330, 300, 265, 235]) { out = fit(trip, tail); if (out.length === n) break; }
  settleBumps(trip, out); return out;
}
function fit(trip, tail) {
  const list = (ON_WAY[trip.dest] || []).map(([id, turn, at, legs]) => ({ id, turn, at, legs })), L = trip.legs, bridge = L[0].zone === 'bridge' ? L[0].len + 40 : 0, out = [];
  const zoneAt = (S) => (L.filter((l) => l.start <= S).pop() || L[0]).zone, first = Math.max(230, bridge + 20), end = trip.total - tail;
  const size = list.map((q) => shape(q.id, q.turn, L[0].zone, q.legs).len), gap = (i) => (JUNCTIONS[list[i].id].type === 'bend' ? 80 : APART), free = (S0, S1, small, bend) => S0 >= first && S1 <= end
    && !trip.stops.some((q) => S1 > q.S - 172 && S0 < q.S + 40) && !L.some((l, i) => i && L[i - 1].zone !== l.zone && S1 > l.start - 34 && S0 < l.start + 40) && (small || bend || !trip.bumps.some((b) => S1 > b.S - 45 && S0 < b.S + b.len + 45));
  const tight = (S0, S1) => trip.stops.reduce((c, q) => c + (q.S > S1 && q.S - S1 < 300 ? 300 - (q.S - S1) : S0 > q.S && S0 - q.S < 230 ? 230 - (S0 - q.S) : 0), 0); // just before or after a food stop there is no room left for any traffic: rather a little further away
  let from = first;
  list.forEach((q, i) => {
    const len = size[i], rest = size.slice(i + 1).reduce((s, l, k) => s + l + gap(i + k), 0), want = q.at * trip.total - len / 2; let best = null, cost = 1e9;
    for (const small of [false, true]) { if (best !== null) break; for (let S = Math.ceil(from); S + len + rest <= end; S += 2) if (free(S, S + len, small, JUNCTIONS[q.id].type === 'bend') && Math.abs(S - want) + 12 * tight(S, S + len) < cost) { cost = Math.abs(S - want) + 12 * tight(S, S + len); best = S; } }
    if (best === null) return; // no room on this trip: left out rather than squeezed in
    const j = shape(q.id, q.turn, zoneAt(best), q.legs); j.S0 = best; j.S1 = best + len; j.at = q.at; j.a = j.S0 - (j.bend ? 0 : j.type === 'hairpin' ? 14 : 50); j.b = j.bend ? j.S0 : Math.max(j.S1 + 14, j.S0 + 62 + (j.mouths.length ? j.mouths[j.mouths.length - 1].s : 0)); // no ordinary traffic patterns between a and b: turning.js
    out.push(j); from = j.S1 + gap(i);
  });
  return out;
}
function settleBumps(trip, out) {
  const L = trip.legs;
  // bumps in the way move to the nearest free block of the same street. On a plain bend they may stay
  const clash = (S, len) => out.some((j) => !j.bend && j.S1 > S - 45 && j.S0 < S + len + 45);
  trip.bumps = trip.bumps.filter((b) => { if (!clash(b.S, b.len)) return true; const l = L.filter((q) => q.start <= b.S).pop(), k0 = b.S;
    for (let k = 1; k < 12; k++) for (const s of [k0 - k * 96, k0 + k * 96]) if (s > l.start + 90 && s + b.len < Math.min(l.start + l.len, trip.total - 260) && !clash(s, b.len) && !trip.stops.some((q) => s > q.S - 150 && s < q.S + 30) && !trip.bumps.some((o) => o !== b && Math.abs(o.S - s) < 90)) { b.S = s; return true; }
    return false; }).sort((p, q) => p.S - q.S);
}
// for path.js: every arc of the trip, and the stretches that are dead straight so the crossing roads fit
// A set piece needs a stretch of its own: it starts where no junction and no food stop cuts it in two, as near to its usual place as can be, and gets shorter if it must
export function aroundJunctions(a, trip, stop, last) {
  const st = a.stage.start, en = st + a.stage.len - (last ? 100 : 0), one = (a.breath + 0.9) * a.speed, need = a.set.seq.length * one, usual = st + a.setAt * a.stage.len;
  const shut = trip.junctions.filter((j) => !j.bend && j.b > st && j.a < en).map((j) => [j.a - 10, j.b]); if (!shut.length) return; if (stop) shut.push([stop.S - 100, stop.S + 20]);
  const room = (s) => (shut.some(([p, q]) => s > p && s < q) ? 0 : Math.min(en, ...shut.filter(([p]) => p >= s).map(([p]) => p)) - s); let best = usual, most = -1, near = 1e9;
  for (const s of [usual, st + 20, ...shut.map(([, q]) => q + 1)]) { if (s < st || s > en) continue; const r = Math.min(room(s), need), d = Math.abs(s - usual); if (r > most + 1 || (r > most - 1 && d < near)) { best = s; most = r; near = d; } }
  a.setAt = (best - st) / a.stage.len; const n = Math.max(2, Math.min(a.set.seq.length, Math.floor(most / one + 0.35))); if (n < a.set.seq.length) a.set.seq = a.set.seq.slice(0, n);
}
export const turnsOf = (trip) => (trip.junctions || []).flatMap((j) => { let S = j.S0; return j.arcs.map(([len, angle]) => { const t = { S, len, angle }; S += len; return t; }).filter((t) => t.angle); });
export const calmOf = (trip) => (trip.junctions || []).map((j) => [j.S0 - 70, j.S1 + 70]);
// The whole road slows down a little into a junction and picks up again after it
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function easeAt(trip, S) { for (const j of trip.junctions || []) if (S > j.S0 - 50 && S < j.S1 + 30) return 1 - (1 - j.ease) * smooth((S - j.S0 + 50) / 42) * (1 - smooth((S - j.S1) / 30)); return 1; }
