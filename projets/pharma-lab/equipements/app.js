/* Explorateur d'équipements : un appareil à la fois sur une paillasse, repères numérotés cliquables (nom + rôle),
   « Voir en fonctionnement » : animation d'utilisation pas à pas. Pas de vue éclatée, pas de quiz. */
import { THREE, charger, creerRendu, carrelage } from '../chimio/scene3d.js';
import { APPAREILS } from './donnees.js';
import { creerExercice, EXERCICES, EXERCICES_IND } from './exercices.js';
import { INDUSTRIE, PARCOURS, SOURCE_IND } from './industrie.js';
import { courbe } from './courbes.js';
const TOUS = [...APPAREILS, ...INDUSTRIE];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let R, v, A = null, G = null, anim = 0, choisi = -1; const halo = new THREE.Group();
const etat = { pins: [] };

/* ---------- scène ---------- */
function scene() {
  R = creerRendu($('#scene')); v = R.vue({ fond: 0xe9efe9, fov: 32, orbite: true }); R.activer(v);
  const { scene: S } = v;
  S.add(new THREE.HemisphereLight(0xfffbf2, 0x7d7a70, 0.75));
  const k = new THREE.DirectionalLight(0xfff4e2, 1.6); k.position.set(-1.5, 3, 2.5); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2 }); k.shadow.radius = 4; S.add(k);
  const plan = new THREE.Mesh(new THREE.BoxGeometry(3, 0.04, 1.6), new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: 0.38 })); plan.position.y = -0.02; plan.receiveShadow = true; S.add(plan);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({ map: (() => { const t = carrelage('#f1f3ee', '#e8ebe4', '#cfd4c9', 12); t.repeat.set(5, 2.5); return t; })(), roughness: 0.6 })); mur.position.set(0, 1.4, -0.85); S.add(mur);
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff7a45, transparent: true, opacity: 0.28, depthTest: false })); h.renderOrder = 9; halo.add(h); halo.visible = false; S.add(halo);
  const t0 = v.tick; v.tick = (dt, t) => { t0 && t0(dt, t); placerPins(); if (halo.visible) { const s = halo.userData.r * (1 + 0.15 * Math.sin(t * 5)); halo.scale.setScalar(s); } if (G && G.userData.tick) G.userData.tick(dt, t); if (G && G.userData.ind) tickInd(dt, t); };
}
const vers = (p, t, d = 0.9) => { const c = v.camera, o = v.controls, p0 = c.position.clone(), t0 = o.target.clone(); return R.tween(d, (e) => { const k = e * e * (3 - 2 * e); c.position.lerpVectors(p0, p, k); o.target.lerpVectors(t0, t, k); }); };
const monde = (p) => G.localToWorld(V3(...p));
function vueGenerale() { if (!A || !A.cible) return Promise.resolve(); const c = V3(...A.cible); const d = A.dist; const p = A.vueHaut ? c.clone().add(V3(0.02, d * 0.85, d * 0.45)) : c.clone().add(V3(d * 0.25, d * 0.35, d)); return vers(p, c); }

/* ---------- repères ---------- */
function creerPins() {
  const zone = $('#pins'); zone.innerHTML = ''; etat.pins = A.parties.map((q, i) => { const b = document.createElement('button'); b.className = 'pin'; b.textContent = i + 1; b.title = q.nom; b.onclick = () => choisir(i); zone.appendChild(b); return b; });
}
function placerPins() {
  if (!G || !A) return; const r = $('#scene').getBoundingClientRect(); const cam = v.camera;
  A.parties.forEach((q, i) => { const b = etat.pins[i]; if (!b) return; const w = monde(q.p); const s = w.clone().project(cam);
    const vis = s.z < 1 && Math.abs(s.x) < 1.05 && Math.abs(s.y) < 1.05 && !$('#pins').classList.contains('cache'); b.style.display = vis ? '' : 'none';
    b.style.left = ((s.x + 1) / 2 * r.width) + 'px'; b.style.top = ((1 - s.y) / 2 * r.height) + 'px'; });
}
function choisir(i) {
  choisi = i; const q = A.parties[i]; etat.pins.forEach((b, k) => b.classList.toggle('actif', k === i)); $$('#parties li').forEach((li, k) => li.classList.toggle('actif', k === i));
  $('#fiche').innerHTML = `<h3><span class="num">${i + 1}</span>${q.nom}</h3><p>${q.role}</p>`; if (!exo) onglet('parties');
  const w = monde(q.p); halo.position.copy(w); halo.userData.r = Math.max(0.006, A.dist * 0.035); halo.visible = true;
  const c = v.camera, dir = c.position.clone().sub(v.controls.target).normalize(); vers(w.clone().add(dir.multiplyScalar(A.dist * 0.55)), w, 0.8);
}

