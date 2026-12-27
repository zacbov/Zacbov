/* Outils 3D communs des TP 5 à 9 : atelier (paillasse dessinée ou salle propre), caméra pilotable, clics et glissés sur les objets,
   textes sur canevas, et matériel dessiné en code à taille réelle (mètres) : verrerie, cuves, boîtes de Petri, plaque de CCM… */
import { THREE, charger, carrelage } from '../chimio/scene3d.js';
import { liquefier, verreReel } from './liquide.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0, ...o });
/* même verre dans tous les TP : presque invisible de face, bord net ; un verre teinté garde sa densité */
export const Verre = (o = {}) => { const op = o.opacity ?? 0.25; return verreReel({ ...o, opacity: o.color != null && op >= 0.45 ? op : op * 0.2 }); };
export const mesh = (g, m, p, r) => { const x = new THREE.Mesh(g, m); if (p) x.position.set(...p); if (r) x.rotation.set(...r); x.castShadow = true; x.receiveShadow = true; return x; };
export const boite = (w, h, d, m, p, r = 0.004) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m, p);
export function canevas(w, h, px, dessin) { const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.max(2, Math.round(px * h / w)); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const set = (...a) => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); dessin(g, cv.width, cv.height, ...a); t.needsUpdate = true; }; set(); return { t, set, cv }; }
export const plan = (w, h, tex, o = {}) => mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, ...o }));
export const etiquette = (w, h, lignes, { fond = '#fffdf6', bord = '#1d1b18', px = 256 } = {}) => canevas(w, h, px, (g, W, H) => { g.fillStyle = fond; g.fillRect(0, 0, W, H); g.fillStyle = bord; g.fillRect(0, 0, W, H * 0.16);
  g.fillStyle = '#1d1b18'; lignes.forEach((l, i) => { g.font = `${i ? '' : 'bold '}${Math.round(H * (i ? 0.15 : 0.19))}px sans-serif`; g.fillText(l, W * 0.05, H * (0.38 + i * 0.2)); }); });

