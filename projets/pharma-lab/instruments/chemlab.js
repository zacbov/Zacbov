/* Chargement d'un instrument ChemLab-Assets (MBZUAI, CC BY-NC 4.0) avec ses articulations, pour les TP.
   Pivots d'articulation adaptés de l'explorateur ChemLab-Assets (licence MIT). Renvoie un groupe posé au sol (y = 0), centré,
   face avant vers +z, avec poser(nom, q) / animer(nom, q, durée) / piece(nom) et la liste des articulations. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CATALOGUE, BASE } from './catalogue.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const draco = new DRACOLoader(); draco.setDecoderPath(window.LABO_DRACO || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/');
const loader = new GLTFLoader(); loader.setDRACOLoader(draco); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

export async function chargerInstrument(slug, { progres, tween } = {}) {
  const a = CATALOGUE.find((x) => x.s === slug); if (!a) throw new Error('instrument inconnu ' + slug);
  if (!cache.has(slug)) cache.set(slug, new Promise((ok, ko) => loader.load(a.url || BASE + a.glb, ok, (e) => progres && progres(e.total ? e.loaded / e.total : null, e.loaded), ko)));
  const model = (await cache.get(slug)).scene.clone(true);
  model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone(); } });
  const sol = new THREE.Group(), Y = new THREE.Group(), lacet = new THREE.Group(), racine = new THREE.Group(), env = new THREE.Group();
  sol.add(Y); Y.rotation.x = -Math.PI / 2; Y.add(lacet); lacet.add(racine); racine.add(env); env.add(model);
  const taille = () => { sol.updateMatrixWorld(true); const b = new THREE.Box3(), inv = racine.matrixWorld.clone().invert(); model.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } }); return b.getSize(V3(0, 0, 0)).toArray(); };
  let rot = a.up === 'y' || (a.up == null && a.or === 'gltf_y_up_rotated');
  if (Array.isArray(a.size) && a.size.length === 3) { const dev = (s) => Math.max(...s.map((x, i) => Math.abs(x - a.size[i]))); env.rotation.x = Math.PI / 2; const dR = dev(taille()); env.rotation.x = 0; const dF = dev(taille()); if (Math.abs(dR - dF) > 0.002) rot = dR < dF; }
  env.rotation.x = rot ? Math.PI / 2 : 0; const f = a.front || [0, -1, 0]; lacet.rotation.z = Math.atan2(-1, 0) - Math.atan2(f[1], f[0]); sol.updateMatrixWorld(true);
  /* pivots */
  const piv = new Map(), byName = new Map(); model.traverse((o) => { if (o.name) { byName.set(o.name, o); const b = o.name.replace(/\.\d{3}$/, ''); if (!byName.has(b)) byName.set(b, o); } });
  const anc = (p, o) => { for (let q = o.parent; q; q = q.parent) if (q === p) return true; return false; };
  const parChild = new Map(a.j.map((j) => [j.c, j])), fait = new Set();
  const faire = (j) => { if (fait.has(j.n)) return piv.get(j.n)?.P || racine; fait.add(j.n);
    const pj = parChild.get(j.p), parent = pj && pj !== j ? faire(pj) : racine; const P = new THREE.Object3D(); parent.updateMatrixWorld(true);
    P.position.copy(parent.worldToLocal(racine.localToWorld(V3(...j.o)))); parent.add(P); P.updateMatrixWorld(true);
    let objs = (j.obj || []).map((n) => byName.get(n) || byName.get(n.replace(/\.\d{3}$/, '')) || byName.get(n + '_glb')).filter(Boolean);
    if (!objs.length) model.traverse((o) => { const s = o.name.split('__'); if (s[1] === j.c || o.name === j.c) objs.push(o); });
    const tops = objs.filter((o) => !objs.some((p) => p !== o && anc(p, o))); tops.forEach((t) => P.attach(t)); piv.set(j.n, { P, j, rest: P.position.clone(), a: tops.length > 0 }); return P; };
  a.j.forEach(faire);
  if (a.dim) { sol.updateMatrixWorld(true); const s0 = new THREE.Box3().setFromObject(sol).getSize(V3(0, 0, 0)); const m = Math.max(s0.x, s0.y, s0.z); if (m > 0) env.scale.setScalar(a.dim / m); sol.updateMatrixWorld(true); }
  const b = new THREE.Box3().setFromObject(sol), c = b.getCenter(V3(0, 0, 0)); Y.position.set(-c.x, -b.min.y, -c.z); sol.updateMatrixWorld(true);
  const vals = {};
  const poser = (n, q) => { const p = piv.get(n); if (!p) return; vals[n] = q; const ax = V3(...p.j.ax).normalize(); if (p.j.t === 'prismatic') p.P.position.copy(p.rest).addScaledVector(ax, q); else p.P.quaternion.setFromAxisAngle(ax, q); };
  const limites = (n) => { const j = piv.get(n)?.j; if (!j) return [0, 0]; const ok = (x) => typeof x === 'number' && isFinite(x); return ok(j.lo) && ok(j.hi) && j.hi > j.lo ? [j.lo, j.hi] : j.t === 'prismatic' ? [-0.05, 0.05] : [-Math.PI, Math.PI]; };
  const animer = (n, q, d = 0.8) => { const q0 = vals[n] || 0; return tween ? tween(d, (e) => poser(n, q0 + (q - q0) * e)) : Promise.resolve(poser(n, q)); };
  const ouvrir = (n, k = 1, d = 0.9) => { const [lo, hi] = limites(n); return animer(n, (Math.abs(hi) >= Math.abs(lo) ? hi : lo) * k, d); };
  const piece = (nom) => { let r = null; model.traverse((o) => { if (!r && o.name && (o.name === nom || o.name.endsWith('__' + nom))) r = o; }); return r; };
  const centre = (nom) => { const o = piece(nom); return o ? new THREE.Box3().setFromObject(o).getCenter(V3(0, 0, 0)) : null; };
  return { a, groupe: sol, model, piv, poser, animer, ouvrir, limites, piece, centre, vals };
}
