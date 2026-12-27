// Extra shader effects and game-feel helpers. Own code, no dependencies beyond three.
// Every visual is ONE draw call, animated on the GPU from a few uniforms, and allocates nothing per frame.
// Easiest use:  const fx = createEffects(scene, { calm });  fx.setQuality(q, street);  fx.update(dt, time, S, street, st, speed01, aspect);
// Quality: 0 = weak phone (flat water; no streaks, steam or petals; short wet neon; small confetti), 1 = fewer particles and no foam threads, 2 = everything.
import * as THREE from 'three';
import { BENDV, hash, pathUniforms } from './lib.js';

const SLOT = 6.4, LOOP = 768; // LOOP = 120 slots = 8 noise tiles, so scroll can wrap without a visible jump and stay precise on phones
const wrap = (S) => ((S % LOOP) + LOOP) % LOOP;

// Small tiling noise (R = big soft blobs, G = finer), shared by all effects. 128x128, mipmapped, so far water calms down by itself.
let _noise;
function noiseTex() {
  if (_noise) return _noise;
  const N = 128, d = new Uint8Array(N * N * 4), sm = (t) => t * t * (3 - 2 * t);
  const val = (x, y, c, seed) => { const X = Math.floor(x), Y = Math.floor(y), u = sm(x - X), v = sm(y - Y), h = (a, b) => hash((a % c) * 131 + (b % c) * 7919 + seed); return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, a = x / N, b = y / N;
    d[i] = 255 * (val(a * 6, b * 6, 6, 11) * 0.7 + val(a * 12, b * 12, 12, 47) * 0.3); d[i + 1] = 255 * (val(a * 16, b * 16, 16, 83) * 0.65 + val(a * 32, b * 32, 32, 129) * 0.35); d[i + 3] = 255;
  }
  const t = _noise = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const quads = (n, attrs, y0 = -1) => { // n instanced quads; corner.x -1..1, corner.y y0..1
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, y0, 0, 1, y0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [k, size, f] of attrs) { const a = new Float32Array(n * size); if (f) for (let i = 0; i < a.length; i++) a[i] = f(i); g.setAttribute(k, new THREE.InstancedBufferAttribute(a, size)); }
  g.instanceCount = n; return g;
};
const add = (scene, geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.visible = false; scene.add(m); return m; };