/* ---------- chargement d'un appareil ---------- */
async function ouvrir(id) {
  arreterExo(); anim++; remettreInd(); $('#legende').hidden = true; halo.visible = false; choisi = -1;
  A = TOUS.find((x) => x.id === id) || APPAREILS[0]; $$('#liste .puces button').forEach((b) => b.classList.toggle('actif', b.dataset.id === A.id)); menuCourant(); onglet('infos');
  $('#titre').textContent = A.nom + (A.modele ? ` — ${A.modele}` : ''); $('#resume').textContent = A.resume;
  $('#tp').textContent = A.scen ? (A.tp || "démonstration seulement : appareil d'industrie, rarement présent en salle de TP.") : A.tp;
  const bi = $('#blocInd'); bi.hidden = !A.scen; $('#indParcours').hidden = !A.scen; if (A.scen) { const pc = PARCOURS[A.parcours]; $('#indParcours').textContent = pc.nom.split(' (')[0]; $('#indParcours').style.background = pc.c; $('#indTexte').textContent = A.industrie; $('#indSource').textContent = A.fichier.startsWith('criblage/') ? 'Modèle 3D : OpenRSI, di-omics/autonomous-lab-instruments (licence MIT), converti pour le labo.' : SOURCE_IND; }
  $('#spectre').hidden = true;
  $('#parties').innerHTML = A.parties.map((q, i) => `<li data-i="${i}"><span class="num">${i + 1}</span>${q.nom}</li>`).join('');
  $$('#parties li').forEach((li) => li.onclick = () => choisir(+li.dataset.i));
  $('#fiche').innerHTML = '<p class="petit">Cliquez un repère numéroté dans la scène ou une partie de la liste.</p>';
  $('#etapesAnim').innerHTML = A.etapes.map((t, i) => `<li>${t}</li>`).join('');
  if (G) { v.scene.remove(G); G = null; } const ch = $('#chargement'); ch.dataset.html ??= ch.innerHTML; ch.innerHTML = ch.dataset.html; ch.hidden = false;
  let g; try { g = A.proc ? PROCS[A.proc]() : (await charger(A.fichier)).scene.clone(true); }
  catch (e) { console.warn(e); A.cible = null; const c = $('#chargement'); c.hidden = false; c.textContent = `Modèle 3D introuvable sur le serveur : ${A.fichier}. Vérifiez que le dossier labo/modeles/industrie/ a bien été déposé.`; return; } if (A.scen && A.up === 'z') g.rotation.x = -Math.PI / 2; g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); if (!o.material.transparent) o.material.side = THREE.DoubleSide; } });   // faces simples ou normales inversées des OBJ convertis : sinon l'appareil paraît creux
  G = new THREE.Group(); G.add(g); G.rotation.y = A.rotY || 0; G.userData.modele = g; v.scene.add(G); G.updateMatrixWorld(true);
  if (A.scen) preparerInd();
  ACCESSOIRES[A.anim] && ACCESSOIRES[A.anim](G);
  $('#chargement').hidden = true; creerPins(); vueGenerale(); accueilExo();
  window.__eq = { A, G, v, R, THREE };
}
/* ---------- instruments industriels : pièces nommées, pivots, effets ---------- */
let noeuds = [];
function trouver(cle) {
  const joker = cle.endsWith('*'), k = joker ? cle.slice(0, -1) : cle;
  const ok = (n) => { if (!n) return false; const court = n.split('__').pop(); return joker ? (court.startsWith(k) || n.startsWith(k) || n.includes('__' + k)) : (n === k || n.endsWith('__' + k)); };
  const r = noeuds.filter((o) => ok(o.name)); return r.filter((o) => { for (let p = o.parent; p; p = p.parent) if (r.includes(p)) return false; return true; });
}
const boiteLocale = (objs) => { const b = new THREE.Box3(), inv = G.matrixWorld.clone().invert(); objs.forEach((o) => { o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv)); } }); }); return b; };
function preparerInd() {
  const g = G.userData.modele; g.updateMatrixWorld(true);
  { const b = new THREE.Box3().setFromObject(g); const c = b.getCenter(V3(0, 0, 0)); g.position.x -= c.x; g.position.z -= c.z; g.position.y -= b.min.y; G.updateMatrixWorld(true); }   // posé sur la paillasse, centré
  noeuds = []; g.traverse((o) => { if (o.name) noeuds.push(o); });
  const B = boiteLocale([g]), T = B.getSize(V3(0, 0, 0)); A.cible = B.getCenter(V3(0, 0, 0)).toArray(); A.dist = Math.max(T.x, T.y * 1.2, T.z) * 2.6;
  const manque = [];
  A.parties.forEach((q) => { const o = trouver(q.n); if (!o.length) { manque.push(q.n); q.p = A.cible.slice(); return; } q.p = boiteLocale(o).getCenter(V3(0, 0, 0)).toArray(); });
  const piv = {}; for (const [k, m] of Object.entries(A.m || {})) {
    const objs = m.n.flatMap(trouver); if (!objs.length) { manque.push(k); continue; } const b = boiteLocale(objs), c = b.getCenter(V3(0, 0, 0)); const P = new THREE.Group(); G.add(P);
    if (m.charniere === 'gauche') P.position.set(b.min.x, c.y, b.max.z); else if (m.charniere === 'droite') P.position.set(b.max.x, c.y, b.max.z);
    else if (m.charniere === 'bas') P.position.set(c.x, b.min.y, b.max.z); else if (m.charniere === 'arriere') P.position.set(c.x, b.max.y, b.min.z); else P.position.copy(c);
    P.updateMatrixWorld(true); objs.forEach((o) => P.attach(o)); piv[k] = { P, m, f: 0, v: 0, osc: 0, hz: 0, p0: P.position.clone(), ph: 0 };
  }
  const zones = {}; G.userData.ind = { piv, zones, rayons: [], glow: new Map(), transp: new Map() }; G.userData.zone = (z) => zones[z] || (zones[z] = trouver(z));
  if (manque.length) console.warn('pièces introuvables', A.id, manque); window.__ind = { manque, piv: Object.keys(piv) };
}
function poser(p) {   // applique l'état d'un pivot
  const { P, m, f } = p; const e = f + (p.osc ? p.osc * (0.5 + 0.5 * Math.sin(p.ph)) : 0);
  if (m.charniere) { const a = (m.a || 1.5) * e; P.rotation.set(0, 0, 0); if (m.charniere === 'gauche') P.rotation.y = -a; else if (m.charniere === 'droite') P.rotation.y = a; else if (m.charniere === 'bas') P.rotation.x = a; else P.rotation.x = -a; }
  else if (m.g) P.position.copy(p.p0).add(V3(...m.g).multiplyScalar(e));
}
function tickInd(dt) {
  const I = G.userData.ind; for (const p of Object.values(I.piv)) {
    if (p.m.rot && p.v) p.P.rotation[p.m.rot] += p.v * Math.PI * 2 * dt;
    if (p.m.orbite && p.osc) { p.ph += dt * Math.PI * 2 * p.hz; p.P.position.copy(p.p0).add(V3(Math.cos(p.ph), 0, Math.sin(p.ph)).multiplyScalar(p.m.orbite * p.osc)); }
    else if (p.osc && p.m.g) { p.ph += dt * Math.PI * 2 * p.hz; poser(p); }
  }
}
function remettreInd() {
  const I = G && G.userData.ind; if (!I) return;
  for (const p of Object.values(I.piv)) { p.f = 0; p.v = 0; p.osc = 0; p.ph = 0; p.P.rotation.set(0, 0, 0); p.P.position.copy(p.p0); poser(p); }
  for (const [mat, e] of I.glow) { mat.emissive.copy(e[0]); mat.emissiveIntensity = e[1]; } I.glow.clear();
  for (const [mat, e] of I.transp) { mat.transparent = e[0]; mat.opacity = e[1]; mat.depthWrite = e[2]; } I.transp.clear();
  I.rayons.forEach((r) => G.remove(r)); I.rayons = []; $('#spectre').hidden = true;
}
const centreZone = (z) => { const o = G.userData.zone(z); return o.length ? G.localToWorld(boiteLocale(o).getCenter(V3(0, 0, 0))) : monde(A.cible); };
const mats = (z) => { const r = []; G.userData.zone(z).forEach((o) => o.traverse((m) => { if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => r.push(x)); })); return r; };
async function action(a, legende) {
  const I = G.userData.ind, [t, k, x, y] = a, p = I.piv[k];
  if (t === 'ouvre' && p) { const f0 = p.f; await R.tween(y || 1, (e) => { p.f = f0 + (x - f0) * e * e * (3 - 2 * e); poser(p); }); }
  else if (t === 'tourne' && p) p.v = x;
  else if (t === 'oscille' && p) { p.osc = x; p.hz = y; if (!x) { p.ph = 0; p.P.position.copy(p.p0); poser(p); } }
  else if (t === 'brille') mats(k).forEach((m) => { if (!m.emissive) return; if (!I.glow.has(m)) I.glow.set(m, [m.emissive.clone(), m.emissiveIntensity]); if (x) { m.emissive.set(x); m.emissiveIntensity = 0.9; } else { const e = I.glow.get(m); m.emissive.copy(e[0]); m.emissiveIntensity = e[1]; } });
  else if (t === 'transp') mats(k).forEach((m) => { if (!I.transp.has(m)) I.transp.set(m, [m.transparent, m.opacity, m.depthWrite]); if (x != null) { m.transparent = true; m.opacity = x; m.depthWrite = false; } else { const e = I.transp.get(m); m.transparent = e[0]; m.opacity = e[1]; m.depthWrite = e[2]; } m.needsUpdate = true; });
  else if (t === 'rayon') { if (!k) { I.rayons.forEach((r) => G.remove(r)); I.rayons = []; return; } const a1 = G.worldToLocal(centreZone(k)), b1 = G.worldToLocal(centreZone(x)), d = b1.clone().sub(a1);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, d.length(), 10), new THREE.MeshBasicMaterial({ color: y || 0x7fd4ff, transparent: true, opacity: 0.85, depthTest: false })); r.renderOrder = 8; r.position.copy(a1).addScaledVector(d, 0.5); r.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); G.add(r); I.rayons.push(r); }
  else if (t === 'voir') { const o = G.userData.zone(k), c = centreZone(k), diag = o.length ? boiteLocale(o).getSize(V3(0, 0, 0)).length() : A.dist / 2, dir = V3(0.35, 0.3, 1).normalize(); await vers(c.clone().addScaledVector(dir, Math.max((x || 0.6) * 1.5, diag * 1.9, 0.3)), c, 0.8); }
  else if (t === 'courbe') await R.tween(x || 2.5, (e) => courbe($('#spectre'), k, e));
  else if (t === 'attendre') await R.attendre(k);
  else if (t === 'texte') legende(k);
}
const piece = (nom) => { let r = null; G.userData.modele.traverse((o) => { if (!r && o.name && o.name.startsWith(nom)) r = o; }); return r; };

