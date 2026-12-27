/* Instrumentarium : les 203 instruments ChemLab-Assets, chargés depuis Hugging Face, avec leurs articulations manipulables.
   Construction des pivots d'articulation adaptée de l'explorateur ChemLab-Assets (Z. Song et al., MBZUAI, licence MIT) :
   chaque articulation devient un pivot placé à son origine (repère de l'actif, z vers le haut) ; les nœuds de la pièce enfant y sont rattachés. */
import { THREE, creerRendu, carrelage } from '../chimio/scene3d.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CATALOGUE, DOMAINES, BASE } from './catalogue.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const draco = new DRACOLoader(); draco.setDecoderPath(window.LABO_DRACO || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/');
const loader = new GLTFLoader(); loader.setDRACOLoader(draco); loader.setMeshoptDecoder(MeshoptDecoder);

/* ---------- noms français des pièces mobiles ---------- */
const MOTS = { door: 'porte', doors: 'portes', lid: 'couvercle', hood: 'capot', cover: 'capot', drawer: 'tiroir', tray: 'plateau', button: 'bouton', btn: 'bouton', key: 'touche', knob: 'molette', dial: 'cadran', rotor: 'rotor', switch: 'interrupteur', power: 'marche', mains: 'secteur', rocker: 'bascule', sash: 'guillotine', window: 'vitre', glass: 'vitre', front: 'avant', rear: 'arrière', back: 'arrière', left: 'gauche', right: 'droite', top: 'haut', bottom: 'bas', upper: 'haut', lower: 'bas', inner: 'intérieur', outer: 'extérieur', side: 'latéral', main: 'principal', sample: 'échantillon', holder: 'support', arm: 'bras', carriage: 'chariot', gantry: 'portique', stage: 'platine', plunger: 'piston', piston: 'piston', syringe: 'seringue', valve: 'vanne', pump: 'pompe', head: 'tête', shelf: 'étagère', handle: 'poignée', latch: 'loquet', lever: 'levier', foot: 'pied', height: 'hauteur', stirrer: 'agitateur', stir: 'agitation', bar: 'barreau', spindle: 'broche', shaft: 'axe', platform: 'plateau', column: 'colonne', oven: 'four', furnace: 'four', detector: 'détecteur', probe: 'sonde', clamp: 'pince', gripper: 'pince', jaw: 'mors', table: 'table', focus: 'mise au point', coarse: 'grossière', fine: 'fine', nosepiece: 'revolver', turret: 'tourelle', objective: 'objectif', condenser: 'condenseur', screen: 'écran', touch: 'tactile', display: 'afficheur', panel: 'panneau', flap: 'volet', hatch: 'trappe', port: 'orifice', tube: 'tube', vessel: 'cuve', chamber: 'chambre', bowl: 'cuve', basket: 'panier', rack: 'portoir', carousel: 'carrousel', needle: 'aiguille', injector: 'injecteur', burette: 'burette', electrode: 'électrode', z: 'Z', x: 'X', y: 'Y', axis: 'axe', joint: '', link: '', slide: 'coulisse', screw: 'vis', cap: 'bouchon', wheel: 'roue', crank: 'manivelle', motor: 'moteur', fan: 'ventilateur', beam: 'fléau', pan: 'plateau', weighing: 'pesée', shield: 'écran', draft: 'pare-brise', start: 'départ', stop: 'arrêt', enter: 'entrée', up: 'haut', down: 'bas', menu: 'menu', run: 'marche', reset: 'réinit.', tare: 'tare', zero: 'zéro', print: 'impression', open: 'ouvrir', close: 'fermer' };
const fr = (n) => { const m = n.replace(/^(btn|key|knob)_/, (x, a) => a + '_').split(/[_\-\s]+/).filter(Boolean).map((w) => (w.toLowerCase() in MOTS ? MOTS[w.toLowerCase()] : w)).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(); return m ? m[0].toUpperCase() + m.slice(1) : n; };
const GROUPES = { door: 'Portes, couvercles et tiroirs', rotor: 'Rotors', other: 'Autres mouvements', knob: 'Molettes', button: 'Boutons et touches' };

/* ---------- scène ---------- */
let R, v, I = null, A = null; const piv = new Map(); const etat = { vals: {}, tourne: false, ray: new THREE.Raycaster(), meshes: [] };
function scene() {
  R = creerRendu($('#scene')); v = R.vue({ fond: 0xe9efe9, fov: 32, orbite: true }); R.activer(v);
  const S = v.scene; S.add(new THREE.HemisphereLight(0xfffbf2, 0x7d7a70, 0.8));
  const k = new THREE.DirectionalLight(0xfff4e2, 1.5); k.position.set(-1.5, 3, 2.5); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); S.add(k);
  const plan = new THREE.Mesh(new THREE.BoxGeometry(6, 0.04, 4), new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: 0.4 })); plan.position.y = -0.02; plan.receiveShadow = true; S.add(plan);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), new THREE.MeshStandardMaterial({ map: (() => { const t = carrelage('#f1f3ee', '#e8ebe4', '#cfd4c9', 12); t.repeat.set(8, 3); return t; })(), roughness: 0.6 })); mur.position.set(0, 2, -1.6); S.add(mur);
  v.tick = (dt) => { placerPins(); if (etat.tourne) for (const [, p] of piv) if (p.j.t === 'continuous' || p.j.k === 'rotor') { const q = (etat.vals[p.j.n] || 0) + dt * 6; poser(p.j.n, q % (Math.PI * 2), false); } };
  const el = R.renderer ? R.renderer.domElement : $('#scene canvas');
  el.addEventListener('pointermove', (e) => survol(e)); el.addEventListener('pointerdown', (e) => { etat.dn = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', (e) => { if (etat.dn && Math.hypot(e.clientX - etat.dn[0], e.clientY - etat.dn[1]) < 5) cliquer(e); });
}
const vers = (p, t, d = 0.9) => { const c = v.camera, o = v.controls, p0 = c.position.clone(), t0 = o.target.clone(); return R.tween(d, (e) => { const k = e * e * (3 - 2 * e); c.position.lerpVectors(p0, p, k); o.target.lerpVectors(t0, t, k); }); };
function cadrer(d = 0.9) { if (!I) return; const b = new THREE.Box3().setFromObject(I.Y), c = b.getCenter(V3(0, 0, 0)), s = b.getSize(V3(0, 0, 0)); const r = Math.max(s.x, s.y * 1.2, s.z) * 2.2 + 0.15; v.camera.near = r / 200; v.camera.far = r * 30; v.camera.updateProjectionMatrix(); return vers(c.clone().add(V3(r * 0.32, r * 0.33, r)), c, d); }

/* ---------- liste ---------- */
function liste() {
  const q = $('#recherche').value.trim().toLowerCase(), d = $('#domaine').value, ph = $('#pharma').checked;
  const L = CATALOGUE.filter((a) => (!d || a.dom === d) && (!ph || a.ph) && (!q || `${a.nom} ${a.en} ${a.marque} ${a.modele}`.toLowerCase().includes(q)));
  $('#compte').textContent = `${L.length} instrument${L.length > 1 ? 's' : ''} · liseré vert : utile en pharmacie`;
  let h = '', dom = null; for (const a of [...L].sort((x, y) => (x.dom + x.nom).localeCompare(y.dom + y.nom, 'fr'))) { if (a.dom !== dom) { dom = a.dom; h += `<div class="dom">${DOMAINES[dom] || dom}</div>`; } h += `<button data-s="${a.s}" class="${a.ph ? 'ph' : ''}${A && A.s === a.s ? ' actif' : ''}">${a.nom}<small>${a.marque || ''} ${a.modele || ''} · ${a.j.length} articulation${a.j.length > 1 ? 's' : ''}</small></button>`; }
  $('#liste').innerHTML = h || '<p class="petit" style="padding:.5rem">Aucun instrument.</p>'; $$('#liste button').forEach((b) => b.onclick = () => ouvrir(b.dataset.s));
}

/* ---------- chargement d'un instrument ---------- */
let jeton = 0;
async function ouvrir(slug) {
  const a = CATALOGUE.find((x) => x.s === slug); if (!a) return; A = a; const mon = ++jeton; history.replaceState(null, '', '?i=' + slug);
  $$('#liste button').forEach((b) => b.classList.toggle('actif', b.dataset.s === slug));
  $('#fiche').hidden = false; { const src = $('#source'); if (src) { src.dataset.base ??= src.innerHTML; src.innerHTML = a.src ? `Modèle : « ${a.src.titre} » par <b>${a.src.auteur}</b>, <a href="${a.src.lien}" target="_blank" rel="noopener">Sketchfab</a>, ${a.src.lic} — via Objaverse (Allen AI), chargé depuis Hugging Face. Taille remise à l'échelle réelle.` : src.dataset.base; } } $('#titre').textContent = a.nom; $('#sous').textContent = `${a.marque || ''} ${a.modele || ''} · ${DOMAINES[a.dom] || a.dom}${a.en ? ' · ' + a.en : ''}`; $('#articulations').innerHTML = '';
  $('#chargement').hidden = false; $('#charge').textContent = 'Chargement du modèle…'; etat.tourne = false; stopJeu(); $('#pins').innerHTML = ''; etat.pins = [];
  let gltf; try { gltf = await new Promise((ok, ko) => loader.load(a.url || BASE + a.glb, ok, (e) => { if (e.total) $('#charge').textContent = `Chargement du modèle… ${Math.round(100 * e.loaded / e.total)} %`; else $('#charge').textContent = `Chargement… ${(e.loaded / 1e6).toFixed(1)} Mo`; }, ko)); }
  catch (e) { $('#charge').textContent = 'Modèle indisponible (connexion à Hugging Face ?)'; console.error(e); return; }
  if (mon !== jeton) return;
  if (I) v.scene.remove(I.Y); piv.clear(); etat.vals = {}; etat.meshes = [];
  const model = gltf.scene; model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone(); etat.meshes.push(o); } });
  // repère : Y (z de l'actif → y de la scène) > lacet (face avant vers +z) > racine de l'actif > enveloppe du GLB
  const Y = new THREE.Group(), lacet = new THREE.Group(), racine = new THREE.Group(), env = new THREE.Group(); Y.rotation.x = -Math.PI / 2; Y.add(lacet); lacet.add(racine); racine.add(env); env.add(model); v.scene.add(Y);
  // orientation du GLB : on mesure les deux poses contre la taille déclarée (comme l'explorateur ChemLab)
  const taille = () => { Y.updateMatrixWorld(true); const b = new THREE.Box3(); const inv = racine.matrixWorld.clone().invert(); model.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } }); return b.getSize(V3(0, 0, 0)).toArray(); };
  let rot = a.up === 'y' || (a.up == null && a.or === 'gltf_y_up_rotated');
  if (Array.isArray(a.size) && a.size.length === 3) { const dev = (s) => Math.max(...s.map((x, i) => Math.abs(x - a.size[i]))); env.rotation.x = Math.PI / 2; const dR = dev(taille()); env.rotation.x = 0; const dF = dev(taille()); if (Math.abs(dR - dF) > 0.002) rot = dR < dF; }
  env.rotation.x = rot ? Math.PI / 2 : 0;
  const f = a.front || [0, -1, 0]; lacet.rotation.z = Math.atan2(-1, 0) - Math.atan2(f[1], f[0]);
  Y.updateMatrixWorld(true); I = { Y, racine, model };
  pivots(a);
  if (a.dim) { const s0 = new THREE.Box3().setFromObject(Y).getSize(V3(0, 0, 0)); const m = Math.max(s0.x, s0.y, s0.z); if (m > 0) env.scale.setScalar(a.dim / m); Y.updateMatrixWorld(true); }
  const b = new THREE.Box3().setFromObject(Y), c = b.getCenter(V3(0, 0, 0)); Y.position.set(-c.x, -b.min.y, -c.z); Y.updateMatrixWorld(true);
  $('#chargement').hidden = true; panneau(a); creerPins(); await cadrer(); window.__inst = { a, piv, I, poser, etat, THREE };
}
function pivots(a) {
  const byName = new Map(); I.model.traverse((o) => { if (o.name) { byName.set(o.name, o); const b = o.name.replace(/\.\d{3}$/, ''); if (!byName.has(b)) byName.set(b, o); } });
  const anc = (p, o) => { for (let q = o.parent; q; q = q.parent) if (q === p) return true; return false; };
  const parChild = new Map(a.j.map((j) => [j.c, j])), fait = new Set();
  const faire = (j) => {
    if (fait.has(j.n)) return piv.get(j.n)?.P || I.racine; fait.add(j.n);
    const pj = parChild.get(j.p), parent = pj && pj !== j ? faire(pj) : I.racine;
    const P = new THREE.Object3D(); parent.updateMatrixWorld(true); P.position.copy(parent.worldToLocal(I.racine.localToWorld(V3(...j.o)))); parent.add(P); P.updateMatrixWorld(true);
    let objs = (j.obj || []).map((n) => byName.get(n) || byName.get(n.replace(/\.\d{3}$/, '')) || byName.get(n + '_glb')).filter(Boolean);
    if (!objs.length) I.model.traverse((o) => { const s = o.name.split('__'); if (s[1] === j.c || o.name === j.c) objs.push(o); });
    const tops = objs.filter((o) => !objs.some((p) => p !== o && anc(p, o))); tops.forEach((t) => P.attach(t));
    piv.set(j.n, { P, j, rest: P.position.clone(), a: tops.length > 0 }); return P;
  };
  a.j.forEach(faire);
}
const limites = (j) => { const n = (x) => typeof x === 'number' && isFinite(x); if (n(j.lo) && n(j.hi) && j.hi > j.lo) return [Math.max(j.lo, j.t === 'prismatic' ? -1 : -Math.PI * 2), Math.min(j.hi, j.t === 'prismatic' ? 1 : Math.PI * 2)]; return j.t === 'prismatic' ? [-0.05, 0.05] : [-Math.PI, Math.PI]; };
function poser(nom, q, maj = true) {
  const p = piv.get(nom); if (!p) return; etat.vals[nom] = q; const ax = V3(...p.j.ax).normalize();
  if (p.j.t === 'prismatic') p.P.position.copy(p.rest).addScaledVector(ax, q); else p.P.quaternion.setFromAxisAngle(ax, q);
  if (maj) { const r = $(`#articulations [data-j="${CSS.escape(nom)}"]`); if (r) { r.querySelector('input').value = q; r.querySelector('.v').textContent = val(p.j, q); } }
}
const val = (j, q) => (j.t === 'prismatic' ? `${(q * 1000).toFixed(0)} mm` : `${Math.round(q * 180 / Math.PI)}°`);
const kind = (j) => (j.k && GROUPES[j.k] ? j.k : j.t === 'continuous' ? 'rotor' : 'other');
function animer(nom, q1, d = 0.7) { const q0 = etat.vals[nom] || 0; return R.tween(d, (e) => poser(nom, q0 + (q1 - q0) * e)); }