// ---------------------------------------------------------------- a. SEA
// const water = makeWater({ shoreX });  mesh.material = water.material;  each frame: water.update(time, S, street)
// Works on any flat mesh in the scrolling world (z = -metres + S). Colours follow the street's own sky, sun and fog, so zone changes blend.
// fog: [near, far] in metres to override the scene fog (Penang Bridge sees further than the streets).
// mirror: how much sky colour the far water picks up (0..0.6). Low keeps it blue under a red sky.
// shoreX: world x of a sea wall that gets a foam edge (leave out for open water). sunA: where the glint path sits, as x per metre ahead.
export function makeWater({ shoreX = 1e4, sunA = -0.5, sunW = 0.3, scale = 1, fog = null, mirror = 0.42 } = {}) {
  const u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...pathUniforms(), uNoise: { value: noiseTex() }, uT: { value: 0 }, uS: { value: 0 }, uShore: { value: shoreX }, uSun: { value: new THREE.Vector2(sunA, sunW) }, uScale: { value: scale }, uMirror: { value: mirror }, uFog: { value: new THREE.Vector2(...(fog || [0, 0])) },
    uDeep: { value: new THREE.Color('#2f7f96') }, uSky: { value: new THREE.Color('#ffb46b') }, uGlint: { value: new THREE.Color('#ffe2b0') }, uNight: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms: u, fog: true, defines: { Q: 2 },
    vertexShader: `${BENDV}varying vec3 vW; varying float vFogDepth;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 v = viewMatrix * w; vFogDepth = -v.z; gl_Position = projectionMatrix * bendView(v); }`,
    fragmentShader: `uniform sampler2D uNoise; uniform float uT, uS, uShore, uNight, uScale, uMirror; uniform vec2 uSun, uFog; uniform vec3 uDeep, uSky, uGlint; varying vec3 vW;
      #include <fog_pars_fragment>
      void main(){
        vec2 p = vec2(vW.x, vW.z - uS); vec3 d = vW - cameraPosition; float dist = length(d); d /= dist;
        float fres = pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0);
        vec3 c = mix(uDeep, uSky, 0.02 + uMirror * fres);
        #if Q > 0
        vec2 q = p / (96.0 * uScale); // whole numbers below keep the pattern seamless when uS wraps
        float a = texture2D(uNoise, q * vec2(2.0, 4.0) + vec2(uT * 0.011, uT * 0.018)).r, b = texture2D(uNoise, q * vec2(3.0, 5.0) - vec2(uT * 0.014, uT * 0.009)).r;
        float swell = a + b - 1.0; c *= 1.0 + 0.10 * step(0.04, swell) - 0.10 * step(swell, -0.10); // flat toon bands
        float near = 1.0 - smoothstep(25.0, 95.0, dist);
        #if Q > 1
        float line = 1.0 - smoothstep(0.008, 0.022, abs(swell - 0.05 + 0.08 * (texture2D(uNoise, q * 9.0).g - 0.5))); // soft foam threads
        c = mix(c, mix(uSky, vec3(1.0), 0.45), line * near * 0.38 * (1.0 - uNight * 0.5));
        #endif
        float ang = (d.x / max(0.05, -d.z) - uSun.x) / uSun.y, path = exp(-ang * ang);
        float sp = texture2D(uNoise, q * vec2(5.0, 16.0) + vec2(uT * 0.03, uT * 0.05)).g + texture2D(uNoise, q * vec2(7.0, 21.0) - vec2(uT * 0.04, uT * 0.03)).g;
        float cut = mix(1.36, 0.98, path * smoothstep(6.0, 50.0, dist)); // dashes thicken towards the horizon, like the evening path at Weld Quay
        c = mix(c, uGlint, smoothstep(cut, cut + 0.05, sp) * (0.35 + 0.6 * path));
        float sh = uShore - vW.x, w = 0.55 + 0.35 * sin(uT * 1.1 + p.y * 0.39) + (a - 0.5) * 1.6; // foam breathing against the wall
        c = mix(c, vec3(1.0, 0.98, 0.93), (1.0 - smoothstep(w, w + 0.12, sh)) * step(0.0, sh) * 0.75 * (1.0 - uNight * 0.45));
        #endif
        c = mix(c, fogColor, uFog.y > 0.0 ? smoothstep(uFog.x, uFog.y, vFogDepth) : smoothstep(fogNear, fogFar, vFogDepth));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const TEAL = new THREE.Color('#1fa0ac'), DUSK = new THREE.Color('#12689a');
  return { material,
    setQuality(q) { if (material.defines.Q !== q) { material.defines.Q = q; material.needsUpdate = true; } },
    // street needs: .night, .sun (light), .sky (mesh with uniforms a,b)
    update(time, S, street) { const n = street.night || 0; u.uT.value = time % 3600; u.uS.value = wrap(S); u.uNight.value = n; u.uDeep.value.copy(TEAL).lerp(DUSK, Math.min(1, n * n * 5)); u.uSky.value.copy(street.sky.material.uniforms.b.value); u.uGlint.value.copy(street.sun.color).lerp(u.uSky.value, 0.15); } };
}

// ---------------------------------------------------------------- b. SPEED LINES
// const lines = new SpeedLines(scene);  each frame: lines.update(dt, amount01, siao01, aspect)
// Tapered streaks fly out from the vanishing point. The middle and the road ahead stay clear so drivers' tells remain readable.
export class SpeedLines {
  constructor(scene, n = 56) {
    this.n = n; this.t = 0; this.a = 0; this.q = 2;
    this.u = { uT: { value: 0 }, uA: { value: 0 }, uHot: { value: 0 }, uAsp: { value: 1 }, uVP: { value: new THREE.Vector2(0, 0.22) } };
    this.mesh = add(scene, quads(n, [['seed', 4, (i) => hash(i + 500)]], 0), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 seed; uniform float uT, uA, uAsp; uniform vec2 uVP; varying vec2 vC; varying float vA, vH;
        void main(){ float cyc = uT * (0.9 + seed.z * 0.9) + seed.y, t = fract(cyc), ang = 6.2832 * fract(seed.x + floor(cyc) * 0.381);
          vec2 dir = vec2(cos(ang), sin(ang)); float r = mix(0.62, 1.75, t * t), len = (0.12 + 0.42 * t) * (0.6 + 0.8 * uA);
          vec2 side = normalize(vec2(-dir.y, dir.x * uAsp)); side.x /= uAsp; // even thickness on tall and wide screens
          float wide = (0.0055 + 0.0110 * t) * (0.6 + seed.w) * min(1.0, uAsp + 0.35);
          vec2 p = uVP + dir * (r + len * position.y) + side * position.x * wide * position.y;
          vC = position.xy; vH = seed.w; vA = uA * smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.8, 1.0, t)) * mix(0.35, 1.0, smoothstep(-0.75, -0.1, dir.y));
          gl_Position = vec4(p, 0.0, 1.0); }`,
      fragmentShader: `uniform float uHot; varying vec2 vC; varying float vA, vH;
        void main(){ vec3 c = mix(vec3(1.0, 0.96, 0.88), mix(vec3(1.0, 0.72, 0.16), vec3(1.0, 0.32, 0.18), step(0.6, vH)), uHot); gl_FragColor = vec4(c, vA * (1.0 - vC.x * vC.x) * smoothstep(0.0, 0.5, vC.y) * smoothstep(1.0, 0.85, vC.y) * 0.5);
        #include <colorspace_fragment>
        }` }), 50);
  }
  setQuality(q) { this.q = q; this.mesh.geometry.instanceCount = q > 1 ? this.n : this.n >> 1; }
  update(dt, amount, siao = 0, aspect = 1) {
    this.a += (Math.min(1, Math.max(0, amount)) - this.a) * (1 - Math.exp(-4 * dt)); this.t = (this.t + dt * (0.7 + this.a * 0.9)) % 1000;
    this.mesh.visible = this.q > 0 && this.a > 0.02; this.u.uT.value = this.t; this.u.uA.value = this.a; this.u.uHot.value = siao; this.u.uAsp.value = aspect;
  }
}
// Optional subtle radial stretch for a post pass (look.js, quality 2 only): 4 extra taps, edges only, centre stays sharp.
// Paste into the fragment shader, then: col = radialStretch(tDiffuse, vUv, col, uSpeed);
export const RADIAL_STRETCH = `vec3 radialStretch(sampler2D t, vec2 uv, vec3 col, float k){ vec2 d = uv - vec2(0.5, 0.61); float m = k * smoothstep(0.28, 0.75, length(d)); if (m < 0.01) return col;
  vec3 s = col; for (int i = 1; i < 5; i++) s += texture2D(t, uv - d * m * 0.012 * float(i)).rgb; return s * 0.2; }\n`;