/* ---------- accessoires procéduraux et animations ---------- */
const verreM = () => new THREE.MeshPhysicalMaterial({ color: 0xeaf4f8, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
const liquideM = (c, o = 0.75) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.2 });
function becher(r, h, c) { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true), verreM()); p.position.y = h / 2; g.add(p);
  const f = new THREE.Mesh(new THREE.CircleGeometry(r, 28), verreM()); f.rotation.x = -Math.PI / 2; f.position.y = 0.001; g.add(f);
  const l = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, h * 0.45, 28), liquideM(c)); l.position.y = h * 0.225 + 0.001; g.add(l); g.userData.liq = l; return g; }
function ecranTexte(w, h) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  m.userData.set = (txt, fond = '#b9c7b0') => { const g = cv.getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#1b231b'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(cv.height * 0.55)}px "IBM Plex Mono", monospace`; g.fillText(txt, cv.width - 12, cv.height / 2); t.needsUpdate = true; };
  m.userData.set(''); return m; }

/* ---------- évaporateur rotatif dessiné en code (le modèle acheté, exporté cassé — un seul maillage répété 17 fois, voiles qui traversent l'appareil —, n'est plus utilisé) ----------
   repère du modèle : y vers le haut, face avant vers +x, droite de l'observateur vers −z */
