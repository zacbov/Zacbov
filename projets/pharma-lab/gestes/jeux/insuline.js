/* Stylo d'insuline, en 3D, sur le patient : choisir le bon stylo sur le plateau, remettre en suspension (insuline trouble :
   rouler puis basculer le stylo), visser une aiguille neuve de 4 mm, test de sécurité de 2 unités aiguille en haut (goutte),
   régler la dose à la molette, choisir le point sur l'abdomen du patient (nombril, lipodystrophie, ≥ 1 cm des points récents),
   piquer sans pli à 90°, maintenir 10 s, jeter l'aiguille au collecteur DASRI.
   Repères : AP-HP « L'injection d'insuline au stylo » ; Fédération française des diabétiques ; FIT France. */
import { cadre, attendre, clamp } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { desserte, plateau, styloInsuline, dasri, poubelle } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const NPH = o.nph ?? Math.random() < 0.4, DOSE = o.dose || [10, 12, 14, 16, 18][Math.floor(Math.random() * 5)];
  const NOM = NPH ? 'Insulatard (NPH)' : 'Lantus (glargine)';
  const J = await cadre(hote, { titre: "Stylo d'insuline", sous: `${NOM} · ${DOSE} unités le soir`, troisD: true,
    etapes: ['Prendre le bon stylo', NPH ? 'Remettre en suspension (insuline trouble)' : "Vérifier l'aspect (limpide)", 'Visser une aiguille neuve', 'Test de sécurité : 2 unités', `Régler la dose : ${DOSE} U`, "Choisir le point d'injection", 'Injecter, compter 10 s', "Éliminer l'aiguille"],
    sources: ["AP-HP, « L'injection d'insuline au stylo »", 'Fédération française des diabétiques, mémo injection', "FIT France (technique d'injection)"] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('ventre');
  const DX = 0.42, DZ = 0.4, des = desserte(K, { x: DX, z: DZ, y: 0.84 }), yT = des.userData.y;   /* desserte à côté du patient (plus de comptoir) */
  plateau(K, [DX - 0.02, yT + 0.004, DZ]);
  const st = styloInsuline({ couleur: NPH ? 0xc9682a : 0x6b4fa0, nom: NPH ? 'Insulatard' : 'Lantus', trouble: NPH }), st2 = styloInsuline({ couleur: 0xe0a21f, nom: 'NovoRapid' });
  st.position.set(DX - 0.03, yT + 0.018, DZ - 0.05); st2.position.set(DX - 0.03, yT + 0.018, DZ + 0.04); K.add(st); K.add(st2);
  const col = dasri([DX + 0.17, yT, DZ - 0.08]), pb = poubelle([DX - 0.1, 0.235, DZ]); K.add(col); K.add(pb); Object.assign(K.o, { st, st2, col, pb });
  await K.vers(V3(DX + 0.1, yT + 0.34, DZ + 0.45), V3(DX, yT + 0.02, DZ), 0.01);
  /* ---------- 1. bon stylo ---------- */
  J.etape(0); J.vider('Ordonnance', `<p class="fiche">${NOM} — ${DOSE} unités le soir\nAiguilles 4 mm</p><p>Le patient pose ses deux stylos sur le plateau. Cliquez celui à utiliser.</p>`);
  for (;;) { const r = await K.clic({ bon: st, mauvais: st2 }); if (r.cle === 'bon') break; J.faute("Mauvais stylo : l'insuline rapide à la dose de la basale expose à une hypoglycémie sévère. Vérifiez le nom sur le stylo à chaque injection.", 'stylo'); }
  st2.visible = false; J.ok(0); J.fait(`prend le stylo ${NOM}`);
  const main = V3(0, yT + 0.12, 0.72); await K.tween(0.6, (e) => st.position.lerpVectors(V3(DX - 0.03, yT + 0.018, DZ - 0.05), main, e)); await K.vers(V3(0.03, yT + 0.2, 1.17), main, 0.6);
  const U = st.userData; U.setDose(0);
  /* ---------- 2. suspension ---------- */
  J.etape(1);
  if (NPH) {
    J.vider('Remettre en suspension', "<p>Insuline trouble : faites <b>rouler</b> le stylo entre les paumes (glissez-le de gauche à droite, 10 fois), puis <b>basculez-le</b> (de haut en bas, 10 fois).</p>");
    await K.secouer(st, { axe: 'x', n: 10, onPas: (c, d) => { st.rotation.x += 0.35; st.position.x = clamp(d * 0.02, -0.02, 0.02); J.hud(`roulements ${c}/10`); } });
    st.position.x = 0; J.hud('roulements 10/10 · bascules 0/10');
    await K.secouer(st, { axe: 'y', n: 10, onPas: (c, d, inv) => { st.rotation.z = clamp(d, -0.8, 0.8); if (inv) J.hud(`roulements 10/10 · bascules ${c}/10`); } });
    st.rotation.set(0, 0, 0); U.grains.visible = false; U.liq.material.color.set(0xf4efe6); J.hud(''); J.fait('remet en suspension (10 roulements, 10 bascules)'); J.dire('Aspect laiteux homogène : prêt.', 'ok');
  } else {
    J.vider("Aspect de l'insuline", '<p>La glargine est limpide (regardez le réservoir). Faut-il la remettre en suspension ?</p>');
    await J.choix([{ k: 'non', t: "Non : insuline limpide, on vérifie seulement qu'elle est claire, sans particules" }, { k: 'oui', t: 'Oui, 20 mouvements avant chaque injection', pourquoi: "Les insulines limpides ne se remettent pas en suspension : seules les insulines troubles (NPH, mélanges) l'exigent." }], { bon: 'non' });
  }
  J.ok(1);
  /* ---------- 3. aiguille ---------- */
  J.etape(2); J.vider('Aiguille', '<p>Quelle aiguille ?</p>');
  await J.choix([{ k: '4', t: 'Aiguille neuve de 4 mm' }, { k: '8', t: 'Aiguille neuve de 8 mm', pourquoi: "Chez l'adulte, 4 mm suffit et limite le risque d'injection intramusculaire ; 8 mm impose un pli." }, { k: 'vieille', t: "L'aiguille d'hier, encore sur le stylo", pourquoi: 'Une aiguille par injection : réutilisée, elle s\'émousse (douleur, lipodystrophies) et peut se boucher.' }], { bon: '4' });
  U.aig.visible = true; U.aig.position.x = -0.014; J.cap("Vissez l'aiguille : faites des cercles autour du bout du stylo (2 tours)");
  const bout = st.localToWorld(V3(-0.08, 0, 0)), h = K.halo(bout, 0.016);
  await K.tourner(st, bout, { n: 2, onAngle: (a) => { U.aig.rotation.x = a; U.aig.position.x = -0.014 * (1 - clamp(Math.abs(a) / (4 * Math.PI), 0, 1)); } });
  h.userData.off(); U.aig.position.x = 0; J.cap(''); J.ok(2); J.fait('visse une aiguille neuve de 4 mm');
  /* ---------- 4. test de sécurité ---------- */
  J.etape(3); J.vider('Test de sécurité', "<p>Tournez la molette (glissez sur le bouton noir de droite) jusqu'à <b>2</b>, tenez le stylo <b>aiguille vers le haut</b>, tapotez, puis <b>maintenez le bouton</b> enfoncé : une goutte doit perler.</p>");
  let dose = 0, haut = false; const setDose = (d) => { dose = clamp(Math.round(d), 0, 80); U.setDose(dose); };
  const offMol = K.cible(U.mol, (e) => { const x0 = e.clientX, d0 = dose; return { move: (ev) => { setDose(d0 + (ev.clientX - x0) / 9); U.mol.rotation.x = dose * 0.4; } }; }, 3);
  const B = J.boutons([['haut', 'Aiguille vers le haut'], ['tap', 'Tapoter le réservoir']]);
  if (window.__AUTO) { setDose(2); U.mol.rotation.x = 0.8; }
  const basculer = () => { haut = !haut; B.haut.textContent = haut ? 'Remettre à plat' : 'Aiguille vers le haut'; const h = haut; return K.tween(0.4, (e) => { st.rotation.z = -Math.PI / 2 * (h ? e : 1 - e); }); };
  B.haut.onclick = () => { basculer(); };
  B.tap.onclick = () => K.tween(0.25, (e) => { st.position.x = Math.sin(e * Math.PI * 4) * 0.004; });
  for (;;) { const ms = await K.maintenir(U.bouton, (t) => { U.bouton.position.x = 0.105 - Math.min(1, t / 300) * 0.006; }); U.bouton.position.x = 0.105;
    if (dose === 0) { J.dire('Sélectionnez d\'abord 2 unités (glisser sur la molette).'); continue; } break; }
  if (dose > 4) J.faute(`Test fait avec ${dose} unités : on purge 2 unités seulement.`, 'purge');
  if (!haut) J.faute("Test fait aiguille vers le bas : l'air reste dans le réservoir. Aiguille vers le haut, puis tapoter.", 'bas');
  setDose(0); await K.tween(0.6, (e) => U.goutte.scale.setScalar(0.01 + e)); J.dire('Une goutte perle au bout de l\'aiguille : stylo et aiguille fonctionnent.', 'ok');
  J.fait('test de sécurité (2 U, aiguille vers le haut)'); J.ok(3); await attendre(800); U.goutte.scale.setScalar(0.01); if (haut) await basculer(); B.haut.disabled = B.tap.disabled = true;
  /* ---------- 5. dose ---------- */
  J.etape(4); J.vider('Dose', `<p>Tournez la molette jusqu'à <b>${DOSE}</b> (glissez vers la gauche pour corriger).</p>`);
  const Bv = J.boutons([['v', 'Dose réglée', true]]);
  if (window.__AUTO) { setDose(DOSE); U.mol.rotation.x = DOSE * 0.4; setTimeout(() => Bv.v.onclick(), 900); }   /* mode d'essai */
  await new Promise((r) => { Bv.v.onclick = () => { if (dose !== DOSE) { J.dire(`La fenêtre affiche ${dose} : il faut ${DOSE}.`, 'ko'); return; } r(); }; });
  offMol(); Bv.v.disabled = true; J.ok(4); J.fait(`règle ${DOSE} unités`);
  /* ---------- 6. site ---------- */
  J.etape(5); J.vider("Point d'injection", "<p>Le patient soulève son tee-shirt. Cliquez sur son ventre l'endroit où piquer. Les petits points sont les piqûres des jours précédents ; la zone en relief est une « boule » (lipodystrophie).</p>");
  st.visible = false; P.tenue('ventre'); if (!P.femme) P.relever(true);   /* t-shirt et sweat remontés, peau coupée à la ceinture */
  const yN = hy + 0.075, front = P.surface(V3(0, yN, 1), V3(0, 0, -1)); const nombril = front ? front.point : V3(0, yN, 0.12);
  const marque = (dx, dy, r, coul, ech = 1) => { const s = P.surface(V3(nombril.x + dx, nombril.y + dy, 1), V3(0, 0, -1)); if (!s) return null; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshStandardMaterial({ color: coul, roughness: 0.7 })); m.position.copy(s.point); m.scale.set(1, 1, ech); m.lookAt(s.point.clone().add(s.normal)); K.add(m); return s.point; };
  marque(0, 0, 0.004, 0x8a5a44, 0.4);
  const lipo = marque(-0.055, -0.035, 0.02, 0xd49a84, 0.12);
  const prec = [[-0.06, 0.03], [-0.045, 0.035], [-0.06, -0.03], [-0.045, -0.04], [-0.07, -0.045], [0.06, 0.035], [0.05, -0.04]].map(([x, y]) => marque(x, y, 0.0018, 0x7a2e2a)).filter(Boolean);
  await K.vers(V3(0.04, nombril.y + 0.05, nombril.z + 0.5), nombril.clone().add(V3(0, 0, 0)), 0.9);
  let site;
  for (;;) { const s = await P.cliquerPeau(); s.fin(); const p = s.point, d = (q) => p.distanceTo(q);
    const dx = p.x - nombril.x, dy = p.y - nombril.y;
    if (Math.abs(dx) > 0.14 || dy > 0.1 || dy < -0.12 || !/Corps|Body/.test(s.mesh.name)) { J.dire("Ici, ce n'est pas la zone : sur ce patient, piquez l'abdomen (à distance du nombril), à défaut la cuisse, le bras ou la fesse.", 'ko'); continue; }
    if (d(nombril) < 0.02) { J.faute("Trop près du nombril : on s'en écarte d'au moins 2 cm.", 'nombril'); continue; }
    if (lipo && d(lipo) < 0.024) { J.faute("Piqûre dans une lipodystrophie : l'insuline y est mal et irrégulièrement absorbée (glycémies instables). On évite la zone et on la signale.", 'lipo'); continue; }
    if (prec.some((q) => d(q) < 0.01)) { J.faute("À moins de 1 cm d'une piqûre récente : on espace chaque injection d'au moins 1 cm.", 'rot'); continue; }
    site = s; break; }
  K.halo(site.point, 0.008, 0x2f6f5e); J.ok(5); J.fait(`pique dans l'abdomen, hors lipodystrophie, à distance des points récents`);
  /* ---------- 7. injection ---------- */
  J.etape(6); J.vider('Injection', '<p>Aiguille de 4 mm chez un adulte de corpulence normale :</p>');
  await J.choix([{ k: 'ok', t: 'Sans pli, aiguille perpendiculaire à la peau (90°)' }, { k: 'pli45', t: 'Pli cutané et aiguille à 45°', pourquoi: "Avec 4 mm, ni pli ni inclinaison : à 45°, l'aiguille risque de rester dans le derme." }, { k: 'desinf', t: "Désinfecter d'abord la peau à l'alcool", pourquoi: 'Peau propre suffit : pas de désinfection avant l\'auto-injection d\'insuline.' }], { bon: 'ok' });
  st.visible = true; st.rotation.set(0, 0, 0); const n = site.normal.clone(); st.quaternion.setFromUnitVectors(V3(-1, 0, 0), n.clone().negate());
  const pos0 = site.point.clone().addScaledVector(n, 0.13), pos1 = site.point.clone().addScaledVector(n, 0.09 - 0.004);
  st.position.copy(pos0); await K.vers(site.point.clone().addScaledVector(n, 0.3).add(V3(0.32, 0.06, 0)), site.point.clone().addScaledVector(n, 0.07), 0.7); await K.tween(0.7, (e) => st.position.lerpVectors(pos0, pos1, e)); P.morph('BrowsDown_Left', 0.4);
  J.ajout('<p><b>Maintenez</b> le bouton du stylo (cliquez dessus et gardez appuyé) : la dose descend à 0, puis comptez 10 secondes avant de relâcher.</p>'); J.cap('Maintenez appuyé sur le bouton du stylo');
  const d0 = dose; const ms = await K.maintenir(U.bouton, (t) => { setDose(d0 * Math.max(0, 1 - t / 1800)); U.bouton.position.x = 0.105 - Math.min(1, t / 1800) * 0.008; J.hud(`dose ${dose} U\nmaintien ${(Math.max(0, t - 1800) / 1000).toFixed(1).replace('.', ',')} s`); });
  setDose(0); J.hud(''); J.cap(''); const maint = (ms - 1800) / 1000;
  if (maint < 9.5) J.faute(`Aiguille retirée après ${Math.max(0, maint).toFixed(1).replace('.', ',')} s : attendre 10 secondes bouton enfoncé, sinon une partie de la dose ressort.`, 'dix');
  else J.dire('10 secondes : toute la dose est passée.', 'ok');
  await K.tween(0.5, (e) => st.position.lerpVectors(pos1, pos0, e)); P.morph('BrowsDown_Left', 0);
  J.fait(`injecte sans pli à 90°, maintien ${Math.max(0, maint).toFixed(0)} s`); J.ok(6);
  /* ---------- 8. élimination ---------- */
  J.etape(7); P.relever(false); P.tenue('habille'); st.quaternion.identity(); st.position.set(DX - 0.05, yT + 0.02, DZ - 0.03); await K.vers(V3(DX + 0.05, yT + 0.42, DZ + 0.6), V3(DX, yT + 0.03, DZ), 0.8);
  J.vider("L'aiguille usagée", "<p>Cliquez où va l'aiguille usagée (dévissée avec son capuchon extérieur).</p>");
  const Bl = J.boutons([['laisse', "La laisser sur le stylo jusqu'à la prochaine fois"]]); Bl.laisse.onclick = () => J.faute("Laissée en place, l'aiguille laisse entrer l'air et fuir l'insuline : on la retire après chaque injection.", 'reste');
  for (;;) { const r = await K.clic({ dasri: col, poub: pb }); if (r.cle === 'dasri') break; J.faute('Les aiguilles vont dans un collecteur DASRI (risque de piqûre pour les autres), rapporté au point de collecte.', 'poub'); }
  Bl.laisse.disabled = true; const a0 = U.aig.getWorldPosition(V3(0, 0, 0)); st.attach(U.aig); K.scene.attach(U.aig); const cible = col.position.clone().add(V3(0, 0.13, 0));
  await K.tween(0.6, (e) => U.aig.position.lerpVectors(a0, cible, e)); U.aig.visible = false; J.ok(7); J.fait('aiguille au collecteur DASRI');
  return J.bilan(`${NOM}, ${DOSE} unités.`, { geste: `montre l'injection au stylo d'insuline : ${J.faits.join(' ; ')}`, extra: '<p class="src">À retenir : une aiguille neuve à chaque injection, test de 2 unités, rotation des points (≥ 1 cm), pas dans les « boules », 10 secondes avant de retirer.</p>' });
}