// ---------------------------------------------------------------- c. WET ROAD NEON
// const wet = new WetNeon(scene);  each frame: wet.update(time, S, amount01)   (amount = how wet and dark it is)
// Long additive smears on the tarmac, one per shop side, locked to the shop slots. A light trick, not a real reflection.
export class WetNeon {
  constructor(scene, slots = 20) {
    this.slots = slots; this.q = 2; this.u = { ...pathUniforms(), uNoise: { value: noiseTex() }, uS: { value: 0 }, uT: { value: 0 }, uA: { value: 0 } };
    this.mesh = add(scene, quads(slots * 2, [['idx', 2, (i) => (i % 2 ? (((i - 1) / 2) % 2 ? 1 : -1) : Math.floor(i / 4))]]), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: `${BENDV}attribute vec2 idx; uniform float uS; varying vec2 vC, vP; varying vec3 vCol; varying float vF;
        float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
        void main(){ float k = floor(uS / ${SLOT.toFixed(1)}) + idx.x - 1.0, id = mod(k, 120.0) + (idx.y > 0.0 ? 200.0 : 0.0), r = h(id), r2 = h(id + 57.0);
          float x = idx.y * (2.35 + 1.7 * r2) + position.x * (0.55 + 0.55 * r), z = uS - (k + 0.5) * ${SLOT.toFixed(1)} + 1.5 + position.y * (3.2 + 2.6 * r2);
          vCol = r < 0.26 ? vec3(1.0, 0.10, 0.16) : r < 0.48 ? vec3(1.0, 0.50, 0.08) : r < 0.66 ? vec3(0.04, 0.80, 0.62) : r < 0.82 ? vec3(1.0, 0.12, 0.55) : vec3(0.14, 0.42, 1.0);
          vec4 v = viewMatrix * vec4(x, 0.025, z, 1.0); vC = position.xy; vP = vec2(x, z - uS); vF = smoothstep(105.0, 45.0, -v.z); gl_Position = projectionMatrix * bendView(v); }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uA, uT; varying vec2 vC, vP; varying vec3 vCol; varying float vF;
        void main(){ float puddle = texture2D(uNoise, vP / vec2(48.0, 32.0)).r, rip = texture2D(uNoise, vP / vec2(24.0, 6.0) + vec2(uT * 0.02, 0.0)).g;
          float edge = vC.x + (rip - 0.5) * 0.7, body = exp(-edge * edge * 3.2) * (1.0 - vC.x * vC.x) * smoothstep(1.0, 0.1, abs(vC.y));
          gl_FragColor = vec4(vCol + 0.25 * body, body * smoothstep(0.28, 0.62, puddle) * (0.55 + 0.9 * rip) * vF * uA);
          #include <colorspace_fragment>
        }` }), 1);
  }
  setQuality(q) { this.q = q; this.mesh.geometry.instanceCount = (q > 1 ? this.slots : 11) * 2; }
  update(time, S, amount) { this.mesh.visible = amount > 0.02; this.u.uS.value = wrap(S); this.u.uT.value = time % 3600; this.u.uA.value = amount * (this.q ? 0.95 : 0.7); }
}