/* ---------- panneau des articulations ---------- */
function panneau(a) {
  const js = a.j.filter((j) => !/foot|leveling|levelling/.test(j.n));
  const par = {}; js.forEach((j) => (par[kind(j)] ||= []).push(j));
  let h = ''; for (const k of ['door', 'rotor', 'other', 'knob', 'button']) { const L = par[k]; if (!L) continue; h += `<h4>${GROUPES[k]} (${L.length})</h4>`;
    if (k === 'button' && L.length > 6) { h += '<div class="boutons-touches">' + L.map((j) => `<button data-b="${j.n}" title="${j.n}">${fr(j.c || j.n)}</button>`).join('') + '</div>'; continue; }
    h += L.map((j) => { const [lo, hi] = limites(j), has = piv.get(j.n)?.a; return `<div class="jrow${has ? '' : ' inactif'}" data-j="${j.n}" title="${j.n}${has ? '' : ' (pas de pièce séparée dans le modèle)'}"><span><i class="numj"></i>${fr(j.c || j.n)}</span><input type="range" min="${lo}" max="${hi}" step="${(hi - lo) / 200}" value="0" ${has ? '' : 'disabled'}><span class="v">${val(j, 0)}</span></div>`; }).join(''); }
  $('#articulations').innerHTML = h || '<p class="petit">Cet instrument n\'a pas de pièce mobile modélisée.</p>';
  $$('#articulations .jrow input').forEach((inp) => inp.oninput = () => poser(inp.closest('.jrow').dataset.j, +inp.value));
  $$('#articulations [data-b]').forEach((b) => b.onclick = () => appuyer(b.dataset.b));
}

