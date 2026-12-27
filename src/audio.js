// Penang Drift audio: everything is synthesised with WebAudio, no files. Sources and copyright notes: docs/audio.md
// Notation: "G4.6" = note G4 for 6 sixteenths, "-.4" = rest, "~G4.6" = slide in from the previous note, "|" = bar line (16 sixteenths).

// 望春風 (Teng Yu-hsien, 1933; composer died 1944): full 16-bar melody, original rhythm.
const WIND = `G4.6 G4.2 A4.4 C5.4|D5.4 C5.2 D5.2 ~E5.8|G5.6 E5.2 E5.2 D5.2 C5.4|~D5.12 -.4
|E5.6 G5.2 G5.4 E5.2 G5.2|C5.6 D5.2 ~D5.8|G4.6 ~E5.2 E5.4 D5.4|~C5.12 -.4
|D5.6 D5.2 E5.4 D5.2 C5.2|A4.4 G4.2 A4.2 ~C5.8|A4.6 C5.2 D5.4 E5.4|~G5.12 -.4
|G5.6 G5.2 ~A5.4 G5.2 E5.2|E5.4 D5.2 C5.2 ~A4.8|G4.6 ~E5.2 E5.4 D5.4|~C5.12 -.4`;
const WIND_CH = 'C|C|C|G|C|G|G|C|G|F|Am|G|C|Am|G|C';
const flat = (s) => s.replace(/\s*\n\s*/g, '').split('|');
const join2 = (b) => b.reduce((o, x, i) => { if (i % 2) o[o.length - 1] += ' ' + x; else o.push(x); return o; }, []).join('|');
// Original tunes for this game. ANTHEM: loud koh-tai party song with gaps to clap in. FIGHT: minor-key never-give-up song. TIPSY: slow heartbreak ballad.
const ANTHEM = ['G5.2 G5.2 E5.2 G5.2 -.2 A5.2 ~G5.4|E5.2 E5.2 C5.2 E5.2 -.2 D5.2 ~C5.4|A4.2 C5.2 D5.2 ~F5.4 E5.2 D5.2 C5.2|~D5.6 -.2 G4.2 A4.2 B4.2 D5.2|G5.2 G5.2 E5.2 G5.2 -.2 A5.2 ~G5.4|E5.2 E5.2 G5.2 A5.2 -.2 C6.2 ~A5.4|A5.3 G5.3 E5.2 D5.2 E5.2 G5.4|~C5.10 -.6', 'C|Am|F|G|C|Am|F G|C'];
const ANTHEM_V = ['A4.3 C5.3 E5.2 ~D5.4 C5.4|B4.3 D5.3 E5.2 ~G4.8|A4.4 A4.2 C5.2 ~F5.4 E5.4|~D5.12 -.4|C5.3 E5.3 A5.2 ~G5.4 E5.4|F5.3 E5.3 D5.2 ~C5.8|D5.2 E5.2 F5.2 A5.2 ~G5.4 F5.4|~G5.8 -.2 D5.2 E5.2 F5.2', 'Am|Em|F|G|Am|F|Dm|G'];
const ANTHEM_C = ['E5.6 F5.2 ~G5.8|A5.4 G5.2 F5.2 ~E5.8|F5.6 G5.2 ~A5.4 C6.4|~B5.8 G5.4 -.4|C6.4 A5.2 G5.2 ~E5.8|A5.3 G5.3 F5.2 ~D5.8|F5.2 F5.2 E5.2 D5.2 F5.2 A5.2 ~G5.4|G5.2 -.2 G5.2 -.2 G5.2 A5.2 B5.2 -.2', 'C|C|F|G|Am|Dm|Dm G|G'];
const FIGHT = ['A4.2 E5.4 E5.2 ~F5.4 E5.2 D5.2|~C5.6 D5.2 E5.2 C5.2 ~A4.4|D5.2 A5.4 A5.2 ~G5.4 F5.2 E5.2|~E5.12 -.4|A4.2 E5.4 E5.2 ~A5.4 G5.2 E5.2|~F5.6 E5.2 D5.2 E5.2 ~C5.4|D5.3 E5.3 F5.2 ~E5.4 G#4.2 B4.2|~A4.12 -.4', 'Am|F|Dm|E|Am|F|Dm E|Am'];
const FIGHT_L = ['E5.4 ~G5.6 E5.2 D5.2 C5.2|~D5.6 B4.2 D5.2 G5.2 ~D5.4|C5.2 D5.2 E5.4 ~A5.6 G5.2|~G5.4 E5.8 -.4|A5.4 ~C6.6 A5.2 G5.2 F5.2|~G5.6 D5.2 G5.2 A5.2 ~B5.4|A5.3 F5.3 D5.2 F5.4 E5.4|~E5.8 -.2 E5.2 F5.2 G#5.2', 'C|G|Am|Em|F|G|Dm|E'];
const FIGHT_R = ['A5.1 A5.1 E5.2 A5.1 A5.1 E5.2 G5.2 E5.2 D5.2 C5.2|F5.1 F5.1 C5.2 F5.1 F5.1 C5.2 E5.2 D5.2 C5.2 A4.2|D5.3 D5.3 G5.2 ~B5.4 A5.2 G5.2|~G#5.4 E5.4 B4.4 E5.4|A5.1 A5.1 E5.2 A5.1 A5.1 E5.2 G5.2 E5.2 D5.2 C5.2|A4.2 C5.2 F5.2 A5.2 G5.2 F5.2 E5.2 C5.2|D5.2 F5.2 ~A5.4 F5.2 E5.2 D5.4|E5.2 E5.2 E5.2 -.2 ~E5.4 -.4', 'Am|F|G|E|Am|F|Dm|E'];
const TIPSY = ['A4.2 ~D5.6 F5.2 E5.2 D5.4|~A#4.10 -.2 A4.2 G4.2|G4.2 ~C5.6 E5.2 D5.2 C5.4|~A4.12 -.4|D5.2 ~F5.6 G5.2 F5.2 D5.4|~D5.4 A#4.4 ~G4.6 -.2|A4.4 C#5.4 E5.4 ~G5.4|~E5.10 -.6', 'Dm|Gm|C|F|A#|Gm|A|A'];
const TIPSY_C = ['~A5.6 G5.2 F5.4 C5.4|~G5.8 E5.6 -.2|F5.2 E5.2 D5.4 ~A5.8|~F5.12 -.4|A#5.4 A5.2 G5.2 ~G5.4 D5.4|~F5.6 E5.2 ~D5.8|E5.4 F5.2 E5.2 C#5.4 A4.4|~D5.12 -.4', 'F|C|Dm|A#|Gm|Dm|A|Dm'];

// tr = key change in semitones, key = home note of its happy five-note scale before tr (0 = C; A minor shares C's notes, D minor F's), vib = vibrato depth in cents, lv = level, matched by measured loudness (test/audio.mjs --render prints it).
export const TRACKS = {
  menu: { bpm: 139, lv: 1, bass: 'bounce', drum: 'party', arp: 2, parts: [ANTHEM, ANTHEM_V, ANTHEM, ANTHEM_C] },
  easy: { bpm: 145, lv: 1, tr: -3, bass: 'euro', drum: 'party', arp: 2, parts: [ANTHEM, ANTHEM_C, ANTHEM, ANTHEM_V] },
  map: { bpm: 114, lv: 1, bass: 'getai', drum: 'getai', arp: 2, parts: [[WIND, WIND_CH], [
    'A4.4 C5.4 ~E5.6 D5.2|C5.4 A4.4 ~A4.8|G4.4 C5.4 E5.4 G5.4|~D5.12 -.4|E5.4 E5.2 G5.2 ~A5.4 G5.4|A5.6 G5.2 E5.4 C5.4|D5.2 E5.2 ~G5.4 E5.4 D5.4|~D5.6 C5.2 A4.4 G4.4',
    'Am|F|C|G|Am|F|G|G']] },
  mid: { bpm: 152, lv: 1, bass: 'bounce', drum: 'pop', arp: 2, parts: [FIGHT, FIGHT_L, FIGHT] },
  hard: { bpm: 169, lv: 1, tr: 2, bass: 'euro', drum: 'euro', arp: 1, parts: [FIGHT, FIGHT_L, FIGHT_R] },
  siao: { bpm: 194, lv: 1, tr: 3, bass: 'euro', drum: 'siao', arp: 1, parts: [FIGHT_R, FIGHT, FIGHT_R, FIGHT_L] },
  over: { bpm: 79, lv: 1, key: 5, vib: 36, bass: 'slow', drum: 'slow', arp: 2, parts: [TIPSY, TIPSY_C] },
};
import { speak, VISIT } from './voice.js';
export const SOUNDS = ['horn', 'move', 'coin', 'kopi', 'tri', 'read', 'bump', 'crash', 'gostan', 'rev', 'beep', 'blink', 'stage', 'click', 'newbest', 'caught', 'motor', 'screech', 'eat', 'low', 'turbo', 'superhorn', 'door', 'win', 'signal', 'oi', 'wasted',
  'crash_light', 'crash_side', 'crash_full', 'door_open', 'seat', 'seatbelt', 'engine_start', 'wok', 'cup', 'cheer', 'map_pick', 'unlock', 'page', 'rough', 'stall_in', 'stall_eat', 'stall_go',
  'coin_big', 'rush', 'rush_end', 'hungry', 'skipped', 'buy', 'broke', 'count', 'fly', 'fly_by'];
export const TIMES = ['morning', 'noon', 'evening', 'night'];
export const ZONES = ['armenian', 'pantai', 'weld', 'bridge', 'penang', 'chulia', 'gurney', 'airitam', 'bayan', 'balik', 'ferringhi', 'hill'];

