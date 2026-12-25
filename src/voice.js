// Stall talk in Penang Hokkien, made from nothing: a buzzing throat, four moving mouth shapes and some hiss for the consonants.
// No recordings and no voice files. Words come from docs/penang-lang.md; tones are the usual Penang ones, with the change a word goes through mid-phrase.
// Vowel = the first three resonances of a grown man's mouth, in Hz. A woman's are scaled up.
const V = { a: [760, 1280, 2550], i: [290, 2250, 3000], u: [330, 800, 2350], o: [470, 860, 2450], e: [440, 2000, 2650], N: [280, 1150, 2350], '@': [500, 1400, 2500] };
// How a syllable starts: [burst hiss Hz, burst length, breath after it, voiced hum before it, second-resonance starting point]
const C = { p: [700, 0.008, 0, 0, 850], ph: [900, 0.012, 0.05, 0, 850], t: [3600, 0.01, 0, 0, 1750], th: [3600, 0.012, 0.055, 0, 1750], k: [1700, 0.016, 0, 0, 2000], kh: [1700, 0.018, 0.055, 0, 2000], c: [3300, 0.045, 0, 0, 1900], s: [4300, 0.1, 0, 0, 1700], h: [1300, 0, 0.07, 0, 0], b: [500, 0.004, 0, 0.045, 800], l: [0, 0, 0, 0.05, 1350], m: [0, 0, 0, 0.065, 900], n: [0, 0, 0, 0.06, 1600], '': [0, 0, 0, 0, 0] };
// Pitch from start to end, in semitones around the speaker's own middle
const TONE = { hi: [4, 4], mid: [1.5, 1.2], low: [-1, -4], fall: [6, -1], rise: [-2.5, 3.5], pop: [5, 4], stop: [0, -2], ask: [-3, 1] };
// syllable: "onset vowels coda tone [length]". Coda m/n/g hums through the nose, a final p/t/k/q cuts off short.
export const SAY = {
  lai: 'l ai - mid .16|l ai - mid .16|l ai - rise .42', // come, come, come
  eaten: 'c ia q stop .13|p a - hi .2|b ue - ask .4', // ciak pa boey?
  want: 'l u - hi .15|- ai - fall .2|h a - low .1|m i k pop .2', // lu ai hamik?
  kopi: 'k o - mid .13|p i - mid .12|- o - hi .24|k o - mid .13|s o g mid .16|p e g hi .4', // kopi-o kosong peng
  kau: 'k o - mid .13|p i - mid .12|- o - hi .26|k au - rise .4', // kopi-o kau
  wait: 't a n fall .22|- a - low .22|t a n fall .24|- a - low .3', // tan ah, tan ah
  much: 'k u - hi .1|- i - hi .12|l u - hi .1|- i - hi .28', // kui lui?
  dear: 'th ai - fall .22|k ui - low .38', // thai kui!
  less: '- e - low .13|k ia m hi .22|b o - rise .36', // e kiam boh?
  tasty: 'c i n hi .24|h o - hi .17|c ia q stop .26', // cin ho ciak!
  bill: 's iu - mid .2|l ui - hi .4', // siu lui!
  thanks: 'k a m hi .22|s ia - low .3|- a - low .26', // kam siah ah
};
// Who is talking: middle pitch, mouth size, breathiness, pace
export const WHO = { auntie: [225, 1.17, 0.05, 0.95], uncle: [118, 1, 0.03, 1.05], ahso: [262, 1.2, 0.07, 0.86], ahpek: [138, 1.03, 0.09, 1.12] };
const mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function speak(line, who = 'auntie', rate = 16000) { // -> Float32Array, peak 0.9
  const [f0, size, breath, pace] = WHO[who], syl = SAY[line].split('|').map((s) => { const [on, vow, coda, tone, len] = s.split(' '); return { on: on === '-' ? '' : on, vow, coda: coda === '-' ? '' : coda, tone: TONE[tone], len: +len * pace }; });
  const seg = []; let t = 0.02;
  for (const s of syl) { const c = C[s.on], stop = c[0] && s.on !== 's' && s.on !== 'b' ? 0.035 : 0, a = t + stop, v = a + c[1] + c[2] + c[3]; const hum = 'mng'.includes(s.coda) && s.coda ? 0.09 : 0; seg.push({ ...s, c, a, v, e: v + s.len, end: v + s.len + hum, hum }); t = v + s.len + hum + (/[ptkq]/.test(s.coda) ? 0.04 : 0); }
  const n = Math.ceil((t + 0.12) * rate), out = new Float32Array(n), y = new Float64Array(10); let ph = 0, k = 0, seed = 7, low = 0, prev = 0, nz1 = 0, nz2 = 0, F = [500, 1400, 2500], av = 0, ah = 0, af = 0, ff = 2000, nose = 0, p0 = f0, co = null, last = 0;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
  for (let i = 0; i < n; i++) {
    const at = i / rate;
    if (i % 40 === 0) { // every 2.5 ms: where the mouth is now
      while (k < seg.length - 1 && at >= seg[k + 1].a - 0.012) k++;
      const s = seg[k], u = Math.max(0, Math.min(1, (at - s.v) / s.len)), vs = [...s.vow].map((q) => V[q]); let T;
      if (vs.length === 1) T = vs[0]; else { const w = 'iu'.includes(s.vow[0]) ? ease((u - 0.05) / 0.4) : ease((u - 0.3) / 0.5); T = vs[0].map((q, j) => mix(q, vs[1][j], w)); }
      const on = at < s.v ? 0 : 1; let want = T, hold = 0;
      if (!on) want = s.c[4] ? [300, s.c[4], 2500] : T; else if (s.c[4] && at < s.v + 0.05) { const w = ease((at - s.v) / 0.05); want = [mix(330, T[0], w), mix(s.c[4], T[1], w), T[2]]; }
      if (s.hum && at > s.e - 0.05) { const w = ease((at - s.e + 0.05) / 0.07), N = [270, s.coda === 'm' ? 1000 : s.coda === 'n' ? 1550 : 1950, 2400]; want = want.map((q, j) => mix(q, N[j], w)); hold = w; }
      const g = at < 0.02 ? 1 : 0.3; F = F.map((q, j) => mix(q, want[j], g)); nose += ((hold || (!on && 'mn'.includes(s.on) && s.on ? 1 : 0)) - nose) * 0.35;
      const hush = /[ptkq]/.test(s.coda) ? 0.012 : 0.05, level = at >= s.v ? Math.min(1, (at - s.v) / 0.018 + (s.c[3] ? 0.6 : 0)) * Math.max(0, Math.min(1, (s.end - at) / hush)) * mix(1, 0.72, u) : at >= s.a + s.c[1] && s.c[3] ? 0.5 : 0;
      av += (level - av) * 0.45; const burst = at >= s.a && at < s.a + s.c[1], puff = at >= s.a + s.c[1] && at < s.v && s.c[2] > 0; af = burst ? (s.on === 's' ? 0.32 : s.on === 'c' ? 0.45 : 0.6) : af * 0.5; ff = s.c[0] || ff; ah += ((puff ? 0.55 : breath * av) - ah) * 0.5;
      const semi = mix(s.tone[0], s.tone[1], ease(u)) + (k === seg.length - 1 ? 0.4 : 0) - at * 0.9; p0 += (f0 * 2 ** (semi / 12) * (1 + 0.012 * Math.sin(at * 34)) - p0) * (at < 0.05 ? 1 : 0.16);
      const B = [70 + nose * 60, 95 + nose * 110, 150, 260], R = [...F, 3500]; co = R.map((f, j) => { const w = Math.exp(-Math.PI * B[j] / rate), b = 2 * w * Math.cos(2 * Math.PI * Math.min(f * size, rate * 0.47) / rate); return [1 - b + w * w, b, -w * w]; });
      const w = Math.exp(-Math.PI * 900 / rate); co[4] = [1 - w, 2 * w * Math.cos(2 * Math.PI * Math.min(ff, rate * 0.45) / rate), -w * w];
    }
    ph += p0 / rate; if (ph >= 1) ph -= 1; // throat: opens slowly, shuts fast, then rests
    const open = 0.6, g = ph < open ? (ph / open) ** 2 * (1 - ph / open) * 6.75 : 0, src = g - prev; prev = g; const w = rnd(); low += (w - low) * 0.5;
    let x = src * 5.5 * av + low * 0.16 * ah * (0.6 + g * 0.5);
    for (let j = 0; j < 4; j++) { const [A, b, c] = co[j], v = A * x + b * y[j * 2] + c * y[j * 2 + 1]; y[j * 2 + 1] = y[j * 2]; y[j * 2] = v; x = v; }
    const [A, b, c] = co[4], f = A * w * af + b * nz1 + c * nz2; nz2 = nz1; nz1 = f; const z = x - 0.72 * last; last = x; out[i] = z + f * 0.05;
  }
  let max = 0; for (const v of out) max = Math.max(max, Math.abs(v)); for (let i = 0; i < n; i++) out[i] = out[i] / (max || 1) * 0.9 * Math.min(1, (n - i) / 400); return out;
}

