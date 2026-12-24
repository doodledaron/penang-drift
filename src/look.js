import * as THREE from 'three';
// The lens: scene -> one small soft copy (with mipmaps) -> one composite. The soft copy feeds both the tilt-shift edges and the bloom.
// Quality 2: MSAA, tilt-shift, bloom, grade. Quality 1: grade and vignette only. Quality 0: plain render straight to the screen.
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SOFT = `varying vec2 v; uniform sampler2D t; uniform vec2 px;
void main(){ vec3 c = texture2D(t, v).rgb * 2.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, (i == 0 || i == 2) ? -1.0 : 1.0); c += texture2D(t, v + o * px).rgb + texture2D(t, v + vec2(o.x + o.y, o.x - o.y) * px * 1.1).rgb * 0.75; } gl_FragColor = vec4(c / 9.0, 1.0); }`;
const MIX = `varying vec2 v; uniform sampler2D t, s; uniform vec2 px; uniform float night, asp;
void main(){
  vec3 c = texture2D(t, v).rgb;
  #ifdef LENS
  float k = max(smoothstep(0.79, 0.98, v.y) * (1.0 - 0.95 * smoothstep(0.3, 0.9, night)), smoothstep(0.15, 0.0, v.y)); // the middle, where the traffic is, stays untouched
  if (k > 0.002) { float r = 1.0 + k * 1.8, l = k * 1.1; vec3 b = textureLod(s, v, l).rgb * 0.28;
    b += (textureLod(s, v + px * vec2(r, 0.4 * r), l).rgb + textureLod(s, v + px * vec2(-r, -0.4 * r), l).rgb + textureLod(s, v + px * vec2(-0.4 * r, r), l).rgb + textureLod(s, v + px * vec2(0.4 * r, -r), l).rgb) * 0.18; c = mix(c, b, min(1.0, k * 2.2)); }
  vec3 g = textureLod(s, v, 1.6).rgb * 0.5 + (textureLod(s, v + px * vec2(3.0, 2.0), 3.0).rgb + textureLod(s, v - px * vec2(3.0, 2.0), 3.0).rgb) * 0.25;
  float hot = max(g.r, max(g.g, g.b)); c += g * smoothstep(0.55, 1.0, hot) * mix(0.10, 0.42, night);
  #endif
  // gentle filmic curve, a little richer colour, plum shadows and honey highlights
  c = c * 1.06; c = mix(c, 1.0 - exp(-c * 1.9), 0.38);
  float y = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(vec3(0.0), mix(vec3(y), c, 1.13));
  c += vec3(0.010, 0.002, 0.014) * (1.0 - smoothstep(0.0, 0.25, y)); c *= mix(vec3(1.0), vec3(1.025, 1.0, 0.965), smoothstep(0.2, 0.9, y));
  c *= mix(vec3(1.0), vec3(1.16, 1.05, 0.90), night * smoothstep(0.03, 0.45, y)); // hawker-light warmth after dark
  vec2 d = (v - 0.5) * vec2(min(asp, 1.25), 1.0); c *= 1.0 - smoothstep(0.32, 0.95, length(d)) * 0.42;
  c = clamp(c, 0.0, 1.0); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(0.41667)) - 0.055, step(0.0031308, c)), 1.0);
}`;
export function createLook(renderer, scene, camera) {
  let q = 2, W = 1, H = 1, PR = 1, main = null, soft = null;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
  const U = { t: { value: null }, s: { value: null }, px: { value: new THREE.Vector2() }, night: { value: 0 }, asp: { value: 1 } };
  const softMat = mat(SOFT, { t: { value: null }, px: { value: new THREE.Vector2() } }), lens = mat(MIX, U, { LENS: 1 }), plain = mat(MIX, U);
  const quad = new THREE.Mesh(tri, lens); quad.frustumCulled = false; const post = new THREE.Scene(); post.add(quad);
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(post, cam); };
  function targets() {
    main?.dispose(); soft?.dispose(); main = soft = null; if (!q) return;
    const w = Math.max(2, Math.round(W * PR)), h = Math.max(2, Math.round(H * PR)), o = { colorSpace: THREE.SRGBColorSpace, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    main = new THREE.WebGLRenderTarget(w, h, { ...o, samples: q === 2 ? 4 : 2 }); U.t.value = softMat.uniforms.t.value = main.texture; U.asp.value = W / H;
    if (q === 2) { const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); soft = new THREE.WebGLRenderTarget(a, b, { ...o, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false }); softMat.uniforms.px.value.set(1.5 / w, 1.5 / h); U.px.value.set(1 / a, 1 / b); U.s.value = soft.texture; }
  }
  renderer.info.autoReset = false; // count every pass of a frame together
  return {
    setQuality(n) { n = Math.max(0, Math.min(2, n | 0)); if (n === q && (main || !n)) return; q = n; targets(); },
    resize(w, h, pr = 1) { W = w; H = h; PR = pr; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); targets(); },
    render(dt, { night = 0 } = {}) {
      renderer.info.reset(); if (!q || !main) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      U.night.value = night; renderer.setRenderTarget(main); renderer.render(scene, camera);
      if (soft) pass(softMat, soft); pass(soft ? lens : plain, null);
    },
  };
}