/* ---------- pastilles numérotées sur les pièces mobiles ---------- */
const ORDRE = ['door', 'rotor', 'other', 'knob', 'button'];
function partiesMobiles() {   // pièces réellement séparées, dans l'ordre du panneau ; les claviers de plus de 6 touches n'ont pas de pastilles
  const js = A.j.filter((j) => !/foot|leveling|levelling/.test(j.n) && piv.get(j.n)?.a); const nb = js.filter((j) => kind(j) === 'button').length;
  return ORDRE.flatMap((k) => (k === 'button' && nb > 6 ? [] : js.filter((j) => kind(j) === k)));
}
function creerPins() {
  const zone = $('#pins'); zone.innerHTML = ''; etat.pins = [];
  partiesMobiles().forEach((j, i) => { const p = piv.get(j.n); const b = new THREE.Box3().setFromObject(p.P); if (b.isEmpty()) return;
    const loc = p.P.worldToLocal(b.getCenter(V3(0, 0, 0)));
    const el = document.createElement('button'); el.className = 'pin'; el.textContent = i + 1; el.title = fr(j.c || j.n);
    const nom = document.createElement('span'); nom.className = 'pin-nom'; nom.textContent = fr(j.c || j.n); el.appendChild(nom);
    el.onclick = (e) => { e.stopPropagation(); montrer(j.n); actionner(j.n); }; zone.appendChild(el); etat.pins.push({ n: j.n, el, loc });
    const r = $(`#articulations [data-j="${CSS.escape(j.n)}"] .numj`); if (r) r.textContent = i + 1; });
  zone.classList.toggle('cache', !$('#pastilles').classList.contains('actif'));
  const mob = A.j.some((j) => piv.get(j.n)?.a); ['#jouer', '#fermerTout'].forEach((q) => ($(q).hidden = !mob)); $('#pastilles').hidden = !etat.pins.length;
}
function montrer(n) {   // nom de la pièce affiché à côté de sa pastille, ligne surlignée dans le panneau
  etat.pins.forEach((p) => p.el.classList.toggle('actif', p.n === n)); $$('#articulations .jrow').forEach((r) => r.classList.toggle('actif', r.dataset.j === n));
  clearTimeout(etat.tNom); etat.tNom = setTimeout(() => etat.pins.forEach((p) => p.el.classList.remove('actif')), 2600);
}
function placerPins() {
  if (!etat.pins || !etat.pins.length) return; const r = $('#scene').getBoundingClientRect(), cam = v.camera;
  for (const p of etat.pins) { const w = piv.get(p.n).P.localToWorld(p.loc.clone()), s = w.project(cam); const vis = s.z < 1 && Math.abs(s.x) < 1.05 && Math.abs(s.y) < 1.05;
    if (vis && (etat.nPin = (etat.nPin || 0) + 1) % 12 === 0) {   // pastille cachée derrière une autre pièce : estompée
      const o = cam.position, d = w.clone().sub(o), L = d.length(); etat.ray.set(o, d.normalize()); etat.ray.far = L; const h = etat.ray.intersectObjects(etat.meshes, false)[0];
      p.el.classList.toggle('derriere', !!h && h.distance < L - 0.02 && pivotDe(h.object) !== p.n); etat.ray.far = Infinity; }
    p.el.style.display = vis ? '' : 'none'; p.el.style.left = ((s.x + 1) / 2 * r.width) + 'px'; p.el.style.top = ((1 - s.y) / 2 * r.height) + 'px'; }
}

