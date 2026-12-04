/* Explorateur d'équipements : un appareil à la fois sur une paillasse, repères numérotés cliquables (nom + rôle),
   « Voir en fonctionnement » : animation d'utilisation pas à pas. Pas de vue éclatée, pas de quiz. */
import { THREE, charger, creerRendu, carrelage } from '../chimio/scene3d.js';
import { APPAREILS } from './donnees.js';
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
  const t0 = v.tick; v.tick = (dt, t) => { t0 && t0(dt, t); placerPins(); if (halo.visible) { const s = halo.userData.r * (1 + 0.15 * Math.sin(t * 5)); halo.scale.setScalar(s); } if (G && G.userData.tick) G.userData.tick(dt, t); };
}
const vers = (p, t, d = 0.9) => { const c = v.camera, o = v.controls, p0 = c.position.clone(), t0 = o.target.clone(); return R.tween(d, (e) => { const k = e * e * (3 - 2 * e); c.position.lerpVectors(p0, p, k); o.target.lerpVectors(t0, t, k); }); };
const monde = (p) => G.localToWorld(V3(...p));
function vueGenerale() { const c = V3(...A.cible); const d = A.dist; const p = A.vueHaut ? c.clone().add(V3(0.02, d * 0.85, d * 0.45)) : c.clone().add(V3(d * 0.25, d * 0.35, d)); return vers(p, c); }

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
  $('#fiche').innerHTML = `<h3><span class="num">${i + 1}</span>${q.nom}</h3><p>${q.role}</p>`;
  const w = monde(q.p); halo.position.copy(w); halo.userData.r = Math.max(0.006, A.dist * 0.035); halo.visible = true;
  const c = v.camera, dir = c.position.clone().sub(v.controls.target).normalize(); vers(w.clone().add(dir.multiplyScalar(A.dist * 0.55)), w, 0.8);
}

/* ---------- chargement d'un appareil ---------- */
async function ouvrir(id) {
  anim++; $('#legende').hidden = true; halo.visible = false; choisi = -1;
  A = APPAREILS.find((x) => x.id === id); $$('#liste button').forEach((b) => b.classList.toggle('actif', b.dataset.id === id));
  $('#titre').textContent = A.nom; $('#resume').textContent = A.resume; $('#tp').textContent = A.tp;
  $('#parties').innerHTML = A.parties.map((q, i) => `<li data-i="${i}"><span class="num">${i + 1}</span>${q.nom}</li>`).join('');
  $$('#parties li').forEach((li) => li.onclick = () => choisir(+li.dataset.i));
  $('#fiche').innerHTML = '<p class="petit">Cliquez un repère numéroté dans la scène ou une partie de la liste.</p>';
  $('#etapesAnim').innerHTML = A.etapes.map((t, i) => `<li>${t}</li>`).join('');
  if (G) { v.scene.remove(G); G = null; } $('#chargement').hidden = false;
  const g = (await charger(A.fichier)).scene.clone(true); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); } });
  G = new THREE.Group(); G.add(g); G.rotation.y = A.rotY || 0; G.userData.modele = g; v.scene.add(G); G.updateMatrixWorld(true);
  ACCESSOIRES[A.anim] && ACCESSOIRES[A.anim](G);
  $('#chargement').hidden = true; creerPins(); vueGenerale();
  window.__eq = { A, G, v, R };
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
    // gélule n° 4 fermée (14,3 mm) posée devant les becs
    const gel = new THREE.Group(); const cap = (r, l, c) => { const p = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 })); p.rotation.z = Math.PI / 2; return p; };
    const corps = cap(0.00252, 0.0122 - 0.00504, '#ffffff'); corps.position.x = -0.0011; gel.add(corps); const tete = cap(0.00266, 0.0072 - 0.00532, '#2f6fb8'); tete.position.x = 0.0071 / 2 + 0.0002; gel.add(tete);
    gel.position.set(-0.02, 0.003, 0.07); G.add(gel); G.userData.gel = gel;
  },
  passeur(G) {
    const pl = piece('plateau'); if (!pl) return; const C = V3(0.0535, 0, 0); const piv = new THREE.Group(); piv.position.copy(C); G.userData.modele.add(piv); piv.attach(pl); G.userData.piv = piv;
    const n = 20, r = 0.215, b = []; for (let i = 0; i < n; i++) { const a = Math.PI + i * 2 * Math.PI / n; const x = becher(0.022, 0.075, '#f3f1e8'); x.position.set(Math.cos(a) * r, 0.222, -Math.sin(a) * r); piv.add(x); b.push(x); }
    G.userData.bechers = b;
  },
  rotavap(G) {
    const gouttes = []; for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), liquideM('#bfe4f2', 0.85)); d.visible = false; G.add(d); gouttes.push(d); }
    const ballonLiq = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), liquideM('#e7c15a', 0.7)); ballonLiq.position.set(0.03, 0.3, -0.13); ballonLiq.visible = false; G.add(ballonLiq);
    const recu = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14, 0, Math.PI * 2, Math.PI * 0.8, Math.PI * 0.2), liquideM('#bfe4f2', 0.8)); recu.position.set(0.1, 0.19, 0.2); recu.scale.setScalar(0.3); G.add(recu);
    const fleche = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.003, 8, 40, Math.PI * 1.6), new THREE.MeshBasicMaterial({ color: 0xff7a45 })); fleche.position.set(0.03, 0.3, -0.13); fleche.rotation.y = Math.PI / 2 - 0.5; fleche.visible = false; G.add(fleche);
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
    const fais = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 10), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.85 })); fais.rotation.x = Math.PI / 2; fais.position.set(0.05, 0.45, 0.0); fais.visible = false; G.add(fais);
    G.userData.fais = fais;
  },
};

