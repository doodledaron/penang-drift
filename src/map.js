// The Penang Island map: pick where to drive. SVG picture + one real <button> per place. No tiles, no network.
// Coast traced from public NASA ASTER elevation imagery, street points from published coordinates: see docs/map.md.

// All points are [lon, lat] in 1e-4 degrees from 100E 5N (island) or 1e-5 degrees from 100.3E 5.4N (town).
const { abs, max, min, hypot, cos, sin } = Math;
const pairs = (s) => s.split(' ').map((p) => p.split(',').map(Number));
const ISLAND = pairs('2548,4832 2590,4828 2615,4800 2702,4800 2745,4783 2770,4750 2777,4695 2848,4683 2917,4697 2952,4665 3002,4670 3012,4655 3080,4647 3090,4610 3127,4620 3145,4545 3127,4512 3140,4480 3122,4380 3230,4283 3297,4250 3410,4238 3447,4220 3458,4197 3438,4138 3377,4100 3347,4022 3267,3960 3233,3890 3177,3865 3187,3840 3148,3717 3162,3590 3113,3388 3070,3282 3005,3185 2938,2920 2903,2880 2908,2802 2827,2677 2827,2580 2742,2577 2662,2735 2590,2785 2560,2797 2480,2790 2472,2752 2437,2740 2392,2817 2290,2873 2250,2865 2218,2802 2172,2822 2117,2822 2050,2787 1970,2820 1900,2815 1852,2750 1857,2675 1835,2677 1810,2707 1805,2767 1770,2808 1770,2847 1838,2985 1820,3055 1885,3098 1945,3107 1945,3197 1935,3347 1912,3392 1915,3472 1805,3810 1808,3918 1847,4028 1880,4290 1765,4337 1797,4413 1773,4443 1787,4490 1812,4505 1835,4550 1808,4610 1808,4665 1765,4688 1743,4733 1762,4765 1850,4790 1865,4772 1860,4722 1905,4710 1953,4733 1977,4685 2032,4688 2025,4640 2065,4607 2130,4607 2218,4660 2377,4665');
const MAINLAND = pairs('3400,6300 3755,4880 3743,4783 3792,4672 3792,4535 3722,4215 3690,4167 3642,4162 3660,4100 3623,3978 3645,3855 3700,3853 3683,3818 3732,3665 3777,3578 3910,3455 4005,3208 3992,3133 4080,2940 4063,2837 4038,2822 4057,2757 4035,2562 4300,1900 4163,1596 4090,1267 9000,1000 9000,6300');
const JEREJAK = pairs('3207,3375 3263,3247 3245,3220 3250,3187 3222,3160 3127,3120 3137,3068 3102,3010 3077,3033 3060,3107 3088,3155 3088,3195 3120,3265 3185,3338');
const AMAN = pairs('3872,2862 3875,2795 3925,2675 3910,2610 3860,2565 3832,2575 3837,2627 3872,2662 3835,2692 3837,2748 3858,2790 3855,2855');
// hills [lon, lat, half width]
const HILLS = pairs('1850,4640,42 1930,4540,46 1985,4620,34 1890,4400,30 2330,4540,62 2560,4660,62 2690,4560,60 2450,4400,82 2610,4370,86 2380,4230,64 2510,4200,86 2620,4180,66 2905,4530,40 2840,4430,42 2470,4030,58 2570,3960,62 2870,3880,42 2895,3720,36 2560,3720,58 2470,3560,54 2590,3520,42 2360,3380,50 2480,3260,46 2250,3130,46 2130,3010,42 2370,3080,44 1960,2950,34 1860,2850,26 2790,2690,32');
const BRIDGE = pairs('3140,3552 3220,3560 3330,3545 3440,3530 3560,3528 3680,3515 3870,3500');
const BRIDGE2 = pairs('2880,2790 3050,2740 3280,2560 3514,2497 3780,2420 4050,2330 4200,2280');
const ROADS = {
  east: pairs('3140,3552 3122,3640 3128,3730 3150,3830 3200,3900 3240,3965 3320,4035 3355,4105 3400,4160'),
  north: pairs('3400,4160 3330,4215 3225,4270 3126,4366 3095,4450 3100,4530 3040,4610 2950,4635 2800,4655 2700,4740 2580,4770 2490,4745 2420,4683'),
  hill: pairs('3140,3552 3060,3660 3030,3820 2990,3950 2880,4010 2790,4020 2737,3995'),
  rail: pairs('2790,4020 2772,4081'),
};
const FERRY = pairs('3450,4138 3580,4090 3632,4050');
// Town junctions, then streets as lists of junctions. Same data draws the streets and finds the route.
const N = { w1: [4465, 1930], w2: [4410, 1700], w3: [4354, 1578], w4: [4240, 1465], w5: [4030, 1300], w6: [3860, 1130], w7: [3690, 940],
  b1: [4395, 1955], b2: [4314, 1827], b3: [4220, 1720], b4: [4142, 1625], b5: [4040, 1520], b6: [3920, 1385], b7: [3760, 1210],
  l1: [4121, 2040], l2: [3970, 2085], l3: [3843, 2077], l4: [3590, 2215], l5: [3395, 2290],
  p1: [3310, 2110], p2: [3143, 1812], p3: [3060, 1640], p4: [3035, 1500], p5: [3110, 1300],
  c1: [3440, 1955], c2: [3550, 1860], c3: [3812, 1700], c4: [4020, 1590],
  a1: [3811, 1474], a2: [3620, 1590], t1: [3924, 1898], t2: [3735, 1600], t3: [3645, 1455], h1: [4119, 1822], e1: [3491, 2112] };
const STREETS = { 'Weld Quay': 'w1 w2 w3 w4 w5 w6 w7', 'Beach St': 'w1 b1 b2 b3 b4 b5 b6 b7', 'Light St': 'b1 l1 l2 l3 l4 l5', 'Penang Rd': 'l5 p1 p2 p3 p4 p5',
  'Chulia St': 'p1 c1 c2 c3 c4 b5 w4', 'Armenian St': 'b6 a1 a2', _pitt: 'l2 t1 c3 t2 t3', _church: 't1 h1 b2 w2', _leith: 'l4 e1 c1', _aceh: 't3 b7 w6', _camp: 'p3 a2 t2', _down: 'b3 w3' };
