import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { NODES, ROAD_GLSL, drive, road } from './path.js';

// The whole world follows the road's real shape (path.js) and sinks a little with distance, which hides pop-in. All of it in the vertex shader.
export const bend = { value: new THREE.Vector2(0, -0.0008) }; // y = how fast the ground sinks. x is not used any more: the road has a real shape now
export const pathTex = new THREE.DataTexture(road.data, NODES, 1, THREE.RGBAFormat, THREE.FloatType); pathTex.needsUpdate = true;
const PATH = { uBend: bend, uPath: { value: pathTex }, uRoadAt: { value: 0 }, uRun: { value: 0 }, uStill: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uMid: { value: [new THREE.Vector4(), new THREE.Vector4()] } };
export const still = PATH; // crossing.js puts its two places in here
export function follow(S) { drive(S); PATH.uRoadAt.value = road.at; PATH.uRun.value = S; pathTex.needsUpdate = true; } // once a frame
export const pathUniforms = () => ({ ...PATH });
const HEAD = `uniform vec2 uBend; ${ROAD_GLSL}
vec4 sink(vec4 v){ float b = max(0.0, -v.z - 14.0); v.y += uBend.y * b * b; return v; }
vec4 unview(vec4 v){ return vec4((v.xyz - viewMatrix[3].xyz) * mat3(viewMatrix), 1.0); }
`;
export const BENDV = HEAD + 'vec4 bendView(vec4 v){ return sink(viewMatrix * vec4(onRoad(unview(v).xyz), 1.0)); }\nvec4 bendAt(vec4 v, vec4 mid){ vec4 q = bendView(mid); q.xyz += v.xyz - mid.xyz; return q; }\n'; // for own shaders: a point in view space, before it is bent. bendAt = the same for pictures that face the camera
// 'road' = along the road. 'face' = a flat picture that keeps facing the camera: only its middle follows the road.
const BEND = {
  road: `{ mvPosition = sink(viewMatrix * vec4(onRoad(unview(mvPosition).xyz), 1.0)); float hc = cos(roadH), hs = sin(roadH); NORMAL gl_Position = projectionMatrix * mvPosition; }`,
  face: `{ vec4 mid = vec4(0.0, 0.0, 0.0, 1.0);
#ifdef USE_INSTANCING
mid = instanceMatrix * mid;
#endif
mid = modelMatrix * mid; mvPosition = sink(viewMatrix * vec4(unview(mvPosition).xyz + onRoad(mid.xyz) - mid.xyz, 1.0)); gl_Position = projectionMatrix * mvPosition; }`,
};
const TURN = `
#ifndef FLAT_SHADED
{ vec3 nw = vNormal * mat3(viewMatrix); vNormal = (viewMatrix * vec4(nw.x * hc - nw.z * hs, nw.y, nw.x * hs + nw.z * hc, 0.0)).xyz; }
#endif
`;
const HAZE = 'float e = roadS + 9.0; vFogDepth = max(vFogDepth, e - 45.0 * (1.0 - smoothstep(80.0, 130.0, e)));'; // round a corner the far end of a street is close to the eye, but it still has to fade
const patch = (how) => (s) => {
  Object.assign(s.uniforms, PATH); const lit = s.vertexShader.includes('#include <normal_pars_vertex>');
  s.vertexShader = HEAD + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + BEND[how].replace('NORMAL', lit ? TURN : '')).replace('#include <fog_vertex>', `#include <fog_vertex>\n#ifdef USE_FOG\n{ ${HAZE} }\n#endif`);
};
const PATCH = { road: patch('road'), face: patch('face') };
export const bendy = (m, how = 'road') => { m.onBeforeCompile = PATCH[how]; m.customProgramCacheKey = () => how; return m; };
// Surface grain: one tiling 256 px picture for the whole world. R = fine speckle, G = soft blotches, B = brushed streaks.
// It has mipmaps, so it melts away in the distance instead of shimmering.
let _grain; export const grain = () => {
  if (_grain) return _grain; const N = 256, d = new Uint8Array(N * N * 4), rnd = (x, y, s) => hash(((x % s) + s) % s + (((y % s) + s) % s) * 977 + s * 7919);
  const val = (x, y, s) => { const u = (x / N) * s, v = (y / N) * s, i = Math.floor(u), j = Math.floor(v), f = (t) => t * t * (3 - 2 * t), a = f(u - i), b = f(v - j); return lerp(lerp(rnd(i, j, s), rnd(i + 1, j, s), a), lerp(rnd(i, j + 1, s), rnd(i + 1, j + 1, s), a), b); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4;
    d[k] = 255 * (rnd(x, y, 256) * 0.45 + val(x, y, 128) * 0.55); d[k + 1] = 255 * (val(x, y, 6) * 0.5 + val(x, y, 17) * 0.32 + val(x, y, 48) * 0.18); d[k + 2] = 255 * (val(x, y * 0 + 3, 128) * 0.6 + val(x, y, 64) * 0.4); d[k + 3] = 255; }
  _grain = new THREE.DataTexture(d, N, N); _grain.wrapS = _grain.wrapT = THREE.RepeatWrapping; _grain.magFilter = THREE.LinearFilter; _grain.minFilter = THREE.LinearMipmapLinearFilter; _grain.generateMipmaps = true; _grain.anisotropy = 4; _grain.needsUpdate = true; return _grain;
};
// Vinyl toy finish: matte colour, a broad soft highlight, a thin warm rim and a little darkening near the ground.
export const lifeT = { value: new THREE.Vector2(0, 1) }; // seconds, strength
const patchToy = (how) => (s) => {
  PATCH[how](s);
  s.uniforms.uGrain = { value: grain() }; s.uniforms.uLife = lifeT; // people standing about: life = sway and head turn (xz), hop (y), own rhythm (w)
  s.vertexShader = 'varying float vGnd; varying vec2 vGr;\nattribute vec4 life;\nuniform vec2 uLife;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vGnd = smoothstep(-0.05, 0.55, mod(position.y + 200.0, 1000.0) - 200.0); // junction pieces are 1000 higher, see path.js
vGr = vec2(position.x + position.y * 0.73, position.z + position.y * 0.61); // never stretches, whichever way a face looks
{ float lp = life.w + uLife.x; float lk = smoothstep(-0.35, 0.35, sin(lp * 0.9)) - smoothstep(-0.3, 0.3, sin(lp * 0.37 + 2.0)); transformed += life.xyz * vec3(lk, abs(sin(lp * 5.2)), lk) * uLife.y; }`);
  s.fragmentShader = 'varying float vGnd; varying vec2 vGr; uniform sampler2D uGrain;\n' + s.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.74, 1.0, vGnd);\nfloat gFine = texture2D(uGrain, vGr * 0.9).r - 0.5, gBlot = texture2D(uGrain, vGr * 0.11).g - 0.5;\ndiffuseColor.rgb *= 1.0 + gFine * 0.26 + gBlot * 0.34;')
    .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength *= clamp(1.0 + gFine * 1.6 + gBlot * 1.2, 0.3, 1.8);')
    .replace('#include <opaque_fragment>', `float rim = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0); rim *= rim * rim;
      outgoingLight += (diffuseColor.rgb * 0.55 + vec3(0.10, 0.075, 0.05)) * rim * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0));
      #include <opaque_fragment>`);
};
export const toy = (m, how = 'road') => { m.onBeforeCompile = patchToy(how); m.customProgramCacheKey = () => 'toy' + how; return m; };
export const paintMat = toy(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x2c2824 }));
// Soft blob contact shadows; draw with Builder.buildShadow() or a plain flat quad.
let _soft; const softMap = () => (_soft ||= canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.72)'); r.addColorStop(0.75, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
let _sh; export const shadowMat = () => (_sh ||= bendy(new THREE.MeshBasicMaterial({ color: 0x1c0f22, map: softMap(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));

// ---- smooth primitives (all indexed, real normals)
function raw(p, n, ix) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); if (!n) g.computeVertexNormals(); return g; }
export function chamferBox(w, h, l, r) { // 44 triangles; normals run across the chamfer so it shades like a rounded edge
  const H = [w / 2, h / 2, l / 2], p = [], n = [], ix = [], id = (c, a) => c * 3 + a;
  for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) { p.push(s[k] * (H[k] - (k === a ? 0 : r))); n.push(k === a ? s[k] : 0); } }
  const P = (i) => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
  const tri = (a, b, c) => { const A = P(a), N = P(b).sub(A).cross(P(c).sub(A)), M = A.clone().add(P(b)).add(P(c)); N.dot(M) < 0 ? ix.push(a, c, b) : ix.push(a, b, c); };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let a = 0; a < 3; a++) { const u = 1 << ((a + 1) % 3), v = 1 << ((a + 2) % 3), o = 1 << a; for (const s of [0, o]) quad(id(s, a), id(s | u, a), id(s | u | v, a), id(s | v, a)); }
  for (let e = 0; e < 3; e++) { const a = (e + 1) % 3, b = (e + 2) % 3, E = 1 << e; for (const s of [0, 1 << a]) for (const t of [0, 1 << b]) quad(id(s | t, a), id(s | t | E, a), id(s | t | E, b), id(s | t, b)); }
  for (let c = 0; c < 8; c++) tri(id(c, 0), id(c, 1), id(c, 2));
  return raw(p, n, ix);
}
function softCyl(r, h, seg, r2) { // cylinder with a softened rim
  const b = Math.min(0.05, h * 0.25, Math.max(r, r2) * 0.25), p = [], n = [], ix = [], sl = (r - r2) / h, k = 1 / Math.hypot(1, sl);
  const rings = [[Math.max(0, r2 - b), h / 2, 0, 1], [r2, h / 2 - b, k, sl * k], [r, -h / 2 + b, k, sl * k], [Math.max(0, r - b), -h / 2, 0, -1]];
  for (const [R, y, nr, ny] of rings) for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); p.push(R * s, y, R * c); n.push(nr * s, ny, nr * c); }
  const w = seg + 1; for (let j = 0; j < 3; j++) for (let i = 0; i < seg; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const t = p.length / 3; p.push(0, h / 2, 0, 0, -h / 2, 0); n.push(0, 1, 0, 0, -1, 0); for (let i = 0; i < seg; i++) ix.push(t, i, i + 1, t + 1, 3 * w + i + 1, 3 * w + i);
  return raw(p, n, ix);
}
// A patch of sphere with its rim tucked in: hair, caps, helmets, scarves. Front is +z, a = half-angle of the gap left open at the front.
function shell(r, a, th0, th1, ws, hs) {
  const p = [], ix = [], open = a > 0, V = [], U = [];
  if (th0 > 0) V.push([th0, 0.93]); for (let j = 0; j <= hs; j++) V.push([th0 + ((th1 - th0) * j) / hs, 1]); V.push([th1 + 0.02, 0.9]);
  if (open) U.push([a, 0.93]); for (let i = 0; i <= ws; i++) U.push([a + ((Math.PI * 2 - 2 * a) * i) / ws, 1]); if (open) U.push([Math.PI * 2 - a, 0.93]);
  for (const [t, m] of V) for (const [f, q] of U) { const R = r * Math.min(m, q); p.push(R * Math.sin(t) * Math.sin(f), R * Math.cos(t), R * Math.sin(t) * Math.cos(f)); }
  const w = U.length; for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
  const g = raw(p, null, ix); if (open) return g;
  g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m;
}
// Smooth hull through rounded-rectangle sections [z, halfWidth, yBottom, yTop, cornerRadius], front (-z) to back. e rounds the two ends.
function loft(secs, e, cs) {
  const cut = (s, d, dz) => [s[0] + dz, Math.max(0.01, s[1] - d), s[2] + d, Math.max(s[2] + d + 0.01, s[3] - d), Math.max(0.01, s[4] - d * 0.4)];
  const f = secs[0], l = secs[secs.length - 1], S = e ? [cut(f, e, 0), cut(f, e * 0.3, e * 0.3), cut(f, 0, e), ...secs.slice(1, -1), cut(l, 0, -e), cut(l, e * 0.3, -e * 0.3), cut(l, e, 0)] : secs;
  const p = [], ix = [], n = 4 * (cs + 1);
  for (const [z, hw, y0, y1, r0] of S) { const r = Math.min(r0, hw, (y1 - y0) / 2); for (let q = 0; q < 4; q++) for (let i = 0; i <= cs; i++) { const a = (q + i / cs) * Math.PI / 2, cx = (q === 0 || q === 3 ? 1 : -1) * (hw - r), cy = q < 2 ? y1 - r : y0 + r; p.push(cx + r * Math.cos(a), cy + r * Math.sin(a), z); } }
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); ix.push(a, b, a + n, b, b + n, a + n); }
  for (const j of [0, S.length - 1]) { const c = p.length / 3, s = S[j]; p.push(0, (s[2] + s[3]) / 2, s[0]); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); j ? ix.push(c, a, b) : ix.push(c, b, a); } }
  return raw(p, null, ix);
}

