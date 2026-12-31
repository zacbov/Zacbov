/* Le footballeur : corps MakeHuman habillé, squelette de 21 os, mouvements
   captés sur de vrais humains (CMU). Ce module sait décoder les données, mêler
   des poses et poser un pied ou une main sur un point ; il ignore tout du jeu. */

import * as THREE from 'three';
import D from './modele.data.js';

const raw = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };

export const NB = D.bones.length;
export const PAR = D.par;
export const CLIPS = D.clips;
export const FPS = D.fps;
export const J = new Float32Array(D.joints.flat());          // articulations au repos (taille = 1)
export const B = Object.fromEntries(D.bones.map((n, i) => [n, i]));
const FQ = new Int16Array(raw(D.q)), FH = new Int16Array(raw(D.h));

/* ------------------------------------------------------------ quaternions
   Tableaux plats [x,y,z,w], aucune allocation pendant le jeu. */
export function qmul(o, i, a, ia, b, ib) {
  const ax = a[ia], ay = a[ia + 1], az = a[ia + 2], aw = a[ia + 3], bx = b[ib], by = b[ib + 1], bz = b[ib + 2], bw = b[ib + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
export function qmix(o, i, b, ib, t) {
  const s = o[i] * b[ib] + o[i + 1] * b[ib + 1] + o[i + 2] * b[ib + 2] + o[i + 3] * b[ib + 3] < 0 ? -t : t, r = 1 - t;
  const x = o[i] * r + b[ib] * s, y = o[i + 1] * r + b[ib + 1] * s, z = o[i + 2] * r + b[ib + 2] * s, w = o[i + 3] * r + b[ib + 3] * s;
  const l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
  o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l;
}
/* Rotation « Euler XYZ » de three. */
export function qeuler(o, i, x, y, z) {
  const a = Math.cos(x / 2), b = Math.cos(y / 2), c = Math.cos(z / 2), d = Math.sin(x / 2), e = Math.sin(y / 2), f = Math.sin(z / 2);
  o[i] = d * b * c + a * e * f; o[i + 1] = a * e * c - d * b * f; o[i + 2] = a * b * f + d * e * c; o[i + 3] = a * b * c - d * e * f;
}
const T0 = new Float32Array(8), T1 = new Float32Array(8), CONJ = new Float32Array(4);
function rot(q, i, x, y, z, o) {
  const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3];
  const tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx;
}
function fromTo(o, ax, ay, az, bx, by, bz) {
  const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1;
  ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, w = 1 + ax * bx + ay * by + az * bz;
  const l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
  o[0] = x * l; o[1] = y * l; o[2] = z * l; o[3] = w * l;
}

/* ------------------------------------------------------------ pose
   q : rotations locales · hy : hauteur du bassin · w, p : rotations et
   positions dans le repère du joueur, remplies par solve(). */
export function makePose() {
  const q = new Float32Array(NB * 4);
  for (let i = 0; i < NB; i++) q[i * 4 + 3] = 1;
  return { q, hy: J[1], w: new Float32Array(NB * 4), p: new Float32Array(NB * 3) };
}
const SWAP = D.bones.map((n) => B[n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n]);

/* Lit une capture à l'instant t (s) ou à la phase t (0..1 si boucle). */
export function sample(out, name, t, mirror) {
  const c = CLIPS[name];
  let f = c.loop ? (t - Math.floor(t)) * c.n : Math.max(0, Math.min(c.n - 1.001, t * FPS));
  const i = Math.floor(f), j = c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1), a = f - i;
  const A = (c.o + i) * NB * 4, Bi = (c.o + j) * NB * 4, q = out.q;
  for (let b = 0; b < NB; b++) {
    const s = (mirror ? SWAP[b] : b) * 4, o = b * 4, m = mirror ? -1 : 1;
    const ax = FQ[A + s], ay = FQ[A + s + 1], az = FQ[A + s + 2], aw = FQ[A + s + 3];
    const bx = FQ[Bi + s], by = FQ[Bi + s + 1], bz = FQ[Bi + s + 2], bw = FQ[Bi + s + 3];
    const g = ax * bx + ay * by + az * bz + aw * bw < 0 ? -a : a, r = 1 - a;
    const x = ax * r + bx * g, y = ay * r + by * g, z = az * r + bz * g, w = aw * r + bw * g;
    const l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
    q[o] = x * l; q[o + 1] = y * l * m; q[o + 2] = z * l * m; q[o + 3] = w * l;
  }
  out.hy = (FH[c.o + i] * (1 - a) + FH[c.o + j] * a) / 10000;
}
export function mix(a, b, t) {
  if (t <= 0) return;
  for (let i = 0; i < NB; i++) qmix(a.q, i * 4, b.q, i * 4, t);
  a.hy += (b.hy - a.hy) * t;
}
/* Mêle seulement certains os (haut du corps, un bras…). */
export function mixBones(a, b, t, list) { if (t > 0) for (const i of list) qmix(a.q, i * 4, b.q, i * 4, t); }
export const UPPER = [B.spine, B.chest, B.neck, B.head, B.clavL, B.armL, B.foreL, B.handL, B.clavR, B.armR, B.foreR, B.handR];
export const ARMS = UPPER.slice(4);