/* ---------- ▶ en fonctionnement continu : chaque pièce mobile joue son mouvement, en boucle ---------- */
let jeu = 0;
function stopJeu() { jeu++; const b = $('#jouer'); if (b) { b.classList.remove('marche'); b.textContent = '▶ En fonctionnement'; } $('#legendeInst') && ($('#legendeInst').hidden = true); }
async function lancerJeu() {
  if ($('#jouer').classList.contains('marche')) { stopJeu(); etat.tourne = false; return; }
  const id = ++jeu, ok = () => id === jeu, att = (s) => new Promise((f) => setTimeout(f, s * 1000)); const b = $('#jouer'); b.classList.add('marche'); b.textContent = '⏸ Pause';
  const L = partiesMobiles(); const leg = $('#legendeInst');
  if (!L.length && !A.j.some((j) => piv.get(j.n)?.a)) { leg.hidden = false; leg.textContent = "Cet instrument n'a pas de pièce mobile modélisée."; await att(2.5); stopJeu(); return; }
  etat.tourne = L.some((j) => kind(j) === 'rotor');
  const touches = A.j.filter((j) => kind(j) === 'button' && piv.get(j.n)?.a);
  while (ok()) {
    for (const j of L) { if (!ok()) return; const k = kind(j), [lo, hi] = limites(j), loin = Math.abs(hi) >= Math.abs(lo) ? hi : lo, nom = fr(j.c || j.n);
      montrer(j.n); leg.hidden = false;
      if (k === 'rotor') { leg.textContent = `${nom} : rotation`; await att(1.6); continue; }
      if (k === 'button') { leg.textContent = `${nom} : appui`; await appuyer(j.n); await att(0.4); continue; }
      if (k === 'knob') { leg.textContent = `${nom} : réglage`; await animer(j.n, lo + (hi - lo) * 0.75, 1.1); await att(0.3); await animer(j.n, 0, 0.9); continue; }
      leg.textContent = `${nom} : ${j.t === 'prismatic' ? 'sortie puis retour' : 'ouverture puis fermeture'}`; await animer(j.n, loin, 1.1); if (!ok()) return; await att(0.7); await animer(j.n, 0, 1.0); await att(0.2); }
    if (touches.length > 6 && ok()) { leg.textContent = 'Saisie au clavier'; for (const j of touches.slice(0, 6)) { if (!ok()) return; await appuyer(j.n); } }
    await att(0.8);
  }
}
async function appuyer(nom) { const p = piv.get(nom); if (!p) return; const [lo, hi] = limites(p.j); const q = Math.abs(hi) > Math.abs(lo) ? hi : lo; await animer(nom, q, 0.15); await animer(nom, 0, 0.2); }
function actionner(nom) {
  const p = piv.get(nom); if (!p) return; const k = kind(p.j), [lo, hi] = limites(p.j), q = etat.vals[nom] || 0;
  if (k === 'button') return appuyer(nom);
  if (k === 'rotor') { etat.tourne = !etat.tourne; return; }
  if (k === 'knob') return animer(nom, q + (hi - lo) / 8 > hi ? lo : q + (hi - lo) / 8, 0.3);
  const loin = Math.abs(hi) >= Math.abs(lo) ? hi : lo; return animer(nom, Math.abs(q - loin) < Math.abs(q) ? 0 : loin, 0.9);
}
function toutes(ouvrir) { for (const [n, p] of piv) { if (!p.a || /foot|leveling/.test(n)) continue; const k = kind(p.j); if (k === 'door' || (k === 'other' && ouvrir !== null)) { const [lo, hi] = limites(p.j); const loin = Math.abs(hi) >= Math.abs(lo) ? hi : lo; animer(n, ouvrir ? (k === 'door' ? loin : (lo + hi) / 2 > 0 ? loin * 0.5 : loin * 0.5) : 0, 1); } } }