// One visit to a stall: [line, speaker, seconds in, how loud, left or right]. The last ones in each list are other tables, further back.
export const VISIT = [
  { in: [['lai', 'auntie', 0, 1, -0.4], ['eaten', 'auntie', 1.15, 1, -0.4]], eat: [['kopi', 'ahpek', 0.25, 0.9, 0.3], ['tasty', 'uncle', 1.5, 0.4, 0.9], ['thanks', 'ahso', 0.8, 0.3, -0.9]], go: [['thanks', 'auntie', 0, 1, -0.4]] },
  { in: [['eaten', 'uncle', 0, 1, -0.4], ['lai', 'uncle', 1.2, 1, -0.4]], eat: [['kau', 'ahso', 0.2, 0.9, 0.3], ['wait', 'uncle', 1.4, 0.95, -0.4], ['much', 'ahpek', 0.9, 0.35, 0.9]], go: [['thanks', 'uncle', 0, 1, -0.4]] },
  { in: [['lai', 'ahso', 0, 1, -0.4], ['want', 'ahso', 1, 1, -0.4]], eat: [['much', 'ahpek', 0.15, 0.9, 0.3], ['dear', 'ahpek', 0.95, 0.9, 0.3], ['less', 'ahpek', 1.85, 0.9, 0.3], ['kopi', 'uncle', 0.6, 0.3, -0.9]], go: [['bill', 'ahso', 0, 1, -0.4]] },
];