const PROCS = {
  rotavap() {
    const g = new THREE.Group(), M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
    const blanc = M('#e9e7e1', { roughness: 0.6 }), alu = M('#b9bec4', { metalness: 0.7, roughness: 0.3 }), noir = M('#2b2d30', { roughness: 0.5 }), inox = M('#d4d8db', { metalness: 0.35, roughness: 0.3 });   // peu métallique : pas de carte d'environnement dans la scène
    const verre = new THREE.MeshPhysicalMaterial({ color: 0xeef6fa, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    const eau = new THREE.MeshStandardMaterial({ color: '#8fc6dd', transparent: true, opacity: 0.6, roughness: 0.1 });
    const boite = (sx, sy, sz, x, y, z, m, nom) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); if (nom) b.name = nom; g.add(b); return b; };
    const tube = (a, b, r, m, nom, ouvert = false) => { const d = b.clone().sub(a), t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 20, 1, ouvert), m); t.position.copy(a).addScaledVector(d, 0.5); t.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); if (nom) t.name = nom; g.add(t); return t; };
    const boule = (c, r, m, nom) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); b.position.copy(c); if (nom) b.name = nom; g.add(b); return b; };
    // bain chauffant : bloc avec panneau de commande en façade, cuve inox, eau
    boite(0.27, 0.12, 0.28, 0.065, 0.06, -0.15, blanc, 'bain_socle');
    const ec = ecranTexte(0.1, 0.04); ec.rotation.y = Math.PI / 2; ec.position.set(0.2012, 0.085, -0.15); ec.userData.set('60 °C'); g.add(ec);
    for (const z of [-0.21, -0.09]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 20), noir); k.rotation.z = Math.PI / 2; k.position.set(0.206, 0.045, z); g.add(k); }
    const cuve = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.16, 40, 1, true), inox); cuve.material = inox.clone(); cuve.material.side = THREE.DoubleSide; cuve.position.set(0.05, 0.2, -0.15); cuve.name = 'bain'; g.add(cuve);
    const fond = new THREE.Mesh(new THREE.CircleGeometry(0.11, 40), inox); fond.rotation.x = -Math.PI / 2; fond.position.set(0.05, 0.121, -0.15); g.add(fond);
    const surf = new THREE.Mesh(new THREE.CircleGeometry(0.118, 40), eau); surf.rotation.x = -Math.PI / 2; surf.position.set(0.05, 0.262, -0.15); g.add(surf);
    // socle, colonne de levage, bras et moteur
    boite(0.24, 0.035, 0.38, -0.13, 0.0175, 0.11, blanc, 'socle');
    boite(0.07, 0.6, 0.07, -0.17, 0.335, 0.02, blanc, 'colonne');
    boite(0.016, 0.42, 0.03, -0.134, 0.32, 0.02, noir);
    const F = V3(0.03, 0.30, -0.13), Mo = V3(-0.06, 0.39, 0), u = F.clone().sub(Mo).normalize();
    tube(V3(-0.135, 0.4, 0.02), Mo.clone().addScaledVector(u, -0.03), 0.022, alu, 'bras');
    tube(Mo.clone().addScaledVector(u, -0.08), Mo.clone().addScaledVector(u, 0.05), 0.048, blanc, 'moteur');
    tube(Mo.clone().addScaledVector(u, 0.05), Mo.clone().addScaledVector(u, 0.07), 0.03, noir);
    // conduit de vapeur (verre) jusqu'au col du ballon, pince, ballon d'évaporation
    tube(Mo.clone().addScaledVector(u, 0.07), F.clone().addScaledVector(u, -0.05), 0.012, verre, 'conduit');
    tube(F.clone().addScaledVector(u, -0.085), F.clone().addScaledVector(u, -0.05), 0.016, verre);
    const pince = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 10, 24), M('#3a6db5', { roughness: 0.35 })); pince.position.copy(F).addScaledVector(u, -0.08); pince.quaternion.setFromUnitVectors(V3(0, 0, 1), u); g.add(pince);
    boule(F, 0.055, verre, 'ballon');
    // réfrigérant vertical (serpentin), raccord, ballon récepteur
    const C = V3(-0.12, 0.42, 0.2);
    tube(Mo.clone().addScaledVector(u, -0.08), V3(-0.12, 0.415, 0.2), 0.014, verre, 'raccord');
    tube(C, V3(-0.12, 0.74, 0.2), 0.042, verre, 'refrigerant');
    const pts = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2 * 9; pts.push(V3(-0.12 + Math.cos(a) * 0.026, 0.45 + i / 240 * 0.26, 0.2 + Math.sin(a) * 0.026)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, 0.004, 8), M('#bfe0ee', { transparent: true, opacity: 0.85, roughness: 0.15 })); g.add(coil);
    for (const z of [0.18, 0.22]) tube(V3(-0.12, 0.72, z), V3(-0.12, 0.72, z).add(V3(0.05, 0.02, 0)), 0.006, verre);
    tube(V3(-0.12, 0.74, 0.2), V3(-0.12, 0.77, 0.2), 0.01, verre);
    const tuyau = (a, b, c) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 30, 0.006, 8), M('#d8dde0', { roughness: 0.7 })); g.add(t); };
    tuyau(V3(-0.07, 0.74, 0.18), V3(-0.3, 0.8, 0.12), V3(-0.33, 0.04, 0.1)); tuyau(V3(-0.07, 0.74, 0.22), V3(-0.3, 0.84, 0.3), V3(-0.33, 0.04, 0.3));   // eau du réfrigérant, vers l'arrière
    tube(V3(-0.12, 0.415, 0.2), V3(-0.12, 0.36, 0.2), 0.012, verre);
    boule(V3(-0.12, 0.30, 0.2), 0.058, verre, 'recepteur');
    const sup = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24), alu); sup.rotation.x = Math.PI / 2; sup.position.set(-0.12, 0.25, 0.2); g.add(sup); tube(V3(-0.12, 0.25, 0.23), V3(-0.12, 0.035, 0.23), 0.005, alu);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
    return g;
  },
};

