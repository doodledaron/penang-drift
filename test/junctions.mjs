// Junction test, about a minute: the road's shape in JS and in the real shader agree, junctions stand where they may, one lane is always open, a careful driver gets through.
//   node test/junctions.mjs [seeds per trip]   (needs Chrome for the shader part, says so if there is none)
import { existsSync } from 'node:fs';
import { road, setRoad, drive, place, pose, heading, ROAD_GLSL, NODES, STEP } from '../src/path.js';
import { ON_WAY, JUNCTIONS, turnsOf, calmOf } from '../src/junctions.js';
import { DESTS, makeTrip, setTrip } from '../src/levels.js';
import { Sim, LX, P } from '../src/sim.js';
const SEEDS = +(process.argv[2] || 2), bad = [], need = (ok, m) => { if (!ok) bad.push(m); }, tripOf = (dest, seed) => makeTrip({ dest, seed }), deg = 180 / Math.PI;

// A. where they stand
{
  let n = 0, trips = 0, worst = 0, soft = 0, tear = 0;
  for (const d of DESTS) for (let seed = 1; seed <= 12; seed++) {
    const t = tripOf(d.id, seed), J = t.junctions, w = `${d.id}/${seed}`; trips++; n += J.length;
    need(J.map((j) => j.id).join() === ON_WAY[d.id].map((q) => q[0]).join(), `${w}: junctions missing or out of order`); need(J.length >= (['tbahang', 'natpark'].includes(d.id) ? 1 : 2) && J.length <= 4, `${w}: ${J.length} junctions`); need(t.total <= 3000, `${w}: ${t.total} m`);
    J.forEach((j, i) => {
      const hit = (a, b) => j.S1 > a && j.S0 < b;
      need(!t.stops.some((q) => hit(q.S - 100, q.S + 30)), `${w} ${j.id}: at a food stop`); need(j.bend || !t.bumps.some((b) => hit(b.S - 20, b.S + b.len + 20)), `${w} ${j.id}: on bumps`); need(j.S1 < t.total - 150, `${w} ${j.id}: at the arrival`); need(j.S0 > 150, `${w} ${j.id}: at the start`);
      need(!(t.legs[0].zone === 'bridge' && j.S0 < t.legs[0].len), `${w} ${j.id}: on Penang Bridge`); if (i) need(j.S0 - J[i - 1].S1 >= 80, `${w} ${j.id}: too close to the one before`);
      if (j.ring) need(j.arcs[1][1] < 0 && j.arcs[2][1] > 0 && j.arcs[3][1] < 0, `${j.id}: not clockwise`); // left in, right round, left out
    });
    setRoad(t.total, turnsOf(t), calmOf(t)); for (const j of J) if (j.bend) soft = Math.max(soft, Math.abs(heading(j.S1) - heading(j.S0) - j.end.h)); else worst = Math.max(worst, Math.abs(heading(j.S1) - heading(j.S0) - j.end.h)); // a plain bend may end between two nodes
    // the road and its kerb must be in one piece. Beside a circle the street's own ground is cut away, elsewhere it must hold 9 m out too
    if (seed === 1) for (const j of J) for (let S = j.S0 - 6; S < j.S1 + 6; S += 2.7) { drive(S); for (let k = 12; k < 40; k++) for (const x of j.ring ? [-5.5, 0, 5.5] : [-9, 0, 9]) { const s = k * STEP - road.at, a = place(x, s - 1e-6), ax = a.x, az = a.z, b = place(x, s + 1e-6); tear = Math.max(tear, Math.hypot(ax - b.x, az - b.z)); } }
  }
  need(worst < 1e-6 && soft < 0.02, `road turns ${worst} (bends ${soft}) rad away from its plan`); need(tear < 0.01, `the road jumps by ${tear} m between two nodes`); need(n > 1000, 'too few junctions to say anything');
  console.log(`A ${n} junctions on ${trips} trips, types ${[...new Set(Object.values(JUNCTIONS).map((j) => j.type))].join(' ')}, turn error ${(worst * deg).toExponential(1)} degrees (plain bends ${(soft * deg).toFixed(2)}), jump between nodes ${(tear * 1000).toFixed(2)} mm`);
}