export class Builder { // collects primitives into one vertex-coloured geometry = one draw call
  constructor() { this.parts = []; this.blobs = []; this.piv = {}; }
  // everything fn adds belongs to moving part `bone`, which turns about `pivot`
  tag(bone, pivot, fn) { const a = this.parts.length; fn(this); for (let i = a; i < this.parts.length; i++) this.parts[i].userData.bone = bone; if (pivot && !this.piv[bone]) this.piv[bone] = new THREE.Vector3(...pivot); return this; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.index) g = mergeVertices(g, 1e-4);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(g); return this;
  }
  // prop-sized boxes get a soft edge automatically; slabs and slivers stay plain
  box(w, h, l, x, y, z, color, rx, ry, rz) { const m = Math.min(w, h, l), M = Math.max(w, h, l); return this.add(m >= 0.07 && M <= 4 ? chamferBox(w, h, l, Math.min(0.07, m * 0.28)) : new THREE.BoxGeometry(w, h, l), color, x, y, z, rx, ry, rz); }
  // properly rounded box, r = corner radius, s = 1 (108 triangles) or 2 (300)
  rbox(w, h, l, x, y, z, color, r = 0.12, s = 1, rx = 0, ry = 0, rz = 0) { return this.add(new RoundedBoxGeometry(w, h, l, s, Math.min(r, Math.min(w, h, l) * 0.499)), color, x, y, z, rx, ry, rz); }
  // cylinder; axis 'x' lies across the car (wheels), 'y' stands up
  cyl(r, h, x, y, z, color, axis = 'y', seg = 12, r2 = r) { const g = Math.max(r, r2) >= 0.12 ? softCyl(r, h, seg, r2) : new THREE.CylinderGeometry(r2, r, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); return this.add(g, color, x, y, z); }
  ball(r, x, y, z, color, d = 1) {
    let g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
    const q = g.attributes.position.array, n = new Float32Array(q.length); for (let i = 0; i < n.length; i++) n[i] = q[i] / r;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return this.add(g, color, x, y, z);
  }
  // smooth sphere or ellipsoid
  orb(rx, ry, rz, x, y, z, color, seg = 12, a = 0, b = 0, c = 0) { return this.add(new THREE.SphereGeometry(1, seg, seg <= 6 ? 3 : Math.round(seg * 0.7)).scale(rx, ry, rz), color, x, y, z, a, b, c); }
  // capsule between two points: limbs, frames, handles
  cap(r, A, B, color, seg = 6, r2 = r) {
    const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), L = d.length(), g = new THREE.CapsuleGeometry(r, L, r < 0.045 ? 1 : seg > 12 ? 3 : 2, r < 0.03 ? Math.min(seg, 5) : seg);
    if (r2 !== r) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = Math.min(1, Math.max(0, q.getY(i) / L + 0.5)), k = lerp(1, r2 / r, t); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } }
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); a.add(b).multiplyScalar(0.5); return this.add(g, color, a.x, a.y, a.z);
  }
  shell(r, x, y, z, color, { gap = 0, from = 0, to = 1.6, ws = 12, hs = 5, rx = 0 } = {}) { return this.add(shell(r, gap, from, to, ws, hs), color, x, y, z, rx); }
  loft(secs, color, e = 0.1, cs = 3) { return this.add(loft(secs, e, cs), color); }
  ring(R, r, x, y, z, color, rx = 0, ry = 0, seg = 12) { return this.add(new THREE.TorusGeometry(R, r, r < 0.02 ? 3 : 4, seg), color, x, y, z, rx, ry); }
  // side profile [forward, up] extruded across the width
  prof(pts, w, color, x = 0, bevel = 0.05) {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    let g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(Math.PI / 2); g.deleteAttribute('uv'); g = toCreasedNormals(g, 0.95);
    return this.add(g, color, x, 0, 0);
  }
  // soft contact shadow under something standing at x,z (y = ground height)
  shadow(x, z, rx, rz = rx, y = 0.02) { this.blobs.push([x, y, z, rx, rz]); return this; }
  // copy another builder in, moved, turned and scaled
  put(o, { x = 0, y = 0, z = 0, ry = 0, scale = 1 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(scale, scale, scale));
    for (const g of o.parts) { const l = g.attributes.life; if (l && ry) { const c = Math.cos(ry), n = Math.sin(ry); for (let i = 0; i < l.count; i++) { const a = l.getX(i), b = l.getZ(i); l.setX(i, a * c + b * n); l.setZ(i, b * c - a * n); } } this.parts.push(g.applyMatrix4(m)); }
    for (const q in o.piv) this.piv[q] ||= o.piv[q].clone().applyMatrix4(m);
    for (const [a, b, c, d, e] of o.blobs) { const v = new THREE.Vector3(a, b, c).applyMatrix4(m); this.blobs.push([v.x, v.y, v.z, d * scale, e * scale]); } return this;
  }
  build() {
    if (this.parts.some((g) => g.attributes.life)) for (const g of this.parts) if (!g.attributes.life) g.setAttribute('life', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4));
    return mergeGeometries(this.parts);
  }
  buildShadow() { // geometry for a Mesh using shadowMat(), or null
    if (!this.blobs.length) return null; const p = [], u = [], ix = [];
    this.blobs.forEach(([x, y, z, a, b], i) => { p.push(x - a, y, z + b, x + a, y, z + b, x + a, y, z - b, x - a, y, z - b); u.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
  }
  mesh() { const m = new THREE.Mesh(this.build(), paintMat), s = this.buildShadow(); m.frustumCulled = false; if (s) { const k = new THREE.Mesh(s, shadowMat()); k.frustumCulled = false; k.renderOrder = -1; m.add(k); } return m; }
}
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: w <= 512 }), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Real-surface wear painted over a canvas: speckle of small stones, soft stains. k = strength
export function wear(g, w, h, { stones = 0, stains = 0, k = 1, seed = 1, wrap = false } = {}) {
  let r = seed * 7919; const n = () => hash(r++);
  for (let i = 0; i < stains; i++) { const x = n() * w, y = n() * h, q = (0.06 + n() * 0.2) * w, dark = n() < 0.6; for (const o of wrap ? [-h, 0, h] : [0]) { const c = g.createRadialGradient(x, y + o, 0, x, y + o, q); c.addColorStop(0, dark ? `rgba(34,24,38,${0.13 * k})` : `rgba(255,240,220,${0.1 * k})`); c.addColorStop(1, 'rgba(40,30,40,0)'); g.fillStyle = c; g.fillRect(x - q, y + o - q, q * 2, q * 2); } }
  const S = ['rgba(255,248,235,', 'rgba(24,16,30,', 'rgba(150,140,150,', 'rgba(24,16,30,']; for (let i = 0; i < stones; i++) { const t = i & 3, z = 0.8 + n() * 1.7; g.fillStyle = S[t] + ((t === 0 ? 0.2 : 0.26) * k * (0.4 + n() * 0.6)).toFixed(3) + ')'; g.fillRect(n() * w, n() * h, z, z * (0.7 + n() * 0.6)); }
}
export const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
export const lerp = (a, b, t) => a + (b - a) * t;