const TOWN = pairs('1000,2900 2560,2660 2750,2530 3150,2480 3600,2385 4000,2320 4250,2270 4480,2180 4600,2000 4630,1850 4500,1690 4430,1550 4370,1390 4200,1325 4000,1165 3850,975 3700,780 3500,300 1000,300');

// Where each place really is. Town places carry the junction nearest to them for the route line.
const AT = {
  chewjetty: { t: [4060, 1235], n: 'w5' }, clocktower: { t: [4419, 1939], n: 'b1' }, cornwallis: { t: [4390, 2050], n: 'b1' }, peranakan: { t: [4119, 1800], n: 'h1' },
  mural: { t: [3845, 1440], n: 'a1' }, khookongsi: { t: [3712, 1503], n: 't3' }, kapitan: { t: [3739, 1667], n: 't2' }, chowrasta: { t: [3143, 1812], n: 'p2' },
  chendul: { t: [3085, 1720], n: 'p3' }, komtar: { t: [2980, 1455], n: 'p4' }, bluemansion: { t: [3495, 2141], n: 'e1' }, ckt: { t: [3550, 1868], n: 'c2' },
  gurney: { i: [3126, 4366], road: ['east', 'north'] }, keklok: { i: [2737, 3995], road: ['hill'] }, hill: { i: [2772, 4081], road: ['hill', 'rail'] }, ferringhi: { i: [2420, 4683], road: ['east', 'north'] },
};
// On a phone the solver starts from these spots in the George Town tray (percent), so the streets stay readable.
const PHONE = { chewjetty: [82, 85], clocktower: [87, 50], cornwallis: [82, 28], peranakan: [65, 46], mural: [60, 85], khookongsi: [34, 76], kapitan: [46, 53], chowrasta: [18, 36], chendul: [18, 58], komtar: [14, 80], bluemansion: [38, 10], ckt: [40, 32] };
const TIERS = ['easy', 'mid', 'hard', 'siao'];

// Icons, 24 x 24. White shapes; class k = cut-out in the pin colour.
const I = {
  chewjetty: '<path d="M4 11l8-6 8 6v2H4zM6 13h12v3H6zM2 16h20v2H2zM5 18h2v4H5zM11 18h2v4h-2zM17 18h2v4h-2z"/><path class="k" d="M10.5 13h3v3h-3z"/>',
  clocktower: '<path d="M12 1l3.5 4h-7zM8.5 5.5h7v9h-7zM7.5 15h9v5h-9zM6 20h12v2.5H6z"/><circle class="k" cx="12" cy="9.6" r="2.5"/><path class="k" d="M11 17.5h2V20h-2z"/>',
  cornwallis: '<path d="M3 9h3v2h3V9h3v2h3V9h2v11H3zM17.5 3h1.5v17h-1.5zM13 3h5v4h-5z"/><path class="k" d="M8 20v-3a2 2 0 014 0v3z"/>',
  peranakan: '<path d="M2 9l10-6 10 6-1 2H3zM4 11h16v10H4z"/><path class="k" d="M6 13h3v4H6zM15 13h3v4h-3zM10.5 14h3v7h-3z"/>',
  mural: '<path d="M10 6h4l3 8M7 15l4-6h5M11 9l2 6" class="s"/><circle cx="6.5" cy="16" r="3.8" class="s"/><circle cx="17.5" cy="16" r="3.8" class="s"/><path d="M8 7.5h4" class="s"/>',
  khookongsi: '<path d="M1 9q3 0 5-4h12q2 4 5 4l-2 3H3zM5 12.5h14V20H5zM3 20h18v2H3z"/><path class="k" d="M10 14.5h4V20h-4zM6.5 14.5H8V20H6.5zM16 14.5h1.5V20H16z"/>',
  kapitan: '<path d="M4.5 13q0-6 6.5-9 6.5 3 6.5 9zM3.5 14H18v7H3.5zM19 7h3v14h-3zM18.7 7q0-3 1.8-4 1.8 1 1.8 4z"/><path class="k" d="M9 21v-3.5q0-2 2-2.7 2 .7 2 2.7V21z"/>',
  chowrasta: '<path d="M3 4h18l1.5 6h-21zM4 12h16v9H4z"/><path class="k" d="M7 4h2.5L9 10H6zM14.5 4H17l1 6h-3zM6.5 14h11v3h-11z"/>',
  chendul: '<path d="M3 12h18q-1 7-6 8v2H9v-2q-5-1-6-8zM6 11q0-5 4-5 1-3 4-2 4 1 4 7z"/><path class="k" d="M8.5 13.5q2 3 4 0M13 14.5q2 2.5 4 0" style="fill:none;stroke:var(--c);stroke-width:1.5"/>',
  komtar: '<path d="M8 2h8v14H8zM3 16h18v6H3z"/><path class="k" d="M10 4h1.3v11H10zM12.7 4H14v11h-1.3zM5.5 18h13v1.5h-13z"/>',
  bluemansion: '<path d="M2 10l4-5h12l4 5zM4 10.5h16V21H4z"/><path class="k" d="M6 13h2.5v3H6zM15.5 13H18v3h-2.5zM10 21v-5a2 2 0 014 0v5zM6 17.5h2.5V21H6zM15.5 17.5H18V21h-2.5z"/>',
  ckt: '<path d="M2 11h15q-1 8-7.5 8T2 11zM16.5 10.5L23 7.5l.6 1.8-7 3.4zM5 21h9v1.5H5z"/><path class="s" d="M6 8q-1.5-2 0-3.5T6 2M10 8q-1.5-2 0-3.5T10 2M14 8q-1.5-2 0-3.5"/>',
  gurney: '<path d="M4 8h4.5v9H4zM10 3h5v14h-5zM16.5 7H20v10h-3.5z"/><path class="s" d="M2 20q2.5-2 5 0t5 0 5 0 5 0"/><path class="k" d="M11.5 5h2v1.5h-2zM11.5 8h2v1.5h-2zM11.5 11h2v1.5h-2zM5.3 10h2v1.5h-2z"/>',
  keklok: '<path d="M12 1l2 3h-4zM8.5 4.5h7l1.5 3H7zM8 8h8v2H8zM7 10.5h10l1.5 3h-13zM7.5 14h9v2h-9zM5.5 16.5h13L20 20H4zM5 20h14v2.5H5z"/>',
  hill: '<path d="M2 21L22 11v3L6 22H2z"/><path d="M6 9.5l11-5.5v7.5L6 17z"/><path class="k" d="M7.5 11l2.3-1.2v2.8L7.5 13.7zM11 9.3l2.3-1.2v2.8L11 12zM14.3 7.6L16 6.7v2.8l-1.7.9z"/>',
  ferringhi: '<path d="M12 3q8 1 9 8H3q1-7 9-8zM11.2 11h1.6v9h-1.6z"/><path d="M3 20q9-4 18 0v2H3z"/><path class="k" d="M9.3 11q0-5 2.7-7.5Q14.7 6 14.7 11h-1.2q0-4-1.5-6-1.5 2-1.5 6z"/>',
  _: '<path d="M12 2q7 0 7 7 0 5-7 13Q5 14 5 9q0-7 7-7z"/><circle class="k" cx="12" cy="9" r="2.6"/>',
};
const LOCK = '<svg viewBox="0 0 16 18"><path d="M4.5 8V5.5a3.5 3.5 0 017 0V8" fill="none" stroke="#fff6e6" stroke-width="2.2"/><rect x="2" y="7.5" width="12" height="9" rx="2.5" fill="#fff6e6"/><circle cx="8" cy="12" r="1.6" fill="#5b5058"/></svg>';
const FLAG = '<svg viewBox="0 0 18 20"><path d="M3 1.5V19" stroke="#6b4a2c" stroke-width="2.4"/><path d="M4 2.2q4-2 7 0t6 0v8q-3 2-6 0t-7 0z" fill="#ffc93c"/></svg>';
const CHILLI = '<path d="M1 2.5q3.5-.6 4.5 2.5T9 9.5Q3 10 1.5 5.5z" fill="#d8301f"/><path d="M.6 3Q1 1 2.6.6" stroke="#1f7a45" stroke-width="1.3" fill="none"/>';
const chillies = (n) => `<svg class="pm-hot" viewBox="0 0 ${n * 8 + 2} 10" style="width:${n * 7 + 2}px">${Array.from({ length: n }, (_, k) => `<g transform="translate(${k * 8})">${CHILLI}</g>`).join('')}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const f1 = (v) => Math.round(v * 10) / 10;
const line = (q) => 'M' + q.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L');
// rounded path: curves through the midpoints, so traced corners turn into soft toy edges
function soft(q, closed) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P = (p) => `${f1(p[0])} ${f1(p[1])}`, n = q.length;
  let d = `M${P(closed ? mid(q[n - 1], q[0]) : q[0])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) d += i || closed ? `Q${P(q[i])} ${P(mid(q[i], q[(i + 1) % n]))}` : `L${P(mid(q[0], q[1]))}`;
  return d + (closed ? 'Z' : `L${P(q[n - 1])}`);
}
function inside([x, y], q) {
  let r = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r;
  return r;
}
function near([x, y], [a, b]) { // distance from a point to a segment
  const dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}
