import * as THREE from 'three';
import { lampMats } from './vehicles.js';
import { bendy, hash, shadowMat } from './lib.js';
import { tune } from './areas.js';
// Morning, noon, evening, night. One base light for the whole trip, and each street leans it a little towards its own colour.
// `at` points to the sun or moon you can see, or to where it is behind the camera. Every shadow falls away from it.
// `key` is the light that models the toys. In the evening and at night it stays on the camera side, so tail lamps and number plates are never black.
const C = (h) => new THREE.Color(h);
export const TIMES = ['morning', 'noon', 'evening', 'night'];
const BASE = {
  morning: { top: '#6fbbe2', bot: '#ffe0a8', fog: '#f5dfba', sky: '#fff0d6', gnd: '#c9ac9a', hemi: 2.15, sun: '#ffd596', sunI: 3.0, night: 0.03, lean: 0.17, at: [0.5, 0.53, 0.69], key: [6, 7, 9], shade: 0.62, long: 1.6, near: 30, far: 124, mist: 0.76, blob: 0.55 },
  noon: { top: '#1f86e0', bot: '#c4ebff', fog: '#cfeaf2', sky: '#ffffff', gnd: '#b5ad9d', hemi: 1.95, sun: '#fffdf2', sunI: 2.7, night: 0, lean: 0.1, at: [-0.27, 0.92, 0.28], key: [-3, 12, 5], shade: 0.42, long: 0.42, near: 62, far: 136, mist: 0.42, blob: 0.7 },
  evening: { top: '#4a4f96', bot: '#ffa07a', fog: '#e09a86', sky: '#edbfc0', gnd: '#6a577a', hemi: 1.7, sun: '#ff9d68', sunI: 1.8, night: 0.55, lean: 0, at: [-0.05, 0.1, -0.99], key: [-6, 12, 9], shade: 0, long: 2.3, near: 45, far: 135, mist: 0.55, blob: 0.6 },
  night: { top: '#0b1036', bot: '#33458f', fog: '#2c3670', sky: '#a3b0f2', gnd: '#514a7c', hemi: 1.75, sun: '#b4c4ff', sunI: 0.95, night: 1, lean: 0.14, at: [-0.17, 0.3, -0.94], key: [-5, 12, 9], shade: 0, long: 1.3, near: 45, far: 135, mist: 0.5, blob: 0.5 },
};
const LEAN = { armenian: '#ffdcae', pantai: '#cdeeff', weld: '#ffc48c', bridge: '#ffd2b4', penang: '#ffaac6', chulia: '#c2a6ff', gurney: '#ffbfae', airitam: '#c2ecba', bayan: '#cfe8f4', balik: '#dcf0ac', ferringhi: '#ffdfae', hill: '#b2e6b6' };
const KEEP = { armenian: 0.28, pantai: 0.22, airitam: 0.28, weld: 0.75, bridge: 0.85, penang: 0.85, chulia: 0.85, gurney: 0.8, bayan: 0.7, balik: 0.75, ferringhi: 0.8, hill: 0.32 }; // evening: share of the street's own dusk; the first three are daytime colours
const DUSK = { armenian: 0.42, pantai: 0.42, weld: 0.42, bridge: 0.45, penang: 0.75, chulia: 0.95, gurney: 0.5, airitam: 0.45, bayan: 0.48, balik: 0.38, ferringhi: 0.5, hill: 0.45 }; // how far the evening has gone on each street
// zones = ZONES of street.js, whose own colours are the evening ones. Returns { morning: [light per zone], ... }
export function palettes(zones) {
  return Object.fromEntries(TIMES.map((t) => [t, zones.map((z) => {
    const b = BASE[t], o = { ...b, id: z.id, kom: z.kom, hill: z.hill }, l = C(LEAN[z.id]);
    for (const k of ['top', 'bot', 'fog', 'sky', 'gnd', 'sun']) { o[k] = C(b[k]); if (t === 'evening') o[k].lerp(z[k], KEEP[z.id]); else if (k === 'bot' || k === 'fog') o[k].lerp(t === 'night' ? l.clone().multiplyScalar(0.3) : l, b.lean); else if (k === 'sky') o[k].lerp(l, b.lean * 0.6); }
    if (t === 'evening') { o.night = DUSK[z.id]; o.hemi += (z.hemi - o.hemi) * KEEP[z.id]; o.sunI += (z.sunI - o.sunI) * KEEP[z.id]; }
    if (t === 'night' && z.id === 'bridge') o.night = 0.56; // no neon out at sea
    return tune(o, t);
  })]));
}
// Long building shade on road and pavement. A 64-slot strip of roof heights per side is walked along the sun ray: no shadow map, no extra draw.
export const N = 64, roofs = new THREE.DataTexture(new Uint8Array(N * 4), N, 1); roofs.wrapS = THREE.RepeatWrapping; roofs.magFilter = roofs.minFilter = THREE.LinearFilter;
export const U = { uRoof: { value: roofs }, uAt: { value: new THREE.Vector3(0, 1, 0) }, uShade: { value: 0 }, uGo: { value: 0 }, uCast: { value: new THREE.Vector2() } };
export const SHADE_V = 'varying vec3 vGp;', SHADE_F = `varying vec3 vGp; uniform sampler2D uRoof; uniform vec3 uAt; uniform float uShade, uGo;
float roofShade(){ if (uShade < 0.01) return 0.0; float sd = sign(uAt.x), t = max(0.0, (6.6 * sd - vGp.x) / uAt.x), h = t * uAt.y, k = (uGo - vGp.z - t * uAt.z) / ${(6.4 * N).toFixed(1)}; vec2 r = texture2D(uRoof, vec2(k, 0.5)).rg * 16.0; return smoothstep(-0.7, 0.7, (sd > 0.0 ? r.g : r.r) - h) * uShade; }`;
export const setRoof = (k, s, h) => { roofs.image.data[(((k % N) + N) % N) * 4 + (s > 0 ? 1 : 0)] = Math.min(255, h * 16); };
// Soft shadows under cars, people and street furniture stretch away from the sun too. normal.y above 1.5 = height of the thing.
function cast(m) {
  if (m.userData.cast) return; m.userData.cast = m.opacity; const base = m.onBeforeCompile;
  m.onBeforeCompile = (q, r) => { base(q, r); q.uniforms.uCast = U.uCast; q.vertexShader = 'uniform vec2 uCast;\n' + q.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec2 cq = vec2(uv.x - 0.5, 0.5 - uv.y); float cl = length(uCast); mvPosition.xyz += (viewMatrix * vec4(uCast.x, 0.0, uCast.y, 0.0)).xyz * (normal.y > 1.5 ? normal.y : 1.35) * smoothstep(-0.12, 0.12, dot(cq, uCast) / max(cl, 0.001)); }`); };
  m.customProgramCacheKey = () => 'cast'; m.needsUpdate = true;
}
// Lit windows of towers and hotels: glow quads that fade in with the night.
export const winMat = bendy(new THREE.MeshBasicMaterial({ color: '#ffd890', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const wins = (list) => { const p = [], q = []; for (const [a, b, y, h] of list) { const i = p.length / 3; p.push(a[0], y, a[1], b[0], y, b[1], b[0], y + h, b[1], a[0], y + h, a[1]); q.push(i, i + 1, i + 2, i, i + 2, i + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); return g; };
export function boxWindows(w, l, H, seed) { const o = []; for (let y = 2.4, r = seed * 31; y < H - 1; y += 2.6) { for (let i = 0; i < 5; i++) if (hash(r++) < 0.42) { const c = (w - 1) / 5, x = -w / 2 + 0.5 + i * c; o.push([[x + 0.15, l / 2 + 0.1], [x + c - 0.15, l / 2 + 0.1], y + 0.8, 1.05]); } for (let i = 0; i < 5; i++) if (hash(r++) < 0.42) { const c = (l - 1) / 5, z = -l / 2 + 0.5 + i * c; o.push([[-w / 2 - 0.12, z + 0.15], [-w / 2 - 0.12, z + c - 0.15], y + 0.8, 1.05]); } } return wins(o); }
export function roundWindows(x, z, r) { const o = []; for (let f = 0; f < 26; f++) for (let i = 0; i < 24; i++) if (hash(f * 71 + i * 131) < 0.4) { const a = ((i + 0.22) / 24) * 6.2832, b = ((i + 0.78) / 24) * 6.2832; o.push([[x + Math.sin(a) * r, z + Math.cos(a) * r], [x + Math.sin(b) * r, z + Math.cos(b) * r], 5.3 + f * 3.7, 1.4]); } return wins(o); }
export const castAll = () => { cast(lampMats.shadow); cast(shadowMat()); };
export function aim(p) { // p = one light from palettes()
  U.uAt.value.set(...p.at).normalize(); U.uShade.value = p.shade; const h = Math.hypot(p.at[0], p.at[2]) || 1; U.uCast.value.set((-p.at[0] / h) * p.long, (-p.at[2] / h) * p.long);
  lampMats.shadow.opacity = p.blob; shadowMat().opacity = p.blob * 0.82;
}
