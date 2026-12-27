// Coins on the road: fat gold tokens with an areca nut on both sides (pinang, the nut Penang is named after). Not money from any real place.
// Two draw calls for all of them: the coins, and one layer with their ground shadow, glow and sparkle. Nothing is allocated per frame.
// const coins = new Coins(scene);  each frame: coins.update(sim.items, sim.S, time, { x: sim.x, rush: sim.rush });  coins.clear() on a new trip.
import * as THREE from 'three';
import { BENDV, bendy, Builder, pathUniforms } from './lib.js';

const MAX = 72, FAR = 128, R = 0.44; // most coins drawn at once, metres ahead where they fade in, radius
const GOLD = '#ffb012', RIM = '#ff8f0a', DEEP = '#b85a08', NUT = '#ffeaa0', LEAF = '#d96a08';

function coinGeo() { // stands upright, faces along z, 484 triangles
  const b = new Builder(), N = 18, P = [[0.3, 0.045], [0.325, 0.1], [0.395, 0.1], [R, 0.055], [R, -0.055], [0.395, -0.1], [0.325, -0.1], [0.3, -0.045]], C = [GOLD, RIM, RIM, DEEP, RIM, RIM, GOLD];
  for (let i = 0; i < P.length - 1; i++) b.add(new THREE.LatheGeometry([P[i + 1], P[i]].map(([r, y]) => new THREE.Vector2(r, y)), N).rotateX(Math.PI / 2), C[i]); // one ring per step, so the edges stay crisp
  for (const ry of [0, Math.PI]) { // only the half of the nut that sticks out
    const k = new Builder(), half = (w, h, d, n, m) => new THREE.SphereGeometry(1, n, m, 0, Math.PI).scale(w, h, d); k.add(new THREE.CircleGeometry(0.318, N), GOLD, 0, 0, 0.045);
    k.add(half(0.145, 0.19, 0.055, 6, 6), NUT, 0, -0.045, 0.047); // the nut, with its little cap hugging the top and a stub of stalk
    for (const a of [-1, 0, 1]) k.add(half(0.062, 0.1, 0.03, 3, 3), LEAF, Math.sin(a) * 0.075, 0.13 - Math.cos(a) * 0.06, 0.092, 0, 0, a); k.add(new THREE.PlaneGeometry(0.045, 0.1), LEAF, 0, 0.19, 0.09); b.put(k, { ry }); }
  return b.build();
}
// Gold that never goes black: a painted-in sky and ground by the way the face looks, plus some of the street's own light.
const HEAT = { value: 0 };
function goldMat() {
  const m = bendy(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x5a4418 })), base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { base(s, r); s.uniforms.uHeat = HEAT; s.fragmentShader = 'uniform float uHeat;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `vec3 gc = diffuseColor.rgb; float up = normal.y * 0.5 + 0.5, face = abs(normal.z), sweep = smoothstep(0.10, 0.0, abs(normal.x - normal.y * 0.35 - 0.34));
    vec3 toyGold = gc * mix(0.52, 1.08, smoothstep(0.15, 0.85, up * 0.45 + face * 0.55)) + vec3(1.0, 0.86, 0.5) * sweep * 0.55;
    outgoingLight = mix(outgoingLight, toyGold, 0.78); outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.15, 0.95, 0.8) + vec3(0.42, 0.16, 0.02), uHeat);
    #include <opaque_fragment>`).replace('#include <fog_fragment>', 'vec3 clear = gl_FragColor.rgb;\n#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, clear, 0.5);'); }; // half the haze of the street, so a row still reads at 60 m on a misty morning
  m.customProgramCacheKey = () => 'coin'; return m;
}
function haloMesh() { // two quads a coin: [0] lies on the road, [1] faces the camera. Premultiplied, so one layer can both darken and glow.
  const g = new THREE.InstancedBufferGeometry(), p = [], ix = [];
  for (const k of [0, 1]) { p.push(-1, -1, k, 1, -1, k, 1, 1, k, -1, 1, k); const i = k * 4; ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), big = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); at.setUsage(THREE.DynamicDrawUsage); big.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', at); g.setAttribute('big', big);
  const u = { ...pathUniforms(), uT: { value: 0 }, uHeat: HEAT };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `${BENDV}attribute vec4 at; attribute vec2 big; uniform float uT; varying vec2 vC; varying float vK, vBig, vFar, vTw, vS;
      void main(){ vK = position.z; vC = position.xy; vBig = big.x; vS = min(1.0, big.y); vec4 v;
        if (vK < 0.5) v = viewMatrix * vec4(at.x + position.x * 0.5 * at.w, 0.035, at.z + position.y * 0.34 * at.w, 1.0);
        else { v = viewMatrix * vec4(at.xyz, 1.0); v.xy += position.xy * at.w * (0.85 - 0.1 * big.x); v.z -= 0.2; }
        vFar = smoothstep(22.0, 70.0, -v.z); float a = uT * 3.1 + big.y * 7.0; vTw = pow(abs(sin(a)), 6.0);
        gl_Position = projectionMatrix * (vK < 0.5 ? bendView(v) : bendAt(v, viewMatrix * vec4(at.xyz, 1.0))); }`,
    fragmentShader: `uniform float uHeat; varying vec2 vC; varying float vK, vBig, vFar, vTw, vS;
      void main(){ float r = length(vC), soft = max(0.0, 1.0 - r); if (vK < 0.5) { gl_FragColor = vec4(vec3(1.0, 0.55, 0.12) * 0.10 * soft, 0.42 * smoothstep(0.0, 0.7, soft)) * vS; return; }
        vec3 c = mix(vec3(1.0, 0.62, 0.12), vec3(1.0, 0.36, 0.05), uHeat); float g = soft * soft * (0.05 + 0.32 * vBig + 0.16 * vFar + 0.6 * uHeat);
        vec2 q = abs(vC - vec2(0.3, 0.32)); float star = max(0.0, 1.0 - (q.x + q.y) * (2.4 - 0.9 * uHeat)) * smoothstep(0.03, 0.0, min(q.x, q.y) - 0.012) * vTw * max(uHeat, 0.75 * vBig);
        gl_FragColor = vec4(c * g + vec3(1.0, 0.94, 0.72) * star, 0.0) * vS;
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.userData = { at, big, u }; return m;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export class Coins {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(coinGeo(), goldMat(), MAX); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.visible = false;
    this.halo = haloMesh(); this.heat = 0; this.t = 0; scene.add(this.mesh, this.halo);
  }
  update(items, S, time, { rush = 0 } = {}) {
    const { at, big, u } = this.halo.userData, dt = Math.max(0, Math.min(0.1, time - this.t)); this.t = time; this.heat += ((rush > 0 ? 1 : 0) - this.heat) * (1 - Math.exp(-7 * dt)); HEAT.value = this.heat * (0.82 + 0.18 * Math.sin(time * 9)); u.uT.value = time % 3600;
    let n = 0;
    for (let i = 0; i < items.length && n < MAX; i++) {
      const c = items[i], d = c.S - S; if (c.got || d > FAR || d < -11) continue;
      const b = c.kind === 'big', a = time * (3.4 + this.heat * 2) - c.S * 0.42, turn = a - 0.36 * Math.sin(2 * a); // a wave runs down the trail; each coin shows its face longer than its edge
      const k = Math.min(1, (FAR - d) / 14), size = k * (b ? 1.7 : 1) * (1 + Math.max(0, Math.min(d, 75) - 12) * 0.0145), y = (b ? 1.22 : 1) + Math.sin(a * 0.5) * 0.07; // far ones are drawn a little larger, or they shrink to dots
      _m.compose(_p.set(c.x, y, -d), _q.setFromAxisAngle(UP, turn), _s.set(size, size, size)); this.mesh.setMatrixAt(n, _m); at.setXYZW(n, c.x, y, -d, size); big.setXY(n, b ? 1 : 0, k < 1 ? k : 1 + (c.id % 11) * 0.31); n++;
    }
    this.mesh.count = n; this.halo.geometry.instanceCount = n; this.mesh.visible = this.halo.visible = n > 0; if (n) { this.mesh.instanceMatrix.needsUpdate = true; at.needsUpdate = big.needsUpdate = true; }
  }
  clear() { this.mesh.count = 0; this.halo.geometry.instanceCount = 0; this.mesh.visible = this.halo.visible = false; this.heat = 0; }
}