// ---------------------------------------------------------------- d. STEAM and PETALS
// const steam = new Steam(scene);  each frame: steam.begin(); steam.at(x, y, z, seed) per stall; steam.end(time)
// seed must stay with the stall (use its slot number) so puffs do not jump when the list changes.
export class Steam {
  constructor(scene, stalls = 10, puffs = 6) {
    this.max = stalls; this.puffs = puffs; this.i = 0; this.q = 2; this.u = { ...pathUniforms(), uT: { value: 0 }, uTint: { value: new THREE.Color('#fff1dc') } };
    this.mesh = add(scene, quads(stalls * puffs, [['src', 4], ['ph', 1, (i) => (i % puffs) / puffs]]), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: `${BENDV}attribute vec4 src; attribute float ph; uniform float uT; varying vec2 vC; varying float vA;
        void main(){ float t = fract(ph + uT * 0.34 + src.w * 0.37), s = 0.16 + 0.62 * t, a = src.w * 2.1 + ph * 21.0;
          vec4 v = viewMatrix * vec4(src.x + sin(uT * 1.3 + a) * 0.28 * t, src.y + 1.9 * t, src.z + 0.5 * t, 1.0); vec4 v0 = v; float c = cos(a + t), n = sin(a + t); v.xy += mat2(c, n, -n, c) * position.xy * s;
          vC = position.xy; vA = smoothstep(0.0, 0.15, t) * (1.0 - t) * smoothstep(1.5, 6.0, -v.z) * smoothstep(80.0, 45.0, -v.z); gl_Position = projectionMatrix * bendAt(v, v0); }`,
      fragmentShader: `uniform vec3 uTint; varying vec2 vC; varying float vA; void main(){ float r = dot(vC, vC) * (1.0 + 0.25 * sin(atan(vC.y, vC.x) * 3.0)); gl_FragColor = vec4(uTint, vA * 0.5 * smoothstep(1.0, 0.0, r));
        #include <colorspace_fragment>
        }` }), 6);
    this.src = this.mesh.geometry.attributes.src; this.src.setUsage(THREE.DynamicDrawUsage);
  }
  setQuality(q) { this.q = q; }
  begin() { this.i = 0; }
  at(x, y, z, seed) { if (this.i >= (this.q > 1 ? this.max : 5) || z > 8 || z < -80) return; const a = this.src.array; for (let p = 0, o = this.i * this.puffs * 4; p < this.puffs; p++) { a[o++] = x; a[o++] = y; a[o++] = z; a[o++] = seed & 63; } this.i++; }
  end(time) { this.u.uT.value = time % 3600; this.mesh.visible = this.q > 0 && this.i > 0; this.mesh.geometry.instanceCount = this.i * this.puffs; if (this.i) this.src.needsUpdate = true; }
}
// Bougainvillea petals by day; the same quads become slow glowing joss-stick embers at night. update(time, S, amount01, night01)
export class Petals {
  constructor(scene, n = 46) {
    this.n = n; this.q = 2; this.u = { ...pathUniforms(), uT: { value: 0 }, uS: { value: 0 }, uA: { value: 0 }, uN: { value: 0 } };
    this.mesh = add(scene, quads(n, [['seed', 4, (i) => hash(i + 900)]]), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${BENDV}attribute vec4 seed; uniform float uT, uS, uN; varying vec2 vC; varying float vK, vA;
        void main(){ float a = uT * (0.8 + seed.w) + seed.x * 40.0, up = fract(seed.y + uT * mix(-0.055, 0.05, uN) * (0.6 + seed.z)), z = mod(seed.z * 48.0 + uS, 48.0) - 46.0; // 48 m box, wraps with the road
          vec3 w = vec3((seed.x - 0.5) * 15.0 + sin(a * 0.7) * 0.8, 0.2 + up * 5.4, z + cos(a * 0.5) * 0.5); float s = mix(0.10 + 0.05 * seed.w, 0.035 + 0.02 * seed.w, uN);
          vec4 v = viewMatrix * vec4(w, 1.0); vec4 v0 = v; float c = cos(a), n = sin(a); vec2 q = position.xy * vec2(1.0, mix(0.35 + 0.65 * abs(sin(a * 1.7)), 1.0, uN)); v.xy += mat2(c, n, -n, c) * q * s;
          vC = position.xy; vK = seed.w; vA = smoothstep(0.0, 0.1, up) * smoothstep(1.0, 0.9, up) * smoothstep(3.0, 8.0, -v.z); gl_Position = projectionMatrix * bendAt(v, v0); }`,
      fragmentShader: `uniform float uN, uA; varying vec2 vC; varying float vK, vA; void main(){ float r = length(vC * vec2(1.0, 1.0 + 0.45 * vC.x)); vec3 day = mix(vec3(0.86, 0.10, 0.36), vec3(1.0, 0.45, 0.55), vK); gl_FragColor = vec4(mix(day, vec3(1.0, 0.42, 0.10), uN), vA * uA * smoothstep(1.0, mix(0.85, 0.0, uN), r));
        #include <colorspace_fragment>
        }` }), 7);
  }
  setQuality(q) { this.q = q; this.mesh.geometry.instanceCount = q > 1 ? this.n : this.n >> 1; }
  update(time, S, amount, night) { this.mesh.visible = this.q > 0 && amount > 0.02; this.u.uT.value = time % 3600; this.u.uS.value = wrap(S); this.u.uA.value = amount; this.u.uN.value = Math.min(1, Math.max(0, night * 2 - 0.5)); }
}

// const party = new Confetti(scene);  party.fire({ x, y, z }, S) once when the car stops;  each frame: party.update(dt, S)
// Paper confetti for reaching the destination: two pops, three seconds, then it hides itself. The spot stays fixed to the road if the car still rolls.
export class Confetti {
  constructor(scene, n = 110) {
    this.n = n; this.t = 9; this.s0 = 0; this.z0 = 0; this.u = { ...pathUniforms(), uT: { value: 9 }, uAt: { value: new THREE.Vector3() } };
    this.mesh = add(scene, quads(n, [['seed', 4, (i) => hash(i + 1700)]]), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${BENDV}attribute vec4 seed; uniform float uT; uniform vec3 uAt; varying vec3 vCol; varying float vA;
        void main(){ float t = max(0.0, uT - 0.38 * step(0.55, seed.w)), a = seed.x * 6.2832, k = (1.0 - exp(-2.2 * t)) / 2.2; // air drag: shoots up, then flutters down
          vec3 w = uAt + vec3(cos(a) * (2.0 + 6.0 * seed.y), 8.0 + 7.5 * seed.z, sin(a) * (1.5 + 4.0 * seed.y)) * k; w.y = max(0.08, w.y - 1.75 * t * t * 0.6); w.x += sin(t * 5.0 + a * 3.0) * 0.22 * min(t, 1.0);
          float r = t * (5.0 + 6.0 * seed.w) + a, c = cos(r), n = sin(r), s = (0.09 + 0.07 * seed.y) * step(0.001, t); vec2 q = position.xy * vec2(1.0, 0.62 * cos(t * 9.0 + a * 2.0));
          vec4 v = viewMatrix * vec4(w, 1.0); vec4 v0 = v; v.xy += mat2(c, n, -n, c) * q * s; float h = fract(seed.x * 7.0 + seed.z * 3.0);
          vCol = h < 0.24 ? vec3(0.86, 0.05, 0.04) : h < 0.5 ? vec3(1.0, 0.58, 0.04) : h < 0.68 ? vec3(0.03, 0.42, 0.24) : h < 0.84 ? vec3(1.0, 0.94, 0.82) : vec3(0.92, 0.16, 0.42);
          vCol *= 0.75 + 0.25 * abs(cos(t * 9.0 + a * 2.0)); vA = 1.0 - smoothstep(2.3, 3.0, uT); gl_Position = projectionMatrix * bendAt(v, v0); }`,
      fragmentShader: `varying vec3 vCol; varying float vA; void main(){ gl_FragColor = vec4(vCol, vA);
        #include <colorspace_fragment>
        }` }), 8);
  }
  setQuality(q) { this.mesh.geometry.instanceCount = q > 1 ? this.n : q ? 70 : 36; }
  fire(pos, S = 0) { this.t = 0; this.s0 = S; this.z0 = pos.z; this.u.uAt.value.copy(pos); }
  update(dt, S = this.s0) { if (this.t < 3) this.t += dt; this.mesh.visible = this.t < 3; this.u.uT.value = this.t; this.u.uAt.value.z = this.z0 + S - this.s0; }
}