const ACCESSOIRES = {
  micropipette(G) {
    const bech = becher(0.03, 0.07, '#3b7dd8'); bech.position.set(0.09, 0, 0.03); G.add(bech);
    const tube = becher(0.009, 0.08, '#3b7dd8'); tube.userData.liq.scale.y = 0.001; tube.position.set(-0.08, 0, 0.03); G.add(tube);
    const poub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xc9473b, side: THREE.DoubleSide, roughness: 0.6 })); poub.position.set(-0.17, 0.03, 0.03); G.add(poub);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0005, 1, 12).translate(0, 0.5, 0), liquideM('#3b7dd8', 0.9)); liq.position.set(0, 0.002, 0.006); liq.scale.y = 0.0001; liq.visible = false;
    const m = G.userData.modele; m.add(liq); G.userData.liqEmbout = liq; G.userData.bech = bech; G.userData.tube = tube; G.userData.poub = poub;
  },
  pied(G) {
    const mob = ['Movable', 'Glass', 'Display'].flatMap((n) => { const r = []; G.userData.modele.traverse((o) => { if (o.isMesh && o.name.startsWith(n)) r.push(o); }); return r; });
    const coul = new THREE.Group(); G.userData.modele.add(coul); mob.forEach((o) => coul.attach(o)); G.userData.coul = coul;
    const ec = ecranTexte(0.05, 0.02); ec.rotation.x = -Math.PI / 2; ec.position.set(-0.074, 0.0158, -0.01); coul.add(ec); ec.userData.set('0.00'); G.userData.ecran = ec;
    // comprimé rond sécable biconvexe (Ø 10,0 mm, épaisseur 4,0 mm) : on mesure son diamètre, becs sur la tranche, comprimé à plat
    const gel = new THREE.Group(), blancCp = new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: 0.55 }), R0 = 0.005, h = 0.0026;
    gel.add(new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, h, 48), blancCp));
    for (const sg of [1, -1]) { const d = new THREE.Mesh(new THREE.SphereGeometry(R0, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2), blancCp); d.scale.y = 0.14; d.position.y = sg * h / 2; if (sg < 0) d.rotation.x = Math.PI; gel.add(d); }
    const barre = new THREE.Mesh(new THREE.BoxGeometry(0.0004, 0.0003, R0 * 1.7), new THREE.MeshStandardMaterial({ color: '#c9c4b6', roughness: 0.8 })); barre.position.y = h / 2 + R0 * 0.14 - 0.0001; gel.add(barre);   // barre de sécabilité
    gel.rotation.y = 0.4;
    gel.position.set(-0.02, 0.002, 0.07); G.add(gel); G.userData.gel = gel;
  },
  passeur(G) {
    const pl = piece('plateau'); if (!pl) return; const C = V3(0.0535, 0, 0); const piv = new THREE.Group(); piv.position.copy(C); G.userData.modele.add(piv); piv.attach(pl); G.userData.piv = piv;
    const n = 20, r = 0.215, b = []; for (let i = 0; i < n; i++) { const a = Math.PI + i * 2 * Math.PI / n; const x = becher(0.022, 0.075, '#f3f1e8'); x.position.set(Math.cos(a) * r, 0.222, -Math.sin(a) * r); piv.add(x); b.push(x); }
    G.userData.bechers = b;
  },
  rotavap(G) {
    const gouttes = []; for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), liquideM('#bfe4f2', 0.85)); d.visible = false; G.add(d); gouttes.push(d); }
    const ballonLiq = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), liquideM('#e7c15a', 0.7)); ballonLiq.position.set(0.03, 0.3, -0.13); G.add(ballonLiq);
    const recu = new THREE.Mesh(new THREE.SphereGeometry(0.054, 20, 14, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28), liquideM('#bfe4f2', 0.8)); recu.position.set(-0.12, 0.3, 0.2); recu.scale.setScalar(0.3); G.add(recu);
    const fleche = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.003, 8, 40, Math.PI * 1.6), new THREE.MeshBasicMaterial({ color: 0xff7a45 })); fleche.position.set(0.03, 0.3, -0.13); fleche.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(0.09, -0.09, -0.13).normalize());   // anneau autour de l'axe de rotation du ballon fleche.visible = false; G.add(fleche);
    Object.assign(G.userData, { gouttes, ballonLiq, recu, fleche });
  },
  uv(G) {
    const cuve = new THREE.Group(); const v1 = new THREE.Mesh(new THREE.BoxGeometry(0.0125, 0.045, 0.0125), verreM()); v1.position.y = 0.0225; cuve.add(v1);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.0105, 0.03, 0.0105), liquideM('#e3b23c', 0.8)); l.position.y = 0.016; cuve.add(l);
    cuve.position.set(0.0, 0.16, 0.0); G.add(cuve);
    const fais = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.16, 10), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.85 })); fais.rotation.x = Math.PI / 2; fais.position.set(0.0, 0.045, 0.0); fais.visible = false; G.add(fais);
    Object.assign(G.userData, { cuve, fais });
  },
  spectro(G) {
    { // le modèle acheté est une coque ouverte (dos absent, compartiment percé) : un bloc sombre à l'intérieur ferme la vue
      const ry = G.rotation.y; G.rotation.y = 0; G.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(G.userData.modele); G.rotation.y = ry; G.updateMatrixWorld(true);
      // étendue du corps : centiles des sommets (la porte ouverte et les tuyaux faussent la boîte englobante)
      const X = [], Y = [], Z = [], v = V3(0, 0, 0); G.userData.modele.traverse((o) => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); X.push(v.x); Y.push(v.y); Z.push(v.z); } });
      const q = (A, f) => { const s = A.slice().sort((a, b) => a - b); return s[Math.floor(f * (s.length - 1))]; };
      const x0 = q(X, 0.1), x1 = q(X, 0.9), y0 = q(Y, 0.08), y1 = q(Y, 0.85), z0 = q(Z, 0.1), z1 = q(Z, 0.9);
      const fill = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) * 0.92, y1 - y0, (z1 - z0) * 0.92), new THREE.MeshStandardMaterial({ color: '#34373b', roughness: 0.8 }));
      fill.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); fill.name = 'interieur'; G.add(fill); G.userData.interieur = fill;
      window.__bbSpectro = [x0, x1, y0, y1, z0, z1, bb.min.toArray(), bb.max.toArray()];
      window.__bbSpectro = [bb.min.toArray(), bb.max.toArray()];
    }
    const fais = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 10), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.85 })); fais.rotation.x = Math.PI / 2; fais.position.set(0.05, 0.45, 0.0); fais.visible = false; G.add(fais);
    G.userData.fais = fais;
  },
};