/* ---------- atelier : rendu, lumière, décor, caméra, interactions ---------- */
export async function atelier(R, { decor = 'paillasse', fond = 0xe9eee9, vues = {}, H = 0.9, plan: coulPlan = 0x66757a } = {}) {
  const v = R.vue({ fond, fov: 36, orbite: true }), { scene, camera, controls } = v;
  scene.add(new THREE.HemisphereLight(0xfffbf2, 0x7d7a70, decor === 'salle' ? 0.25 : 0.7));
  const key = new THREE.DirectionalLight(0xfff4e2, decor === 'salle' ? 0.9 : 1.6); key.position.set(-1.2, 3, 2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 8 }); key.shadow.bias = -0.0004; key.shadow.radius = 5; scene.add(key);
  let salle = null;
  if (decor === 'salle') {   /* salle propre achetée (laboratoire de 100 m², deux PSM, incubateur, réfrigérateur, paillasses) */
    salle = (await charger('salle/bsl2.glb')).scene; salle.traverse((o) => { if (/collider|^COL_/i.test(o.name)) o.visible = false; if (o.isMesh) { o.receiveShadow = true; } }); scene.add(salle);
    R.renderer.toneMappingExposure = 0.72;
    /* la caméra reste dans la salle : sinon, en tournant, elle sortait par un mur et montrait l'extérieur du modèle */
    const B = new THREE.Box3(); salle.updateMatrixWorld(true); salle.traverse((o) => { if (o.isMesh && o.visible && !/Airflow/i.test(o.name)) B.expandByObject(o); });
    const m = 0.3, bmin = B.min.clone().addScalar(m), bmax = B.max.clone().addScalar(-m); bmin.y = Math.max(bmin.y, B.min.y + 0.4);
    { const rc = new THREE.Raycaster(), o0 = new THREE.Vector3(0.5, 1.7, 0.8), murs = [];   // murs et plafond réels : rayons tirés du milieu de la salle (la boîte englobante déborde des murs)
      salle.traverse((o) => { if (o.isMesh && o.visible && !/Airflow/i.test(o.name)) murs.push(o); });
      const loin = (d) => { rc.set(o0, d); rc.far = 30; const h = rc.intersectObjects(murs, false).filter((x) => x.face && x.face.normal.clone().transformDirection(x.object.matrixWorld).dot(d) < 0); return h.length ? h[d.y > 0 ? 0 : h.length - 1].distance : null; };   // face intérieure la plus lointaine : le mur, pas le mobilier
      const px = loin(new THREE.Vector3(1, 0, 0)), nx = loin(new THREE.Vector3(-1, 0, 0)), pz = loin(new THREE.Vector3(0, 0, 1)), nz = loin(new THREE.Vector3(0, 0, -1)), py = loin(new THREE.Vector3(0, 1, 0));
      if (px) bmax.x = Math.min(bmax.x, o0.x + px - m); if (nx) bmin.x = Math.max(bmin.x, o0.x - nx + m); if (pz) bmax.z = Math.min(bmax.z, o0.z + pz - m); if (nz) bmin.z = Math.max(bmin.z, o0.z - nz + m); if (py) bmax.y = Math.min(bmax.y, o0.y + py - 0.15); }
    controls.maxDistance = 5; controls.minDistance = 0.25;
    const garder = () => camera.position.clamp(bmin, bmax);
    controls.addEventListener('change', garder); window.__salleBornes = [bmin.toArray(), bmax.toArray()];
  } else {
    const sol = mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: (() => { const t = carrelage('#d9d3c6', '#cfc8ba', '#b5ad9c', 8); t.repeat.set(8, 8); return t; })(), roughness: 0.85 })); sol.rotation.x = -Math.PI / 2; scene.add(sol);
    const mur = mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshStandardMaterial({ map: (() => { const t = carrelage('#f1f3ee', '#e8ebe4', '#cfd4c9', 12); t.repeat.set(6, 2.4); return t; })(), roughness: 0.6 })); mur.position.set(0, 2, -0.55); scene.add(mur);
    scene.add(mesh(new THREE.BoxGeometry(2.4, 0.04, 0.8), M(coulPlan, { roughness: 0.35 }), [0, H - 0.02, -0.12]));            /* plan de travail en résine */
    scene.add(mesh(new THREE.BoxGeometry(2.36, H - 0.04, 0.74), M(0xe6e1d6, { roughness: 0.6 }), [0, (H - 0.04) / 2, -0.12]));
    scene.add(mesh(new THREE.BoxGeometry(2.2, 0.025, 0.25), M(0xcfc6b2), [0, H + 0.5, -0.42]));                                 /* étagère */
  }
  let jeton = 0;   /* un nouveau déplacement de caméra annule le précédent */
  const vers = (p, t, d = 0.9) => { const p0 = camera.position.clone(), t0 = controls.target.clone(), j = ++jeton; return R.tween(d, (e) => { if (j !== jeton) return; camera.position.lerpVectors(p0, p, e); controls.target.lerpVectors(t0, t, e); }); };
  /* clics et glissés : un clic gauche sur un objet cible a priorité sur l'orbite */
  const el = R.renderer.domElement, ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), cibles = [];
  window.__cibles3d = cibles;   /* tests automatiques */
  const viser = (e) => { const r = el.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); return ray; };
  const visible = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  let prise = null;
  el.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; let best = null;
    for (const c of cibles) { if (!visible(c.obj)) continue; const h = viser(e).intersectObject(c.obj, true)[0]; if (h && (!best || h.distance < best.h.distance)) best = { c, h }; }
    if (!best) return; controls.enabled = false; const g = best.c.f(e, best.h); if (g && (g.move || g.up)) { prise = g; try { el.setPointerCapture(e.pointerId); } catch (_) {} } else setTimeout(() => { if (!prise) controls.enabled = true; }, 0); }, { capture: true });
  el.addEventListener('pointermove', (e) => { if (prise && prise.move) prise.move(e); });
  const fin = (e) => { if (prise) { const p = prise; prise = null; p.up && p.up(e); } controls.enabled = true; }; el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  const cible = (obj, f) => { const c = { obj, f }; cibles.push(c); return () => { const i = cibles.indexOf(c); if (i >= 0) cibles.splice(i, 1); }; };
  /* clic({ cle: objet, … }) → promesse { cle, point } au premier clic sur l'un d'eux */
  const clic = (map) => new Promise((ok) => { const offs = []; for (const [k, o] of Object.entries(map)) offs.push(cible(o, (e, h) => { offs.forEach((f) => f()); ok({ cle: k, point: h.point }); })); });
  /* glisser un objet sur un plan horizontal y = h ; contraint par lim(p) ; fini quand ok(p) au relâcher */
  const surPlan = (e, y) => { const p = V3(0, 0, 0); return viser(e).ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), -y), p) ? p : null; };
  const glisser = (obj, y, { lim = (p) => p, ok = () => true, move } = {}) => new Promise((res) => { const off = cible(obj, (e) => { const p0 = surPlan(e, y); if (!p0) return null; const d = obj.position.clone().sub(p0);
    return { move: (ev) => { const p = surPlan(ev, y); if (!p) return; obj.position.copy(lim(p.add(d))); move && move(obj.position); }, up: () => { if (ok(obj.position)) { off(); res(obj.position.clone()); } } }; }); });
  /* maintenir appuyé sur un objet : tick(ms) pendant l'appui, promesse de la durée */
  const maintenir = (obj, tick) => new Promise((res) => { const off = cible(obj, () => { const t0 = performance.now(); let on = true; const f = () => { if (!on) return; tick && tick(performance.now() - t0); requestAnimationFrame(f); }; f(); return { up: () => { on = false; off(); res(performance.now() - t0); } }; }); });
  const texte = (w, h, dessin, px = 256) => { const c = canevas(w, h, px, dessin); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: c.t, transparent: true, toneMapped: false })); m.userData.set = c.set; return m; };
  const A = { R, vue: v, scene, camera, controls, H, salle, vers, clic, cible, glisser, maintenir, texte, viser, VUES: vues, regarder: (k) => vues[k] && vers(...vues[k]) };
  R.activer(v); camera.position.set(0, H + 0.6, 1.3); controls.target.set(0, H, -0.1); return A;
}