const cut = (q, p) => { let k = 0; q.forEach((v, i) => { if (hypot(v[0] - p[0], v[1] - p[1]) < hypot(q[k][0] - p[0], q[k][1] - p[1])) k = i; }); return q.slice(0, k + 1); };
function streetRoute(from, to) { // shortest way along the town streets
  const E = {}; for (const s in STREETS) { const q = STREETS[s].split(' '); q.forEach((a, i) => { const b = q[i + 1]; if (b) { const w = hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); (E[a] ||= []).push([b, w]); (E[b] ||= []).push([a, w]); } }); }
  const D = { [from]: 0 }, back = {}, open = new Set([from]);
  while (open.size) { const a = [...open].reduce((m, k) => (D[k] < D[m] ? k : m)); open.delete(a); for (const [b, w] of E[a]) if (!(D[a] + w >= D[b])) { D[b] = D[a] + w; back[b] = a; open.add(b); } }
  const r = [to]; while (back[r[0]] && r[0] !== from) r.unshift(back[r[0]]); return r.map((k) => N[k]);
}
const house = (x, y, s, c = '#d9503a', w = '#fff3dc') => `<path d="M${f1(x - s * .8)} ${f1(y)}v${f1(-s * .75)}h${f1(s * 1.6)}v${f1(s * .75)}z" fill="${w}"/><path d="M${f1(x - s)} ${f1(y - s * .7)}l${f1(s * .45)} ${f1(-s * .75)}h${f1(s * 1.1)}l${f1(s * .45)} ${f1(s * .75)}z" fill="${c}"/>`;
const tree = (x, y, r) => `<ellipse cx="${f1(x + r * .3)}" cy="${f1(y + r * .75)}" rx="${f1(r)}" ry="${f1(r * .4)}" fill="#1c0f22" opacity=".14"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="#3f8f52"/><circle cx="${f1(x - r * .25)}" cy="${f1(y - r * .3)}" r="${f1(r * .55)}" fill="#66b069"/>`;
const text = (x, y, s, size, o = '') => `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" ${o}>${esc(s)}</text>`;
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function createMap(el, opts) {
  let S = { unlocked: [], visited: [], current: null, ...opts }, dests = S.dests.filter((d) => AT[d.id]), copy = S.copy || {};
  const still = matchMedia('(prefers-reduced-motion: reduce)'), T = copy.TIER || {}, U = copy.UI || {};
  const name = (id) => copy.DEST?.[id]?.name || id, tierName = (t) => T[t]?.name || t;
  const root = document.createElement('div'); root.className = 'pmap';
  root.innerHTML = `<div class="pm-in"><svg class="pm-art" aria-hidden="true"></svg><div class="pm-pins" role="group" aria-label="${esc(U.map || 'Penang map')}"></div><p class="pm-key" aria-hidden="true">${TIERS.map((t, i) => `<span class="pm-${t}">${chillies(i + 1)}${esc(tierName(t))}</span>`).join('')}</p><p class="pm-say" role="status"></p></div>`;
  el.append(root);
  const box = root.firstChild, svg = root.querySelector('.pm-art'), pins = root.querySelector('.pm-pins'), say = root.querySelector('.pm-say'), B = {};
  for (const d of dests) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = d.id; b.className = `pm-pin pm-${d.tier}`;
    b.innerHTML = `<span class="pm-disc"><svg class="pm-ico" viewBox="0 0 24 24">${I[d.id] || I._}</svg>${chillies(TIERS.indexOf(d.tier) + 1)}<i class="pm-lock">${LOCK}</i><i class="pm-flag">${FLAG}</i></span><span class="pm-name">${esc(name(d.id))}</span>`;
    pins.append(b); B[d.id] = b;
  }
  let V = null, raf = 0, active = null, finish = null, sayT = 0; const timers = new Set();

  function paint(fresh = []) {
    const focusable = dests.find((d) => d.id === S.current) || dests.find((d) => S.unlocked.includes(d.id)) || dests[0];
    for (const d of dests) {
      const b = B[d.id], open = S.unlocked.includes(d.id), been = S.visited.includes(d.id), on = S.current === d.id;
      b.classList.toggle('lock', !open); b.classList.toggle('been', been); b.classList.toggle('on', on);
      b.setAttribute('aria-disabled', String(!open)); b.setAttribute('aria-pressed', String(on));
      if (!pins.contains(document.activeElement)) b.tabIndex = d === focusable ? 0 : -1;
      b.setAttribute('aria-label', [name(d.id), `${U.level || 'Level'} ${d.level}`, tierName(d.tier), open ? '' : 'Locked', been ? 'Visited' : ''].filter(Boolean).join(', '));
      if (fresh.includes(d.id)) { b.classList.add('new'); const t = setTimeout(() => { b.classList.remove('new'); timers.delete(t); }, 2400); timers.add(t); }
    }
  }

  function layout() {
    const W = root.clientWidth, H0 = root.clientHeight; if (!W || !H0) return;
    const side = W > H0 * 1.08, H = max(H0, side ? 330 : 560); box.style.height = `${H}px`;
    const big = min(W / (side ? 2 : 1), H / (side ? 1 : 1.9)), g = big > 700 ? 14 : 8, disc = big > 640 ? 54 : big > 480 ? 48 : 40, fs = big > 640 ? 14 : big > 480 ? 13 : 11;
    root.style.setProperty('--disc', `${disc}px`); root.style.setProperty('--fs', `${fs}px`); root.style.setProperty('--lw', `${fs * (big > 480 ? 8.3 : 7)}px`);
    // the enlarged George Town tray
    const tw = side ? Math.round(W * .53) : W - g * 2, th = Math.round(side ? min(H - g * 2, tw * .98) : min(H * .56, tw * .98));
    const tray = { x: side ? W - tw - g : g, y: side ? (H - th) / 2 : g, w: tw, h: th };
    const isl = side ? { x: 0, y: 0, w: W - tw - g * 2, h: H } : { x: 0, y: th + g * 2, w: W, h: H - th - g * 2 };
    // island projection: true shape (1 degree of longitude is 0.9956 of latitude here)
    const L = [1640, side ? 3850 : 3990, 2400, 4900], k = min(isl.w / ((L[1] - L[0]) * .9956), isl.h / (L[3] - L[2]));
    const ox = isl.x + (isl.w - (L[1] - L[0]) * .9956 * k) / 2, oy = isl.y + (isl.h - (L[3] - L[2]) * k) / 2;
    const P = ([x, y]) => [ox + (x - L[0]) * .9956 * k, oy + (L[3] - y) * k];
    // town projection: the box may stretch a little in height so 12 places fit
    const Q = ([x, y]) => [tray.x + (x - 2700) / 2080 * tray.w, tray.y + (2440 - y) / 1360 * tray.h];
    V = { W, H, P, Q, tray, k };
    const m = k * 100, R = seeded(7), isle = ISLAND.map(P), main = MAINLAND.map(P), town = TOWN.map(Q), sh = max(3, m * .9);
    const s = [];
    s.push(`<defs><linearGradient id="pmSea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7fd0c8"/><stop offset="1" stop-color="#3a9ea4"/></linearGradient><radialGradient id="pmHill" cx=".36" cy=".2" r=".85"><stop stop-color="#a5d37b"/><stop offset=".55" stop-color="#5fa85f"/><stop offset="1" stop-color="#3b8052"/></radialGradient><linearGradient id="pmLand" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#cfe3a0"/><stop offset="1" stop-color="#b5d487"/></linearGradient><clipPath id="pmTray"><rect x="${tray.x}" y="${tray.y}" width="${tw}" height="${th}" rx="20"/></clipPath><filter id="pmBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f1(sh)}"/></filter></defs><rect width="${W}" height="${H}" fill="url(#pmSea)"/>`);
    // small waves
    let wv = ''; for (let i = 0; i < W * H / 9000; i++) { const x = R() * W, y = R() * H; wv += `M${f1(x)} ${f1(y)}q4-4 8 0t8 0`; } s.push(`<path d="${wv}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".28"/>`);
    // land as layered card: shallow water, shadow, thick edge, beach, grass
    const shoal = (d, w) => [5.5, 2.8].map((n) => `<path d="${d}" fill="none" stroke="#c8f3e0" stroke-width="${f1(w * n)}" opacity=".4"/>`).join('');
    const land = (d, w) => `<path d="${d}" transform="translate(${f1(w * .7)} ${f1(w * 1.9)})" fill="#1c0f22" opacity=".28" filter="url(#pmBlur)"/><path d="${d}" transform="translate(0 ${f1(w)})" fill="#b98d5d" stroke="#b98d5d" stroke-width="2"/><path d="${d}" fill="url(#pmLand)" stroke="#f6e3b4" stroke-width="${f1(max(2.5, w * .8))}"/>`;
    const both = [main, isle].map((q) => soft(q, true)); s.push(...both.map((d) => shoal(d, sh)), ...both.map((d) => land(d, sh)));
    for (const q of [JEREJAK, AMAN]) { const d = soft(q.map(P), true); s.push(`<path d="${d}" transform="translate(0 ${f1(sh * .6)})" fill="#b98d5d"/><path d="${d}" fill="#7fbb6c" stroke="#f6e3b4" stroke-width="1.5"/>`); }
    // paddy strips of Balik Pulau, on the flat west side
    for (let y = 3560; y < 4060; y += 85) { const a = P([1935, y]), b = P([2190, y + 25]); s.push(`<path d="${line([a, b])}" stroke="${(y / 85 | 0) % 2 ? '#e6e08c' : '#a4cf72'}" stroke-width="${f1(m * .55)}"/>`); }
    // roads and bridges
    const road = (q, w, c = '#fff6e2') => `<path d="${soft(q, false)}" fill="none" stroke="#8a6a4a" stroke-opacity=".35" stroke-width="${f1(w + 2)}" transform="translate(0 1.2)"/><path d="${soft(q, false)}" fill="none" stroke="${c}" stroke-width="${f1(w)}"/>`;
    const rw = max(2, m * .3);
    s.push(`<path d="${soft(BRIDGE2.map(P), false)}" fill="none" stroke="#fff6e2" stroke-width="${f1(rw)}" stroke-dasharray="${f1(rw * 2.5)} ${f1(rw * 1.8)}" opacity=".5" class="pm-cut"/>`);
    for (const r of ['east', 'north', 'hill']) s.push(road(ROADS[r].map(P), rw));
    // houses and hills share one depth order, back to front
    const items = [];
    for (const [x, y, r] of HILLS) { const [px, py] = P([x, y]), w = r * k * 2.5, h = w * .85; items.push([py, `<ellipse cx="${f1(px + w * .2)}" cy="${f1(py)}" rx="${f1(w * 1.05)}" ry="${f1(w * .28)}" fill="#1c0f22" opacity=".16"/><path d="M${f1(px - w)} ${f1(py)}C${f1(px - w * .75)} ${f1(py - h * .5)} ${f1(px - w * .45)} ${f1(py - h)} ${f1(px)} ${f1(py - h)}S${f1(px + w * .75)} ${f1(py - h * .5)} ${f1(px + w)} ${f1(py)}Q${f1(px)} ${f1(py + w * .32)} ${f1(px - w)} ${f1(py)}Z" fill="url(#pmHill)"/>`]); }
    const hs = max(2.6, m * .52), spots = [[3180, 4020, 3420, 4230, 26], [3000, 4120, 3260, 4330, 14], [2870, 3120, 2990, 3420, 9], [3700, 3650, 3950, 4150, 16], [3850, 4300, 3990, 4600, 7], [2230, 3420, 2330, 3620, 5], [2450, 2850, 2800, 2960, 5], [2950, 4320, 3090, 4560, 6]];
    for (const [a, b, c, d, n] of spots) for (let i = 0; i < n; i++) { const p = P([a + R() * (c - a), b + R() * (d - b)]); if (inside(p, isle) || inside(p, main)) items.push([p[1], house(p[0], p[1], hs * (.85 + R() * .35), ['#d9503a', '#e2683f', '#c9402f'][i % 3])]); }
    for (let i = 0; i < 260; i++) { const p = [R() * W, R() * H]; if (inside(p, isle) || inside(p, main)) items.push([p[1], tree(p[0], p[1], hs * (.35 + R() * .3))]); }
    s.push(items.sort((a, b) => a[0] - b[0]).map((i) => i[1]).join(''));
    // the bridge: deck, shadow, two towers with cables
    const bq = BRIDGE.map(P), bw = max(4, m * .62);
    s.push(`<path d="${soft(bq, false)}" fill="none" stroke="#1c0f22" stroke-width="${f1(bw)}" opacity=".22" transform="translate(2 ${f1(bw * 1.1)})"/><path d="${soft(bq, false)}" fill="none" stroke="#b9a68e" stroke-width="${f1(bw)}" transform="translate(0 2.5)"/><path d="${soft(bq, false)}" fill="none" stroke="#fff6e6" stroke-width="${f1(bw)}"/><path d="${soft(bq, false)}" fill="none" stroke="#e0a94a" stroke-width="1" stroke-dasharray="4 4"/>`);
    for (const x of [3415, 3485]) { const [a, b] = P([x, 3531]), h = m * 2, w = m * 1.4; s.push(`<path d="M${f1(a - w)} ${f1(b)}L${f1(a)} ${f1(b - h)}L${f1(a + w)} ${f1(b)}M${f1(a - w * .5)} ${f1(b)}L${f1(a)} ${f1(b - h)}L${f1(a + w * .5)} ${f1(b)}" fill="none" stroke="#fff6e6" stroke-width="1.2"/><path d="M${f1(a)} ${f1(b + 3)}V${f1(b - h - 1)}" stroke="#e8392b" stroke-width="${f1(max(2.5, m * .3))}"/>`); }
    // ferry and boats
    const boat = (x, y, z, c, cls) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${z})"><g class="${cls}"><ellipse cx="0" cy="5" rx="13" ry="3" fill="#1c0f22" opacity=".18"/><path d="M-12 0h24l-3.5 5h-17z" fill="${c}"/><path d="M-7-5H6v5H-7z" fill="#fff6e6"/><path d="M-5-3.5h2v2h-2zM-1-3.5h2v2h-2zM3-3.5h2v2H3z" fill="#4b7f95"/></g></g>`;
    const sail = (x, y, z) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${z})"><g class="pm-bob"><path d="M-7 0H7L4.5 4h-9z" fill="#c9783f"/><path d="M0-1v-12L7-1z" fill="#fff6e6"/><path d="M-1-1v-9L-6-1z" fill="#ffc93c"/></g></g>`;
    const z = max(.6, m / 13), fq = FERRY.map(P);
    s.push(`<path d="${line(fq)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 5" opacity=".8"/>`, boat(...fq[1], z, '#e0a11c', 'pm-ferry'), sail(...P([1720, 4060]), z), sail(...P([1700, 3150]), z), boat(...P([3330, 2920]), z * .8, '#2b6fb0', 'pm-bob'), side ? sail(...P([3480, 4720]), z) : '');
    // plane at the airport, for people who know
    const [ax, ay] = P([2769, 2971]); s.push(`<g transform="translate(${f1(ax)} ${f1(ay)}) rotate(-50) scale(${f1(z)})"><rect x="-15" y="-3" width="30" height="6" rx="2" fill="#a8a29a"/><path d="M-8 0H8M0-6V6M-7-2.5v5" stroke="#fff" stroke-width="2.2"/></g>`);
    const ls = fs - .5, sea = 'fill="#0f5963" text-anchor="middle"', soil = 'fill="#3e5a2c" text-anchor="middle" class="pm-halo"';
    const [sx, sy] = P([3660, 3515]), [bx, by] = P([3790, 4060]), be = min(bx, W - ls * 3.4);
    s.push(text(...P([2060, 3430]), 'Balik Pulau', ls, soil), text(...P([2790, 3170]), 'Bayan Lepas', ls, soil), text(...P([3490, 3385]), copy.STAGE?.bridge?.en || 'Penang Bridge', ls + .5, `${sea} font-weight="900"`));
    if (!side || bx + 34 < tray.x) s.push(text(be, by, 'Butterworth', ls, soil));
    // start flag at the Perai end of the bridge
    const start = [min(sx, (side ? tray.x : W) - 30), sy];
    // the frame on the island and the light cone up to the tray
    const a = P([3270, 4245]), c = P([3478, 4108]), fr = { x: a[0], y: a[1], w: c[0] - a[0], h: c[1] - a[1] };
    const cone = side ? [[fr.x + fr.w, fr.y], [tray.x + 2, tray.y + 30], [tray.x + 2, tray.y + th - 30], [fr.x + fr.w, fr.y + fr.h]] : [[fr.x, fr.y], [tray.x + 30, tray.y + th - 2], [tray.x + tw - 30, tray.y + th - 2], [fr.x + fr.w, fr.y]];
    s.push(`<path d="${line(cone)}Z" fill="#fff6e6" opacity=".3"/><rect x="${f1(fr.x)}" y="${f1(fr.y)}" width="${f1(fr.w)}" height="${f1(fr.h)}" rx="5" fill="#fff6e6" fill-opacity=".25" stroke="#fff6e6" stroke-width="3"/><g id="pmR1"></g>`);
    s.push(`<g transform="translate(${f1(start[0])} ${f1(start[1])})"><path d="M0 2v-26" stroke="#6b4a2c" stroke-width="3"/><rect x="-27" y="-40" width="54" height="20" rx="10" fill="#e8392b"/><circle r="5" cy="1" fill="#e8392b" stroke="#fff6e6" stroke-width="2.5"/>${text(0, -25.8, 'START', 12, 'fill="#fff" text-anchor="middle" font-weight="900"')}</g>`);
    // George Town tray
    s.push(`<rect x="${tray.x}" y="${tray.y + 7}" width="${tw}" height="${th}" rx="22" fill="#1c0f22" opacity=".3" filter="url(#pmBlur)"/><g clip-path="url(#pmTray)"><rect x="${tray.x}" y="${tray.y}" width="${tw}" height="${th}" fill="url(#pmSea)"/>`);
    const td = soft(town, true); s.push(shoal(td, 6), land(td, 6).replace('fill="url(#pmLand)"', 'fill="#efe2bd"'));
    const segs = Object.entries(STREETS).map(([n, q]) => [n, q.split(' ').map((i) => Q(N[i]))]), step = max(17, tw / 24), hz = step * .33;
    const pad = [0, Q([4230, 2140])]; // green of the Esplanade (Padang)
    s.push(`<ellipse cx="${f1(pad[1][0])}" cy="${f1(pad[1][1])}" rx="${f1(tw * .05)}" ry="${f1(th * .035)}" fill="#a5cf77"/>`);
    s.push('<g id="pmHomes"></g>');
    // jetties on stilts, beside Weld Quay
    for (const [x, y, l] of [[4060, 1235, 170], [4180, 1300, 120], [3930, 1110, 130]]) { const p = Q([x, y]), q = Q([x + l, y - l * .75]); s.push(`<path d="${line([p, q])}" stroke="#7a5534" stroke-width="7"/><path d="${line([p, q])}" stroke="#c99a63" stroke-width="4" stroke-dasharray="3 1.5" class="pm-cut"/>`); }
    for (const [n, q] of segs) s.push(road(q, n[0] === '_' ? 3 : max(6, tw / 62), n[0] === '_' ? '#fbf3df' : '#fffaf0'));
    s.push('<g id="pmNames"></g><g id="pmR2"></g>', boat(...Q([4620, 1420]), max(1, tw / 420), '#e0a11c', 'pm-bob'), `</g><rect x="${tray.x}" y="${tray.y}" width="${tw}" height="${th}" rx="20" fill="none" stroke="#fff6e6" stroke-width="5"/>`);
    s.push(`<g id="pmSticks"></g>`);
    const gt = 'George Town', gw = fs * 8.6 + 10; s.push(`<rect x="${f1(tray.x + tw - gw - 14)}" y="${tray.y + 12}" width="${f1(gw)}" height="${fs + 13}" rx="${(fs + 13) / 2}" fill="#fff6e6"/>`, text(tray.x + tw - 14 - gw / 2, tray.y + 12 + fs + 3.5, gt, fs + 2, 'text-anchor="middle" fill="#2a1c22" font-weight="900"'));
    root.style.setProperty('--keyw', `${isl.w}px`);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s.join('');

    // pins: start on the true spot, then push apart until nothing overlaps
    const boxes = dests.map((d) => { const b = B[d.id], t = !!AT[d.id].t, p = t ? Q(AT[d.id].t) : P(AT[d.id].i), w = b.offsetWidth, h = b.offsetHeight, s0 = big <= 480 && PHONE[d.id], q = s0 ? [tray.x + s0[0] / 100 * tw, tray.y + s0[1] / 100 * th] : p; return { d, b, t, p, w, h, x: 0, y: 0, hx: q[0] - w / 2, hy: q[1] - disc / 2 }; });
    const label = { fixed: 1, t: true, x: tray.x + tw - gw - 16, y: tray.y + 10, w: gw + 4, h: fs + 17 }, flag = { fixed: 1, t: false, x: start[0] - 30, y: start[1] - 42, w: 60, h: 52 };
    // keep a stretch of these streets clear so their names can be read
    const free = [[3930, 1400, 3600, 1600], [3360, 2230, 3230, 1960], [4300, 1810, 4080, 1560], [3860, 1680, 4060, 1570]].flatMap(([a, b, c, d]) => [0, .25, .5, .75, 1].map((t) => { const [x, y] = Q([a + (c - a) * t, b + (d - b) * t]), e = fs * 1.1; return { fixed: 1, t: true, x: x - e / 2, y: y - e / 2, w: e, h: e }; }));
    let all = [...boxes, label, flag]; const solid = all, lim = (o) => { if (o.fixed) return; const r = o.t ? { x: tray.x + 5, y: tray.y + 6, w: tw - 10, h: th - 11 } : { x: 3, y: isl.y + 2, w: isl.w - 6, h: isl.h - 6 }; o.x = max(r.x, min(r.x + r.w - o.w, o.x)); o.y = max(r.y, min(r.y + r.h - o.h, o.y)); };
    let best = [1e9]; const room = big > 480 ? 8 : 3;
    for (const streets of [4, 3, 2, 1, 0]) for (let go = 0; go < (streets ? 4 : 12) && best[0] > 60; go++) {
      if (!go) { if (best[0] < 200) break; best = [1e9]; all = [...solid, ...free.slice(0, streets * 5)]; }
      const lean = [1, 1.5, 2.2, .7][go % 4], j = go < 4 ? 0 : disc * 1.3;
      for (const o of boxes) { o.x = o.hx + (R() - .5) * j; o.y = o.hy + (R() - .5) * j; }
      for (let n = 0; n < 320; n++) {
        if (n < 200) for (const o of boxes) { o.x += (o.hx - o.x) * .03; o.y += (o.hy - o.y) * .03; }
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
          const u = all[i], v = all[j]; if (u.t !== v.t || (u.fixed && v.fixed)) continue;
          const dx = u.x + u.w / 2 - v.x - v.w / 2, dy = u.y + u.h / 2 - v.y - v.h / 2, ex = (u.w + v.w) / 2 + 2 - abs(dx), ey = (u.h + v.h) / 2 + room - abs(dy); if (ex <= 0 || ey <= 0) continue;
          const mx = ex < ey * lean, f = u.fixed || v.fixed ? 1 : .5, q = (mx ? ex * (dx < 0 ? -1 : 1) : ey * (dy < 0 ? -1 : 1)) * f, ax2 = mx ? 'x' : 'y'; if (!u.fixed) u[ax2] += q; if (!v.fixed) v[ax2] -= q;
        }
        boxes.forEach(lim);
      }
      let bad = 0; for (const u of boxes) { bad += hypot(u.x - u.hx, u.y - u.hy) ** 1.5 / 40; for (const v of all) if (v !== u && v.t === u.t) { if (v.p) for (const [k, q] of [[0, 'x'], [1, 'y']]) { const f = u.p[k] - v.p[k], g2 = u[q] - v[q]; if (abs(f) > 14 && f * g2 < 0) bad += 12 + abs(g2) / 2; } if (min(u.x + u.w, v.x + v.w) - max(u.x, v.x) > 1 && min(u.y + u.h, v.y + v.h) - max(u.y, v.y) > 1) bad += 200; } }
      if (bad < best[0]) best = [bad, boxes.map((o) => [o.x, o.y])];
    }
    boxes.forEach((o, i) => { [o.x, o.y] = best[1][i]; });
    let sticks = '';
    for (const o of boxes) { o.b.style.transform = `translate(${f1(o.x)}px,${f1(o.y)}px)`; const cx = o.x + o.w / 2, cy = o.y + disc / 2; o.c = [cx, cy]; o.far = hypot(cx - o.p[0], cy - o.p[1]) > disc * .42; if (o.far) sticks += `<path d="${line([o.p, [cx, cy]])}" stroke="#2a1c22" stroke-opacity=".55" stroke-width="2.5"/><circle cx="${f1(o.p[0])}" cy="${f1(o.p[1])}" r="3.5" fill="#fff6e6" stroke="#2a1c22" stroke-width="2"/>`; }
    svg.querySelector('#pmSticks').innerHTML = sticks; V.boxes = boxes;
    // little houses fill whatever is left
    const taken = solid.filter((o) => o.t);
    let homes = ''; for (let y = tray.y + 8; y < tray.y + th + 8; y += step * .92) for (let x = tray.x + R() * step; x < tray.x + tw; x += step * (R() < .2 ? 2 : 1.05)) {
      const p = [x + (R() - .5) * step * .3, y + (R() - .5) * step * .4], q = [p[0], p[1] - hz * .6]; if (!inside(p, town) || !inside([p[0] + 12, p[1] + 9], town) || !inside([p[0] + 3, p[1] - 14], town)) continue;
      if (hypot(q[0] - pad[1][0], q[1] - pad[1][1]) < tw * .06 || taken.some((o) => q[0] > o.x - hz && q[0] < o.x + o.w + hz && q[1] > o.y - hz && q[1] < o.y + o.h + hz)) continue;
      if (segs.some(([, t]) => t.some((v, i) => t[i + 1] && near(q, [v, t[i + 1]]) < hz + 5))) continue;
      homes += R() < .14 ? tree(p[0], p[1] - hz * .5, hz * .6) : house(p[0], p[1], hz * (.8 + R() * .35), ['#e2937c', '#dd8068', '#e6a48c'][R() * 3 | 0], '#fbf1da');
    }
    svg.querySelector('#pmHomes').innerHTML = homes;
    // street names go where the pins leave room
    const ts = fs - .5, dots = boxes.filter((o) => o.far).map((o) => o.p); let names = '';
    for (const [n, q] of segs.reverse()) {
      if (n[0] === '_') continue; const w = n.length * ts * .5 + 6; let best = [1e9]; // centre, then slide along the street
      for (let i = 0; i < q.length - 1; i++) for (let t = 0; t <= 1; t += .125) for (const off of [0, 1, -1, 1.7, -1.7].map((v) => v * ts)) {
        const [a0, a1] = [q[i], q[i + 1]]; let an = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]); if (an > 1.6) an -= Math.PI; if (an < -1.6) an += Math.PI;
        const x = a0[0] + (a1[0] - a0[0]) * t - sin(an) * off, y = a0[1] + (a1[1] - a0[1]) * t + cos(an) * off; let bad = abs(off) * .08;
        for (let e = -1; e <= 1.01; e += .2) { const X = x + cos(an) * w / 2 * e, Y = y + sin(an) * w / 2 * e; if (X < tray.x + 8 || X > tray.x + tw - 8 || Y < tray.y + 8 || Y > tray.y + th - 8) bad += 9; for (const o of taken) if (X > o.x - 3 && X < o.x + o.w + 3 && Y > o.y - ts * .5 && Y < o.y + o.h + ts * .5) bad += 1; for (const o of dots) if (hypot(X - o[0], Y - o[1]) < ts * 1.1) bad += 1; }
        if (bad < best[0]) best = [bad, x, y, an, w];
      }
      const [, x, y, an, bw2] = best; for (let e = -1; e <= 1.01; e += .2) dots.push([x + cos(an) * bw2 / 2 * e, y + sin(an) * bw2 / 2 * e]);
      names += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(an * 57.296)})" data-hit="${f1(best[0])}">${text(0, ts * .36, n, ts, 'text-anchor="middle" class="pm-st"')}</g>`;
    }
    svg.querySelector('#pmNames').innerHTML = names;
    if (active) drawRoute(active, true);
  }

  function drawRoute(id, now) {
    cancelAnimationFrame(raf); finish?.(); finish = null; const g1 = svg.querySelector('#pmR1'), g2 = svg.querySelector('#pmR2'); if (!g1) return Promise.resolve();
    g1.innerHTML = g2.innerHTML = ''; const at = AT[id]; if (!at) return Promise.resolve();
    const { P, Q } = V, over = BRIDGE.slice().reverse().filter((p) => p[0] <= 3680), legs = [];
    if (at.t) legs.push([g1, [...over, ...ROADS.east].map(P)], [g2, [...streetRoute('w7', at.n), at.t].map(Q)]);
    else { const r = at.road.flatMap((n, i) => (i < at.road.length - 1 && n !== 'hill' ? ROADS[n] : n === 'hill' && at.road.length > 1 ? cut(ROADS.hill, [2790, 4020]) : cut(ROADS[n], at.i))); legs.push([g1, [...over, ...r, at.i].map(P)]); }
    const parts = legs.map(([g, q], i) => {
      const d = soft(q, false), w = g === g2 ? 6 : 5;
      g.innerHTML = `<mask id="pmM${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${V.W}" height="${V.H}"><path d="${d}" fill="none" stroke="#fff" stroke-width="${w + 6}" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="1.05"/></mask><g mask="url(#pmM${i})"><path d="${d}" fill="none" stroke="#fff6e6" stroke-width="${w + 4}"/><path d="${d}" fill="none" stroke="#e8392b" stroke-width="${w - 1}" stroke-dasharray="7 7"/></g><g class="pm-car" visibility="hidden"><ellipse cy="5" rx="8" ry="3" fill="#1c0f22" opacity=".25"/><path d="M-8 3v-4l4-1 2-4h6l2.5 4 2.5 1v4z" fill="#e8392b"/><path d="M-2-2l1.3-2.7h4L5-2z" fill="#d9f1f5"/><circle cx="-4.5" cy="3.5" r="2.2" fill="#2a262c"/><circle cx="5" cy="3.5" r="2.2" fill="#2a262c"/></g>`;
      return { m: g.querySelector('mask path'), p: g.querySelector('mask path'), car: g.querySelector('.pm-car') };
    });
    const set = (i, t) => { const o = parts[i], n = o.p.getTotalLength(), a = o.p.getPointAtLength(n * t), b = o.p.getPointAtLength(max(0, n * t - 3)); o.m.setAttribute('stroke-dashoffset', 1 - t); o.car.setAttribute('visibility', t > 0 && t < 1 ? 'visible' : 'hidden'); o.car.setAttribute('transform', `translate(${f1(a.x)} ${f1(a.y - 4)}) scale(${a.x < b.x ? -1.15 : 1.15} 1.15)`); };
    if (now || still.matches) { parts.forEach((_, i) => set(i, 1)); return Promise.resolve(); }
    return new Promise((ok) => {
      finish = ok; let t0 = 0; const dur = parts.length > 1 ? [1000, 900] : [1600];
      const tick = (t) => { t0 ||= t; let e = t - t0, i = 0; while (i < parts.length && e >= dur[i]) { set(i, 1); e -= dur[i++]; } if (i >= parts.length) { finish = null; ok(); return; } const u = e / dur[i]; set(i, u * u * (3 - 2 * u)); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    });
  }

  function tell(s) { say.textContent = s; say.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove('on'), 2200); }
  function pick(id) {
    const b = B[id]; if (!S.unlocked.includes(id)) {
      const i = dests.findIndex((d) => d.id === id), before = dests.find((d, j) => j < i && S.unlocked.includes(d.id) && !S.visited.includes(d.id)) || dests[max(0, i - 1)];
      b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); tell((U.lockedPlace || 'Reach {place} first').replace('{place}', name(before.id))); return;
    }
    S.current = id; paint(); S.onPick?.(id);
  }
  const click = (e) => { const b = e.target.closest('.pm-pin'); if (b) pick(b.dataset.id); };
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const key = (e) => {
    const b = e.target.closest?.('.pm-pin'); if (!b || !V) return;
    if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); return; } // the button itself makes the click
    const v = DIR[e.key]; if (!v) return; e.preventDefault(); e.stopPropagation();
    const me = V.boxes.find((o) => o.b === b); let best = null, cost = 1e9;
    for (const o of V.boxes) { const dx = o.c[0] - me.c[0], dy = o.c[1] - me.c[1], f = dx * v[0] + dy * v[1], s = abs(dx * v[1]) + abs(dy * v[0]); if (o !== me && f > 6 && f + s * 2.2 < cost) { cost = f + s * 2.2; best = o; } }
    if (best) { for (const o of V.boxes) o.b.tabIndex = -1; best.b.tabIndex = 0; best.b.focus(); }
  };
  pins.addEventListener('click', click); pins.addEventListener('keydown', key);
  paint(); layout();
  const ro = new ResizeObserver(() => { if (!V || V.W !== root.clientWidth || V.h0 !== root.clientHeight) { layout(); if (V) V.h0 = root.clientHeight; } }); ro.observe(root);
  if (document.fonts?.status === 'loading') document.fonts.ready.then(() => { if (root.isConnected) layout(); });

  return {
    update(state = {}) { const old = S.unlocked; S = { ...S, ...state }; if (state.current !== undefined && state.current !== active) { active = null; drawRoute(null); } paint(state.unlocked ? S.unlocked.filter((id) => !old.includes(id)) : []); },
    route(id) { active = id; return drawRoute(id); },
    destroy() { cancelAnimationFrame(raf); finish?.(); clearTimeout(sayT); timers.forEach(clearTimeout); ro.disconnect(); root.remove(); },
  };
}