/* animations : chaque étape met en évidence sa ligne */
async function jouer() {
  if (!A || !G) return; const id = ++anim; const ok = () => id === anim; halo.visible = false; $('#pins').classList.add('cache');
  const lis = $$('#etapesAnim li'); const etape = async (i, f) => { if (!ok()) throw 0; onglet('fonct'); lis.forEach((l, k) => l.classList.toggle('courant', k === i)); $('#legende').hidden = false; $('#legende').textContent = `${i + 1}. ${A.etapes[i]}`; await f(); await R.attendre(0.5); };
  $('#jouer').disabled = true;
  try { await vueGenerale();
    if (A.scen) { remettreInd(); for (let i = 0; i < A.scen.length; i++) await etape(i, async () => { for (const a of A.scen[i]) { if (!ok()) throw 0; await action(a, (t) => { $('#legende').textContent = `${i + 1}. ${A.etapes[i]} — ${t}`; }); } }); }
    else await ANIMS[A.anim](etape);
    lis.forEach((l) => l.classList.add('fait')); }
  catch (e) { if (e !== 0) console.error(e); }
  if (ok()) { $('#jouer').disabled = false; $('#pins').classList.remove('cache'); setTimeout(() => { if (ok()) $('#legende').hidden = true; }, 2500); }
}
const T = (d, f) => R.tween(d, f);
const BEC_FIXE = -0.104;   // face intérieure du bec fixe (repère du modèle, mesurée sur le maillage « Stationary » ; becs épais de 3 mm, y 0,002 à 0,005)
const ANIMS = {
  async micropipette(et) {
    const U = G.userData, pis = piece('piston'), m = U.modele, y0 = pis.position.y, embout = [piece('model_0'), piece('model_4')], liq = U.liqEmbout; const p0 = m.position.clone();
    embout.forEach((o) => { o.visible = true; o.position.set(0, 0, 0); }); liq.visible = false; U.tube.userData.liq.scale.y = 0.001; m.position.copy(p0);
    await et(0, async () => { await vers(monde([0, 0.2, 0]).add(V3(0.05, 0.03, 0.16)), monde([0, 0.17, 0]), 0.8); await R.attendre(0.8); await vueGenerale(); });
    await et(1, () => T(0.6, (e) => { pis.position.y = y0 - 0.004 * e; }));
    const dans = V3(0.09, 0.012, 0.03 - 0.006); await et(2, () => T(1.0, (e) => { m.position.lerpVectors(p0, dans, e); m.position.y = 0.012 + (1 - e) * 0.03 + Math.sin(e * Math.PI) * 0.04; }));
    await et(3, () => { liq.visible = true; return T(1.2, (e) => { pis.position.y = y0 - 0.004 * (1 - e); liq.scale.y = 0.022 * e; U.bech.userData.liq.scale.y = 1 - 0.05 * e; }); });
    const tube = V3(-0.08, 0.05, 0.03 - 0.006); await T(1.0, (e) => { m.position.lerpVectors(dans, tube, e); m.position.y += Math.sin(e * Math.PI) * 0.06; });
    await et(4, async () => { await T(0.8, (e) => { pis.position.y = y0 - 0.004 * e; liq.scale.y = 0.022 * (1 - e); U.tube.userData.liq.scale.y = 0.001 + 0.15 * e; }); await T(0.4, (e) => { pis.position.y = y0 - 0.004 - 0.003 * e; }); liq.visible = false; await T(0.4, (e) => { pis.position.y = y0 - 0.007 * (1 - e); }); });
    const poub = V3(-0.17, 0.08, 0.03 - 0.006); await T(0.9, (e) => { m.position.lerpVectors(tube, poub, e); });
    await et(5, () => T(0.9, (e) => { embout.forEach((o) => { o.position.y = -0.06 * e * e; }); }));
    embout.forEach((o) => { o.visible = false; }); await T(0.8, (e) => { m.position.lerpVectors(poub, p0, e); });
    await R.attendre(0.8); embout.forEach((o) => { o.visible = true; o.position.set(0, 0, 0); });
  },
  async pied(et) {
    const U = G.userData, c = U.coul, gel = U.gel, L = 0.0100; const g0 = V3(-0.02, 0.002, 0.07);   /* L : diamètre du comprimé */ c.position.x = 0; gel.position.copy(g0);
    await et(0, async () => { U.ecran.userData.set('0.00'); await R.attendre(0.6); });
    await et(1, () => T(1.0, (e) => { c.position.x = 0.03 * e; U.ecran.userData.set((c.position.x * 1000).toFixed(2)); }));
    const jaw = V3(BEC_FIXE + L / 2, 0.0036, 0.029); /* centre du comprimé entre les becs : ils touchent la tranche aux deux extrémités d'un diamètre */ await et(2, () => T(0.9, (e) => { gel.position.lerpVectors(g0, jaw, e); gel.position.y += Math.sin(e * Math.PI) * 0.02; }));
    await et(3, () => T(1.2, (e) => { c.position.x = 0.03 + (L - 0.03) * e; U.ecran.userData.set((c.position.x * 1000).toFixed(2)); }));
    await et(4, async () => { U.ecran.userData.set((L * 1000).toFixed(2), '#d6f0c2'); await vers(monde([-0.074, 0.016, -0.01]).add(V3(0.0, 0.11, 0.07)), monde([-0.085, 0.01, -0.02]), 0.8); await R.attendre(1.5); });
    await T(0.8, (e) => { c.position.x = L * (1 - e); gel.position.lerpVectors(jaw, g0, e); }); U.ecran.userData.set('0.00');
  },
  async passeur(et) {
    const U = G.userData; if (!U.piv) return; const b = U.bechers, n = b.length; const a0 = U.piv.rotation.y;
    await et(0, async () => { await R.attendre(0.6); });
    await et(1, () => T(1.4, (e) => { U.piv.rotation.y = a0 - (2 * Math.PI / n) * e; }));
    const tete = monde([-0.16, 0.25, 0]); let be = b[0], dm = 9; for (const x of b) { const d = x.getWorldPosition(V3(0, 0, 0)).setY(0.25).distanceTo(tete); if (d < dm) { dm = d; be = x; } }
    const lg = (t) => { $('#legende').textContent = '4. ' + A.etapes[3] + ' — ' + t; };
    await et(2, async () => { await vers(monde([-0.16, 0.3, 0.03]).add(V3(0.12, 0.12, 0.4)), monde([-0.16, 0.27, 0.03]), 0.8); await R.attendre(0.6); });
    await et(3, () => T(3.0, (e) => { const k = Math.max(0, (e - 0.7) / 0.3); be.userData.liq.material.color.setStyle(k > 0 ? `rgb(${Math.round(243 - 20 * k)},${Math.round(241 - 110 * k)},${Math.round(232 - 60 * k)})` : '#f3f1e8'); lg(`V = ${(12.35 * Math.min(1, e / 0.75)).toFixed(2).replace('.', ',')} mL · pH ${(3.2 + 5.6 * Math.pow(e, 6)).toFixed(2).replace('.', ',')}`); }));
    await et(4, async () => { await vueGenerale(); $('#legende').textContent = '5. ' + A.etapes[4] + ' — équivalence à 12,35 mL'; await R.attendre(1.2); be.userData.liq.material.color.setStyle('#f3f1e8'); });
  },
  async rotavap(et) {
    const U = G.userData; U.fleche.visible = false; U.recu.scale.setScalar(0.3); U.ballonLiq.scale.setScalar(1);
    let tourne = false, goutte = false; G.userData.tick = (dt, t) => { if (tourne) U.fleche.rotateZ(dt * 3);
      U.gouttes.forEach((d, i) => { if (!goutte) { d.visible = false; return; } const ph = ((t * 0.6 + i / U.gouttes.length) % 1); d.visible = true; d.position.set(-0.12 + 0.02 * Math.cos(ph * 30), 0.7 - 0.36 * ph, 0.2 + 0.02 * Math.sin(ph * 30)); }); };
    await et(0, () => R.attendre(0.6));
    await et(1, async () => { tourne = true; U.fleche.visible = true; await R.attendre(1.0); });
    await et(2, async () => { await vers(monde([0.03, 0.3, -0.13]).add(V3(0.3, 0.12, 0.25)), monde([0.03, 0.3, -0.13]), 0.8); await T(1.6, (e) => { U.ballonLiq.scale.setScalar(1 - 0.35 * e); }); });
    await et(3, async () => { await vers(monde([-0.12, 0.46, 0.2]).add(V3(0.5, 0.06, 0.55)), monde([-0.12, 0.46, 0.2]), 0.8); goutte = true; await R.attendre(1.5); });
    await et(4, () => T(2.0, (e) => { U.recu.scale.setScalar(0.3 + 0.7 * e); U.ballonLiq.scale.setScalar(0.65 - 0.25 * e); }));
    tourne = false; goutte = false; U.fleche.visible = false; await vueGenerale();
  },
  async uv(et) {
    const U = G.userData; U.cuve.position.y = 0.16; U.fais.visible = false; spectre(0);
    await et(0, async () => { await R.attendre(0.6); });
    await et(1, () => T(1.0, (e) => { U.cuve.position.y = 0.16 - 0.135 * e; }));
    await et(2, async () => { U.fais.visible = true; await vers(monde([0, 0.08, 0]).add(V3(0.0, 0.18, 0.3)), monde([0, 0.07, 0]), 0.8); await R.attendre(1); });
    await et(3, () => R.attendre(1.2));
    await et(4, () => T(2.0, (e) => spectre(e)));
    await R.attendre(1.5); U.fais.visible = false; await T(0.8, (e) => { U.cuve.position.y = 0.025 + 0.135 * e; }); await vueGenerale();
  },
  async spectro(et) {
    const U = G.userData; U.fais.visible = false;
    for (let i = 0; i < A.etapes.length; i++) await et(i, async () => { const q = A.parties[Math.min(i, A.parties.length - 1)]; if (i === 2) U.fais.visible = true; await vers(monde(q.p).add(V3(0.3, 0.15, 0.35)), monde(q.p), 0.8); await R.attendre(1.2); });
    U.fais.visible = false; await vueGenerale();
  },
};
/* petit spectre UV dessiné dans le panneau pendant l'animation */
function spectre(e) {
  const c = $('#spectre'); c.hidden = e <= 0; if (e <= 0) return; const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
  g.strokeStyle = '#9aa'; g.lineWidth = 1; g.beginPath(); g.moveTo(30, 8); g.lineTo(30, H - 20); g.lineTo(W - 6, H - 20); g.stroke();
  g.fillStyle = '#555'; g.font = '11px "IBM Plex Mono", monospace'; g.fillText('A', 12, 16); g.fillText('200', 28, H - 6); g.fillText('400', W / 2 - 8, H - 6); g.fillText('nm 600', W - 52, H - 6);
  g.strokeStyle = '#d4562a'; g.lineWidth = 2; g.beginPath(); const n = Math.round(120 * e);
  for (let i = 0; i <= n; i++) { const l = 200 + i / 120 * 400; const a = 0.9 * Math.exp(-(((l - 276) / 22) ** 2)) + 0.35 * Math.exp(-(((l - 230) / 14) ** 2)); const x = 30 + (i / 120) * (W - 36), y = H - 20 - a * (H - 34); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); if (e >= 1) { g.fillStyle = '#d4562a'; g.fillText('λmax ≈ 276 nm', W / 2 + 10, 22); }
}


