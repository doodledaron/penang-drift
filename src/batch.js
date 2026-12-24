import * as THREE from 'three';
// Everything that shares a material goes into one fixed buffer, so a whole street is a handful of draw calls.
// Pieces are copied in as they scroll into view and blanked when they leave. Nothing is allocated on the GPU mid-run.
class Space { // first-fit list of free ranges
  constructor(cap) { this.cap = cap; this.gap = [[0, cap]]; this.end = 0; this.peak = 0; }
  take(n) { const G = this.gap, i = G.findIndex((q) => q[1] >= n); if (i < 0) return -1; const q = G[i], at = q[0]; if (q[1] === n) G.splice(i, 1); else { q[0] += n; q[1] -= n; } this.end = Math.max(this.end, at + n); this.peak = Math.max(this.peak, this.end); return at; }
  give(at, n) {
    const G = this.gap; let i = 0; while (i < G.length && G[i][0] < at) i++; G.splice(i, 0, [at, n]);
    if (G[i + 1] && at + n === G[i + 1][0]) { G[i][1] += G[i + 1][1]; G.splice(i + 1, 1); } if (i && G[i - 1][0] + G[i - 1][1] === at) { G[i - 1][1] += G[i][1]; G.splice(i, 1); }
    const l = G[G.length - 1]; this.end = l && l[0] + l[1] === this.cap ? l[0] : this.cap;
  }
}
export class Batch {
  constructor(root, mat, cap, attrs, order = 0) { // cap = corners (index entries); shared corners need at most this many vertices
    const g = (this.g = new THREE.BufferGeometry()), nv = Math.ceil(cap * 0.7); this.attrs = attrs; this.v = new Space(nv); this.i = new Space(cap); this.full = 0; this.warm = 0;
    for (const [n, s] of Object.entries(attrs)) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(nv * s), s).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(cap), 1).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; root.add(this.mesh);
  }
  get peak() { return Math.max(this.v.peak / this.v.cap, this.i.peak / this.i.cap); }
  // t = a template from flat(); uv = [x, y, w, h] picks a cell of an atlas (0..1, y down)
  add(t, x, y, z, uv) {
    const at = this.v.take(t.n); if (at < 0) { this.full++; return null; } const ix = this.i.take(t.ix.length); if (ix < 0) { this.v.give(at, t.n); this.full++; return null; }
    for (const [n, s] of Object.entries(this.attrs)) {
      const a = this.g.attributes[n], d = a.array, o = at * s; d.set(t[n], o);
      if (n === 'position') for (let k = o; k < o + t.n * 3; k += 3) { d[k] += x; d[k + 1] += y; d[k + 2] += z; }
      if (n === 'uv' && uv) for (let k = o; k < o + t.n * 2; k += 2) { d[k] = uv[0] + d[k] * uv[2]; d[k + 1] = 1 - uv[1] - (1 - d[k + 1]) * uv[3]; }
      a.addUpdateRange(o, t.n * s); a.needsUpdate = true;
    }
    const I = this.g.index, d = I.array; for (let k = 0; k < t.ix.length; k++) d[ix + k] = t.ix[k] + at; I.addUpdateRange(ix, t.ix.length); I.needsUpdate = true;
    return [at, t.n, ix, t.ix.length];
  }
  del([at, n, ix, m]) { const I = this.g.index; I.array.fill(0, ix, ix + m); I.addUpdateRange(ix, m); I.needsUpdate = true; this.v.give(at, n); this.i.give(ix, m); }
  tick() { this.g.setDrawRange(0, Math.max(3, this.i.end)); this.mesh.visible = this.i.end > 0 || this.warm++ < 4; } // first frames always draw, so shaders and textures are ready before they are needed
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); }
}
// geometry -> template with a transform baked in
export function flat(geo, attrs, m) {
  const g = geo.clone(); if (m) g.applyMatrix4(m); const n = g.attributes.position.count, t = { n, ix: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) };
  for (const k of Object.keys(attrs)) t[k] = g.attributes[k].array; return t;
}