/* ---------- verrerie et petit matériel ---------- */
export function fioleJaugee(cap = 10, { liquide = 0xeaf4fa } = {}) {      /* fiole jaugée : ballon + col long, trait de jauge, bouchon */
  const k = Math.cbrt(cap / 100), R = 0.032 * k, hc = 0.09 * Math.cbrt(k), rc = 0.0075 * Math.sqrt(k + 0.2), g = new THREE.Group();
  const pr = [[0.001, 0], [R * 0.9, 0], [R, R * 0.35], [R * 0.95, R * 0.95], [R * 0.55, R * 1.5], [rc, R * 1.75], [rc, R * 1.75 + hc], [rc * 1.15, R * 1.75 + hc + 0.004]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(pr, 36), Verre()));
  const trait = mesh(new THREE.TorusGeometry(rc * 1.01, 0.0004, 6, 32), M(0x1d1b18), [0, R * 1.75 + hc * 0.55, 0], [Math.PI / 2, 0, 0]); g.add(trait);
  const liq = mesh(new THREE.SphereGeometry(R * 0.94, 24, 16, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), new THREE.MeshStandardMaterial({ color: liquide, transparent: true, opacity: 0.55, depthWrite: false }), [0, R * 0.95, 0]); g.add(liq);
  const bouchon = mesh(new THREE.CylinderGeometry(rc * 1.2, rc * 1.05, 0.012, 16), M(0x3b6ea8), [0, R * 1.75 + hc + 0.01, 0]); g.add(bouchon);
  Object.assign(g.userData, { liq, bouchon, yTrait: R * 1.75 + hc * 0.55, haut: R * 1.75 + hc + 0.016, cap }); return g;
}
export function becher(cap = 50, { liquide = 0xeaf4fa, niveau = 0.4 } = {}) {
  const k = Math.cbrt(cap / 100), r = 0.026 * k, h = 0.07 * k, g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true), Verre(), [0, h / 2, 0])); g.add(mesh(new THREE.CircleGeometry(r, 32), Verre({ opacity: 0.35 }), [0, 0.001, 0], [-Math.PI / 2, 0, 0]));
  const liq = mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 1, 32), new THREE.MeshStandardMaterial({ color: liquide, transparent: true, opacity: 0.5, depthWrite: false })); liquefier(liq); g.add(liq);
  const set = (n) => { liq.visible = n > 0.01; liq.scale.y = Math.max(0.001, n * h * 0.95); liq.position.y = liq.scale.y / 2 + 0.002; }; set(niveau);
  Object.assign(g.userData, { liq, set, h, r }); return g;
}
export function flaconReactif(nom, { couleur = 0x8a5a2b, h = 0.12, r = 0.03, bouchon = 0x1d1b18, sous = '' } = {}) {   /* flacon de réactif étiqueté */
  const g = new THREE.Group(), pr = [[0.001, 0], [r, 0], [r, h * 0.72], [r * 0.45, h * 0.86], [r * 0.4, h]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(pr, 32), Verre({ color: couleur, opacity: 0.5 })));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, h * 0.6, 28), new THREE.MeshStandardMaterial({ color: 0xf2f6f8, transparent: true, opacity: 0.35, depthWrite: false }), [0, h * 0.31, 0]));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, h * 0.13, 20), M(bouchon), [0, h + h * 0.06, 0]));
  const e = etiquette(0.06, 0.04, [nom, sous]); const lb = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, h * 0.38, 28, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ map: e.t, roughness: 0.7 })); lb.position.y = h * 0.4; g.add(lb);
  return g;
}
export function pipette(longueur = 0.3) {   /* pipette jaugée (ou graduée) avec poire */
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.0035, 0.0035, longueur, 12), Verre({ opacity: 0.4 }), [0, longueur / 2, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, longueur * 0.2, 16), Verre({ opacity: 0.4 }), [0, longueur * 0.4, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.0012, 0.0035, 0.02, 10), Verre({ opacity: 0.4 }), [0, -0.01, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.014, 16, 12), M(0x2a4f8a, { roughness: 0.5 }), [0, longueur + 0.012, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.0037, 0.0003, 6, 20), M(0x1d1b18), [0, longueur * 0.72, 0], [Math.PI / 2, 0, 0])); return g;
}
export function portoir(n = 6, { pas = 0.03 } = {}) { const g = new THREE.Group(), m = M(0xf2f2ee, { roughness: 0.5 }); const l = n * pas + 0.02;
  for (const y of [0.005, 0.06]) g.add(boite(l, 0.006, 0.04, m, [0, y, 0], 0.002)); for (const x of [-l / 2 + 0.004, l / 2 - 0.004]) g.add(boite(0.006, 0.065, 0.04, m, [x, 0.032, 0], 0.002)); g.userData.pas = pas; g.userData.x0 = -((n - 1) * pas) / 2; return g; }
export function pissette() { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.13, 24), new THREE.MeshStandardMaterial({ color: 0xf4f7f8, transparent: true, opacity: 0.75, roughness: 0.4 }), [0, 0.065, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 16), M(0xd04b2e), [0, 0.14, 0])); const tu = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.15, 0), V3(0, 0.18, 0), V3(0.03, 0.19, 0), V3(0.06, 0.17, 0)]), 16, 0.0025, 8), M(0xf4f7f8, { roughness: 0.4 })); g.add(tu); return g; }
export function gants() { const g = new THREE.Group(); g.add(boite(0.13, 0.065, 0.24, M(0xeef2f6, { roughness: 0.7 }), [0, 0.033, 0], 0.006)); g.add(mesh(new THREE.CircleGeometry(0.03, 24), M(0x6a8fd0), [0, 0.0661, 0], [-Math.PI / 2, 0, 0])); return g; }
