/* TROD angine, en 3D : score de Mac Isaac devant le patient, prélèvement dans une gorge 3D (frotter les deux amygdales avec
   l'écouvillon sans toucher la langue ni la luette), extraction sur la paillasse (gouttes A puis B, 10 rotations, écouvillon
   pressé), bandelette lue au bon moment, interprétation, conduite à tenir.
   Le nombre de gouttes et le temps de lecture sont ceux d'un kit d'exemple : suivre la notice du kit utilisé.
   Repères : VIDAL Recommandations « Angine » (score de Mac Isaac) ; ministère de la Santé, TROD angine à l'officine. */
import { cadre, clamp } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { gorge, ecouvillon, tube, flaconGouttes, bandelette } from './instruments3d.js';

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
  /* ---------- 2. prélèvement dans la gorge 3D ---------- */
  J.etape(1); P.morph('MouthOpen', 1); P.morph('Jaw_Down', 0.8); await K.attendre(0.4);
  const G = gorge(); G.position.set(3, 1.3, 0); G.scale.setScalar(2.2); K.add(G);
  if (C.exsudat) for (const a of [G.userData.G, G.userData.D]) for (let i = 0; i < 7; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf3ead2 })); const t = Math.random() * Math.PI * 2, f = Math.random() * 0.8; d.position.set(Math.cos(t) * 0.007 * f, Math.sin(t) * 0.011 * f, 0.008); a.add(d); }
  await K.vers(V3(3, 1.3 + 0.03, 0.42), V3(3, 1.3, -0.06), 0.8);
  J.vider('Prélèvement', "<p>Abaisse-langue en place. Frottez <b>les deux amygdales</b> avec l'écouvillon (cliquez-glissez sur elles), sans toucher la langue, la luette ni les joues.</p>");
  const ec = ecouvillon(); ec.rotation.x = -Math.PI / 2 + 0.3; ec.position.set(3, 1.24, 0.25); K.add(ec);
  const plan = new THREE.Plane(V3(0, 0, 1), -(-0.028 * 2.2 + 0.006));   // plan des amygdales (z ≈ −0,056)
  const wG = G.userData.G.getWorldPosition(V3(0, 0, 0)), wD = G.userData.D.getWorldPosition(V3(0, 0, 0)), wL = G.userData.lu.getWorldPosition(V3(0, 0, 0));
  const cov = { G: new Set(), D: new Set() }; let salive = false;
  await new Promise((r) => { const zone = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ visible: false })); zone.position.set(3, 1.3, -0.05); K.add(zone);
    const off = K.cible(zone, () => ({ move: (ev) => { const p = K.surPlan(ev, plan); if (!p) return; ec.position.copy(p).add(V3(0, -0.003, 0)).addScaledVector(V3(0, Math.sin(0.3), Math.cos(0.3)), 0.0);
      const bt = ec.userData.bout.getWorldPosition(V3(0, 0, 0)), cle = `${Math.round(bt.x / 0.004)},${Math.round(bt.y / 0.004)}`;
      if (bt.distanceTo(wG) < 0.03) cov.G.add(cle); else if (bt.distanceTo(wD) < 0.03) cov.D.add(cle);
      else if (!salive && bt.distanceTo(wL) < 0.02) { salive = true; J.faute('La luette a été touchée : réflexe nauséeux et prélèvement salivaire.', 'luette'); }
      else if (!salive && bt.y < 1.3 - 0.045 && Math.abs(bt.x - 3) < 0.07) { salive = true; J.faute("L'écouvillon a touché la langue : la salive dilue le prélèvement (faux négatif). On ne frotte que les amygdales et le fond de gorge.", 'langue'); }
      J.hud(`amygdale gauche ${Math.min(100, cov.D.size * 8)} %\namygdale droite ${Math.min(100, cov.G.size * 8)} %`);
      if (cov.G.size >= 13 && cov.D.size >= 13) { off(); r(); } } }), 3); });
  J.hud(''); J.ok(1); J.fait('frotte les deux amygdales'); P.morph('MouthOpen', 0); P.morph('Jaw_Down', 0);
  /* ---------- 3. extraction sur la paillasse ---------- */
  J.etape(2); const B0 = V3(-3, 0.9, 0); const pail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.4), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.4 })); pail.position.copy(B0).add(V3(0, -0.015, 0)); K.add(pail);
  const tb = tube(); tb.position.copy(B0); K.add(tb); const fa = flaconGouttes('A', 0xc0392b), fb = flaconGouttes('B', 0x2c6fb0); fa.position.copy(B0).add(V3(-0.1, 0, 0.02)); fb.position.copy(B0).add(V3(0.1, 0, 0.02)); K.add(fa); K.add(fb);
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