// const pops = new CoinPops(scene);  pops.fire(x, y, z, big) per coin taken;  each frame: pops.update(dt)
// A bright ring and a few sparks that jump up towards the camera. Twelve can run at once in one draw call; the oldest is reused.
export class CoinPops {
  constructor(scene, { calm = false, max = 12 } = {}) {
    this.max = max; this.i = 0; this.t = 0; this.end = 0; this.per = calm ? 1 : 8; // calm: only the ring
    this.u = { ...pathUniforms(), uT: { value: 0 } };
    this.mesh = add(scene, quads(max * this.per, [['at', 4, () => -99], ['pop', 2], ['part', 1, (i) => i % this.per], ['rnd', 4, (i) => hash(i + 3100)]]), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${BENDV}attribute vec4 at, rnd; attribute vec2 pop; attribute float part; uniform float uT; varying vec2 vC; varying float vA, vRing, vBig;
        void main(){ float age = (uT - pop.x) / (0.34 + 0.16 * pop.y), t = clamp(age, 0.0, 1.0), on = step(0.0, age) * step(age, 1.0), e = 1.0 - (1.0 - t) * (1.0 - t); vRing = step(part, 0.5); vC = position.xy; vBig = pop.y; vA = on * (1.0 - t * t);
          float a = (part + rnd.x) * 0.8976; vec3 w = at.xyz; float s = (0.3 + 0.45 * e) * (1.0 + 0.35 * pop.y); // ring
          if (vRing < 0.5) { w += vec3(cos(a) * (0.55 + 0.5 * rnd.y), 0.55 + 0.9 * rnd.z + 0.45 * sin(a), 1.7 * rnd.w + 0.5) * e * (1.0 + 0.6 * pop.y); w.y -= 0.5 * t * t; s = (0.13 + 0.07 * rnd.y) * (1.0 - 0.6 * t) * (1.0 + 0.4 * pop.y); }
          vec4 v = viewMatrix * vec4(w, 1.0); vec4 v0 = v; v.xy += position.xy * s * on; gl_Position = projectionMatrix * bendAt(v, v0); }`,
      fragmentShader: `varying vec2 vC; varying float vA, vRing, vBig; void main(){ float r = length(vC), ring = smoothstep(0.62, 0.8, r) * smoothstep(1.0, 0.86, r) + 0.16 * smoothstep(1.0, 0.2, r), q = min(abs(vC.x), abs(vC.y)), star = max(0.0, 1.0 - abs(vC.x) - abs(vC.y)) * smoothstep(0.32, 0.0, q) + smoothstep(0.4, 0.0, r) * 0.8;
        gl_FragColor = vec4(mix(vec3(1.0, 0.82, 0.36), mix(vec3(1.0, 0.58, 0.10), vec3(1.0, 0.70, 0.22), vBig), vRing), (vRing > 0.5 ? ring * 0.65 : star * 1.4) * vA);
        #include <colorspace_fragment>
        }` }), 12);
    this.at = this.mesh.geometry.attributes.at; this.pop = this.mesh.geometry.attributes.pop; this.at.setUsage(THREE.DynamicDrawUsage); this.pop.setUsage(THREE.DynamicDrawUsage); this.pop.array.fill(-9);
  }
  fire(x, y, z, big = false) { for (let k = 0, i = this.i * this.per; k < this.per; k++, i++) { this.at.setXYZW(i, x, y, z, 0); this.pop.setXY(i, this.t, big ? 1 : 0); } this.i = (this.i + 1) % this.max; this.end = this.t + 0.55; this.at.needsUpdate = this.pop.needsUpdate = true; }
  update(dt) { this.t += dt; if (this.t > this.end) { this.mesh.visible = false; if (this.t > 600) { this.t = this.end = 0; this.pop.array.fill(-9); this.pop.needsUpdate = true; } return; } this.mesh.visible = true; this.u.uT.value = this.t; }
}
// const burst = new BuyBurst(scene);  burst.fire(x, y, z) at the foot of the new car;  each frame: burst.update(dt)
// A new car: coins spray up on both sides and paper falls, 1.6 s. calm: a few coins float up slowly and fade.
export class BuyBurst {
  constructor(scene, { calm = false, n = 96 } = {}) {
    this.t = 9; this.u = { ...pathUniforms(), uT: { value: 9 }, uAt: { value: new THREE.Vector3() }, uCalm: { value: calm ? 1 : 0 } };
    this.mesh = add(scene, quads(calm ? 24 : n, [['seed', 4, (i) => hash(i + 5200)]]), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${BENDV}attribute vec4 seed; uniform float uT, uCalm; uniform vec3 uAt; varying vec2 vC; varying vec3 vCol; varying float vA, vCoin, vFlip;
        void main(){ vCoin = max(uCalm, step(seed.w, 0.42)); float t = max(0.0, uT - 0.22 * seed.y * (1.0 - uCalm)), side = seed.x < 0.5 ? -1.0 : 1.0, a = fract(seed.x * 2.0), k = (1.0 - exp(-2.4 * t)) / 2.4;
          vec3 v0 = vec3(side * (0.6 + 4.2 * a), 6.5 + 4.5 * seed.z, (fract(seed.z * 9.0) - 0.35) * 4.5), w = uAt + vec3(side * 1.25, 0.2, 0.0) + v0 * k; w.y -= mix(1.7, 3.4, vCoin) * t * t; w.x += (1.0 - vCoin) * sin(t * 6.0 + a * 20.0) * 0.15;
          w = mix(w, uAt + vec3(side * (1.1 + a * 1.1), 0.3 + 1.6 * seed.z + 0.45 * t, 0.8 * seed.y), uCalm); w.y = max(w.y, mix(0.06, 0.2, vCoin));
          float r = seed.y * 6.28 + t * 5.0 * (1.0 - vCoin), c = cos(r), n = sin(r), s = mix(0.075 + 0.05 * seed.y, 0.14 + 0.05 * seed.y, vCoin) * step(0.001, t); vFlip = cos(t * mix(8.0 + 6.0 * seed.y, 1.5, uCalm) + a * 9.0);
          vec2 q = position.xy * mix(vec2(1.0, 0.6 * vFlip), vec2(max(0.16, abs(vFlip)), 1.0), vCoin); vec4 v = viewMatrix * vec4(w, 1.0); vec4 vAt = v; v.xy += mat2(c, n, -n, c) * q * s; if (vCoin > 0.5) v.xy = (viewMatrix * vec4(w, 1.0)).xy + q * s;
          float h = fract(seed.z * 5.0 + seed.y * 3.0); vCol = h < 0.25 ? vec3(0.86, 0.06, 0.04) : h < 0.5 ? vec3(0.03, 0.46, 0.36) : h < 0.75 ? vec3(1.0, 0.94, 0.82) : vec3(0.92, 0.18, 0.42);
          vC = position.xy; vA = 1.0 - smoothstep(1.2, 1.6, uT); gl_Position = projectionMatrix * bendAt(v, vAt); }`,
      fragmentShader: `varying vec2 vC; varying vec3 vCol; varying float vA, vCoin, vFlip; void main(){ float r = length(vC); vec3 c = vCol * (0.7 + 0.3 * abs(vFlip)); float a = vA;
        if (vCoin > 0.5) { c = mix(vec3(1.0, 0.46, 0.02), vec3(0.62, 0.20, 0.01), smoothstep(0.68, 0.72, r) - smoothstep(0.86, 0.9, r) * 0.6); c = mix(c, vec3(1.0, 0.76, 0.26), smoothstep(0.44, 0.38, length(vC * vec2(1.25, 1.0)))); c += vec3(0.12, 0.10, 0.04) * smoothstep(0.8, 1.0, abs(vFlip)); a *= smoothstep(1.0, 0.92, r); }
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
        }` }), 9);
  }
  fire(x, y, z) { this.t = 0; this.u.uAt.value.set(x, y, z); }
  update(dt) { if (this.t < 1.6) this.t += dt; this.mesh.visible = this.t < 1.6; this.u.uT.value = this.t; }
}

