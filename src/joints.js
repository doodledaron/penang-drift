import * as THREE from 'three';
// Elbows, knees, ankles and a lap for the people makeAvatar builds. Nothing changes while these bones are at rest, so every older pose still looks the same.
//   joints(info, W, hip)  takes what rigGeo made and spreads the skin of arms, legs and long clothes over extra bones: 11 / 12 forearms, 13 / 14 shins, 15 / 16 feet, 17 lap (the part of a
//                         skirt, sarong, samping or kurta below the hips), 18 whatever they carry (a bag in the hand, a backpack), so it can be put down.
//   limb(...)             points a two-part limb at a place, bending the joint towards `pole`
const ELBOW = 0.17, KNEE = 0.15, ANKLE = 0.285, s01 = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export const LONG = { bajumelayu: 1, bajukurung: 1, kebaya: 1, saree: 1, cheongsam: 1, kurta: 1, apron: 1 };
export function joints(info, W, hip) {
  const { geo, at, held } = info, P = geo.attributes.position, I = geo.attributes.skinIndex, G = geo.attributes.skinWeight, A = at.map((p) => p.slice()), up = [-1, 0, 1, 1, 1, 0, 0, 4, 2, 2, 2, 3, 4, 5, 6, 13, 14, 1, W.l.extra === 'backpack' ? 1 : 11];
  for (const i of [3, 4]) A.push([at[i][0] + (i === 3 ? -0.085 : 0.085), at[i][1] - ELBOW, at[i][2] + 0.01]); for (const i of [5, 6]) A.push([at[i][0], at[i][1] - KNEE, at[i][2]]); for (const i of [5, 6]) A.push([at[i][0], at[i][1] - ANKLE, at[i][2]]);
  A.push([0, hip, 0]); A.push(W.l.extra === 'backpack' ? [0, hip + 0.2, -0.3] : [at[3][0] - 0.1, at[3][1] - 0.33, at[3][2] + 0.05]);
  const skirt = W.long || LONG[W.l.top], set = (i, a, b, k) => { const w = Math.round(k * 255); I.setXYZW(i, a, b, 0, 0); G.array[i * 4] = 255 - w; G.array[i * 4 + 1] = w; G.array[i * 4 + 2] = G.array[i * 4 + 3] = 0; }; let top = 0;
  for (let i = 0; i < P.count; i++) {
    const b = I.getX(i), y = P.getY(i) - at[b][1]; if (b === 2) top = Math.max(top, P.getY(i));
    if (i >= held[0] && i < held[1]) { set(i, 18, 0, 0); continue; }
    if (b === 3 || b === 4) set(i, b, b + 8, s01((-y - ELBOW + 0.045) / 0.09)); else if (b === 5 || b === 6) { if (y < -0.24) set(i, b + 8, b + 10, s01((-y - 0.262) / 0.03)); else set(i, b, b + 8, s01((-y - KNEE + 0.045) / 0.09)); }
    else if (b === 1 && skirt) set(i, 1, 17, s01((0.05 - y) / 0.1));
  }
  return { ...info, at: A, up, top };
}
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion();
// upper, lower = the two bones; d1, d2 = their rest directions times length; to = target, pole = which way the joint bends, both in the parent's frame. k = how far it follows. Returns how much the limb had to stretch.
export function limb(upper, lower, d1, d2, to, pole, k = 1, most = 1.4) {
  const a = d1.length(), c = d2.length(), full = (a + c) * 0.999; X.copy(to).sub(upper.position); let L = X.length(), st = 1; if (L < 1e-5) return 1; X.divideScalar(L);
  if (L >= full) { st = Math.min(most, L / full); Y.copy(X).multiplyScalar(a); Z.copy(X); } // straight, and a little rubber if it is still too far
  else { L = Math.max(L, Math.abs(a - c) + 0.01); const n = (a * a - c * c + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - n * n)); U.copy(pole).addScaledVector(X, -pole.dot(X)); if (U.lengthSq() < 1e-6) U.set(0, 0, 1); U.normalize(); Y.copy(X).multiplyScalar(n).addScaledVector(U, h); Z.copy(X).multiplyScalar(L).sub(Y).normalize(); }
  Qa.setFromUnitVectors(U.copy(d1).normalize(), W.copy(Y).normalize()); U.copy(d2).normalize().applyQuaternion(Qa); Qb.setFromUnitVectors(U, Z); Z.copy(d2); // Qb turns the lower part in the parent's frame
  const inv = Qi.copy(Qa).invert(); Qb.premultiply(inv).multiply(Qa); if (k >= 1) { upper.quaternion.copy(Qa); lower.quaternion.copy(Qb); } else { upper.quaternion.slerp(Qa, k); lower.quaternion.slerp(Qb, k); }
  upper.scale.y += (st - upper.scale.y) * k; return st;
}
const Qi = new THREE.Quaternion();
export const ARM = [-1, 1].map((s) => [new THREE.Vector3(s * 0.085, -0.17, 0.01), new THREE.Vector3(s * 0.015, -0.16, 0.04)]), LEG = [new THREE.Vector3(0, -KNEE, 0), new THREE.Vector3(0, KNEE - ANKLE, 0)], SOLE = 0.36 - ANKLE;