/* ---------- manipuler soi-même (exercices interactifs) ---------- */
let exo = null;
function arreterExo() { if (exo) { exo.stop(); exo = null; remettreInd(); $('#legende').hidden = true; } $('#pins').classList.remove('cache'); $('#jouer').disabled = false; $('#exercer').disabled = false; }
function accueilExo() {
  const sans = !EXERCICES[A.id]; $('#ongletExo').hidden = sans; $('#exercer').hidden = sans; if (sans) { if ($('#blocExo').classList.contains('actif')) onglet('infos'); return; }
  $('#exo').innerHTML = `<p class="petit">${EXERCICES_IND[A.id] || (A.id === 'pied' ? 'Allumez, faites le zéro, mesurez le comprimé vous-même : boutons cliquables, coulisseau à faire glisser.' : 'Réglez le volume, fixez le cône, aspirez et distribuez vous-même : bouton-poussoir à crans, immersion, éjection.')}</p><p class="petit">Cliquez « ✋ Manipuler soi-même » en bas du panneau pour commencer.</p>`;
}
function lancerExo() {
  if (!G) return;
  arreterExo(); anim++; halo.visible = false; $('#legende').hidden = true; $('#pins').classList.add('cache'); $('#jouer').disabled = true; $('#exercer').disabled = true;
  exo = creerExercice(A.id, { THREE, G, v, R, hote: $('#exo'),
    cadrer: (c, d, o = [0.12, 0.55, 0.85]) => { const w = monde(c); return vers(w.clone().add(V3(d * o[0], d * o[1], d * o[2])), w, 0.9); },
    quitter: () => { arreterExo(); accueilExo(); vueGenerale(); }, relancer: () => { lancerExo(); },
    zone: (z) => (G.userData.zone ? G.userData.zone(z) : []), reset: remettreInd, action: (a) => action(a, (t) => { $('#legende').hidden = false; $('#legende').textContent = t; }) });
  onglet('exo');
}

