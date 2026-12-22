/* TROD angine, en 3D : score de Mac Isaac devant le patient, prélèvement dans la bouche ouverte du patient, vue de l'intérieur (frotter les deux amygdales avec
   l'écouvillon sans toucher la langue ni la luette), extraction sur la paillasse (gouttes A puis B, 10 rotations, écouvillon
   pressé), bandelette lue au bon moment, interprétation, conduite à tenir.
   Le nombre de gouttes et le temps de lecture sont ceux d'un kit d'exemple : suivre la notice du kit utilisé.
   Repères : VIDAL Recommandations « Angine » (score de Mac Isaac) ; ministère de la Santé, TROD angine à l'officine. */
import { cadre, clamp } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { desserte, cavite, ecouvillon, tube, flaconGouttes, bandelette } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const age = o.age ?? [8, 23, 31, 52][Math.floor(Math.random() * 4)];
  const C = o.clinique || (Math.random() < 0.25 ? { fievre: false, exsudat: false, adeno: false, toux: true } : { fievre: true, exsudat: true, adeno: Math.random() < 0.6, toux: false });
  const RES = o.resultat || (Math.random() < 0.4 ? 'positif' : 'negatif');
  const score = (C.fievre ? 1 : 0) + (C.exsudat ? 1 : 0) + (C.adeno ? 1 : 0) + (C.toux ? 0 : 1) + (age < 15 ? 1 : age >= 45 ? -1 : 0);
  const indique = age < 15 ? age > 3 : score >= 2;
  const J = await cadre(hote, { titre: 'TROD angine', sous: `patient de ${age} ans`, troisD: true,
    etapes: ['Score de Mac Isaac', 'Prélever sur les amygdales', 'Extraire', 'Lire au bon moment', 'Interpréter', 'Conduite à tenir'],
    sources: ['VIDAL Recommandations « Angine » (score de Mac Isaac)', "ministère de la Santé, TROD angine à l'officine", 'notice du kit utilisé'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('debout'); P.tenue('habille');
  const hd = P.os('Head'); await K.vers(V3(0.12, hd.y + 0.02, 0.85), V3(0, hd.y - 0.04, 0.05), 0.01);
  /* ---------- 1. score ---------- */
  J.etape(0);
  J.vider('Avant le test', `<p class="fiche">${age} ans, mal à la gorge depuis 2 jours.
Température : ${C.fievre ? '38,7 °C' : '37,4 °C'}
Amygdales : ${C.exsudat ? 'rouges, avec dépôts blanchâtres' : 'rouges, sans dépôt'}
Ganglions du cou sensibles : ${C.adeno ? 'oui' : 'non'}
Toux : ${C.toux ? 'oui, avec le nez qui coule' : 'non'}</p><p>Score de Mac Isaac ?</p>`);
  const sc = await J.choix([0, 1, 2, 3, 4, 5].map((n) => ({ k: n, t: String(n) })), { unique: true });
  if (sc.k !== score) J.faute(`Score de Mac Isaac = ${score} : fièvre > 38 °C, exsudat, adénopathies cervicales sensibles, absence de toux (1 point chacun) ; +1 avant 15 ans, −1 à partir de 45 ans.`, 'score');
  J.ajout('<p>Faites-vous le TROD ?</p>');
  const fait = await J.choix([{ k: true, t: 'Oui' }, { k: false, t: 'Non' }], { unique: true });
  if (fait.k !== indique) J.faute(indique ? "Le test est indiqué (score ≥ 2 chez l'adulte, ou enfant de plus de 3 ans)." : `Score ${score} < 2 chez l'adulte : angine très probablement virale, pas de TROD ni d'antibiotique.`, 'indic');
  J.ok(0); J.fait(`score de Mac Isaac ${score}, test ${indique ? 'indiqué' : 'non indiqué'}`);
  if (!indique) { J.dire("Pas de test : traitement symptomatique (paracétamol), reconsulter si la fièvre persiste plus de 3 jours ou si l'état s'aggrave.", 'info');
    return J.bilan(`score ${score}, TROD non indiqué.`, { geste: `angine : ${J.faits.join(' ; ')} ; pas de TROD, conseils symptomatiques` }); }
  /* ---------- 2. prélèvement dans la bouche du patient ---------- */
  J.etape(1); await K.vers(V3(hd.x + 0.06, hd.y - 0.01, 0.5), V3(hd.x, hd.y - 0.035, 0.06), 0.8);
  J.vider('Prélèvement', "<p>Patient assis ou debout face à la lumière, la tête légèrement en arrière. Que lui demandez-vous ?</p>");
  await J.choix([{ k: 'ouvre', t: '« Ouvrez grand la bouche et respirez par la bouche »' }, { k: 'langue', t: '« Tirez la langue le plus loin possible »', pourquoi: "La langue tirée remonte sa base et cache le fond de gorge : on l'abaisse avec l'abaisse-langue." }], { bon: 'ouvre' });
  await K.tween(0.7, (e) => { P.morph('MouthOpen', e); P.morph('Jaw_Down', 0.85 * e); P.morph('BoucheOuverte', e); });
  let BO = P.bouche(); if (!BO) BO = { centre: V3(hd.x, hd.y - 0.012, hd.z + 0.1), largeur: 0.03, hauteur: 0.036, zLevres: hd.z + 0.1, zFond: hd.z + 0.03 };
  BO.zCoupe = Math.min(BO.zLevres - 0.01, (BO.zBord ?? BO.zLevres) - 0.005); const c0 = BO.centre, zL = BO.zLevres;
  /* découpe limitée à l'ouverture mesurée (+ 4 mm) : seul l'intérieur de la bouche est remplacé ; lèvres, joues et menton restent
     (avant : une boîte fixe de 7 × 7 cm emportait la lèvre inférieure et un carré du menton) */
  const dxB = BO.largeur / 2 + 0.003, dyB = BO.hauteur / 2 + 0.002;
  P.decouper(new THREE.Box3(V3(c0.x - dxB, c0.y - dyB, BO.zFond - 0.09), V3(c0.x + dxB, c0.y + dyB, BO.zCoupe)));
  const V = cavite(BO, { exsudat: C.exsudat, rouge: C.exsudat || C.fievre }); V.position.set(c0.x, c0.y, zL); K.add(V); K.o.cavite = V; K.o.bouche = BO;
  /* l'intérieur dessiné n'est montré que dans la découpe (avant : langue, joues et voûte dépassaient du visage, langue devant le menton de profil) */
  { const m0 = 0.001, inB = [new THREE.Plane(V3(1, 0, 0), -(c0.x - dxB - m0)), new THREE.Plane(V3(-1, 0, 0), c0.x + dxB + m0), new THREE.Plane(V3(0, 1, 0), -(c0.y - dyB - m0)), new THREE.Plane(V3(0, -1, 0), c0.y + dyB + m0), new THREE.Plane(V3(0, 0, -1), BO.zCoupe + 0.002)];   /* jamais devant les lèvres */
    const ab = V.userData.ab, sousAb = new Set(); if (ab) ab.traverse((o) => sousAb.add(o));
    V.traverse((o) => { if (o.isMesh && !sousAb.has(o)) for (const mt of [].concat(o.material)) { mt.clippingPlanes = inB; mt.clipIntersection = false; mt.needsUpdate = true; } }); }
  const U = V.userData, loc = (p) => V.worldToLocal(p.clone()), monde = (x, y, z) => V.localToWorld(V3(x, y, z));
  /* lampe d'examen tenue par le pharmacien (suit la caméra) */
  const lampe = new THREE.PointLight(0xfff1d8, 0.05, 0.5, 2); K.add(lampe); const suit = () => lampe.position.copy(K.cam.position).add(V3(0, 0.01, 0)); K.ticks.add(suit);
  J.vider('Prélèvement', "<p>Abaisse-langue en place, lampe allumée : on regarde <b>dans la bouche du patient</b>.</p>");
  await K.vers(monde(0, 0.012, 0.115), monde(0, -0.001, -0.045), 1.1);
  J.ajout("<p>Frottez <b>les deux amygdales</b> (et le fond de gorge) avec l'écouvillon : cliquez-glissez dans la gorge. Sans toucher la langue, la luette ni les joues.</p><p class=\"src\">Vous pouvez tourner la vue (glisser dans le vide, clic droit) et zoomer (molette).</p>");
  const ec = ecouvillon(); K.add(ec); K.o.ec = ec; const Q = monde(0, -0.004, 0.012);
  const placer = (T) => { ec.position.copy(T); ec.quaternion.setFromUnitVectors(V3(0, 1, 0), Q.clone().sub(T).normalize()); };
  placer(monde(0, -0.002, -0.025));
  const zPlan = U.zA - 0.004, plan = new THREE.Plane().setFromNormalAndCoplanarPoint(V3(0, 0, 1), monde(0, 0, zPlan));
  const zone = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshBasicMaterial({ visible: false })); zone.position.copy(monde(0, 0, zPlan)); K.add(zone);
  const cov = { G: new Set(), D: new Set() }; let faute = false; const BUT = 12, rT = 0.003, luP = U.lu.position;
  const dans = (a, x, y, m = 1) => ((x - a.position.x) / (a.userData.r.x + rT * m)) ** 2 + ((y - a.position.y) / (a.userData.r.y + rT * m)) ** 2;
  const fauteUne = (t, k) => { if (faute) return; faute = true; J.faute(t, k); };
  J.hud('amygdale droite 0 %\namygdale gauche 0 %');
  await new Promise((r) => { let off = () => {}; const bouge = (ev) => { const p = K.surPlan(ev, plan); if (!p) return;
      const l = loc(p); l.x = clamp(l.x, -U.W * 0.92, U.W * 0.92); l.y = clamp(l.y, U.yLangue - 0.004, U.H * 0.85);
      /* profondeur : contre l'amygdale, contre la paroi du pharynx, ou en avant */
      let z = zPlan; for (const a of [U.G, U.D]) { const d = dans(a, l.x, l.y, 0); if (d < 1) z = Math.max(z, a.position.z + a.userData.r.z * Math.sqrt(1 - d) + rT * 0.6); }
      if (Math.abs(l.x) < U.W * 0.35 && l.y < U.H * 0.5 && l.y > U.yLangue + 0.003) z = Math.min(z, U.zP + rT + 0.001);
      l.z = z; placer(V.localToWorld(l.clone()));
      const cle = `${Math.round(l.x / 0.0015)},${Math.round(l.y / 0.0015)}`;
      if (dans(U.G, l.x, l.y) < 1.25) cov.G.add(cle); else if (dans(U.D, l.x, l.y) < 1.25) cov.D.add(cle);
      else if (Math.hypot(l.x - luP.x, (l.y - luP.y) * 0.6) < 0.0055) fauteUne('La luette a été touchée : réflexe nauséeux, et le prélèvement se charge de salive.', 'luette');
      else if (l.y < U.yLangue + 0.0015) fauteUne("L'écouvillon a touché la langue : la salive dilue le prélèvement (faux négatif). On ne frotte que les amygdales et le fond de gorge.", 'langue');
      else if (Math.abs(l.x) > U.W * 0.9) fauteUne("L'écouvillon a frotté la joue : prélèvement contaminé par la flore buccale.", 'joue');
      J.hud(`amygdale droite ${Math.min(100, Math.round(cov.D.size * 100 / BUT))} %\namygdale gauche ${Math.min(100, Math.round(cov.G.size * 100 / BUT))} %`);
      if (cov.G.size >= BUT && cov.D.size >= BUT) { off(); r(); } };
    off = K.cible(zone, () => ({ move: bouge }), 3);
    if (window.__AUTO) (async () => { const rc = K.R.domElement.getBoundingClientRect(); for (const a of [U.D, U.G]) for (let k = 0; k < 40 && !(cov.G.size >= BUT && cov.D.size >= BUT); k++) { const t = k * 0.7, x = a.position.x + Math.cos(t) * a.userData.r.x * 0.6 * (k % 7) / 6, y = a.position.y + Math.sin(t) * a.userData.r.y * 0.6 * (k % 7) / 6;   /* mode d'essai : frotte chaque amygdale */
      const s2 = K.ecran(V.localToWorld(V3(x, y, zPlan))); bouge({ clientX: rc.left + s2.x, clientY: rc.top + s2.y }); await K.attendre(0.08); } })(); });
  K.scene.remove(zone); J.hud(''); J.ok(1); J.fait('frotte les deux amygdales');
  { const s0 = ec.position.clone(), sortie = monde(0, 0.004, 0.09); await K.tween(0.6, (e) => placer(s0.clone().lerp(sortie, e))); }
  await K.vers(V3(c0.x + 0.06, c0.y + 0.02, zL + 0.38), V3(c0.x, c0.y - 0.02, zL), 0.7);
  K.scene.remove(V); P.decouper(null); K.ticks.delete(suit); K.scene.remove(lampe);
  await K.tween(0.5, (e) => { const f = 1 - e; P.morph('MouthOpen', f); P.morph('Jaw_Down', 0.85 * f); P.morph('BoucheOuverte', f); });
  /* ---------- 3. extraction sur la paillasse ---------- */
  J.etape(2); const DES = desserte(K, { x: 0.72, z: 0.62, y: 0.88, l: 0.5, p: 0.36, rot: -0.25 }); const B0 = V3(0.72, DES.userData.y, 0.62);   /* desserte de soins à côté du patient */
  const tb = tube(); tb.position.copy(B0); K.add(tb); { const pm = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }); for (const h of [0.004, 0.06]) { const pl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.005, 0.045), pm); pl.position.copy(B0).add(V3(0, h, 0)); K.add(pl); }
    for (const dx of [-0.027, 0.027]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.06, 0.04), pm); m.position.copy(B0).add(V3(dx, 0.03, 0)); K.add(m); } }   /* portoir à deux plaques : le tube y reste droit, le liquide reste visible */ const fa = flaconGouttes('A', 0xc0392b), fb = flaconGouttes('B', 0x2c6fb0); fa.position.copy(B0).add(V3(-0.1, 0, 0.02)); fb.position.copy(B0).add(V3(0.1, 0, 0.02)); K.add(fa); K.add(fb);
  ec.position.copy(B0).add(V3(0.18, 0.005, 0.08)); ec.rotation.set(0, 0, Math.PI / 2);
  await K.vers(B0.clone().add(V3(0.02, 0.2, 0.36)), B0.clone().add(V3(0, 0.04, 0)), 0.9);
  J.vider('Extraction', "<p>Kit d'exemple : 4 gouttes de réactif A, puis 4 de réactif B dans le tube (cliquez les flacons).</p>");
  let nA = 0, nB = 0, ordre = true; const goutte = async (f) => { const g = new THREE.Mesh(new THREE.SphereGeometry(0.002, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe9d98a })); const a = f.position.clone().add(V3(0, 0.07, 0)), b = tb.position.clone().add(V3(0, 0.07, 0)); K.add(g); await K.tween(0.35, (e) => g.position.lerpVectors(a, b, e)); K.scene.remove(g); tb.userData.liq.scale.y = Math.min(1, (nA + nB) / 8); };
  await new Promise((r) => { const chk = () => { J.hud(`A : ${nA} gouttes · B : ${nB} gouttes`); if (nA >= 4 && nB >= 4) { offA(); offB(); r(); } };
    const offA = K.cible(fa, () => { nA++; goutte(fa); chk(); }), offB = K.cible(fb, () => { if (nA < 4 && ordre) { ordre = false; J.faute("Ordre des réactifs : A d'abord, puis B.", 'ordre'); } nB++; goutte(fb); chk(); }); });
  J.hud('');
  J.vider('Extraction', "<p>Plongez l'écouvillon dans le tube et faites-le tourner : faites des cercles autour du tube (10 tours).</p>");
  ec.rotation.set(0, 0, 0); await K.tween(0.5, (e) => ec.position.lerpVectors(B0.clone().add(V3(0.18, 0.005, 0.08)), tb.position.clone().add(V3(0, 0.004, 0)), e));
  const haut = tb.position.clone().add(V3(0, 0.06, 0)), hl = K.halo(haut, 0.02);
  const prise = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); prise.position.copy(haut); K.add(prise);
  await K.tourner(prise, haut, { n: 10, onAngle: (a) => { ec.rotation.y = a; ec.position.x = tb.position.x + Math.cos(a) * 0.002; ec.position.z = tb.position.z + Math.sin(a) * 0.002; J.hud(`rotations ${Math.min(10, Math.floor(Math.abs(a) / (2 * Math.PI)))}/10`); } });
  hl.userData.off(); K.scene.remove(prise); J.hud(''); J.ajout("<p>Et pour retirer l'écouvillon ?</p>");
  await J.choix([{ k: 'presse', t: "Le presser contre la paroi du tube en le retirant, pour récupérer le liquide" }, { k: 'tire', t: 'Le retirer directement', pourquoi: "Sans presser l'écouvillon contre la paroi, une bonne partie de l'extrait reste dans le coton : test moins sensible." }], { bon: 'presse' });
  const e0 = ec.position.clone(); await K.tween(0.6, (e) => { ec.position.copy(e0).add(V3(0.004 * Math.sin(e * 12), e * 0.16, 0)); }); ec.visible = false;
  J.ok(2); J.fait('extraction : réactifs A puis B, 10 rotations, écouvillon pressé');
  /* ---------- 4. lecture ---------- */
  J.etape(3); const ba = bandelette(); ba.position.copy(tb.position).add(V3(0, 0.07, 0)); K.add(ba); await K.tween(0.5, (e) => { ba.position.y = tb.position.y + 0.07 - e * 0.03; });
  await K.vers(ba.position.clone().add(V3(0, 0.02, 0.17)), ba.position.clone().add(V3(0, 0.01, 0)), 0.6);
  J.vider('Bandelette', "<p>La bandelette est dans le tube. Kit d'exemple : lecture <b>à 5 minutes</b>. Cliquez « Lire » au bon moment (temps accéléré).</p>");
  const t0 = performance.now(), minutes = () => (performance.now() - t0) / 1000 * 0.5; let lu = null, opT = 0;
  const B = J.boutons([['l', 'Lire', true]]);
  await new Promise((r) => { const tick = () => { if (lu !== null) return; const m = minutes(); J.hud(`${Math.floor(m)} min ${String(Math.floor((m % 1) * 60)).padStart(2, '0')} s`);
      opT = RES === 'positif' ? clamp((m - 1) / 4, 0, 1) : clamp((m - 11) / 6, 0, 0.35); ba.userData.set(clamp(m / 2, 0, 1), opT); requestAnimationFrame(tick); }; tick();
    B.l.onclick = () => { lu = minutes(); r(); }; });
  B.l.disabled = true; J.hud(`lu à ${lu.toFixed(1).replace('.', ',')} min`);
  if (lu < 4.8) J.faute(`Lu à ${lu.toFixed(1).replace('.', ',')} min : trop tôt, un trait test encore pâle peut passer inaperçu (faux négatif).`, 'tot');
  if (lu > 10) J.faute(`Lu à ${lu.toFixed(1).replace('.', ',')} min : trop tard, un trait non spécifique peut apparaître (faux positif). Respecter le temps de la notice.`, 'tard');
  J.ok(3);
  /* ---------- 5–6 ---------- */
  J.etape(4); J.ajout('<p>Résultat ?</p>'); const vu = opT > 0.15 ? 'positif' : 'negatif';
  const it = await J.choix([{ k: 'positif', t: 'Positif (trait C et trait T)' }, { k: 'negatif', t: 'Négatif (trait C seul)' }, { k: 'invalide', t: 'Invalide (pas de trait C)' }], { unique: true });
  if (it.k !== vu) J.faute(`La bandelette montrait un résultat ${vu === 'positif' ? 'positif : deux traits ; même pâle, le trait T compte' : 'négatif : seul le trait contrôle est présent'}.`, 'interp');
  J.ok(4); J.fait(`lecture à ${lu.toFixed(0)} min : ${vu}`);
  J.etape(5); J.ajout('<p>Conduite à tenir ?</p>');
  if (vu === 'positif') await J.choix([{ k: 'atb', t: "Angine à streptocoque A : antibiotique (amoxicilline) selon le protocole en vigueur — dispensation par le pharmacien ou orientation vers le médecin — et traçabilité du test" }, { k: 'sympt', t: 'Seulement du paracétamol, ça passera', pourquoi: "TROD positif : angine bactérienne, l'antibiotique prévient les complications." }], { bon: 'atb' });
  else await J.choix([{ k: 'sympt', t: "Pas d'antibiotique : traitement des symptômes, reconsulter si fièvre au-delà de 3 jours ou aggravation" }, { k: 'atb', t: 'Antibiotique par précaution', pourquoi: "TROD négatif chez l'adulte : pas d'antibiotique (angine virale le plus souvent)." }], { bon: 'sympt' });
  J.ok(5);
  return J.bilan(`TROD ${vu}.`, { geste: `TROD angine : ${J.faits.join(' ; ')}`, extra: '<p class="src">Traçabilité : fiche du test (date, lot, résultat) remise au patient et conservée.</p>' }).then((r) => (r && !r.recommencer ? { ...r, resultat: vu } : r));
}