const V = new Float32Array(3);
/* Rotations locales → repère du joueur. */
export function solve(P) {
  const { q, w, p } = P;
  for (let i = 0; i < NB; i++) {
    const u = PAR[i];
    if (u < 0) { for (let k = 0; k < 4; k++) w[k] = q[k]; p[0] = 0; p[1] = P.hy; p[2] = 0; continue; }
    qmul(w, i * 4, w, u * 4, q, i * 4);
    place(P, i);
  }
}
function place(P, i) {
  const u = PAR[i], p = P.p;
  rot(P.w, u * 4, J[i * 3] - J[u * 3], J[i * 3 + 1] - J[u * 3 + 1], J[i * 3 + 2] - J[u * 3 + 2], V);
  p[i * 3] = p[u * 3] + V[0]; p[i * 3 + 1] = p[u * 3 + 1] + V[1]; p[i * 3 + 2] = p[u * 3 + 2] + V[2];
}
/* Tourne un os (et sa descendance visuelle) dans le repère du joueur. */
export function turnWorld(P, i, x, y, z) { qeuler(T0, 0, x, y, z); qmul(T1, 0, T0, 0, P.w, i * 4); for (let k = 0; k < 4; k++) P.w[i * 4 + k] = T1[k]; }

/* Amène l'extrémité d'un membre (cheville, poignet) sur un point.
   a : premier os (cuisse, bras) · pôle : direction du genou ou du coude. */
export function reach(P, a, x, y, z, px, py, pz, k) {
  if (k <= 0) return;
  const { w, p } = P, b = a + 1, c = a + 2, A = a * 3, Bj = b * 3, C = c * 3;
  x = p[C] + (x - p[C]) * k; y = p[C + 1] + (y - p[C + 1]) * k; z = p[C + 2] + (z - p[C + 2]) * k;
  const l1 = Math.hypot(J[Bj] - J[A], J[Bj + 1] - J[A + 1], J[Bj + 2] - J[A + 2]), l2 = Math.hypot(J[C] - J[Bj], J[C + 1] - J[Bj + 1], J[C + 2] - J[Bj + 2]);
  let dx = x - p[A], dy = y - p[A + 1], dz = z - p[A + 2], d = Math.hypot(dx, dy, dz) || 1e-4;
  dx /= d; dy /= d; dz /= d; d = Math.min(d, (l1 + l2) * 0.995); d = Math.max(d, Math.abs(l1 - l2) + 0.02);
  const e = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - e * e));
  // pôle : mélange du pli actuel et de la direction demandée
  let ux = p[Bj] - p[A] + px, uy = p[Bj + 1] - p[A + 1] + py, uz = p[Bj + 2] - p[A + 2] + pz;
  const s = ux * dx + uy * dy + uz * dz; ux -= s * dx; uy -= s * dy; uz -= s * dz;
  const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
  const mx = dx * e + ux * h, my = dy * e + uy * h, mz = dz * e + uz * h;
  const ox = p[C] - p[Bj], oy = p[C + 1] - p[Bj + 1], oz = p[C + 2] - p[Bj + 2];
  fromTo(T0, p[Bj] - p[A], p[Bj + 1] - p[A + 1], p[Bj + 2] - p[A + 2], mx, my, mz);
  qmul(T1, 0, T0, 0, w, a * 4); for (let i = 0; i < 4; i++) w[a * 4 + i] = T1[i];
  fromTo(T0, ox, oy, oz, dx * d - mx, dy * d - my, dz * d - mz);
  qmul(T1, 0, T0, 0, w, b * 4); for (let i = 0; i < 4; i++) w[b * 4 + i] = T1[i];
  p[Bj] = p[A] + mx; p[Bj + 1] = p[A + 1] + my; p[Bj + 2] = p[A + 2] + mz;
  p[C] = p[A] + dx * d; p[C + 1] = p[A + 1] + dy * d; p[C + 2] = p[A + 2] + dz * d;
}
/* Repère du joueur → rotations locales, écrites dans les os three. */
export function apply(P, bones, headScale) {
  const w = P.w;
  for (let i = 0; i < NB; i++) {
    const u = PAR[i], o = i * 4, q = bones[i].quaternion;
    if (u < 0) q.set(w[0], w[1], w[2], w[3]);
    else {
      CONJ[0] = -w[u * 4]; CONJ[1] = -w[u * 4 + 1]; CONJ[2] = -w[u * 4 + 2]; CONJ[3] = w[u * 4 + 3];
      qmul(T0, 0, CONJ, 0, w, o); q.set(T0[0], T0[1], T0[2], T0[3]);
    }
  }
  bones[0].position.y = P.hy;
  if (headScale) bones[B.head].scale.setScalar(headScale);
}

/* ------------------------------------------------------------ géométrie */
let GEO = null;
export function geometry() {
  if (GEO) return GEO;
  const ip = new Int16Array(raw(D.pos)), pos = new Float32Array(ip.length);
  for (let i = 0; i < ip.length; i++) pos[i] = ip[i] / 30000;
  GEO = new THREE.BufferGeometry();
  GEO.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  GEO.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(raw(D.nrm)), 3, true));
  GEO.setAttribute('region', new THREE.BufferAttribute(new Uint8Array(raw(D.reg)), 1));
  GEO.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(raw(D.si)), 4));
  GEO.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(raw(D.sw)), 4, true));
  GEO.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(D.idx)), 1));
  GEO.userData.shared = true;
  return GEO;
}
/* Un corps prêt à animer : maillage + os, à la taille voulue. */
export function createBody(material, size) {
  const bones = D.bones.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
  bones.forEach((b, i) => {
    const u = PAR[i];
    if (u < 0) { b.position.set(0, J[1], 0); return; }
    b.position.set(J[i * 3] - J[u * 3], J[i * 3 + 1] - J[u * 3 + 1], J[i * 3 + 2] - J[u * 3 + 2]);
    bones[u].add(b);
  });
  const mesh = new THREE.SkinnedMesh(geometry(), material), group = new THREE.Group();
  const inv = bones.map((b, i) => new THREE.Matrix4().makeTranslation(-J[i * 3], -J[i * 3 + 1], -J[i * 3 + 2]));
  mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  group.add(mesh); group.scale.setScalar(size);
  return { group, mesh, bones };
}