// Sound waves on the road in front of the car. fire(x, big): white for the horn, big gold ones across the whole road for the super horn.
export class HornWaves {
  constructor(scene, { calm = false } = {}) {
    this.t = 9; this.u = { ...pathUniforms(), uT: { value: 9 }, uX: { value: 0 }, uBig: { value: 0 }, uCalm: { value: calm ? 1 : 0 } };
    const g = new THREE.PlaneGeometry(1, 1, 1, 14); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5);
    this.mesh = add(scene, g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${BENDV}uniform float uX, uBig; varying vec2 p; void main(){ p = vec2(position.x * mix(9.0, 15.0, uBig), -position.z * mix(17.0, 46.0, uBig)); vec4 v = viewMatrix * vec4(uX + p.x, 0.12, -1.4 - p.y, 1.0); gl_Position = projectionMatrix * bendView(v); }`,
      fragmentShader: `uniform float uT, uBig, uCalm; varying vec2 p; void main(){ float r = length(p * vec2(mix(1.0, 1.7, uBig), 1.0)), cone = smoothstep(mix(0.62, 0.9, uBig), mix(0.5, 0.75, uBig), abs(atan(p.x, p.y + 0.6))), a = 0.0, reach = mix(15.0, 44.0, uBig), life = mix(0.55, 0.85, uBig);
          for (int i = 0; i < 3; i++) { float t = (uT - float(i) * mix(0.09, 0.12, uBig)) / life; if (t > 0.0 && t < 1.0) { float R = reach * (1.0 - (1.0 - t) * (1.0 - t)), w = mix(0.4, 1.8, uBig) + R * 0.02; a = max(a, smoothstep(w, w * 0.55, abs(r - R)) * (1.0 - t)); } }
          a *= cone * smoothstep(0.6, 2.0, r) * mix(1.0, 0.5, uCalm); vec3 c = mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.62, 0.06), uBig);
          gl_FragColor = vec4(c, a * mix(0.85, 0.95, uBig));
          #include <colorspace_fragment>
        }` }), 8);
  }
  fire(x, big) { this.t = 0; this.u.uX.value = x; this.u.uBig.value = big ? 1 : 0; }
  update(dt) { if (this.t < 1.3) this.t += dt; this.mesh.visible = this.t < 1.3; this.u.uT.value = this.t; }
}

// Where the flying motor will ride: red arrows on the road along his real line, and a striped patch on the lane where he reaches you.
export class FlyLine {
  constructor(scene, { calm = false } = {}) {
    this.u = { ...pathUniforms(), uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uPatch: { value: 0 }, uT: { value: 0 }, uIn: { value: 0 }, uCalm: { value: calm ? 1 : 0 } };
    const mat = (patch) => new THREE.ShaderMaterial({ uniforms: { ...this.u, uPatch: { value: patch } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${BENDV}uniform vec2 uA, uB, uC; uniform float uPatch; varying vec2 p; void main(){ vec2 g; float w = position.x;
          if (uPatch > 0.5) { p = vec2(w * 2.9, -position.y * 17.0); g = vec2(uB.x + p.x, 2.6 - (position.y + 0.5) * 17.0); }
          else { float t = position.y + 0.5; vec2 a = t < 0.5 ? uA : uB, b = t < 0.5 ? uB : uC, q = mix(a, b, fract(min(t, 0.4999 + step(0.5, t) * 0.5) * 2.0)), d = normalize(b - a); g = q + vec2(-d.y, d.x) * w * 1.7; p = vec2(w * 1.7, t < 0.5 ? -length(uB - q) : length(q - uB)); }
          vec4 v = viewMatrix * vec4(g.x, 0.13, g.y, 1.0); gl_Position = projectionMatrix * bendView(v); }`,
      fragmentShader: `uniform float uT, uIn, uPatch, uCalm; varying vec2 p; void main(){ float beat = mix(0.78 + 0.22 * sin(uT * 13.0), 0.9, uCalm), run = mix(uT * 9.0, 0.0, uCalm), s, a; vec3 c;
          if (uPatch > 0.5) { s = step(0.5, fract((p.x + p.y) * 0.36)); float edge = step(1.25, abs(p.x)); c = mix(vec3(0.86, 0.07, 0.05), vec3(1.0, 0.55, 0.05), max(s, edge)); a = mix(0.42, 0.95, edge) * beat * smoothstep(-8.5, -4.0, p.y) ; }
          else { s = step(fract((p.y - run + abs(p.x) * 1.3) / 3.4), 0.5); c = vec3(0.95, 0.09, 0.06); a = s * 0.92 * beat * step(abs(p.x), 0.8); }
          gl_FragColor = vec4(c, a * uIn);
          #include <colorspace_fragment>
        }` });
    const g = new THREE.PlaneGeometry(1, 1, 1, 48); this.line = add(scene, g, mat(0), 7); this.patch = add(scene, g, mat(1), 6);
  }
  // n = the motor while he is still coming, or nothing
  update(dt, n) {
    this.u.uT.value += dt; const on = !!n && n.T > -0.25, k = this.u.uIn; k.value = Math.max(0, Math.min(1, k.value + dt * (on ? 6 : -7))); this.line.visible = this.patch.visible = k.value > 0.01;
    if (on) { const q = n.path; this.u.uA.value.set(q.x0, -q.d0); this.u.uB.value.set(q.x1, -q.d1); this.u.uC.value.set(q.x2, -q.d2); }
  }
}