/* ---------- onglets du panneau ---------- */
function onglet(o) { $$('.onglets-eq button').forEach((b) => b.classList.toggle('actif', b.dataset.o === o)); $$('.detail .vol').forEach((x) => x.classList.toggle('actif', x.dataset.o === o)); }
function menuCourant() {   // referme les menus ; le groupe de l'appareil ouvert rappelle son nom
  const g = A.scen ? A.parcours : 'tp'; $$('#liste details').forEach((d) => { d.open = false; d.classList.toggle('ici', d.dataset.g === g); d.querySelector('.cour').textContent = d.dataset.g === g ? '· ' + A.nom : ''; });
}

/* ---------- démarrage ---------- */
{ const grp = (cle, nom, c, liste) => `<details name="choix" data-g="${cle}" style="--c:${c}"><summary>${nom}<span class="cour"></span><span class="nb">${liste.length}</span></summary><div class="puces">${liste.map((a) => `<button data-id="${a.id}" class="${a.tp && a.scen ? 'tp' : ''}" title="${a.modele || ''}">${a.nom}</button>`).join('')}</div></details>`;
  $('#liste').innerHTML = grp('tp', 'Paillasse de TP', '#1d1b18', APPAREILS) + Object.entries(PARCOURS).map(([k, pc]) => grp(k, pc.nom, pc.c, INDUSTRIE.filter((a) => a.parcours === k))).join('');
  $$('#liste details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) $$('#liste details').forEach((x) => { if (x !== d) x.open = false; }); }));
  $$('#liste .puces button').forEach((b) => b.onclick = () => ouvrir(b.dataset.id)); }
$$('.onglets-eq button').forEach((b) => b.onclick = () => onglet(b.dataset.o));
$('#exercer').onclick = () => lancerExo();
$('#jouer').onclick = jouer; $('#recentrer').onclick = () => { if (exo) { vueGenerale(); return; } anim++; remettreInd(); halo.visible = false; $('#pins').classList.remove('cache'); $('#jouer').disabled = false; vueGenerale(); };
scene(); ouvrir((new URLSearchParams(location.search).get('app')) || APPAREILS[0].id);
window.__ouvrir = ouvrir; window.__jouer = jouer;