// B. the picture (shader, on the graphics card) and the game (JS) put things in the same spot
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(CHROME)) console.log('B SKIPPED: no Chrome, shader not compared');
else {
  const cases = []; let skip = 0;
  for (const id of ['gurney', 'balikpulau', 'warmuseum', 'keklok', 'bluemansion']) {
    const t = tripOf(id, 7); setRoad(t.total, turnsOf(t), calmOf(t));
    for (const j of t.junctions) for (let S = j.S0 - 90; S < j.S1 + 40; S += 7.3137) {
      drive(S); const o = pose(j.S0, []), pts = [], want = [];
      for (let s = -20; s < 200; s += 6.7037) for (const x of [-30, -4.4, 0, 2.2, 9, 26]) { const f = (s + road.at) / STEP; if (Math.abs(f - Math.round(f)) < 1e-3) { skip++; continue; } // right on a node: 32 and 64 bits may take a different side, see 'jump' in A
        const q = place(x, s); pts.push(x, 1, -s); want.push(q.x, q.z); }
      for (const [x, z] of [[0, 0], [12, -30], [-20, -8]]) { pts.push(x, 1001, z + S); want.push(o[0] + x * Math.cos(o[2]) - z * Math.sin(o[2]), o[1] + x * Math.sin(o[2]) + z * Math.cos(o[2])); }
      cases.push({ data: [...road.data], at: road.at, S, still: [o[0], o[1], o[2], 0], pts, want });
    }
  }
  const { default: puppeteer } = await import('puppeteer-core'), b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage(), r = await p.evaluate((cases, glsl, N) => {
      const g = document.createElement('canvas').getContext('webgl2'), sh = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(q)); return q; }, pr = g.createProgram();
      g.attachShader(pr, sh(g.VERTEX_SHADER, `#version 300 es\nprecision highp float;\n${glsl}\nin vec3 p; out vec3 o; void main(){ o = onRoad(p); gl_Position = vec4(0.0); }`)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 c; void main(){ c = vec4(1.0); }'));
      g.transformFeedbackVaryings(pr, ['o'], g.INTERLEAVED_ATTRIBS); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr)); g.useProgram(pr); g.enable(g.RASTERIZER_DISCARD);
      const U = (n) => g.getUniformLocation(pr, n), tex = g.createTexture(), A = g.createBuffer(), O = g.createBuffer(), loc = g.getAttribLocation(pr, 'p'); g.bindTexture(g.TEXTURE_2D, tex); for (const q of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, q, g.NEAREST);
      let worst = 0, n = 0;
      for (const c of cases) {
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, N, 1, 0, g.RGBA, g.FLOAT, new Float32Array(c.data)); g.uniform1f(U('uRoadAt'), c.at); g.uniform1f(U('uRun'), c.S); g.uniform4fv(U('uStill'), [...c.still, 0, 0, 0, 0]); g.uniform4fv(U('uMid'), [0, 0, 0, 0, 0, 0, 0, 0]);
        g.bindBuffer(g.ARRAY_BUFFER, A); g.bufferData(g.ARRAY_BUFFER, new Float32Array(c.pts), g.STREAM_DRAW); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 3, g.FLOAT, false, 0, 0);
        const k = c.pts.length / 3; g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER, O); g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER, k * 12, g.STREAM_READ); g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, O); g.beginTransformFeedback(g.POINTS); g.drawArrays(g.POINTS, 0, k); g.endTransformFeedback();
        const out = new Float32Array(k * 3); g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER, 0, out); g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, null);
        for (let i = 0; i < k; i++) { worst = Math.max(worst, Math.hypot(out[i * 3] - c.want[i * 2], out[i * 3 + 2] - c.want[i * 2 + 1])); n++; }
      }
      return { worst, n, err: g.getError() };
    }, cases, ROAD_GLSL, NODES);
    need(skip < 500, `${skip} points left out`); need(r.n > 10000 && !r.err, `shader: ${r.n} points, error ${r.err}`); need(r.worst < 0.02, `shader and game differ by ${r.worst} m`); console.log(`B ${r.n} points through the real shader (${skip} right on a node left out), at most ${(r.worst * 1000).toFixed(2)} mm from the game's own place`);
  } finally { await b.close(); }
}