const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const midi = (n) => PC[n.slice(0, -1)] + 12 * (+n.slice(-1) + 1);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp01 = (x) => Math.max(0, Math.min(1, +x || 0));
const PENTA = [0, 2, 4, 7, 9];
const penta = (i) => 12 * Math.floor(i / 5) + PENTA[i % 5];
// 16-step patterns. Bass: 1 root, 8 octave up, 5 fifth. Drums: kick, snare, hat, wood block (the "tok tok" mee seller's bamboo).
const BASS = { getai: '1..15...1..15.8.', bounce: '1..1..5.1..1..8.', euro: '..1.8.1...1.8.1.', slow: '1.......5.....5.' };
const DRUM = {
  getai: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.xxx.x.x.xx', w: 'x...x...x...x.x.' }, // cha-cha, the keyboard-man's favourite button
  party: { k: 'x...x...x...x...', s: '....x.......x.x.', h: '..x...x...x...x.', w: 'x..x..x...x.x...' },
  pop: { k: 'x.......x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', w: '......x..x....x.' },
  euro: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', w: '...x..x....x..x.' },
  siao: { k: 'x...x...x...x.x.', s: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx', w: '..x..x....x..x..' },
  slow: { k: 'x.........x.....', s: '........x.......', h: '....x.......x...', w: '................' },
};

export function compile(name) {
  const T = TRACKS[name], tr = T.tr || 0, notes = [], chords = [];
  let bar = 0;
  for (const [mel, ch] of T.parts) {
    const mb = flat(mel), cb = flat(ch);
    if (mb.length !== cb.length) throw new Error(`${name}: ${mb.length} melody bars, ${cb.length} chord bars`);
    mb.forEach((b, i) => {
      let p = 0;
      for (const tok of b.trim().split(/\s+/)) {
        const [, sl, n, d] = tok.match(/^(~?)([A-G]#?\d|-)\.(\d+)$/) || [];
        if (!d) throw new Error(`${name}: bad token ${tok}`);
        if (n !== '-') notes.push({ at: bar * 16 + p, len: +d, m: midi(n) + tr, slide: !!sl });
        p += +d;
      }
      if (p !== 16) throw new Error(`${name}: bar ${bar + 1} has ${p} steps`);
      const cs = cb[i].split(' ').map((c) => { const min = c.endsWith('m'), r = (PC[c.replace('m', '')] + tr + 12) % 12; return { r, t: [r, r + (min ? 3 : 4), r + 7] }; });
      chords.push([cs[0], cs[1] || cs[0]]);
      bar++;
    });
  }
  const by = new Map(notes.map((n, i) => [n.at, { ...n, prev: notes[(i + notes.length - 1) % notes.length].m }]));
  return { name, ...T, bars: bar, steps: bar * 16, notes, by, chords };
}

const AHEAD = 0.12, TICK = 25, CAP = 22;

// `test` = { ctx, manual } lets the checks inject a fake or offline context and drive the clock.
export function createAudio(test = {}) {
  let ctx = test.ctx || null, ready = false, wanted = null, cur = null, timer = 0, inten = 0.4, hidden = false;
  let master, sfx, dst, duck, tone, echo, noiseBuf, pulse, chime, amb = null, zone = null, eng = null, engAt = -1, engV = -1;
  let street, sky = null, tod = null, road = null, roadAt = 0, worldAt = -9, trafficAt = -9;
  let hush, sirenOn = false, sir = null;
  let coinN = 0, coinT = -9, loudT = -9, rushOn = false, gut = null, gutAt = -9;
  const last = {}, voices = [], songs = {};
  const now = () => ctx.currentTime;
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };

  // ---- voices -------------------------------------------------------------
  const liveAt = (t) => { let n = 0; for (const v of voices) if (v.a <= t && v.b > t) n++; return n; };
  function run(src, t, end, chain, off) {
    const v = { a: t, b: end }, o = off === undefined ? [t] : [t, off], owner = dst; voices.push(v);
    if (owner && owner.left !== undefined) owner.left++;
    src.onended = () => {
      const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1);
      for (const n of [src, ...chain]) try { n.disconnect(); } catch { /* already gone */ }
      if (owner && owner.left !== undefined && --owner.left === 0) for (const n of owner.nodes) n.disconnect();
    };
    src.start(...o); src.stop(end);
  }
  // One effect tone: attack a, optional hold, then exponential fall over d. f may glide to f2, vib wobbles in cents.
  function beep({ w = 'square', f, f2, hop, t = 0, d = 0.15, v = 0.2, a = 0.004, hold = 0, lp = 0, vib = 0 }) {
    const t0 = now() + t, o = ctx.createOscillator(), g = ctx.createGain(), chain = [g], len = Math.max(d, a + hold + 0.02);
    if (typeof w === 'string') o.type = w; else o.setPeriodicWave(w);
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    if (hop) o.frequency.setValueAtTime(hop, t0 + 0.035); // two notes from one voice
    if (vib) { o.detune.setValueAtTime(0, t0); for (let i = 1; i * 0.03 < d; i++) o.detune.linearRampToValueAtTime((i % 2 ? vib : -vib) * (1 - (i * 0.03) / d), t0 + i * 0.03); }
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a);
    if (hold) g.gain.setValueAtTime(v, t0 + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + len);
    if (lp) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); q.connect(g); chain.push(q); } else o.connect(g);
    g.connect(dst); run(o, t0, t0 + len + 0.02, chain);
  }
  function hiss({ t = 0, at, d = 0.15, v = 0.2, a = 0.002, type = 'bandpass', f = 2000, f2, q = 1, out = dst }) {
    const t0 = at === undefined ? now() + t : at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t0);
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    s.connect(b); b.connect(g); g.connect(out); run(s, t0, t0 + d + 0.02, [b, g], (t0 * 7.3) % 0.9);
  }
  function duckTo(v, secs, bus = duck) {
    const t = now(), p = bus.gain; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.015); p.setTargetAtTime(1, t + secs, 0.18);
  }

  // ---- music --------------------------------------------------------------
  function mnote(P, t, d, m, v, w, out, { slide, vib, a = 0.006, rel = 0.75 } = {}) {
    if (liveAt(t) >= CAP - 6) return; // always leave room for effects
    const o = ctx.createOscillator(), g = ctx.createGain(), chain = [g], f = hz(m);
    if (typeof w === 'string') o.type = w; else o.setPeriodicWave(w);
    if (slide !== undefined) { // the Hokkien-ballad bend: lean in from the last note (at most 3 semitones away)
      o.frequency.setValueAtTime(hz(m + Math.max(-3, Math.min(3, slide - m || -1))), t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.09, d * 0.4));
    } else o.frequency.setValueAtTime(f, t);
    if (vib && d > 0.32) { // singer's vibrato: arrives late, then widens
      const k = ctx.createGain(); k.gain.setValueAtTime(0, t + 0.12); k.gain.linearRampToValueAtTime(vib, t + 0.3); P.lfo.connect(k); k.connect(o.detune);
      chain.push(k, { disconnect: () => P.lfo.disconnect(k) });
    }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.linearRampToValueAtTime(v * rel, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g); g.connect(out); run(o, t, t + d + 0.01, chain);
  }
  function thump(t, v, f, f2, d, out) { // kick, wood block
    if (liveAt(t) >= CAP - 5) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.6);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g); g.connect(out); run(o, t, t + d + 0.02, [g]);
  }
  const layers = (i) => ({ arp: 0.25 + 0.75 * Math.min(1, i / 0.5), hat: clamp01((i - 0.1) / 0.4), harm: clamp01((i - 0.45) / 0.4) });
  const cutoff = (i) => 2600 + 6400 * i;
  function step(P, s, t) {
    const T = P.T, sp = P.sp, i = s % T.steps, b = Math.floor(i / 16), q = i % 16, ch = T.chords[b][q < 8 ? 0 : 1], L = layers(inten);
    const n = T.by.get(i), pass = Math.floor(s / T.steps);
    if (n) {
      const d = n.len * sp * (n.len <= 2 ? 0.86 : 0.95);
      mnote(P, t, d, n.m, 0.2, pulse, P.lead, { slide: n.slide ? n.prev : undefined, vib: T.vib || 22 });
      if (L.harm > 0.02 && n.len > 1) { // harmony: nearest chord tone at least a third below
        let h = n.m - 3; while (!ch.t.some((x) => (x - h) % 12 === 0)) h--;
        mnote(P, t, d, h, 0.085, 'square', P.harm);
      }
    }
    const bs = BASS[T.bass][q];
    if (bs !== '.') {
      const r = 40 + ((ch.r + 8) % 12); // E2..D#3: high enough for phone speakers
      mnote(P, t, sp * (T.bass === 'slow' ? 5 : 1.7), r + (bs === '8' ? 12 : bs === '5' ? 7 : 0), 0.21, 'sawtooth', P.bass, { rel: 0.5 });
    }
    if (q % T.arp === 0) { // cheap-keyboard arpeggio; the pattern flips on the second time round
      const k = (q / T.arp) % 4, idx = pass % 2 ? 3 - k : k;
      mnote(P, t, sp * T.arp * 0.7, 60 + (idx === 3 ? ch.t[0] + 12 : ch.t[idx]), 0.055, 'square', P.arp, { rel: 0.3 });
    }
    if (rushOn && q % 2 === 0) mnote(P, t, sp * 1.7, 84 + ch.t[[0, 1, 2, 1][(q / 2) % 4]] - (ch.t[0] > 6 ? 12 : 0), 0.06, 'triangle', P.glow, { rel: 0.3 }); // coin rush: a bright layer on top
    const D = DRUM[T.drum], fill = b % 8 === 7 && q >= 12, room = liveAt(t) < CAP - 7;
    if (D.k[q] === 'x') thump(t, 0.42, 190, 52, 0.15, P.drum);
    if ((D.s[q] === 'x' || fill) && room) hiss({ at: t, d: 0.12, v: fill ? 0.12 + 0.03 * (q - 12) : T.drum === 'slow' ? 0.12 : 0.22, f: fill ? 2600 - 350 * (q - 12) : 1900, q: 0.7, out: P.drum });
    if (L.hat > 0.02 && room) {
      if (D.h[q] === 'x') hiss({ at: t, d: 0.045, v: q % 4 === 2 ? 0.1 : 0.06, type: 'highpass', f: 7500, out: P.hat });
      if (D.w[q] === 'x') thump(t, 0.13, q % 8 < 4 ? 1080 : 860, q % 8 < 4 ? 1000 : 800, 0.05, P.hat);
    }
  }
  const pace = (T) => 15 / T.bpm / (rushOn ? 1.04 : 1);
  function start(name) {
    const T = songs[name] || (songs[name] = compile(name)), P = { T, sp: pace(T), s: 0, next: now() + 0.06 }, L = layers(inten);
    P.bus = gain(0, tone); P.bus.gain.setTargetAtTime(T.lv, now(), 0.05);
    for (const k of ['lead', 'harm', 'bass', 'arp', 'drum', 'hat', 'glow']) P[k] = gain(L[k] ?? 1, P.bus);
    P.lead.connect(echo);
    P.lfo = ctx.createOscillator(); P.lfo.frequency.value = 5.6; P.lfo.start(now());
    return P;
  }
  function stop(P) { // fade out; the whole track is unplugged when its vibrato oscillator ends
    const t = now();
    P.bus.gain.cancelScheduledValues(t); P.bus.gain.setTargetAtTime(0, t, 0.13);
    P.lead.gain.setTargetAtTime(0, t, 0.13); // the echo send bypasses the bus
    P.lfo.onended = () => { for (const n of [P.lfo, P.bus, P.lead, P.harm, P.bass, P.arp, P.drum, P.hat, P.glow]) n.disconnect(); };
    P.lfo.stop(t + 0.8);
  }
  function pump(until) {
    for (const A of [amb, sky]) if (A && now() >= A.next) { if (!api.muted) spot(A); A.next = now() + A.Z.every[0] + Math.random() * A.Z.every[1]; }
    if (road && now() - roadAt > 0.7) roadOff(); // main.js stopped calling (pause, menu): let the street go quiet
    if (gut) { if (now() - gutAt > 0.7) gutOff(); else while (gut.next < until) growl(gut); }
    if (!cur) return;
    if (cur.next < now() - 0.02) cur.next = now() + 0.03; // came back from a stall: carry on, don't burst
    while (cur.next < until) {
      if (!api.muted) step(cur, cur.s, cur.next);
      cur.next += cur.sp; cur.s++;
    }
  }
  function loop() {
    timer = 0;
    if (!(cur || amb || sky || road || gut) || hidden) return;
    if (ctx.state === 'running') pump(now() + AHEAD);
    timer = setTimeout(loop, TICK);
  }
  const kickLoop = () => { if (!timer && ready && !test.manual) loop(); };

  function curve(fn) { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn((i / (n - 1)) * 2 - 1); return c; }
  function route() { // one place decides what plays
    if (!ready) return;
    if (cur && cur.T.name !== wanted) { stop(cur); cur = null; }
    if (wanted && !cur) { cur = start(wanted); kickLoop(); }
  }

  function siren() { // brings the siren in line with sirenOn; one slow square oscillator flips the pitch, so no timer is needed
    if (!ready || sirenOn === !!sir) return;
    const t = now();
    hush.gain.cancelScheduledValues(t); hush.gain.setTargetAtTime(sirenOn ? 0.4 : 1, t, sirenOn ? 0.5 : 0.25);
    if (sirenOn) {
      const g = gain(0, sfx), f = ctx.createBiquadFilter(), o = ctx.createOscillator(), l = ctx.createOscillator(), k = gain(95, o.frequency);
      f.type = 'lowpass'; f.frequency.value = 500; f.frequency.setTargetAtTime(2600, t, 1.1); f.connect(g); g.gain.setTargetAtTime(0.15, t, 1); // far and muffled, then close
      o.setPeriodicWave(pulse); o.frequency.value = 640; o.connect(f); l.type = 'square'; l.frequency.value = 1.25; l.connect(k); o.start(t); l.start(t);
      sir = { g, f, o, l, k };
    } else {
      const s = sir; sir = null; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, 0.12);
      s.o.onended = () => { for (const n of [s.o, s.l, s.k, s.f, s.g]) n.disconnect(); }; s.l.stop(t + 0.9); s.o.stop(t + 0.9);
    }
  }

  // ---- hunger ---------------------------------------------------------------
  // A soft double thump that comes faster and louder as the tank empties, with a stomach growl every fourth one.
  function growl(G) {
    const l = G.lv, t = Math.max(0.02, G.next - now()), old = dst; if (G.next < now()) G.next = now() + 0.02;
    dst = G.g; beep({ w: 'triangle', f: 150, f2: 78, t, d: 0.13, v: 0.4, a: 0.006 }); beep({ w: 'triangle', f: 128, f2: 68, t: t + 0.17, d: 0.15, v: 0.28, a: 0.006 });
    if (G.n++ % 4 === 1) { dst = G.am; beep({ w: 'sawtooth', f: 118, f2: 74, t: t + 0.3, d: 0.42, hold: 0.2, v: 0.3, a: 0.07, lp: 620, vib: 190 }); }
    dst = old; G.next += 1.15 - 0.5 * l;
  }
  function gutOff() { // the flutter oscillator ends last and unplugs everything
    const G = gut; if (!G) return; const t = now(); gut = null;
    G.g.gain.cancelScheduledValues(t); G.g.gain.setTargetAtTime(0, t, 0.05); G.o.onended = () => { for (const n of [G.o, G.k, G.am, G.g]) n.disconnect(); }; G.o.stop(t + 0.9);
  }

  // ---- street bed ---------------------------------------------------------
  // f/q/v shape a soft noise bed; now and then one small street sound plays far back, left or right.
  const cup = () => { for (const [t, f] of [[0, 2350], [0.09, 2790], [0.3, 2480]]) { beep({ w: 'sine', f, t, d: 0.16, v: 0.13, a: 0.001 }); beep({ w: 'sine', f: f * 2.76, t, d: 0.06, v: 0.05, a: 0.001 }); } };
  const toktok = () => { for (const t of [0, 0.17, 0.5, 0.67, 0.84]) beep({ w: 'triangle', f: 1020, f2: 930, t, d: 0.055, v: 0.24, a: 0.001 }); };
  const bell = () => { for (let i = 0; i < 9; i++) beep({ w: 'sine', f: i % 2 ? 2960 : 2640, t: i * 0.045 + (i > 4 ? 0.2 : 0), d: 0.13, v: 0.09, a: 0.001 }); };
  const roti = () => { for (const t of [0, 0.42, 0.84]) for (const [f, v] of [[1480, 0.13], [2210, 0.08], [3890, 0.05]]) beep({ w: 'sine', f, t, d: 0.55, v, a: 0.001 }); }; // the roti man's brass bell, three rings
  const wok = () => { hiss({ d: 1.1, v: 0.13, a: 0.08, type: 'highpass', f: 4200 }); for (const t of [0.12, 0.34, 0.5]) { beep({ w: 'square', f: 1210, t, d: 0.09, v: 0.05, a: 0.001, lp: 4000 }); beep({ w: 'sine', f: 3270, t, d: 0.12, v: 0.06, a: 0.001 }); } };
  const ferry = () => { for (const f of [147, 196]) beep({ w: 'sawtooth', f, d: 2.1, hold: 1.4, v: 0.15, a: 0.18, lp: 620 }); };
  const joint = () => { for (const t of [0, 0.13]) beep({ w: 'triangle', f: 120, f2: 62, t, d: 0.13, v: 0.4 }); };
  const gust = () => hiss({ d: 1.9, v: 0.22, a: 0.8, f: 420, f2: 900, q: 1.6 });
  const lap = () => { for (const t of [0, 0.55]) hiss({ t, d: 0.6, v: 0.2, a: 0.2, f: 900, f2: 380, q: 1 }); };
  const murmur = () => { for (let i = 0; i < 7; i++) hiss({ t: i * 0.17 + (i % 3) * 0.05, d: 0.15, v: 0.2, a: 0.04, f: [520, 700, 430, 880, 610][i % 5], f2: [430, 560, 520, 640, 700][i % 5], q: 5 }); };
  const bus = () => { beep({ w: 'sawtooth', f: 62, f2: 96, d: 1.5, hold: 1, v: 0.26, a: 0.3, lp: 480, vib: 40 }); hiss({ t: 1.45, d: 0.4, v: 0.16, a: 0.01, type: 'highpass', f: 3000 }); };
  const stir = () => { for (let i = 0; i < 6; i++) beep({ w: 'sine', f: i % 2 ? 3050 : 2820, t: i * 0.11, d: 0.05, v: 0.08, a: 0.001 }); }; // spoon round a glass
  const boat = () => { for (let i = 0; i < 9; i++) beep({ w: 'triangle', f: 105, f2: 70, t: i * 0.14, d: 0.09, v: 0.1 + 0.03 * Math.min(i, 8 - i) }); };
  const fan = () => { for (let i = 0; i < 5; i++) hiss({ t: i * 0.42, d: 0.34, v: 0.16, a: 0.15, f: 260, f2: 200, q: 2 }); }; // mamak ceiling fan
  const birds = () => { const b = 2300 + Math.random() * 900; for (let i = 0; i < 5; i++) beep({ w: 'sine', f: b * (i % 2 ? 1.22 : 1), f2: b * (i % 2 ? 0.96 : 1.3), t: i * 0.13 + (i > 2 ? 0.18 : 0), d: 0.09, v: 0.09, a: 0.015 }); };
  const temple = () => { for (const [f, v, d] of [[392, 0.12, 2.4], [1043, 0.05, 1.5], [2116, 0.02, 0.8]]) beep({ w: 'sine', f, d, v, a: 0.004 }); }; // one bell far off, nothing more
  const cicada = () => hiss({ d: 2.6, v: 0.13, a: 1.3, f: 4700, f2: 5300, q: 14 });
  const koel = () => { for (let i = 0; i < 4; i++) { const f = 820 + i * 85; beep({ w: 'sine', f, t: i * 0.62, d: 0.13, hold: 0.07, v: 0.1, a: 0.03 }); beep({ w: 'sine', f: f * 1.1, f2: f * 1.62, t: i * 0.62 + 0.15, d: 0.27, hold: 0.14, v: 0.13, a: 0.03 }); } }; // two-note whistle that climbs
  const cricket = () => { for (let i = 0; i < 8; i++) beep({ w: 'sine', f: 4350, t: i * 0.055 + (i > 3 ? 0.35 : 0), d: 0.035, v: 0.06, a: 0.008 }); };
  const mahjong = () => { for (let i = 0; i < 10; i++) hiss({ t: i * 0.075 + Math.random() * 0.05, d: 0.035, v: 0.2 + Math.random() * 0.14, a: 0.001, f: 2300 + Math.random() * 1700, q: 5 }); };
  const farMoto = () => { beep({ w: 'sawtooth', f: 128, f2: 205, d: 1.2, hold: 0.8, v: 0.1, a: 0.4, lp: 700 }); beep({ w: 'sawtooth', f: 205, f2: 118, t: 1.1, d: 1.3, hold: 0.5, v: 0.1, a: 0.1, lp: 600 }); };
  const jet = () => { hiss({ d: 3.4, v: 0.2, a: 1.6, f: 420, f2: 230, q: 0.8 }); hiss({ d: 3, v: 0.07, a: 1.3, f: 1900, f2: 900, q: 3 }); }; // a plane coming down over the houses
  const hum = () => { for (const f of [98, 147]) beep({ w: 'triangle', f, d: 2.4, hold: 1.7, v: 0.09, a: 0.4, lp: 420 }); }; // factory hall
  const rooster = () => { for (const [t, f, g, d] of [[0, 560, 720, 0.13], [0.17, 640, 860, 0.15], [0.36, 700, 1040, 0.3], [0.64, 1000, 610, 0.55]]) beep({ w: 'sawtooth', f, f2: g, t, d, hold: d * 0.55, v: 0.07, a: 0.03, lp: 2100 }); };
  const kapcai = () => FX.motor();
  const toot = () => beep({ w: pulse, f: 494, d: 0.13, hold: 0.09, v: 0.1, lp: 2200 });
  const AMB = {
    armenian: { f: 520, q: 0.5, v: 0.05, every: [3, 5], s: [bell, roti, toktok, cup] },
    pantai: { f: 700, q: 0.5, v: 0.06, every: [2.5, 4], s: [cup, wok, stir, toktok, fan] },
    weld: { f: 420, q: 0.6, v: 0.07, every: [4, 5], s: [lap, boat, lap, ferry, stir] },
    bridge: { f: 330, q: 0.7, v: 0.12, every: [1.6, 2], s: [joint, gust, joint] },
    penang: { f: 480, q: 0.4, v: 0.08, every: [2.5, 3.5], s: [toot, roti, fan, kapcai, wok] },
    chulia: { f: 800, q: 0.4, v: 0.08, every: [2, 3], s: [wok, cup, kapcai, toktok, bell] },
  };
  Object.assign(AMB, {
    gurney: { f: 360, q: 0.5, v: 0.1, every: [2.2, 2.5], s: [lap, murmur, lap, wok, murmur, cup] },
    airitam: { f: 560, q: 0.5, v: 0.06, every: [3, 3], s: [bus, roti, kapcai, murmur, bell] },
    bayan: { f: 380, q: 0.5, v: 0.08, every: [2.6, 3.2], s: [bus, jet, birds, toot, bus, hum, kapcai] },
    balik: { f: 2100, q: 0.5, v: 0.03, every: [2.4, 3], s: [rooster, birds, gust, cicada, kapcai, birds, stir] },
    ferringhi: { f: 340, q: 0.5, v: 0.11, every: [2.2, 2.6], s: [lap, birds, lap, murmur, boat, lap, gust] },
    hill: { f: 3200, q: 0.7, v: 0.03, every: [2.4, 2.8], s: [cicada, birds, koel, gust, birds, cicada, bus] },
  });
  // Time of day, on top of the zone. am = [flutter rate, depth] for insect noise.
  const SKY = {
    morning: { f: 2600, q: 0.6, v: 0.012, every: [2.5, 3], s: [birds, birds, murmur, birds, roti, temple] },
    noon: { f: 4900, q: 11, v: 0.05, am: [31, 0.6], every: [4, 4], s: [cicada, gust, cicada, fan] },
    evening: { f: 700, q: 0.5, v: 0.03, every: [3.5, 4], s: [koel, murmur, wok, koel, stir] },
    night: { f: 4400, q: 16, v: 0.045, am: [14, 0.85], every: [2.8, 3.2], s: [cricket, mahjong, murmur, farMoto, cricket, wok] },
  };
  function spot(A) { // a random one, never the same twice running
    let i = Math.floor(Math.random() * (A.Z.s.length - 1)); if (i >= A.n) i++; A.n = i % A.Z.s.length;
    if (liveAt(now()) < 12) routed({ vol: 0.3, pan: Math.random() * 1.4 - 0.7 }, A.Z.s[A.n], A.g);
  }

  // ---- traffic and the player's car ---------------------------------------
  // Four fixed voices fed by one noise loop. Each: engine tone + tyre noise -> flutter (diesel, rattle, chain) -> pan.
  const CARS = {
    car: { f: 84, lp: 430, e: 0.17, n: 0.3, nf: 850, r: 9, dp: 0 },
    van: { f: 70, lp: 460, e: 0.2, n: 0.32, nf: 700, r: 9, dp: 0.12 },
    lorry: { f: 49, lp: 560, e: 0.26, n: 0.42, nf: 1300, r: 9.5, dp: 0.45 },
    bus: { f: 55, lp: 420, e: 0.3, n: 0.34, nf: 560, r: 12, dp: 0.3 },
    moto: { f: 168, lp: 1900, e: 0.13, n: 0.07, nf: 1600, r: 27, dp: 0.3 },
    fly: { f: 255, lp: 3000, e: 0.17, n: 0.1, nf: 2300, r: 40, dp: 0.25 },
    pedal: { f: 60, lp: 100, e: 0, n: 0.36, nf: 3600, r: 6.5, dp: 0.9, bell: true },
  };
  const KIND = { van: 'van', mpv: 'van', lorry: 'lorry', truck: 'lorry', bus: 'bus', moto: 'moto', motor: 'moto', kapcai: 'moto', flymoto: 'fly', trishaw: 'pedal', bicycle: 'pedal', bike: 'pedal' };
  const REACH = 45, bestI = [-1, -1, -1, -1], bestD = [0, 0, 0, 0];
  function roadOn() {
    roadAt = now();
    if (road) return;
    const t = now(), all = [], src = ctx.createBufferSource(), bus = gain(1, street);
    const bq = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); all.push(b); return b; };
    const g = (v, to) => { const n = gain(v, to); all.push(n); return n; };
    const osc = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); all.push(o); return o; };
    src.buffer = noiseBuf; src.loop = true; src.start(t);
    const vs = [];
    for (let i = 0; i < 4; i++) {
      let out = bus, pan = null; if (ctx.createStereoPanner) { pan = ctx.createStereoPanner(); pan.connect(bus); all.push(pan); out = pan; }
      const lv = g(0, out), am = g(1, lv), ge = g(0, am), gn = g(0, am), lp = bq('lowpass', 400, 0.5, ge), nf = bq('bandpass', 800, 0.7, gn), dp = g(0, am.gain);
      src.connect(nf); vs.push({ id: null, next: null, P: null, lv, ge, gn, lp, nf, dp, pan, o: osc('sawtooth', 80, lp), l: osc('square', 9, dp), d: 0, t: 0, c: 0, wait: 0, rang: false });
    }
    const wind = g(0, bus), windF = bq('bandpass', 600, 0.5, wind), tyre = g(0, bus), tyreF = bq('lowpass', 240, 0.4, tyre), rat = g(0, bus), ratA = g(0, rat), ratF = bq('bandpass', 2300, 3, ratA);
    osc('square', 11, g(1, ratA.gain)); for (const f of [windF, tyreF, ratF]) src.connect(f);
    road = { src, bus, all, vs, wind, windF, tyre, rat };
    kickLoop();
  }
  function roadOff() {
    const R = road, t = now(); road = null; R.bus.gain.setTargetAtTime(0, t, 0.12);
    R.src.onended = () => { for (const n of [R.src, R.bus, ...R.all]) n.disconnect(); };
    for (const n of R.all) if (n.stop) n.stop(t + 0.8); R.src.stop(t + 0.8);
  }
  function drive(v, n, px, t) { // move one voice to where its vehicle is now
    const dt = t - v.t, side = Math.max(-1, Math.min(1, n.d / 4)); // slides from +1 to -1 as it passes, so the pitch falls gently
    if (dt > 0) { const c = Math.max(-28, Math.min(28, ((v.d - n.d) / dt) * side)); v.c += (c - v.c) * Math.min(1, dt * 6); }
    v.d = n.d; v.t = t;
    const P = v.P, sp = Math.abs(+n.v || 0), dx = (n.x || 0) - px, far = Math.sqrt(n.d * n.d + dx * dx), near = Math.max(0, 1 - far / REACH) / (1 + (far / 9) * (far / 9)), roll = Math.min(1, sp / 12);
    v.o.frequency.setTargetAtTime(P.f * (0.8 + Math.min(sp, 40) / 60) * (1 + v.c * 0.0045), t, 0.06);
    v.lv.gain.setTargetAtTime(near * 0.58, t, 0.06); v.gn.gain.setTargetAtTime(P.n * roll, t, 0.1);
    if (v.pan) v.pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, dx / (4 + Math.abs(n.d) * 0.35))), t, 0.06);
    if (P.bell && !v.rang && n.d < 16 && n.d > 0 && !api.muted && liveAt(t) < 14) { v.rang = true; routed({ vol: 0.55, pan: dx / 6 }, bell, street); }
  }
  function ambOn(z) {
    const Z = AMB[z] || SKY[z], g = gain(0, street), f = ctx.createBiquadFilter(), b = gain(Z.v, g), s = ctx.createBufferSource();
    f.type = 'bandpass'; f.frequency.value = Z.f; f.Q.value = Z.q; s.buffer = noiseBuf; s.loop = true; s.connect(f); f.connect(b); s.start(now());
    let l = null, k = null; if (Z.am) { l = ctx.createOscillator(); l.frequency.value = Z.am[0]; k = gain(Z.v * Z.am[1], b.gain); l.connect(k); l.start(now()); }
    g.gain.setTargetAtTime(1, now(), 0.8);
    return { Z, g, f, b, s, l, k, n: -1, next: now() + 1 + Math.random() };
  }
  function ambOff(A) { const t = now(); A.g.gain.cancelScheduledValues(t); A.g.gain.setTargetAtTime(0, t, 0.5); A.s.onended = () => { for (const n of [A.s, A.f, A.b, A.g, A.l, A.k]) if (n) n.disconnect(); }; if (A.l) A.l.stop(t + 3); A.s.stop(t + 3); }

  // ---- context ------------------------------------------------------------
  function build() {
    const comp = ctx.createDynamicsCompressor(), safe = ctx.createWaveShaper(), out = gain(0.525, safe);
    safe.curve = curve((x) => { const a = Math.abs(x * 2); return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }); safe.connect(ctx.destination); // untouched below 0.7, then bends: can never pass 0.95
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(out);
    master = gain(api.muted ? 0 : 1, comp); dst = sfx = gain(0.95, master); hush = gain(1, master); duck = gain(1, hush); street = gain(1, master);
    tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = cutoff(inten); tone.Q.value = 0.3; const mus = gain(0.42, duck); tone.connect(mus);
    const fb = gain(0.26); echo = ctx.createDelay(0.5); echo.delayTime.value = 0.21; echo.connect(fb); fb.connect(echo); echo.connect(gain(0.2, tone));
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let r = 1234567; for (let i = 0; i < d.length; i++) { r = (r * 16807) % 2147483647; d[i] = r / 1073741823.5 - 1; }
    const N = 24, re = new Float32Array(N), im = new Float32Array(N); // 25% pulse, softened at the top
    for (let k = 1; k < N; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25) * (1 - k / (N + 6));
    pulse = ctx.createPeriodicWave(re, im);
    chime = ctx.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.3, 0.05, 0.1])); // coin: round, a little glassy
  }
  const wake = () => { if (ctx && !hidden && ctx.state !== 'running' && ctx.state !== 'closed' && ctx.resume) try { const p = ctx.resume(); if (p && p.then) p.then(kickLoop, () => {}); } catch { /* needs a tap */ } };
  function listen() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    // iOS parks the context as 'interrupted' (calls, Siri, tab switch) and may only let a tap bring it back.
    for (const e of ['touchend', 'pointerdown', 'click', 'keydown']) window.addEventListener(e, wake, { passive: true, capture: true });
    const vis = () => {
      hidden = document.visibilityState === 'hidden';
      if (!hidden) { wake(); kickLoop(); } else if (ctx.state === 'running' && ctx.suspend) { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); }
    };
    document.addEventListener('visibilitychange', vis); window.addEventListener('pageshow', vis); window.addEventListener('focus', wake);
    ctx.onstatechange = () => { if (ctx.state === 'running') { if (hidden) vis(); else kickLoop(); } };
  }

  // ---- effects ------------------------------------------------------------
  // LV evens out loudness; opts.vol 0..1 and opts.pan -1..1 put a sound on another car.
  const LV = { coin: 1, read: 1.8, move: 2.2, click: 2, screech: 2.4, bump: 1.4, blink: 1.4, tri: 1.2, gostan: 0.85, beep: 0.8, rev: 0.65, signal: 0.8, door: 1.3, low: 1.1, oi: 0.7, crash_light: 1.5, crash_side: 1.6, crash_full: 1.5, cheer: 1.3, page: 1.6, seatbelt: 1.3, map_pick: 0.9 };
  function routed(o, fn, to = sfx, lv = 1) {
    const vol = lv * (o.vol === undefined ? 1 : clamp01(o.vol)), pan = Math.max(-1, Math.min(1, +o.pan || 0));
    if (vol === 1 && !pan && to === sfx) { fn(o); return; }
    const g = gain(vol, null); g.left = 0; g.nodes = [g];
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan * 0.7; g.connect(p); p.connect(to); g.nodes.push(p); } else g.connect(to);
    dst = g; try { fn(o); } finally { dst = sfx; }
  }
  // ---- street life (life.js): what you hear from the people and animals you pass ----
  // k(t) is the pitch of a thing at t seconds from now: a touch high while it comes, a touch low once it is behind.
  // Wordless talk: one buzzing throat through two moving mouth shapes, no consonants. n syllables, f = pitch, up = how far it swings, step = pace.
  function mumble(k, { t = 0, f = 130, n = 5, v = 0.3, step = 0.17, up = 0.12, size = 1, laugh = false }) {
    const t0 = now() + t, o = ctx.createOscillator(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), g = ctx.createGain(), end = t0 + n * step + 0.08; o.type = 'sawtooth'; a.type = b.type = 'bandpass'; a.Q.value = 4; b.Q.value = 7;
    g.gain.setValueAtTime(0, t0); o.frequency.setValueAtTime(f * k(t), t0); a.frequency.setValueAtTime(450 * size, t0); b.frequency.setValueAtTime(1200 * size, t0);
    for (let i = 0; i < n; i++) {
      const at = t0 + i * step, r = Math.random(), m = laugh ? 1.25 - i * 0.07 : 1 + up * (r * 2 - 1) - i * 0.02, open = laugh ? 1 : Math.random(), hit = v * (laugh ? 1 - i * 0.1 : 0.6 + r * 0.4);
      o.frequency.setTargetAtTime(f * m * k(t + i * step), at, 0.03); a.frequency.setTargetAtTime((320 + 480 * open) * size, at, 0.035); b.frequency.setTargetAtTime((900 + 900 * Math.random()) * size, at, 0.045);
      g.gain.linearRampToValueAtTime(hit, at + step * 0.3); g.gain.linearRampToValueAtTime(hit * (laugh ? 0.03 : 0.3), at + step * 0.95);
    }
    g.gain.linearRampToValueAtTime(0, end); o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(dst); run(o, t0, end + 0.02, [a, b, g]);
  }
  const flap = (k, n, gap, f, v, t = 0) => { for (let i = 0; i < n; i++) hiss({ t: t + i * gap * (1 + i * 0.03), d: gap * 0.85, v: v * (1 - i / (n + 3)), a: gap * 0.25, f: f * k(t + i * gap), f2: f * 0.6, q: 1.1 }); };
  // Each gets k and T (seconds until it is beside us) and returns how long it lasts.
  const LIFE = {
    dog(k, T) { const p = 0.8 + Math.random() * 0.5, at = Math.max(0, T - 0.4), n = 2 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) { const t = at + i * 0.27 + (i > 1 ? 0.16 : 0), q = p * k(t); beep({ w: 'sawtooth', f: 330 * q, f2: 190 * q, t, d: 0.15, hold: 0.04, v: 0.34, a: 0.012, lp: 1500 }); beep({ w: 'triangle', f: 640 * q, f2: 330 * q, t, d: 0.12, v: 0.26, a: 0.008 }); hiss({ t, d: 0.1, v: 0.3, a: 0.008, f: 1150 * q, f2: 620, q: 1.4 }); } return at + n * 0.27 + 0.3; },
    cat(k, T) { const p = 0.9 + Math.random() * 0.35, t = Math.max(0, T - 0.3), q = p * k(t); for (const [w, m, v] of [['sawtooth', 1, 0.15], ['sine', 2, 0.07]]) { beep({ w, f: 470 * q * m, f2: 760 * q * m, t, d: 0.24, hold: 0.16, v, a: 0.05, lp: 2300 }); beep({ w, f: 750 * q * m, f2: 430 * q * m, t: t + 0.2, d: 0.42, hold: 0.16, v: v * 1.1, a: 0.04, lp: 1900 }); } return t + 0.65; },
    wings(k, T) { const t = Math.max(0, T - 0.65); flap(k, 11, 0.062, 1050, 0.5, t); flap(k, 8, 0.071, 820, 0.4, t + 0.13); return t + 1; },
    myna(k, T) { const t = Math.max(0, T - 0.5); for (const [a, f, g, d] of [[0, 1900, 2700, 0.1], [0.14, 2900, 2050, 0.13], [0.36, 2300, 2350, 0.07], [0.46, 2300, 2900, 0.09], [0.68, 3000, 1800, 0.16]]) beep({ w: 'sine', f: f * k(t + a), f2: g * k(t + a), t: t + a, d, hold: d * 0.4, v: 0.15, a: 0.012 }); for (const a of [0.27, 0.6]) beep({ w: 'sawtooth', f: 1250 * k(t + a), f2: 1020, t: t + a, d: 0.08, v: 0.09, a: 0.006, lp: 3600, vib: 200 }); return t + 0.9; },
    rooster(k, T) { const t = Math.max(0, T - 0.75); for (const [a, f, g, d] of [[0, 560, 720, 0.13], [0.17, 640, 860, 0.15], [0.36, 700, 1040, 0.3], [0.64, 1000, 610, 0.55]]) beep({ w: 'sawtooth', f: f * k(t + a), f2: g * k(t + a), t: t + a, d, hold: d * 0.55, v: 0.17, a: 0.03, lp: 2300 }); return t + 1.25; },
    monkey(k, T) { const t = Math.max(0, T - 0.6); for (let i = 0; i < 3; i++) beep({ w: 'triangle', f: (430 + i * 60) * k(t), f2: (610 + i * 90) * k(t), t: t + i * 0.17, d: 0.15, hold: 0.06, v: 0.24, a: 0.03 }); for (let i = 0; i < 5; i++) beep({ w: 'sawtooth', f: (1250 + (i % 2) * 260) * k(t + 0.6), f2: 1650, t: t + 0.56 + i * 0.085, d: 0.065, v: 0.12, a: 0.008, lp: 3200, vib: 150 }); return t + 1.05; },
    kids(k, T) { const t = Math.max(0, T - 0.55); mumble(k, { t, f: 360, n: 5, v: 0.5, step: 0.125, size: 1.35, laugh: true }); mumble(k, { t: t + 0.3, f: 425, n: 6, v: 0.4, step: 0.115, size: 1.4, laugh: true }); return t + 1.1; },
    bell(k, T) { const t = Math.max(0, T - 0.45); for (let i = 0; i < 10; i++) { const a = t + i * 0.045 + (i > 4 ? 0.2 : 0); beep({ w: 'sine', f: (i % 2 ? 2960 : 2640) * k(a), t: a, d: 0.14, v: 0.14, a: 0.001 }); } return t + 0.85; },
    egret(k, T) { const t = Math.max(0, T - 0.6); beep({ w: 'sawtooth', f: 265 * k(t), f2: 205 * k(t), t, d: 0.24, hold: 0.12, v: 0.2, a: 0.03, lp: 1300, vib: 260 }); flap(k, 6, 0.15, 480, 0.42, t + 0.2); return t + 1.25; },
    chat(k, T) { const t = Math.max(0, T - 0.6), w = Math.random() < 0.5; mumble(k, { t, f: w ? 215 : 125, n: 5, v: 0.42, size: w ? 1.15 : 1 }); mumble(k, { t: t + 0.75, f: w ? 120 : 235, n: 4, v: 0.4, size: w ? 1 : 1.18, up: 0.18 }); return t + 1.6; },
    uncles(k, T) { const t = Math.max(0, T - 0.55); for (const a of [0, 0.7]) { beep({ w: 'triangle', f: 880 * k(t + a), f2: 610, t: t + a, d: 0.06, v: 0.24, a: 0.001 }); hiss({ t: t + a, d: 0.04, v: 0.34, a: 0.001, f: 2300, q: 1.5 }); } mumble(k, { t: t + 0.12, f: 108, n: 4, v: 0.42, up: 0.16 }); mumble(k, { t: t + 0.8, f: 128, n: 3, v: 0.36, laugh: true, step: 0.15 }); return t + 1.35; },
    kopi(k, T) { const t = Math.max(0, T - 0.65); mumble(k, { t, f: 122, n: 7, v: 0.34, step: 0.16 }); mumble(k, { t: t + 0.25, f: 220, n: 6, v: 0.28, size: 1.15 }); for (const [a, f] of [[0.1, 2350], [0.19, 2790], [0.62, 2480]]) { beep({ w: 'sine', f: f * k(t + a), t: t + a, d: 0.16, v: 0.17, a: 0.001 }); beep({ w: 'sine', f: f * 2.76, t: t + a, d: 0.06, v: 0.06, a: 0.001 }); } for (let i = 0; i < 5; i++) beep({ w: 'sine', f: (i % 2 ? 3050 : 2820) * k(t + 0.85), t: t + 0.85 + i * 0.1, d: 0.05, v: 0.11, a: 0.001 }); return t + 1.4; },
    wok(k, T) { const t = Math.max(0, T - 0.55); hiss({ t, d: 1.1, v: 0.24, a: 0.12, type: 'highpass', f: 4200 }); for (const a of [0.15, 0.37, 0.53, 0.86]) { beep({ w: 'square', f: 1210 * k(t + a), t: t + a, d: 0.09, v: 0.09, a: 0.001, lp: 4000 }); beep({ w: 'sine', f: 3270 * k(t + a), t: t + a, d: 0.12, v: 0.1, a: 0.001 }); } return t + 1.2; },
    waves(k, T) { const t = Math.max(0, T - 0.7); hiss({ t, d: 1.9, v: 0.42, a: 0.75, f: 420, f2: 1050, q: 0.7 }); hiss({ t: t + 0.55, d: 1.3, v: 0.12, a: 0.25, type: 'highpass', f: 3400 }); return t + 1.9; },
    temple(k, T) { const t = Math.max(0, T - 0.35); for (const [f, v, d] of [[392, 0.32, 2.2], [1043, 0.13, 1.4], [2116, 0.05, 0.7]]) beep({ w: 'sine', f: f * k(t + 0.3), t, d, v, a: 0.004 }); return t + 2.2; },
    eagle(k, T) { const t = Math.max(0, T - 0.6); for (const [a, d] of [[0, 0.3], [0.42, 0.55]]) beep({ w: 'triangle', f: 2350 * k(t + a), f2: 1750 * k(t + a), t: t + a, d, hold: d * 0.5, v: 0.13, a: 0.04, vib: 70 }); return t + 1; },
  };
  // LL evens out loudness. At most two at once, never the same twice running, a quiet gap after each start, and none near a horn, a crash or a warning.
  const LL = { dog: 0.42, cat: 0.45, wings: 1.7, myna: 0.55, rooster: 0.5, monkey: 0.5, kids: 0.7, bell: 0.55, egret: 0.9, chat: 0.8, uncles: 0.6, kopi: 0.7, wok: 0.55, waves: 0.6, temple: 0.38, eagle: 0.6 }, WARN = ['signal', 'low', 'rev', 'beep', 'hungry', 'skipped', 'fly', 'motor', 'screech', 'crash_light', 'bump', 'turbo'];
  let wild = null, lifeWas = '', lifeNext = 0, warnT = -9; const lifeEnd = [0, 0];
  const CLEAR = ['horn', 'superhorn', 'oi', 'wasted', 'crash', 'crash_side', 'crash_full', 'caught'];
  // Step i of the five-note scale of the tune that is playing, counted up from lo. All coin and money sounds use it, so they never clash.
  const inKey = (i, lo = 69) => { const T = cur && cur.T, k = T ? (T.key || 0) + (T.tr || 0) : 0; for (let m = lo; ; m++) if (PENTA.includes((m - k + 120) % 12) && i-- <= 0) return m; };
  const ping = (m, o) => beep({ w: chime, f: hz(m), d: 0.17, v: 0.2, a: 0.002, ...o });
  const seq = (ns, gap, o) => ns.forEach((m, i) => beep({ w: pulse, f: hz(m), t: i * gap, d: 0.16, v: 0.2, ...o }));
  const glass = (t0, n) => { for (let i = 0; i < n; i++) beep({ w: 'sine', f: 2900 + ((i * 1370) % 3100), t: t0 + i * 0.047 + (i % 3) * 0.02, d: 0.11, v: 0.085, a: 0.001 }); };
  const clang = (t, f, v) => { beep({ f, t, d: 0.14, v, lp: 4200 }); beep({ f: f * 1.47, t, d: 0.1, v: v * 0.6, lp: 4200 }); };
  // Stall talk (voice.js). Each line is worked out once and kept.
  const said = new Map(); let visit = -1;
  function line(k, who) { const id = k + who; if (!said.has(id)) { const w = speak(k, who), b = ctx.createBuffer(1, w.length, 16000); b.getChannelData(0).set?.(w.subarray(0, b.getChannelData(0).length)); said.set(id, { b, s: w.length / 16000 }); } return said.get(id); }
  function chat(part) {
    if (part === 'in' || visit < 0) visit = (visit + 1) % VISIT.length; let end = 0;
    for (const [k, who, at, vol, pan] of VISIT[visit][part]) {
      const { b, s } = line(k, who), t = now() + at, src = ctx.createBufferSource(), g = ctx.createGain(), chain = [g]; src.buffer = b; g.gain.value = vol * 0.5; src.connect(g); end = Math.max(end, at + s);
      if (vol < 0.5) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 1500; g.connect(q); chain.push(q); } // another table, across the shop
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; chain[chain.length - 1].connect(p); chain.push(p); }
      chain[chain.length - 1].connect(dst); run(src, t, t + s, chain);
    }
    duckTo(0.4, end); // the music steps back while people talk
  }
  const FX = {
    stall_in() { chat('in'); }, stall_eat() { chat('eat'); }, stall_go() { chat('go'); },
    crash_light() { duckTo(0.65, 0.3); beep({ w: 'triangle', f: 230, f2: 95, d: 0.16, v: 0.42 }); hiss({ d: 0.12, v: 0.32, f: 1500, f2: 600, q: 0.8 }); clang(0.03, 690, 0.05); glass(0.1, 2); },
    crash_side() { // door-to-door scrape
      duckTo(0.5, 0.6); beep({ w: 'triangle', f: 190, f2: 70, d: 0.22, v: 0.45 }); hiss({ t: 0.03, d: 0.5, v: 0.42, a: 0.04, f: 2100, f2: 950, q: 2.5 }); beep({ w: 'sawtooth', f: 610, f2: 380, t: 0.05, d: 0.42, v: 0.06, a: 0.03, lp: 2600, vib: 260 }); clang(0.12, 820, 0.06); clang(0.34, 640, 0.05);
    },
    crash_full() { // thud, crumpled metal, glass, then a wheel hub rolls off and settles
      duckTo(0.3, 1.3); beep({ w: 'triangle', f: 165, f2: 44, d: 0.4, v: 0.55 }); hiss({ d: 0.5, v: 0.45, f: 2400, f2: 320, q: 0.5 }); hiss({ t: 0.12, d: 0.24, v: 0.25, f: 1300, f2: 700, q: 2 }); clang(0.07, 560, 0.08); clang(0.2, 830, 0.06); glass(0.18, 7);
      let t = 0.62; for (let i = 0; i < 11; i++) { beep({ w: 'triangle', f: i % 2 ? 1290 : 1130, t, d: 0.075, v: 0.13 * (1 - i / 14), a: 0.001 }); t += 0.17 * 0.82 ** i + 0.022; }
    },
    door_open() { beep({ w: 'triangle', f: 900, f2: 1350, d: 0.03, v: 0.18, a: 0.001 }); hiss({ t: 0.03, d: 0.05, v: 0.2, f: 1700, q: 1.5 }); beep({ w: 'sawtooth', f: 300, f2: 430, t: 0.09, d: 0.24, v: 0.035, a: 0.06, lp: 1500, vib: 120 }); beep({ w: 'triangle', f: 140, f2: 90, t: 0.33, d: 0.1, v: 0.25 }); },
    seat() { beep({ w: 'triangle', f: 118, f2: 62, d: 0.13, v: 0.42, a: 0.004 }); hiss({ d: 0.16, v: 0.17, a: 0.02, f: 900, f2: 380, q: 0.8 }); beep({ w: 'sawtooth', f: 250, f2: 330, t: 0.07, d: 0.11, v: 0.02, a: 0.03, lp: 1300, vib: 90 }); }, // cushion, cloth, one small spring
    seatbelt() { hiss({ d: 0.26, v: 0.16, a: 0.12, f: 1500, f2: 3400, q: 2.5 }); beep({ w: 'triangle', f: 1900, f2: 1200, t: 0.32, d: 0.03, v: 0.24, a: 0.001 }); beep({ w: 'triangle', f: 820, t: 0.345, d: 0.05, v: 0.2, a: 0.001 }); },
    engine_start() { for (let i = 0; i < 4; i++) { beep({ w: 'sawtooth', f: 150, f2: 118, t: i * 0.13, d: 0.11, v: 0.15, a: 0.02, lp: 1300 }); hiss({ t: i * 0.13, d: 0.09, v: 0.09, a: 0.02, f: 1100, q: 1 }); } beep({ w: 'sawtooth', f: 88, f2: 225, t: 0.52, d: 0.26, hold: 0.18, v: 0.22, a: 0.02, lp: 1200 }); beep({ w: 'sawtooth', f: 215, f2: 82, t: 0.76, d: 0.6, hold: 0.15, v: 0.19, a: 0.02, lp: 900 }); },
    wok() { wok(); },
    cup() { cup(); },
    cheer() { // small kopitiam crowd: rising "yay" and claps
      duckTo(0.7, 0.7); for (const [a, b, v] of [[520, 760, 0.3], [1500, 2100, 0.2]]) hiss({ d: 1, v, a: 0.18, f: a, f2: b, q: 4 }); for (const f of [262, 311, 392]) beep({ w: 'sawtooth', f, f2: f * 1.28, d: 0.8, hold: 0.35, v: 0.045, a: 0.12, lp: 1700, vib: 60 });
      for (let i = 0; i < 9; i++) hiss({ t: 0.12 + i * 0.095 + (i % 3) * 0.018, d: 0.04, v: 0.24, a: 0.001, f: 1500 + (i % 4) * 220, q: 1.4 });
    },
    map_pick() { beep({ w: 'triangle', f: 330, f2: 660, d: 0.08, v: 0.26 }); beep({ w: 'triangle', f: 988, t: 0.09, d: 0.2, v: 0.2 }); hiss({ t: 0.08, d: 0.03, v: 0.1, f: 2600 }); },
    unlock() { duckTo(0.6, 0.5); [67, 71, 74, 79, 83].forEach((m, i) => beep({ w: pulse, f: hz(m), t: i * 0.06, d: 0.2, v: 0.13 })); [91, 95].forEach((m, i) => beep({ w: 'sine', f: hz(m), t: 0.34 + i * 0.08, d: 0.4, v: 0.11 })); },
    page() { hiss({ d: 0.17, v: 0.2, a: 0.07, f: 1800, f2: 4600, q: 0.9 }); hiss({ t: 0.15, d: 0.05, v: 0.13, f: 900, q: 0.8 }); },
    oi() { // one shouted vowel sliding from "o" to "ee": a buzz through two moving mouth shapes
      const t = now(), o = ctx.createOscillator(), m = gain(0, dst), chain = [m];
      o.type = 'sawtooth'; o.frequency.setValueAtTime(205, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.14); o.frequency.exponentialRampToValueAtTime(215, t + 0.42);
      for (const [a, b, v] of [[520, 330, 2.4], [900, 2300, 1.7]]) { const f = ctx.createBiquadFilter(), g = gain(v, m); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(a, t); f.frequency.setValueAtTime(a, t + 0.13); f.frequency.exponentialRampToValueAtTime(b, t + 0.27); o.connect(f); f.connect(g); chain.push(f, g); }
      m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(0.42, t + 0.025); m.gain.setValueAtTime(0.42, t + 0.26); m.gain.exponentialRampToValueAtTime(0.0008, t + 0.44); run(o, t, t + 0.46, chain);
    },
    wasted() { // kettle-drum thud, low brass, then a trombone that gives up
      duckTo(0.12, 1.6); beep({ w: 'triangle', f: 125, f2: 48, d: 0.9, v: 0.6 }); hiss({ d: 0.3, v: 0.25, f: 500, f2: 140, q: 0.6 });
      for (const f of [98, 147, 233]) beep({ w: 'sawtooth', f, d: 0.8, hold: 0.3, v: 0.11, a: 0.03, lp: 900 });
      beep({ w: 'sawtooth', f: 233, f2: 92, t: 0.75, d: 1.15, hold: 0.7, v: 0.2, a: 0.05, lp: 1100, vib: 70 });
    },
    eat() { // noodle slurp, bowl clink, happy falling "ahh"
      for (const [t, d] of [[0, 0.16], [0.19, 0.26]]) { hiss({ t, d, v: 0.32, a: d * 0.6, f: 600, f2: 3000, q: 4 }); beep({ w: 'sine', f: 260, f2: 780, t, d, v: 0.1, a: 0.03, vib: 140 }); }
      for (const [f, v] of [[1870, 0.14], [4950, 0.05]]) beep({ w: 'sine', f, t: 0.47, d: 0.3, v, a: 0.001 });
      beep({ w: 'sawtooth', f: 330, f2: 235, t: 0.58, d: 0.5, hold: 0.2, v: 0.17, a: 0.06, lp: 1050, vib: 35 }); beep({ w: 'sine', f: 660, f2: 470, t: 0.58, d: 0.45, hold: 0.15, v: 0.08, a: 0.06 });
    },
    low() { // engine coughs three times and droops
      for (const [t, f, d] of [[0, 120, 0.16], [0.22, 105, 0.13], [0.42, 92, 0.34]]) { beep({ w: 'sawtooth', f, f2: f * 0.55, t, d, hold: d * 0.4, v: 0.26, a: 0.012, lp: 900, vib: 200 }); hiss({ t, d: d * 0.8, v: 0.24, a: 0.01, f: 700, f2: 260, q: 0.8 }); }
      beep({ w: 'triangle', f: 1500, t: 0.84, d: 0.07, v: 0.06 });
    },
    turbo() { duckTo(0.6, 0.4); beep({ w: 'sawtooth', f: 130, f2: 560, d: 0.62, hold: 0.4, v: 0.17, a: 0.05, lp: 2200 }); beep({ w: 'sine', f: 900, f2: 3600, d: 0.6, hold: 0.3, v: 0.08, a: 0.2 }); hiss({ d: 0.6, v: 0.2, a: 0.35, f: 800, f2: 4800, q: 1.2 }); hiss({ t: 0.64, d: 0.24, v: 0.26, a: 0.004, type: 'highpass', f: 3600 }); },
    superhorn() { // lorry-size air horn, three notes, no mercy
      duckTo(0.25, 0.85); for (const [t, d] of [[0, 0.12], [0.17, 0.75]]) for (const f of [311, 370, 466]) beep({ w: 'sawtooth', f: f * 0.97, f2: f, t, d, hold: d - 0.06, v: 0.15, a: 0.02, lp: 2700 });
    },
    door() { beep({ w: 'triangle', f: 1250, f2: 700, d: 0.035, v: 0.16, a: 0.001 }); beep({ w: 'triangle', f: 160, f2: 68, t: 0.09, d: 0.17, v: 0.5 }); hiss({ t: 0.09, d: 0.1, v: 0.3, f: 620, f2: 240, q: 0.7 }); },
    win() { // short arrival fanfare: three quick calls and a held chord with a cymbal
      duckTo(0.3, 1); for (const [m, t] of [[67, 0], [72, 0.12], [76, 0.24], [74, 0.36], [79, 0.48]]) beep({ w: pulse, f: hz(m), t, d: 0.13, v: 0.18 });
      for (const [m, v] of [[84, 0.17], [79, 0.08], [76, 0.08]]) beep({ w: pulse, f: hz(m), t: 0.62, d: 0.75, hold: 0.35, v, vib: 28 }); hiss({ t: 0.62, d: 0.6, v: 0.08, type: 'highpass', f: 6000 });
    },
    signal() { for (const [t, f] of [[0, 1500], [0.31, 1120]]) { beep({ w: 'triangle', f, f2: f * 0.8, t, d: 0.022, v: 0.17, a: 0.001 }); hiss({ t, d: 0.012, v: 0.07, f: 3200 }); } }, // one tick and one tock = one 0.62 s blink, repeated by main.js
    horn(o) { // small-car "beep-beep": two clashing reeds. NPC horns pass pitch and sit further back. long = one angry blare.
      const npc = o.pitch !== undefined, p = o.pitch || 1, v = npc ? 0.085 : 0.15;
      duckTo(npc ? 0.75 : 0.5, 0.3);
      for (const [t, d] of o.long ? [[0, 0.75]] : [[0, 0.09], [0.14, 0.17]]) for (const f of [415, 523]) beep({ w: pulse, f: f * p, t, d: d + 0.03, hold: d - 0.02, v, lp: 3200 });
    },
    beep(o) { beep({ f: 988 * (o.pitch || 1), d: 0.16, hold: 0.11, v: 0.1, lp: 2300 }); }, // another car's reverse alarm, repeated by main.js
    move() { hiss({ d: 0.13, v: 0.17, a: 0.03, f: 700, f2: 2400, q: 1.4 }); beep({ w: 'triangle', f: 300, f2: 470, d: 0.09, v: 0.09 }); },
    coin(o) { // one voice, two notes: a quick step up. Climbs 12 steps with row, then rocks near the top
      const t = now(), gap = t - coinT; coinN = o.row > 0 ? Math.floor(o.row) : gap < 0.9 ? coinN + 1 : 1; coinT = t;
      const i = coinN <= 12 ? coinN - 1 : [9, 10, 11, 10][(coinN - 13) % 4], w = 1 + (Math.random() - 0.5) * 0.006;
      const v = (0.25 - 0.005 * i) * (0.9 + Math.random() * 0.2) * (gap < 0.12 ? 0.75 : 1) * (t - loudT < 0.6 ? 0.6 : 1); // low notes a touch stronger, softer in a dense trail, and behind a horn or a crash
      ping(inKey(i), { f: hz(inKey(i)) * w, hop: hz(inKey(i + 1)) * w, v, d: 0.15 + Math.random() * 0.04 });
    },
    coin_big() { [4, 6, 8].forEach((i, n) => ping(inKey(i), { t: n * 0.06, d: n === 2 ? 0.42 : 0.14, v: 0.15 })); ping(inKey(10), { t: 0.18, d: 0.36, v: 0.08 }); hiss({ t: 0.1, d: 0.16, v: 0.05, type: 'highpass', f: 6500 }); },
    rush() { // everything lifts: a run up the scale, a whoosh and an open chord
      duckTo(0.5, 0.5); for (let i = 0; i < 7; i++) beep({ w: pulse, f: hz(inKey(i, 64)), t: i * 0.055, d: 0.12, v: 0.13 }); hiss({ d: 0.45, v: 0.18, a: 0.32, f: 700, f2: 5200, q: 1.1 });
      for (const [i, v] of [[5, 0.09], [7, 0.13], [10, 0.09]]) beep({ w: pulse, f: hz(inKey(i, 64)), t: 0.4, d: 0.55, hold: 0.2, v, vib: 20 }); ping(inKey(10), { t: 0.5, d: 0.4, v: 0.1 });
    },
    rush_end() { [7, 5, 3].forEach((i, n) => ping(inKey(i, 64), { t: n * 0.11, d: 0.28, v: 0.13 - n * 0.02, a: 0.012 })); },
    hungry() { // stomach growl, then a spoon knocks on an empty bowl: eat lah
      duckTo(0.5, 0.8); beep({ w: 'sawtooth', f: 105, f2: 165, d: 0.26, hold: 0.12, v: 0.19, a: 0.05, lp: 800, vib: 230 }); beep({ w: 'sawtooth', f: 160, f2: 82, t: 0.22, d: 0.4, hold: 0.12, v: 0.19, a: 0.04, lp: 700, vib: 230 });
      for (const t of [0.5, 0.64, 0.78]) { ping(0, { f: 1180, t, d: 0.13, v: 0.17, a: 0.001 }); beep({ w: 'sine', f: 3150, t, d: 0.07, v: 0.05, a: 0.001 }); }
    },
    skipped() { // a sung "ai-yo": one buzz through two moving mouth shapes, sinking at the end
      duckTo(0.6, 0.5); const t = now(), o = ctx.createOscillator(), m = gain(0, dst), chain = [m]; o.type = 'sawtooth';
      for (const [x, f] of [[0, 250], [0.16, 325], [0.3, 290], [0.78, 165]]) if (x) o.frequency.exponentialRampToValueAtTime(f, t + x); else o.frequency.setValueAtTime(f, t);
      for (const [a, b, c, v] of [[800, 330, 480, 2.1], [1250, 2200, 850, 1.4]]) { const f = ctx.createBiquadFilter(), g = gain(v, m); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(a, t); f.frequency.setValueAtTime(a, t + 0.1); f.frequency.exponentialRampToValueAtTime(b, t + 0.25); f.frequency.exponentialRampToValueAtTime(c, t + 0.4); o.connect(f); f.connect(g); chain.push(f, g); }
      m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(0.21, t + 0.03); m.gain.linearRampToValueAtTime(0.14, t + 0.27); m.gain.linearRampToValueAtTime(0.21, t + 0.36); m.gain.setValueAtTime(0.21, t + 0.5); m.gain.exponentialRampToValueAtTime(0.0008, t + 0.8); run(o, t, t + 0.82, chain);
    },
    buy() { // coins pour on the counter, a proud call, and your new car says hello
      duckTo(0.25, 1.4); for (let i = 0; i < 9; i++) ping(inKey(9 - (i * 4) % 7), { t: i * 0.048 + (i % 3) * 0.008, d: 0.09, v: 0.12 });
      [[0, 0.44], [2, 0.55], [3, 0.66]].forEach(([i, t]) => beep({ w: pulse, f: hz(inKey(i, 67)), t, d: 0.11, v: 0.17 })); for (const [i, v] of [[5, 0.17], [3, 0.08], [2, 0.08]]) beep({ w: pulse, f: hz(inKey(i, 67)), t: 0.78, d: 0.6, hold: 0.28, v, vib: 24 });
      for (const [t, d] of [[1.08, 0.08], [1.21, 0.2]]) for (const f of [415, 523]) beep({ w: pulse, f, t, d: d + 0.03, hold: d - 0.02, v: 0.12, lp: 3000 });
    },
    broke() { for (const [m, t] of [[59, 0], [54, 0.15]]) { beep({ w: 'triangle', f: hz(m), f2: hz(m - 1), t, d: 0.2, hold: 0.06, v: 0.14, a: 0.01 }); beep({ w: pulse, f: hz(m), t, d: 0.14, v: 0.035, a: 0.01, lp: 900 }); } },
    count(o) { ping(inKey(Math.max(0, Math.min(12, Math.floor(+o.step || 0)))), { d: 0.05, v: 0.16, a: 0.001 }); },
    kopi() { // slurp, cup back on the saucer, sparkle
      hiss({ d: 0.3, v: 0.3, a: 0.05, f: 500, f2: 2600, q: 5 }); beep({ w: 'sine', f: 240, f2: 720, d: 0.28, v: 0.13, a: 0.04, vib: 160 });
      beep({ w: 'sine', f: 2350, t: 0.31, d: 0.14, v: 0.12, a: 0.001 }); [84, 88, 91, 96].forEach((m, i) => beep({ w: 'triangle', f: hz(m), t: 0.36 + i * 0.055, d: 0.24, v: 0.16 }));
    },
    tri() { for (const t of [0, 0.13]) { beep({ w: 'triangle', f: 1319, t, d: 0.1, v: 0.22 }); beep({ w: 'sine', f: 1976, t: t + 0.02, d: 0.09, v: 0.12 }); } },
    read(o) { const m = 67 + penta(Math.max(0, Math.min(12, (o.combo || 1) - 1))); seq([m, m + 4, m + 7], 0.05, { d: 0.17, v: 0.13 }); hiss({ t: 0.1, d: 0.12, v: 0.04, type: 'highpass', f: 6500 }); },
    rough() { beep({ w: 'sine', f: 130, f2: 62, d: 0.1, v: 0.34 }); hiss({ d: 0.05, v: 0.12, f: 500, f2: 240, q: 0.8 }); }, // wheels over a hump: soft, never like a crash
    bump() { duckTo(0.6, 0.15); beep({ w: 'triangle', f: 210, f2: 70, d: 0.2, v: 0.5 }); hiss({ d: 0.1, v: 0.3, f: 900, f2: 300, q: 0.8 }); beep({ w: 'sine', f: 340, f2: 190, t: 0.06, d: 0.25, v: 0.16, vib: 220 }); },
    crash() { // cartoon: thump, dustbin-lid clatter, spring, one last hubcap
      duckTo(0.15, 0.9); beep({ w: 'triangle', f: 170, f2: 45, d: 0.35, v: 0.6 }); hiss({ d: 0.45, v: 0.45, f: 2600, f2: 350, q: 0.5 });
      for (const [t, f] of [[0.1, 740], [0.21, 988], [0.3, 830]]) { beep({ f, t, d: 0.12, v: 0.08 }); beep({ f: f * 1.47, t, d: 0.09, v: 0.05 }); }
      beep({ w: 'sine', f: 520, f2: 130, t: 0.28, d: 0.6, v: 0.24, vib: 420 }); [0.95, 1.07, 1.16].forEach((t, i) => beep({ w: 'triangle', f: 1480 - i * 60, t, d: 0.08, v: 0.13 - i * 0.03 }));
    },
    gostan() { for (let i = 0; i < 3; i++) beep({ f: 1175, t: i * 0.3, d: 0.19, hold: 0.14, v: 0.1, lp: 2600 }); },
    rev() { for (const [t, f, d] of [[0, 90, 0.22], [0.2, 100, 0.45]]) { beep({ w: 'sawtooth', f, f2: f * 2.9, t, d, hold: d * 0.6, v: 0.2, a: 0.03, lp: 1300 }); beep({ f: f * 1.5, f2: f * 4.3, t, d, hold: d * 0.6, v: 0.07, a: 0.03, lp: 1100 }); } },
    motor() { // kapcai going past: thin buzz, up then down
      beep({ w: 'sawtooth', f: 150, f2: 245, d: 0.36, hold: 0.28, v: 0.12, a: 0.1, lp: 1700, vib: 90 }); beep({ w: 'sawtooth', f: 235, f2: 128, t: 0.3, d: 0.5, v: 0.13, a: 0.05, lp: 1500, vib: 90 });
    },
    // Flying motor on his way: a tiny tuned engine held at full scream, louder and higher until he is there (secs = how long that takes, 1.4 if not told)
    fly(o) {
      const d = Math.max(0.6, Math.min(4, +o.secs || 1.4)); duckTo(0.6, d);
      for (const [w, k, v] of [['sawtooth', 1, 0.17], ['square', 2.01, 0.05]]) beep({ w, f: 215 * k, f2: 430 * k, d: d + 0.12, hold: d, v, a: d * 0.75, lp: 3400, vib: 130 });
      hiss({ d: d + 0.1, v: 0.12, a: d * 0.85, f: 1500, f2: 3300, q: 2.4 }); for (const t of [0, 0.12]) beep({ w: pulse, f: 1240, t, d: 0.09, hold: 0.05, v: 0.12, a: 0.003 }); // two pips on a cheap horn: look up
    },
    fly_by() { // past your window: the note drops and the air follows
      beep({ w: 'sawtooth', f: 440, f2: 205, d: 0.55, hold: 0.1, v: 0.18, a: 0.01, lp: 2600, vib: 110 }); hiss({ d: 0.6, v: 0.36, a: 0.05, f: 2600, f2: 420, q: 0.9 }); beep({ w: 'sawtooth', f: 210, f2: 150, t: 0.4, d: 0.7, v: 0.06, a: 0.08, lp: 900 });
    },
    blink() { beep({ f: 1700, d: 0.018, v: 0.09, a: 0.001 }); beep({ f: 1150, t: 0.16, d: 0.018, v: 0.08, a: 0.001 }); },
    screech(o) { // power 0..1: a chirp at 0, a long four-wheel lock at 1
      const p = o.power === undefined ? 0.5 : clamp01(o.power), d = 0.2 + 0.45 * p, v = 0.6 + 0.8 * p;
      hiss({ d, v: 0.3 * v, a: 0.03, f: 2300, f2: 1700 - 400 * p, q: 9 }); beep({ w: 'sawtooth', f: 1180, f2: 860 - 80 * p, d, v: 0.05 * v, a: 0.03, lp: 3000, vib: 130 });
    },
    stage() { duckTo(0.45, 0.8); seq([67, 72, 76, 79], 0.1); beep({ w: pulse, f: hz(84), t: 0.42, d: 0.6, hold: 0.25, v: 0.2, vib: 25 }); beep({ f: hz(76), t: 0.42, d: 0.6, hold: 0.25, v: 0.08 }); hiss({ t: 0.42, d: 0.5, v: 0.07, type: 'highpass', f: 6000 }); },
    click() { beep({ w: 'triangle', f: 880, f2: 1320, d: 0.05, v: 0.2, a: 0.002 }); },
    newbest() {
      duckTo(0.3, 1.5); seq([72, 72, 72, 76, 79, 76, 79], 0.115); beep({ w: pulse, f: hz(84), t: 0.86, d: 0.9, hold: 0.45, v: 0.2, vib: 30 }); beep({ f: hz(79), t: 0.86, d: 0.9, hold: 0.45, v: 0.07 });
      [96, 100, 103, 108].forEach((m, i) => beep({ w: 'triangle', f: hz(m), t: 0.95 + i * 0.07, d: 0.2, v: 0.09 }));
    },
    caught() { // slipper: swish, SLAP, small slap, a falling "aiyo"
      duckTo(0.3, 0.8); hiss({ d: 0.13, v: 0.14, a: 0.09, f: 600, f2: 2600, q: 2 });
      hiss({ t: 0.14, d: 0.09, v: 0.8, a: 0.001, f: 1500, q: 0.6 }); beep({ w: 'triangle', f: 260, f2: 110, t: 0.14, d: 0.08, v: 0.35 }); hiss({ t: 0.33, d: 0.07, v: 0.45, a: 0.001, f: 1800, q: 0.7 });
      beep({ w: pulse, f: 620, f2: 700, t: 0.48, d: 0.14, hold: 0.1, v: 0.12 }); beep({ w: pulse, f: 640, f2: 300, t: 0.62, d: 0.42, hold: 0.1, v: 0.14, vib: 60 });
    },
  };

  const DRIVE = ['easy', 'mid', 'hard', 'siao'];
  const api = {
    muted: false,
    unlock() { // call from a tap or key press; safe to call every time
      if (!ready) {
        try {
          if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; ctx = new A({ latencyHint: 'interactive' }); }
          build();
          const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.onended = () => s.disconnect(); s.start(0); // iOS wants a real sound inside the tap
          listen(); ready = true;
        } catch { ctx = test.ctx || null; return; }
        route(); siren();
        if (zone) amb = ambOn(zone);
        if (tod) sky = ambOn(tod);
      }
      wake(); kickLoop();
    },
    setMuted(b) { api.muted = !!b; if (api.muted) gutOff(); if (ready) master.gain.setTargetAtTime(api.muted ? 0 : 1, now(), 0.02); },
    music(name) {
      const n = Object.keys(TRACKS).includes(name) ? name : null;
      if (!DRIVE.includes(n)) { api.rush(false); gutOff(); } // menu, map or trip over: nobody is hungry or rich any more
      if (n === wanted) return;
      wanted = n; route();
    },
    // Every frame: list of { id, model, d (metres ahead, negative behind), x, v }. px = the player's x, for left and right.
    traffic(list, px = 0) {
      if (!ready || api.muted || !list) return;
      const t = now();
      if (t - trafficAt < 0.05 && t >= trafficAt) { roadAt = t; return; } // about 20 updates a second is plenty
      trafficAt = t; roadOn();
      for (let k = 0; k < 4; k++) { bestI[k] = -1; bestD[k] = REACH; }
      for (let i = 0; i < list.length; i++) { // the four nearest, kept in order
        let a = Math.abs(list[i].d), j = i; if (!(a < REACH) || list[i].model === 'person') continue;
        for (let k = 0; k < 4; k++) if (a < bestD[k]) { const d = bestD[k], q = bestI[k]; bestD[k] = a; bestI[k] = j; a = d; j = q; if (j < 0) break; }
      }
      for (let i = 0; i < 4; i++) { const v = road.vs[i]; v.next = null; for (let k = 0; k < 4; k++) if (bestI[k] >= 0 && list[bestI[k]].id === v.id) { v.next = list[bestI[k]]; bestI[k] = -1; } }
      for (let i = 0; i < 4; i++) {
        const v = road.vs[i];
        if (v.next) { if (v.P && t >= v.wait) drive(v, v.next, px, t); continue; }
        if (v.id !== null) { v.id = null; v.P = null; v.wait = t + 0.25; v.lv.gain.setTargetAtTime(0, t, 0.05); } // fade before taking a new vehicle
        if (t < v.wait) continue;
        for (let k = 0; k < 4; k++) if (bestI[k] >= 0) {
          const n = list[bestI[k]], P = CARS[KIND[n.model] || 'car']; bestI[k] = -1;
          v.id = n.id; v.P = P; v.d = n.d; v.t = t; v.c = 0; v.rang = false;
          v.lp.frequency.setTargetAtTime(P.lp, t, 0.02); v.nf.frequency.setTargetAtTime(P.nf, t, 0.02); v.l.frequency.setTargetAtTime(P.r, t, 0.02); v.dp.gain.setTargetAtTime(P.dp, t, 0.02); v.ge.gain.setTargetAtTime(P.e, t, 0.02);
          drive(v, n, px, t); break;
        }
      }
    },
    // About 4 times a second while driving. speed is 0..1 (or metres a second); night 0..1 only swaps in the night sounds when no time is given.
    world({ time, zone: z, speed = 0, night = 0, low = false } = {}) {
      const n = TIMES.includes(time) ? time : night > 0.6 ? 'night' : tod || 'evening';
      if (z !== undefined) api.ambience(z);
      if (n !== tod) { tod = n; if (ready) { if (sky) ambOff(sky); sky = ambOn(n); kickLoop(); } }
      if (!ready || api.muted) return;
      const t = now(), s = clamp01(speed > 1 ? speed / 46 : speed); roadOn();
      if (t - worldAt < 0.1 && t >= worldAt) return;
      worldAt = t; const windy = zone === 'bridge' ? 1.6 : 1;
      road.wind.gain.setTargetAtTime(0.13 * s * s * windy, t, 0.3); road.windF.frequency.setTargetAtTime(480 + 900 * s, t, 0.3);
      road.tyre.gain.setTargetAtTime(0.16 * s, t, 0.3); road.rat.gain.setTargetAtTime(low ? 0.05 + 0.05 * s : 0, t, 0.2);
    },
    // A speech bubble opened: music and street step back for a moment.
    // life.js calls this when something with a sound is about to be beside us: kind, side (-1 left, 1 right), T = seconds until then. Most calls are let go on purpose.
    life(kind, side = 1, T = 0.5) {
      if (!ready || api.muted || hidden) return false;
      const t = now(), i = lifeEnd[0] <= t ? 0 : lifeEnd[1] <= t ? 1 : -1; if (kind === 'kopi' && (tod === 'evening' || tod === 'night') && Math.random() < 0.5) kind = 'wok';
      if (!Object.hasOwn(LIFE, kind) || i < 0 || t < lifeNext || kind === lifeWas || t - loudT < 1 || t - warnT < 0.8 || sirenOn || liveAt(t) > 13) return false;
      T = Math.max(0, Math.min(1.5, +T || 0)); const g = gain(0.35, null), k = (a) => 1 + 0.045 * Math.tanh((T - a) / 0.18), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; let end = 0;
      wild ||= gain(1, street); g.left = 0; g.nodes = [g]; g.gain.setValueAtTime(0.35, t); g.gain.linearRampToValueAtTime(1, t + T + 0.05); // comes up as we near it, falls away behind
      g.gain.setTargetAtTime(0.16, t + T + 0.1, 0.35); if (p) { p.pan.setValueAtTime(side * 0.25, t); p.pan.linearRampToValueAtTime(side * 0.8, t + T + 0.25); g.connect(p); p.connect(wild); g.nodes.push(p); } else g.connect(wild);
      const vol = gain(LL[kind], g); g.nodes.push(vol); vol.left = 0; vol.nodes = g.nodes; dst = vol; try { end = LIFE[kind](k, T); } finally { dst = sfx; }
      lifeEnd[i] = t + end; lifeWas = kind; lifeNext = t + 1.5 + Math.random() * 2.5; return true;
    },
    talk() { if (ready && !api.muted) { duckTo(0.72, 0.9); duckTo(0.75, 0.9, street); } },
    siren(on) { sirenOn = !!on; siren(); }, // police arriving: fades in, music drops back; safe to call every frame
    // Every frame while driving: 0 = fine, 1 = nearly empty. Stops by itself 0.7 s after the calls stop, and on mute or a menu tune.
    hungry(level) {
      const l = clamp01(level); if (!ready || api.muted || hidden) return;
      if (l < 0.01) { gutOff(); return; }
      const t = gutAt = now();
      if (!gut) { const g = gain(0, master), am = gain(0.6, g), o = ctx.createOscillator(), k = gain(0.4, am.gain); o.frequency.value = 13; o.connect(k); o.start(t); gut = { g, am, o, k, lv: -1, n: 0, next: t + 0.05 }; kickLoop(); }
      if (Math.abs(l - gut.lv) > 0.02) { gut.lv = l; gut.g.gain.setTargetAtTime(0.18 + 0.42 * l, t, 0.2); }
    },
    rush(on) { // double coins: the tune runs 4% faster with a bright layer on top; safe to call every frame
      if (rushOn === !!on) return; rushOn = !!on; if (cur) cur.sp = pace(cur.T);
    },
    has: (name) => SOUNDS.includes(name),
    warmTalk() { const l = VISIT.flatMap((v) => [...v.in, ...v.eat, ...v.go]); let i = 0; const go = () => { if (ready && i < l.length) { line(l[i][0], l[i][1]); i++; setTimeout(go, 120); } }; setTimeout(go, 300); }, // a few ms each, spread out, so nothing stutters at the stall
    // Very quiet street bed for a zone, or null to stop. Cross-fades, same zone twice is a no-op.
    ambience(z) {
      const n = ZONES.includes(z) ? z : null;
      if (n === zone) return;
      zone = n;
      if (!ready) return;
      if (amb) { ambOff(amb); amb = null; }
      if (n) { amb = ambOn(n); kickLoop(); }
    },
    setIntensity(x) {
      const i = clamp01(x);
      if (Math.abs(i - inten) < 0.01) return;
      inten = i;
      if (!ready) return;
      const t = now(), L = layers(i); tone.frequency.setTargetAtTime(cutoff(i), t, 0.4);
      if (cur) for (const k of ['harm', 'arp', 'hat']) cur[k].gain.setTargetAtTime(L[k], t, 0.4);
    },
    engine(speed01, on) {
      if (!ready) return;
      const t = now();
      if (!on || api.muted) {
        if (eng) { const e = eng; eng = null; e.g.gain.cancelScheduledValues(t); e.g.gain.setTargetAtTime(0, t, 0.06); e.a.onended = () => { for (const n of [e.a, e.b, e.f, e.g]) n.disconnect(); }; e.b.stop(t + 0.4); e.a.stop(t + 0.4); }
        return;
      }
      const s = clamp01(speed01);
      if (!eng) {
        const g = gain(0, master), f = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator();
        f.type = 'lowpass'; f.frequency.value = 400; f.connect(g); a.connect(f); b.connect(f); a.type = 'sawtooth'; b.type = 'triangle'; b.detune.value = 9;
        a.frequency.value = 74; b.frequency.value = 111; a.start(t); b.start(t); eng = { a, b, f, g }; engV = -1;
      }
      if (engV >= 0 && (t - engAt < 0.08 || Math.abs(s - engV) < 0.004)) return; // called every frame, updates about 12 times a second
      engAt = t; engV = s;
      const f = 74 + 42 * s + 26 * ((s * 3.999) % 1); // four gears, so the note never just climbs
      eng.a.frequency.setTargetAtTime(f, t, 0.12); eng.b.frequency.setTargetAtTime(f * 1.5, t, 0.12);
      eng.f.frequency.setTargetAtTime(380 + 420 * s, t, 0.15); eng.g.gain.setTargetAtTime(0.034 + 0.014 * s, t, 0.15);
    },
    play(name, opts) {
      if (!ready || api.muted || hidden || !SOUNDS.includes(name)) return;
      const t = now();
      if (last[name] !== undefined && t - last[name] < 0.045) return; // same sound twice in one frame
      if (liveAt(t) >= CAP && !name.startsWith('crash') && !['crash', 'caught', 'horn', 'superhorn', 'wasted', 'oi', 'fly'].includes(name)) return;
      last[name] = t;
      if (CLEAR.includes(name)) { loudT = t; duckTo(0.3, 0.55, street); } // nothing on the street may cover these
      if (WARN.includes(name)) { warnT = t; if (wild) duckTo(0.3, 0.5, wild); } // street life steps back for these too
      const o = opts || {}; routed(name === 'move' && o.dir && o.pan === undefined ? { ...o, pan: o.dir * 0.4 } : o, FX[name], sfx, LV[name]);
    },
  };
  if (test.ctx) api._ = { pump, voices, liveAt, LIFE: Object.keys(LIFE) };
  return api;
}
