// The road's real shape. No Three.js here: the shader in lib.js uses the numbers in `road.data`, and place() below is the same sum in JS.
//
// The game itself stays a straight line: S = metres along the road, x = metres from the middle. This file only says where such a point IS.
// Curvature is summed up every STEP metres: heading first, then position, each step an exact arc. So 90 degree corners, S bends round an
// island and hairpins all come out true, and the car always sits at the origin looking along -z.
export const STEP = 2, NODES = 128, BACK = 22; // metres between nodes, nodes in the shader's table, how many of them lie behind the car
export const FOLD = 0.6, FLAT = 0.32; // on the inside of a sharp bend x is squeezed from 60% of the radius on, so nothing ever turns inside out

// The old gentle weaving of the streets, as curvature (1/m) at S. Always under 1/690.
const weave = (S) => 2 * (Math.sin(S * 0.0042) * 0.00042 + Math.sin(S * 0.0017 + 2) * 0.0003);
const FROM = -80, MORE = 420; // table goes this far before the start and past the end

export const road = {
  data: new Float32Array(NODES * 4), // [x, z, heading, curvature] per node, seen from the car
  at: 0, // metres from the first node to the car
  S: 0, heading: 0, version: 0,
};
let K = null, H = null, X = null, Z = null, n = 0;

// turns = [{ S, len, angle }]: an arc of `len` metres that turns by `angle` (radians, right is positive). calm = [[a, b]]: stretches that are dead straight apart from those arcs.
export function setRoad(total = 3000, turns = [], calm = []) {
  n = Math.ceil((total + MORE - FROM) / STEP) + 1; K = new Float64Array(n); H = new Float64Array(n); X = new Float64Array(n); Z = new Float64Array(n);
  const soft = (S) => { let k = 1; for (const [a, b] of calm) k = Math.min(k, Math.max(0, S < a ? (a - S) / 40 : S > b ? (S - b) / 40 : 0)); return k; };
  for (let i = 0; i < n; i++) {
    const S = FROM + i * STEP; let k = weave(S + STEP / 2) * soft(S + STEP / 2) * STEP;
    for (const t of turns) { const a = Math.max(S, t.S), b = Math.min(S + STEP, t.S + t.len); if (b > a) k += (t.angle * (b - a)) / t.len; }
    K[i] = k / STEP;
    if (i + 1 < n) { const h = H[i] + (K[i] * STEP) / 2, c = STEP * sinc((K[i] * STEP) / 2); H[i + 1] = H[i] + K[i] * STEP; X[i + 1] = X[i] + c * Math.sin(h); Z[i + 1] = Z[i] - c * Math.cos(h); }
  }
  road.version++; drive(0);
}
const sinc = (a) => 1 - (a * a) / 6;
const P = { x: 0, z: 0, h: 0, k: 0 };
function world(S, o = P) { // where the middle of the road is, in the map of the whole trip
  const t = S - FROM, i = Math.max(0, Math.min(n - 1, Math.floor(t / STEP))), f = t - i * STEP, k = f < 0 || i === n - 1 ? 0 : K[i], a = (k * f) / 2, c = f * sinc(a);
  o.x = X[i] + c * Math.sin(H[i] + a); o.z = Z[i] - c * Math.cos(H[i] + a); o.h = H[i] + k * f; o.k = k; return o;
}
export const heading = (S) => world(S).h;
export const curve = (S) => world(S).k;

// The car is at S: refill the table. Call once a frame, before anything is drawn or placed.
export function drive(S) {
  if (!K) setRoad();
  const i0 = Math.floor((S - FROM) / STEP) - BACK, c = world(S, {}), cs = Math.cos(c.h), sn = Math.sin(c.h), d = road.data;
  road.S = S; road.heading = c.h; road.at = S - (FROM + i0 * STEP);
  for (let j = 0; j < NODES; j++) {
    const w = world(FROM + (i0 + j) * STEP), dx = w.x - c.x, dz = w.z - c.z;
    d[j * 4] = dx * cs + dz * sn; d[j * 4 + 1] = dz * cs - dx * sn; d[j * 4 + 2] = w.h - c.h; d[j * 4 + 3] = j && j < NODES - 1 ? w.k : 0;
  }
  return road;
}
// x metres right of the middle, s metres ahead of the car -> where that is around the car. Word for word what ROAD_GLSL does.
export function place(x, s, o = {}) {
  const d = road.data, t = s + road.at, i = Math.max(0, Math.min(NODES - 1, Math.floor(t / STEP))) * 4, f = t - (i / 4) * STEP, k = d[i + 3], a = k * f * 0.5, c = f * (1 - (a * a) / 6), h = d[i + 2] + a, e = d[i + 2] + k * f;
  let u = x * k; if (u > FOLD) x = (FOLD + FLAT * (1 - Math.exp((FOLD - u) / FLAT))) / k;
  o.x = d[i] + c * Math.sin(h) + x * Math.cos(e); o.z = d[i + 1] - c * Math.cos(h) + x * Math.sin(e); o.h = e; return o;
}
// Where the point S of the road is, seen from the car, exact however far behind. o = [x, z, heading, ahead] : for a junction, which stands there as one stiff piece
export function pose(S, o) {
  const c = world(road.S, A), w = world(S, B), dx = w.x - c.x, dz = w.z - c.z, cs = Math.cos(c.h), sn = Math.sin(c.h); o[0] = dx * cs + dz * sn; o[1] = dz * cs - dx * sn; o[2] = w.h - c.h; o[3] = S - road.S; return o;
}
const A = {}, B = {};
export const STILL = 1000; // points of junction n are drawn STILL * (n + 1) higher: that's how the shader knows they are measured from the start of the junction
const f1 = (v) => v.toFixed(4);
export const ROAD_GLSL = `uniform highp sampler2D uPath; uniform float uRoadAt, uRun; uniform vec4 uStill[2], uMid[2]; float roadH, roadS;
vec3 onRoad(vec3 w){
  if (w.y > ${f1(STILL / 2)}) { int n = w.y > ${f1(STILL * 1.5)} ? 1 : 0; vec4 p = uStill[n]; vec2 l = vec2(w.x, w.z - uRun); roadH = p.z; roadS = smoothstep(48.0, 84.0, length(l - uMid[n].xy)) * 134.0 - 9.0;
    return vec3(p.x + l.x * cos(roadH) - l.y * sin(roadH), w.y - ${f1(STILL)} * float(n + 1), p.y + l.x * sin(roadH) + l.y * cos(roadH)); }
  roadS = -w.z; float t = roadS + uRoadAt, i = clamp(floor(t / ${f1(STEP)}), 0.0, ${f1(NODES - 1)}); vec4 q = texelFetch(uPath, ivec2(int(i), 0), 0);
  float f = t - i * ${f1(STEP)}, a = q.w * f * 0.5, c = f * (1.0 - a * a / 6.0), h = q.z + a, x = w.x, u = x * q.w; roadH = q.z + q.w * f;
  if (u > ${f1(FOLD)}) x = (${f1(FOLD)} + ${f1(FLAT)} * (1.0 - exp((${f1(FOLD)} - u) / ${f1(FLAT)}))) / q.w;
  return vec3(q.x + c * sin(h) + x * cos(roadH), w.y, q.y - c * cos(h) + x * sin(roadH)); }
`;