// ---------------------------------------------------------------- e. GAME FEEL
// const feel = createFeel({ calm });  dt = feel.time(dt) at the top of the frame;  feel.apply(camera) after the camera is placed;
// feel.hitStop(0.07);  feel.punch(1);
// Hit stops share one deadline (two hits never undo each other) and count in real time. The punch is a spring on camera.zoom, so it never fights the fov code.
export function createFeel({ calm = false } = {}) {
  let stop = 0, x = 0, v = 0;
  return {
    hitStop(sec = 0.06) { if (!calm) stop = Math.max(stop, Math.min(0.14, sec)); },
    punch(k = 1) { if (!calm) v = Math.max(-34, Math.min(34, v + k * 17)); }, // + = kick wider (new leg, arrival), - = squeeze in (bumps, braking)
    time(dt) { // returns the slowed dt for the game
      for (let left = dt; left > 1e-5; left -= 1 / 120) { const h = Math.min(left, 1 / 120); v += (-190 * x - 17 * v) * h; x += v * h; }
      if (stop <= 0) return dt; stop -= dt; return dt * 0.04; },
    apply(camera) { const z = 1 - x * 0.07; if (Math.abs(z - camera.zoom) > 1e-4) { camera.zoom = z; camera.updateProjectionMatrix(); } },
    reset() { stop = x = v = 0; } };
}
// Vibration. Android Chrome only: iPhone Safari has no navigator.vibrate, so there it quietly returns false (nothing to feel, no error).
// It needs one tap on the page first and respects an off switch: haptic.on = false.
const BUZZ = { lane: 8, signal: 6, horn: 18, bump: [34, 26, 20], crash: [70, 40, 110], leg: [14, 40, 14], arrive: [20, 50, 20, 50, 60] };
export function haptic(kind) { if (!haptic.on || !BUZZ[kind] || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false; try { return navigator.vibrate(BUZZ[kind]); } catch { return false; } }
haptic.on = true; haptic.supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

// ---------------------------------------------------------------- all together
const HOT = new Set(['ckt', 'hokkien', 'curry', 'wantan', 'lok', 'laksa', 'kandar', 'apom']); // stalls in street.js that cook over heat (no steam from cendol or rojak!)
export function createEffects(scene, { calm = false } = {}) {
  const lines = new SpeedLines(scene), wet = new WetNeon(scene), steam = new Steam(scene), petals = new Petals(scene), party = new Confetti(scene), pops = new CoinPops(scene, { calm }), bought = new BuyBurst(scene, { calm }), waves = new HornWaves(scene, { calm }), flyLine = new FlyLine(scene, { calm }), feel = createFeel({ calm });
  return { lines, wet, steam, petals, party, feel, haptic,
    // Destination reached: pos = the parked car, S = metres driven.
    arrive(pos, S = 0) { party.fire(pos, S); feel.punch(1); haptic('arrive'); },
    // A coin taken, at its place in the world. Safe to call ten times a second.
    coinPop(x, y, z, big = false) { pops.fire(x, y, z, big); },
    // The flying motor on his way: his line on the road.
    fly(dt, n) { flyLine.update(dt, n); },
    // The horn: waves on the road from the car's nose.
    horn(x, big = false) { waves.fire(x, big); },
    // A car bought: x, y, z = where the car stands (y = the floor).
    buyBurst(x, y, z) { bought.fire(x, y, z); },
    setQuality(q, street) { lines.setQuality(q); wet.setQuality(q); steam.setQuality(q); petals.setQuality(q); party.setQuality(q); street?.water?.setQuality(q); street?.bridge?.sea?.setQuality(q); },
    // Call after street.update(). st = what street.update returned, speed 0..1 (pass 0 when not racing), aspect = width / height.
    update(dt, time, S, street, st, speed = 0, aspect = 1) {
      const n = street.night || 0, zone = st.stage.zone, siao = (st.tier || st.stage.tier) === 'siao' ? 1 : 0, k = Math.min(1, Math.max(0, speed - 0.25) / 0.6), sea = zone === 'bridge' || zone === 'weld' || zone === 'gurney' || zone === 'ferringhi';
      street.water?.update(time, S, street); street.bridge?.sea?.update(time, S, street);
      lines.update(dt, calm ? 0 : speed > 0 ? k * 0.7 + siao * 0.3 : 0, siao, aspect); wet.update(time, S, Math.min(1, Math.max(0, (n - 0.5) / 0.4)) * (street.neon ?? 1));
      party.update(dt, S); pops.update(dt); bought.update(dt); waves.update(dt); petals.update(time, S, sea ? 0 : 0.9, n);
      steam.begin(); for (const e of street.live.values()) if (HOT.has(e.key)) steam.at(e.s * 5.98, 1.55, e.o.position.z + S + 0.3, e.k); steam.end(time);
    } };
}
