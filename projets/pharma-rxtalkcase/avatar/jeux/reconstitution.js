/* Reconstitution d'une suspension buvable d'amoxicilline (250 mg/5 mL, 60 mL), en 3D sur la paillasse : vérifier l'opercule,
   secouer pour décoller la poudre, verser l'eau (maintenir la carafe) un peu sous le trait, agiter, laisser retomber la mousse,
   compléter au trait à hauteur des yeux (vu d'en haut, la lecture est faussée), agiter, étiqueter, expliquer la dose.
   Repères : RCP / notice Clamoxyl 250 mg/5 mL, poudre pour suspension buvable (reconstitution ; 14 jours à 25 °C maximum). */
import { cadre, attendre, clamp } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { flaconBuvable, cuillereMesure } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const DOSE = o.dose || 375, ML = DOSE / 50;
  const J = await cadre(hote, { titre: 'Reconstituer un antibiotique buvable', sous: `amoxicilline 250 mg/5 mL · ${DOSE} mg matin et soir`, troisD: true,
    etapes: ["Vérifier l'opercule", 'Décoller la poudre', "Eau un peu sous le trait", 'Agiter, laisser retomber la mousse', 'Compléter au trait', 'Agiter', 'Étiqueter', 'Expliquer la dose'],
    sources: ['RCP et notice Clamoxyl 250 mg/5 mL, poudre pour suspension buvable (reconstitution, conservation après reconstitution)'] });
  const K = await kit3d(J);
  const Y = 0.9, pail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.6), new THREE.MeshStandardMaterial({ color: 0xd9d2c3, roughness: 0.6 })); pail.position.set(0, Y - 0.02, 0); K.add(pail);
  const fl = flaconBuvable(); fl.position.set(0, Y, 0); K.add(fl); const U = fl.userData;
  /* carafe d'eau */
  const car = new THREE.Group(); const prof = [[0, 0], [0.028, 0], [0.029, 0.08], [0.024, 0.088]].map(([x, y]) => new THREE.Vector2(x, y));
  car.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })));
  const eauC = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.5 })); eauC.position.y = 0.026; car.add(eauC);
  const bec = new THREE.Group(); bec.position.set(-0.024, 0.088, 0); car.add(bec);
  car.position.set(0.12, Y, 0.02); K.add(car);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 8), new THREE.MeshStandardMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.7 })); jet.visible = false; K.add(jet);
  Object.assign(K.o, { fl, car });
  let v = 13, yeux = false; U.niveau(v);
  const HAUT = { p: V3(0.08, Y + 0.36, 0.3), l: V3(0.04, Y + 0.05, 0) }, YEUX = { p: V3(0.05, Y + U.yDe(60), 0.46), l: V3(0.04, Y + U.yDe(60), 0) };
  await K.vers(HAUT.p, HAUT.l, 0.01);
  /* ---------- 1. opercule ---------- */
  J.etape(0); J.vider('Avant tout', "<p>Vérifiez le flacon : cliquez l'opercule doré sous le bouchon (intact ?).</p>");
  await K.clic({ op: U.op, bouchon: U.bouchon }); U.op.material = U.op.material.clone(); U.op.material.color.set(0x2f6f5e); J.ok(0); J.fait("vérifie l'opercule");
  /* ---------- 2. poudre ---------- */
  J.etape(1); J.vider('Décoller la poudre', '<p>Retournez et secouez le flacon (glissez-le de haut en bas) pour décoller la poudre tassée.</p>');
  await K.secouer(fl, { axe: 'y', n: 6, onPas: (c, d) => { fl.position.y = Y + clamp(-d * 0.03, 0, 0.06); fl.rotation.z = clamp(Math.abs(d) * 2, 0, Math.PI); } });
  await K.tween(0.4, (e) => { fl.position.y = Y + (fl.position.y - Y) * (1 - e); fl.rotation.z *= 1 - e; }); fl.position.y = Y; fl.rotation.z = 0; J.ok(1);
  /* ---------- 3. eau sous le trait ---------- */
  U.bouchon.visible = false; J.etape(2); J.vider("Ajouter l'eau", "<p>Eau potable, non gazeuse. <b>Maintenez la carafe</b> (cliquez dessus et gardez enfoncé) pour verser ; relâchez pour arrêter. Arrêtez <b>un peu en dessous du trait</b>, puis « Arrêter là ». Changez de point de vue avec le bouton.</p>");
  const Bo = J.boutons([['oeil', 'Se mettre à hauteur des yeux'], ['fin', 'Arrêter là', true]]);
  const vue = () => { yeux = !yeux; const V = yeux ? YEUX : HAUT; K.vers(V.p, V.l, 0.5); for (const b of [Bo.oeil, J.co.querySelector('.oeil2')]) if (b) b.textContent = yeux ? "Regarder d'en haut" : 'Se mettre à hauteur des yeux'; };
  Bo.oeil.onclick = vue;
  /* verser : maintenir la carafe ; débit en mL/s ; renvoie la fonction d'arrêt */
  const verser = (debit) => K.cible(car, () => { const t0 = performance.now(); let on = true, last = t0;
    const f = () => { if (!on) return; const now = performance.now(), t = now - t0, k = Math.min(1, t / 400); car.rotation.z = k * 1.7; car.position.x = 0.12 - k * 0.029; car.position.y = Y + k * 0.14; car.position.z = 0.02 - k * 0.02;
      const b = bec.getWorldPosition(V3(0, 0, 0)), h = Y + U.yDe(v); jet.visible = t > 350; jet.position.set(b.x, (b.y + h) / 2, b.z); jet.scale.y = Math.max(0.001, b.y - h);
      if (t > 350) { v = clamp(v + debit * (now - last) / 1000, 13, 70); U.niveau(v); } last = now; requestAnimationFrame(f); }; f();
    return { up: () => { on = false; jet.visible = false; car.rotation.z = 0; car.position.set(0.12, Y, 0.02); } }; }, 5);
  let stop = verser(10);
  await J.clic(Bo.fin); Bo.fin.disabled = true; stop();
  if (v > 60) J.faute(`Eau au-dessus du trait dès le premier ajout (${v.toFixed(0)} mL) : suspension trop diluée. On s'arrête un peu en dessous, puis on complète après la mousse.`, 'trop');
  else if (v > 58.5) J.faute("Rempli d'emblée jusqu'au trait : avec la mousse, on dépasse au moment de compléter. Un peu en dessous d'abord.", 'trait1');
  else if (v < 45) J.faute("Beaucoup trop peu d'eau : la poudre ne se mouille pas entièrement à l'agitation.", 'peu');
  J.ok(2); J.fait(`premier ajout d'eau : ${v.toFixed(0)} mL au total`);
  /* ---------- 4. agiter, mousse ---------- */
  U.bouchon.visible = true; J.etape(3); J.vider('Agiter', '<p>Bouchez, retournez et agitez vigoureusement (glissez le flacon de haut en bas).</p>');
  let mousse = 0; await K.secouer(fl, { axe: 'y', n: 8, onPas: (c, d, inv) => { fl.position.y = Y + clamp(-d * 0.03, 0, 0.05); if (inv) { mousse = Math.min(0.012, mousse + 0.0016); U.niveau(v, mousse); } } });
  fl.position.y = Y; J.ajout('<p>Mousse en surface. Ensuite ?</p>');
  const m = await J.choix([{ k: 'att', t: 'Attendre que la mousse retombe' }, { k: 'go', t: 'Compléter tout de suite au trait' }], { unique: true });
  if (m.k === 'go') J.faute("Compléter avec la mousse : on lit la mousse au lieu du liquide, on met trop peu d'eau (suspension trop concentrée).", 'mousse');
  await K.tween(1.2, (e) => U.niveau(v, mousse * (1 - e))); J.ok(3);
  /* ---------- 5. compléter ---------- */
  U.bouchon.visible = false; J.etape(4); J.vider('Compléter au trait', "<p>Ajoutez l'eau doucement (maintenir la carafe, ou une goutte à la fois) jusqu'à ce que <b>le bas du ménisque</b> touche le trait rouge, à hauteur des yeux.</p>");
  stop = verser(3);
  const Bc = J.boutons([['oeil', yeux ? "Regarder d'en haut" : 'Se mettre à hauteur des yeux'], ['g', 'Une goutte (0,5 mL)'], ['ok', 'Au trait', true]]); Bc.oeil.className = 'oeil2'; Bc.oeil.onclick = vue;
  Bc.g.onclick = () => { v += 0.5; U.niveau(v); };
  await J.clic(Bc.ok); Object.values(Bc).forEach((b) => (b.disabled = true)); stop();
  if (!yeux) J.faute("Niveau lu d'en haut : la parallaxe fausse la lecture. Toujours à hauteur des yeux, bas du ménisque sur le trait.", 'yeux');
  if (Math.abs(v - 60) > 1) J.faute(`Volume final ${v.toFixed(1).replace('.', ',')} mL au lieu de 60 : concentration fausse (${(250 * 60 / v).toFixed(0)} mg/5 mL environ).`, 'vol');
  J.ok(4); J.fait(`complète au trait (${v.toFixed(1)} mL)`);
  /* ---------- 6. agiter ---------- */
  U.bouchon.visible = true; J.etape(5); J.vider('Agiter encore', '<p>Agitez une dernière fois pour homogénéiser.</p>'); await K.vers(HAUT.p, HAUT.l, 0.4);
  await K.secouer(fl, { axe: 'y', n: 6, onPas: (c, d) => { fl.position.y = Y + clamp(-d * 0.03, 0, 0.05); } }); fl.position.y = Y; J.ok(5);
  /* ---------- 7. étiquette ---------- */
  J.etape(6); await K.vers(V3(0.0, Y + 0.06, 0.22), V3(0, Y + 0.035, 0), 0.5);
  J.vider('Étiquette', '<p>Que notez-vous sur le flacon ?</p>');
  await J.choix([{ k: 'ok', t: "Date de reconstitution ; à utiliser dans les 14 jours, à 25 °C maximum" }, { k: 'frigo', t: 'À garder au réfrigérateur 7 jours', pourquoi: 'Pour cette spécialité, 14 jours à 25 °C maximum après reconstitution (les durées varient : lire le RCP de chaque spécialité).' }, { k: 'rien', t: 'Rien : la date de péremption est déjà sur la boîte', pourquoi: 'La date de la boîte vaut pour la poudre ; une fois reconstituée, la suspension a sa propre durée : on note la date de reconstitution.' }], { bon: 'ok' });
  U.etiquette('reconst. ' + new Date().toLocaleDateString('fr-FR') + ' · 14 j ≤ 25 °C'); J.ok(6);
  /* ---------- 8. dose ---------- */
  J.etape(7); const cu = cuillereMesure(); cu.position.set(0.09, Y, 0.06); K.add(cu); await K.vers(V3(0.05, Y + 0.22, 0.38), V3(0.05, Y + 0.03, 0.02), 0.5);
  J.vider('La dose', `<p>Ordonnance : ${DOSE} mg matin et soir pendant 6 jours. Avec la cuillère-mesure fournie (graduée 2,5 et 5 mL) :</p>`);
  await J.choix([{ k: 'ok', t: `${String(ML).replace('.', ',')} mL : une mesure de 5 mL + une de 2,5 mL, en agitant le flacon avant chaque prise` },
    { k: 'c', t: `${String(ML / 2).replace('.', ',')} mL`, pourquoi: `250 mg pour 5 mL, soit 50 mg/mL : ${DOSE} mg = ${String(ML).replace('.', ',')} mL.` },
    { k: 'cs', t: 'Une cuillère à soupe', pourquoi: 'Jamais de cuillère de cuisine : on utilise le dispositif fourni avec le flacon.' }], { bon: 'ok' });
  J.ok(7); J.fait(`explique ${ML} mL par prise (5 + 2,5 mL), agiter avant chaque prise`); void attendre;
  return J.bilan(`suspension à ${v.toFixed(1).replace('.', ',')} mL ; ${DOSE} mg = ${String(ML).replace('.', ',')} mL par prise.`, { geste: `reconstitue l'amoxicilline buvable : ${J.faits.join(' ; ')}` });
}