/* ---------- clic et survol sur les pièces ---------- */
function pivotDe(o) { for (let q = o; q; q = q.parent) for (const [n, p] of piv) if (p.P === q) return n; return null; }
function viser(e) { const r = e.target.getBoundingClientRect(); etat.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), v.camera); const h = etat.ray.intersectObjects(etat.meshes, false)[0]; return h ? pivotDe(h.object) : null; }
function survol(e) { if (!I) return; const n = viser(e), ib = $('#infobulle'); $$('#articulations .jrow').forEach((r) => r.classList.toggle('actif', r.dataset.j === n));
  if (n) { const r = $('#scene').getBoundingClientRect(); ib.hidden = false; ib.textContent = fr(piv.get(n).j.c || n) + ' — cliquer'; ib.style.left = (e.clientX - r.left) + 'px'; ib.style.top = (e.clientY - r.top) + 'px'; $('#scene').style.cursor = 'pointer'; } else { ib.hidden = true; $('#scene').style.cursor = ''; } }
function cliquer(e) { const n = viser(e); if (n) { stopJeu(); montrer(n); actionner(n); } }

/* ---------- démarrage ---------- */
scene();
$('#domaine').innerHTML += Object.entries(DOMAINES).map(([k, n]) => `<option value="${k}">${n} (${CATALOGUE.filter((a) => a.dom === k).length})</option>`).join('');
['#recherche', '#domaine', '#pharma'].forEach((s) => $(s).addEventListener('input', liste));
$('#jouer').onclick = lancerJeu; $('#fermerTout').onclick = () => { stopJeu(); etat.tourne = false; for (const [n, p] of piv) if (p.a) animer(n, 0, 0.8); };
$('#pastilles').onclick = () => { const b = $('#pastilles'); b.classList.toggle('actif'); $('#pins').classList.toggle('cache', !b.classList.contains('actif')); }; $('#recentrer').onclick = () => cadrer();
liste(); const q0 = new URLSearchParams(location.search).get('i'); ouvrir(q0 && CATALOGUE.some((a) => a.s === q0) ? q0 : 'mt_xpr204e');
window.__ouvrirInst = ouvrir;