/* animations : chaque étape met en évidence sa ligne */
async function jouer() {
  if (!A) return; const id = ++anim; const ok = () => id === anim; halo.visible = false; $('#pins').classList.add('cache');
  const lis = $$('#etapesAnim li'); const etape = async (i, f) => { if (!ok()) throw 0; lis.forEach((l, k) => l.classList.toggle('courant', k === i)); $('#legende').hidden = false; $('#legende').textContent = `${i + 1}. ${A.etapes[i]}`; await f(); await R.attendre(0.5); };
  $('#jouer').disabled = true;
  try { await vueGenerale(); await ANIMS[A.anim](etape); lis.forEach((l) => l.classList.add('fait')); }
  catch (e) { if (e !== 0) console.error(e); }
  if (ok()) { $('#jouer').disabled = false; $('#pins').classList.remove('cache'); setTimeout(() => { if (ok()) $('#legende').hidden = true; }, 2500); }
}
const T = (d, f) => R.tween(d, f);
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
    const U = G.userData, c = U.coul, gel = U.gel, L = 0.0143; const g0 = V3(-0.02, 0.003, 0.07); c.position.x = 0; gel.position.copy(g0);
    await et(0, async () => { U.ecran.userData.set('0.00'); await R.attendre(0.6); });
    await et(1, () => T(1.0, (e) => { c.position.x = 0.03 * e; U.ecran.userData.set((c.position.x * 1000).toFixed(2)); }));
    const jaw = V3(-0.1165 + L / 2 + 0.0005, 0.0035, 0.028); await et(2, () => T(0.9, (e) => { gel.position.lerpVectors(g0, jaw, e); gel.position.y += Math.sin(e * Math.PI) * 0.02; }));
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
    let tourne = false, goutte = false; G.userData.tick = (dt, t) => { if (tourne) U.fleche.rotation.x += dt * 3;
      U.gouttes.forEach((d, i) => { if (!goutte) { d.visible = false; return; } const ph = ((t * 0.6 + i / U.gouttes.length) % 1); d.visible = true; d.position.set(-0.05 + 0.15 * ph, 0.45 - 0.24 * ph, 0.2); }); };
    await et(0, () => R.attendre(0.6));
    await et(1, async () => { tourne = true; U.fleche.visible = true; await R.attendre(1.0); });
    await et(2, async () => { await vers(monde([0.03, 0.3, -0.13]).add(V3(0.3, 0.12, 0.25)), monde([0.03, 0.3, -0.13]), 0.8); await T(1.6, (e) => { U.ballonLiq.scale.setScalar(1 - 0.35 * e); }); });
    await et(3, async () => { await vers(monde([-0.12, 0.5, 0.2]).add(V3(0.45, 0.1, 0.3)), monde([-0.05, 0.4, 0.15]), 0.8); goutte = true; await R.attendre(1.5); });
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

/* ---------- démarrage ---------- */
$('#liste').innerHTML = APPAREILS.map((a) => `<button data-id="${a.id}">${a.nom}</button>`).join('');
$$('#liste button').forEach((b) => b.onclick = () => ouvrir(b.dataset.id));
$('#jouer').onclick = jouer; $('#recentrer').onclick = () => { anim++; halo.visible = false; $('#pins').classList.remove('cache'); $('#jouer').disabled = false; vueGenerale(); };
scene(); ouvrir((new URLSearchParams(location.search).get('app')) || APPAREILS[0].id);