// C. driving. 'reader' looks, waits 0.45 s, then goes to a safe lane. 'slow' also keeps braking. 'idle' never does anything: he has to get hit, or this test proves nothing
function play(dest, seed, how) {
  const t = tripOf(dest, seed); setTrip(t); const s = new Sim({ trip: t, seed, mercy: how === 'idle' }), seen = new Map(), mv = s.move.bind(s), R = { hits: 0, turnHits: 0, wall: 0, haz: 0, near: 0, warn: 9 };
  if (how === 'straight') s.move = (d) => { if (!s.corner || s.corner.done || d !== s.corner.dir) mv(d); }; // changes lane, but never the way the arrow says
  while (s.time < 260 && !s.over && !s.won) {
    s.energy = 100; s.step(1 / 60);
    for (const p of s.patterns) if (p.road && p.revealed && !seen.has(p)) { seen.set(p, s.time); R.haz++; } else if (p.revealed && !seen.has(p)) seen.set(p, s.time);
    const q = s.corner; if (how !== 'idle' && how !== 'straight' && q && !q.done) { q.seen ??= s.time; if (s.time - q.seen > 0.45) s.move(q.dir); }
    if (how !== 'idle') {
      const p = s.patterns.filter((q) => !q.done && q.revealed && s.F < q.exit && s.time - seen.get(q) > 0.45).sort((a, b) => a.contact - b.contact)[0], f = Math.floor(s.time * 60);
      if (p?.safe.length && !p.safe.includes(s.lane) && f % 12 === 0) s.move(Math.sign(p.safe.reduce((x, y) => (Math.abs(y - s.lane) < Math.abs(x - s.lane) ? y : x)) - s.lane)); if (how === 'slow' && f % 50 === 0) s.brake();
    }
    const j = t.junctions.find((q) => s.S > q.S0 - 70 && s.S < q.S1 + 20);
    if (j) { R.near++; const B = [0, 1, 2].map((l) => s.npcs.filter((n) => !n.free && !n.dead && n.d > -3 && n.d < 70 && Math.abs(n.x - LX[l]) < n.hw + P.hw - 0.12).map((n) => [n.d - n.hl, n.d + n.hl])); if (B[0].some((a) => B[1].some((b) => B[2].some((c) => Math.max(a[0], b[0], c[0]) < Math.min(a[1], b[1], c[1]))))) { R.wall++; R.at ||= `${dest}/${seed} ${j.id} S=${s.S.toFixed(0)}: ` + s.npcs.filter((n) => n.d > -3 && n.d < 70).map((n) => `${n.role} x${n.x.toFixed(1)} d${n.d.toFixed(0)}`).join(', '); } }
    for (const e of s.events) if (e.type === 'hit') { R.hits++; if (s.pat(e.n?.p)?.road) { R.turnHits++; R.how ||= `${dest}/${seed} ${s.pat(e.n.p).kind} S=${s.S.toFixed(0)}`; } } s.events.length = 0;
  }
  R.won = s.won; R.end = s.over; return R;
}
for (const how of ['reader', 'slow', 'idle']) {
  const T = { trips: 0, won: 0, hits: 0, turnHits: 0, wall: 0, haz: 0 };
  for (const d of DESTS) for (let seed = 1; seed <= (how === 'reader' ? SEEDS : 1); seed++) { const r = play(d.id, seed, how); T.trips++; T.won += r.won ? 1 : 0; for (const k of ['hits', 'turnHits', 'wall', 'haz']) T[k] += r[k]; if (how !== 'idle') { need(!r.wall, `${how}: no open lane, ${r.at}`); need(!r.turnHits, `${how}: hit at a junction, ${r.how}`); need(r.won, `${how}: ${d.id}/${seed} not arrived`); } }
  need(T.haz >= T.trips, `${how}: only ${T.haz} junction hazards`); if (how === 'idle') need(T.turnHits >= 5, `idle: only ${T.turnHits} hits at junctions, they are no danger at all`);
  console.log(`C ${how.padEnd(6)} ${T.trips} trips, ${T.won} arrived, ${T.haz} junction hazards, hit there ${T.turnHits}, hit elsewhere ${T.hits - T.turnHits}, moments with three lanes shut ${T.wall}`);
}
// D. nobody turns for you: a good driver who never steers a corner drives into the barrier at the first one, with a shield, with turbo, always
{ let n = 0, ends = 0; for (const d of DESTS) { const t = tripOf(d.id, 1), first = t.junctions.find((j) => j.corners.length); if (!first) continue; n++; const r = play(d.id, 1, 'straight'); if (r.end?.habit === 'wall' && r.end.turn.j.id === first.id) ends++; else bad.push(`straight: ${d.id} ended by ${r.end?.cause}/${r.end?.habit}`); }
  need(n >= 28, `only ${n} trips with a corner`); console.log(`D ${n} of ${DESTS.length} trips have a corner to take, ${ends} times the driver who never turned hit the first barrier`); }
bad.slice(0, 25).forEach((m) => console.log('  ' + m)); console.log(bad.length ? `FAILED: ${bad.length}` : 'ALL PASS'); process.exitCode = bad.length ? 1 : 0;
